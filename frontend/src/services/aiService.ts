import axiosInstance from './axios';

export const aiService = {
  // Generate Questions and Answers using custom prompt
  generateQA: (data) => axiosInstance.post('/ai/generate-qa', data),
  
  // Resume Analysis
  analyzeResume: (content) => axiosInstance.post('/ai/analyze-resume', { content }),
  
  // Question Generation
  generateQuestions: (data) => axiosInstance.post('/ai/generate-questions', data),
  generateQuestionsFromResume: (data) =>
    axiosInstance.post('/ai/generate-questions-from-resume', data, { timeout: 70000 }),
  
  // Interview Features
  explainConcept: (question) =>
    axiosInstance.post('/ai/explain-concept', { question }),
  
  // Resume Enhancement
  rewriteResume: (section, content, improvementType) =>
    axiosInstance.post('/ai/rewrite-resume', { section, content, improvementType }),
};