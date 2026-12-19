export const parseResumeText = (content) => {
  const lines = content.split('\n');
  const data = {
    name: '',
    email: '',
    phone: '',
    location: '',
    summary: '',
    skills: { technical: [], tools: [], soft: [], languages: [] },
    experience: [],
    education: [],
    projects: [],
    yearsOfExperience: 0,
  };

  let currentSection = '';
  let currentJob = {};
  let currentEducation = {};
  let currentProject = {};

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.match(/^[A-Z][A-Z\s&]+$/) && line.length > 3) {
      currentSection = line.toLowerCase();
      continue;
    }

    if (i === 0 && !data.name && line.length < 50) {
      data.name = line;
      continue;
    }

    if (line.includes('@') && !data.email) {
      data.email = line.match(/[\w\.-]+@[\w\.-]+\.\w+/)?.[0] || '';
    }

    switch (currentSection) {
      case 'professional summary':
      case 'summary':
      case 'about':
        data.summary += line + ' ';
        break;

      case 'skills':
      case 'technical skills':
        const skills = line.split(/[,•\|\/]/).map(s => s.trim()).filter(Boolean);
        data.skills.technical.push(...skills);
        break;

      case 'experience':
      case 'work experience':
      case 'professional experience':
        if (line.match(/^[A-Za-z\s]+(?:-|–|—)[A-Za-z\s]+/)) {
          if (currentJob.title) data.experience.push(currentJob);
          const parts = line.split(/[-–—]/);
          currentJob = {
            title: parts[0].trim(),
            company: parts[1]?.trim() || '',
            duration: '',
            description: '',
            achievements: [],
          };
        } else if (line.match(/\d{4}\s*[-–—]\s*(?:present|\d{4})/i)) {
          currentJob.duration = line;
        } else if (line.startsWith('-') || line.startsWith('•')) {
          currentJob.achievements.push(line.replace(/^[-•]\s*/, ''));
        } else if (currentJob.title) {
          currentJob.description += line + ' ';
        }
        break;

      case 'education':
        if (line.match(/^[A-Za-z\s]+(?:-|–|—)[A-Za-z\s]+/)) {
          if (currentEducation.degree) data.education.push(currentEducation);
          const parts = line.split(/[-–—]/);
          currentEducation = {
            degree: parts[0].trim(),
            institution: parts[1]?.trim() || '',
            year: '',
          };
        } else if (line.match(/\d{4}/)) {
          currentEducation.year = line.match(/\d{4}/)?.[0] || '';
        }
        break;
    }
  }

  if (currentJob.title) data.experience.push(currentJob);
  if (currentEducation.degree) data.education.push(currentEducation);

  data.yearsOfExperience = data.experience.reduce((total, job) => {
    const match = job.duration?.match(/(\d+)\s*(?:years?|yrs?)/i);
    if (match) return total + parseInt(match[1]);
    return total + 1;
  }, 0);

  return data;
};