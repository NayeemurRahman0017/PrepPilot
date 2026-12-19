import { GoogleGenerativeAI } from '@google/generative-ai';
import { roadmapPrompt, basicRoadmapPrompt, trackProgressPrompt } from './roadmapPrompts.js';
import { generateContentWithTimeout } from './geminiRequest.js';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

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
      maxOutputTokens: 4096,
    },
  });
};

// Helper to clean JSON response
const cleanJSONResponse = (text) => {
  let cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return jsonMatch[0];
  }
  return cleaned;
};

// Generate Career Roadmap
export const generateRoadmapWithGemini = async (
  currentRole,
  targetRole,
  currentSkills,
  currentExperience,
  targetCompany,
  level = 'advanced'
) => {
  try {
    const model = getModel();
    const prompt = level === 'basic'
      ? basicRoadmapPrompt(currentRole, targetRole, currentSkills, currentExperience, targetCompany)
      : roadmapPrompt(currentRole, targetRole, currentSkills, currentExperience, targetCompany);

    const result = await generateContentWithTimeout(model, prompt);
    const response = result.response;
    const text = response.text();

    const cleanedText = cleanJSONResponse(text);
    
    try {
      return JSON.parse(cleanedText);
    } catch (error) {
      console.error('Failed to parse AI roadmap response:', error);
      throw new Error('Gemini returned an invalid roadmap response');
    }
  } catch (error) {
    console.error('Gemini Roadmap Generation Error:', error);
    throw error;
  }
};

// Track Progress
export const trackProgressWithGemini = async (roadmapData, completedItems) => {
  try {
    const model = getModel();
    const prompt = trackProgressPrompt(roadmapData, completedItems);

    const result = await generateContentWithTimeout(model, prompt);
    const response = result.response;
    const text = response.text();

    const cleanedText = cleanJSONResponse(text);
    
    try {
      return JSON.parse(cleanedText);
    } catch (error) {
      console.error('Failed to parse AI progress response:', error);
      throw new Error('Gemini returned an invalid progress response');
    }
  } catch (error) {
    console.error('Gemini Progress Tracking Error:', error);
    throw error;
  }
};

export default {
  generateRoadmapWithGemini,
  trackProgressWithGemini,
};