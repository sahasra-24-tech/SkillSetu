import nlp from 'compromise';
const known = ['javascript','react','node.js','node','python','java','sql','mongodb','express','machine learning','figma','communication','leadership','data analysis','typescript','aws'];
export function extractSkills(text = '') { const normalized = nlp(text).text().toLowerCase(); return known.filter(skill => normalized.includes(skill)).map(name => ({ name, proficiency: Math.min(95, 45 + normalized.split(name).length * 10), source: 'resume' })); }
