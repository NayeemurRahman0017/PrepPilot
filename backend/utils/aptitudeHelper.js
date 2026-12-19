import { GoogleGenerativeAI } from '@google/generative-ai';
import { generateAptitudeTestPrompt, generateAptitudeInsightsPrompt } from './aptitudePrompts.js';
import { generateContentWithTimeout } from './geminiRequest.js';
import { calculateAptitudeScore } from './aptitudeScoring.js';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const APTITUDE_GENERATION_TIMEOUT_MS = 25000;
const APTITUDE_FALLBACK_TIMEOUT_MS = 30000;
const APTITUDE_INSIGHTS_TIMEOUT_MS = 13000;
const APTITUDE_INSIGHTS_FALLBACK_TIMEOUT_MS = 15000;
const APTITUDE_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';

const getModel = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server');
  }

  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
    generationConfig: {
      temperature: 0.7,
      topK: 1,
      topP: 1,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
    },
  });
};

const getInsightsModel = (modelName) => genAI.getGenerativeModel({
  model: modelName,
  generationConfig: {
    temperature: 0.5,
    maxOutputTokens: 2048,
    responseMimeType: 'application/json',
  },
});

const cleanJSONArray = (text) => {
  const cleaned = String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();

  const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
  return arrayMatch ? arrayMatch[0] : cleaned;
};

const cleanJSONObject = (text) => {
  const cleaned = String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();

  const objectMatch = cleaned.match(/\{[\s\S]*\}/);
  return objectMatch ? objectMatch[0] : cleaned;
};

// Generate aptitude test questions
export const generateAptitudeTest = async (userProfile, skillLevel) => {
  const model = getModel();
  const fallbackModel = process.env.GEMINI_MODEL === APTITUDE_FALLBACK_MODEL
    ? undefined
    : genAI.getGenerativeModel({
      model: APTITUDE_FALLBACK_MODEL,
      generationConfig: {
        temperature: 0.7,
        topK: 1,
        topP: 1,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    });
  const prompt = generateAptitudeTestPrompt(userProfile, skillLevel);

  const result = await generateContentWithTimeout(
    model,
    prompt,
    APTITUDE_GENERATION_TIMEOUT_MS,
    fallbackModel,
    APTITUDE_FALLBACK_TIMEOUT_MS
  );
  const text = result.response.text();
  const cleanedText = cleanJSONArray(text);
  const parsed = JSON.parse(cleanedText);

  if (!Array.isArray(parsed) || parsed.length !== 20) {
    throw new Error('Gemini did not return exactly 20 aptitude questions');
  }

  return parsed;
};

// Evaluate aptitude test
export const evaluateAptitudeTest = async (questions, userAnswers) => {
  const score = calculateAptitudeScore(questions, userAnswers);
  const fallbackModel = process.env.GEMINI_MODEL === APTITUDE_FALLBACK_MODEL
    ? undefined
    : getInsightsModel(APTITUDE_FALLBACK_MODEL);

  try {
    const model = getInsightsModel(process.env.GEMINI_MODEL || 'gemini-3.6-flash');
    const prompt = generateAptitudeInsightsPrompt(score);
    const result = await generateContentWithTimeout(
      model,
      prompt,
      APTITUDE_INSIGHTS_TIMEOUT_MS,
      fallbackModel,
      APTITUDE_INSIGHTS_FALLBACK_TIMEOUT_MS
    );
    const text = result.response.text();
    const cleanedText = cleanJSONObject(text);
    const parsed = JSON.parse(cleanedText);

    if (!parsed || !Array.isArray(parsed.careerPaths) || !parsed.careerPaths.length
      || !Array.isArray(parsed.recommendations) || !parsed.recommendations.length) {
      throw new Error('Gemini returned incomplete aptitude career insights');
    }

    const careerPaths = parsed.careerPaths.map((path) => {
      const matchPercentage = Number(path.matchPercentage);
      if (!path.title?.trim() || !path.description?.trim()
        || !Number.isFinite(matchPercentage) || !Array.isArray(path.recommendedRoles)) {
        throw new Error('Gemini returned an invalid aptitude career path');
      }

      return {
        title: path.title.trim(),
        matchPercentage: Math.min(100, Math.max(0, Math.round(matchPercentage))),
        description: path.description.trim(),
        recommendedRoles: path.recommendedRoles
          .filter((role) => typeof role === 'string' && role.trim())
          .map((role) => role.trim())
          .slice(0, 4),
      };
    });
    const recommendations = parsed.recommendations
      .filter((recommendation) => typeof recommendation === 'string' && recommendation.trim())
      .map((recommendation) => recommendation.trim())
      .slice(0, 5);

    if (!recommendations.length || careerPaths.some((path) => !path.recommendedRoles.length)) {
      throw new Error('Gemini returned incomplete aptitude career guidance');
    }

    return {
      ...score,
      careerPaths,
      recommendations,
      aiInsightsGenerated: true,
      aiInsightsError: '',
    };
  } catch (error) {
    console.error('Gemini Aptitude Test Evaluation Error:', error);
    return {
      ...score,
      careerPaths: [],
      recommendations: [],
      aiInsightsGenerated: false,
      aiInsightsError: 'AI career guidance could not be generated right now. Your score is saved; please try again later.',
    };
  }
};

export default {
  generateAptitudeTest,
  evaluateAptitudeTest,
};