export const generateAptitudeTestPrompt = (userProfile, skillLevel) => `
You are an expert career assessment specialist.

Generate exactly 20 multiple-choice aptitude questions for the following candidate.

User Profile:
${userProfile || 'General candidate'}

Skill Level:
${skillLevel || 'Intermediate'}

Question distribution:
- Logical Reasoning: exactly 4 questions
- Numerical Ability: exactly 4 questions
- Verbal Ability: exactly 4 questions
- Analytical Thinking: exactly 3 questions
- Problem Solving: exactly 3 questions
- Basic Technical Knowledge: exactly 2 questions

Requirements for every question:
- Each question must be meaningful and unambiguous.
- Provide exactly 4 options.
- Options must be ordered A, B, C, D.
- correctAnswer must contain only "A", "B", "C", or "D".
- difficulty must be exactly "Easy", "Medium", or "Hard".
- Provide a short explanation.
- Do not duplicate questions.
- Make questions appropriate for the candidate's skill level.

Return ONLY a valid JSON array.

The JSON must follow exactly this structure:

[
  {
    "id": 1,
    "question": "Question text",
    "options": [
      "Option A",
      "Option B",
      "Option C",
      "Option D"
    ],
    "correctAnswer": "A",
    "category": "Logical Reasoning",
    "difficulty": "Medium",
    "explanation": "Brief explanation"
  }
]

Important:
- Return exactly 20 objects.
- Do not return Markdown.
- Do not use \`\`\`json.
- Do not include any text before or after the JSON.
- All strings must be valid JSON strings.
- Escape quotation marks inside strings correctly.
`;

export const generateAptitudeInsightsPrompt = (results) => `
You are a career guidance assistant. Use only this candidate's aptitude assessment results to suggest career directions and practical next steps.

Assessment results:
${JSON.stringify(results)}

Create:
- 2 to 4 distinct career paths that genuinely fit this performance pattern. Treat them as options to explore, not definitive career matches.
- For each path, provide a concise explanation, an approximate 0-100 fit estimate based only on this assessment, and 2 to 4 relevant job roles.
- 3 to 5 specific, actionable recommendations. Address low-scoring categories and show how the candidate can build on their strongest categories. Avoid generic advice.
- Do not infer the candidate's interests, experience, or qualifications; this assessment does not measure them.

Return only a valid JSON object with this shape. Replace every example value with guidance tailored to the assessment:
{
  "careerPaths": [
    {
      "title": "Career path to explore",
      "matchPercentage": 65,
      "description": "A concise, evidence-based fit explanation.",
      "recommendedRoles": ["Relevant role"]
    }
  ],
  "recommendations": ["Specific next step tied to the results"]
}

Do not return Markdown or text outside the JSON object.
`;