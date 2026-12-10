import axiosInstance from './axios';

export const aiService = {
  // Generate Questions and Answers using custom prompt
  generateQA: (data: Record<string, unknown>) =>
    axiosInstance.post('/ai/generate-qa', data),

  // Resume Analysis
  analyzeResume: (content: string) =>
    axiosInstance.post('/ai/analyze-resume', { content }),

  // Question Generation
  generateQuestions: (data: Record<string, unknown>) =>
    axiosInstance.post('/ai/generate-questions', data),

  generateQuestionsFromResume: (data: Record<string, unknown>) =>
    axiosInstance.post('/ai/generate-questions-from-resume', data, {
      timeout: 70000,
    }),

  // Interview Features
  explainConcept: (question: string) =>
    axiosInstance.post('/ai/explain-concept', { question }),

  // Resume Enhancement
  rewriteResume: (
    section: string,
    content: string,
    improvementType: string
  ) =>
    axiosInstance.post('/ai/rewrite-resume', {
      section,
      content,
      improvementType,
    }),
};