import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Opportunity from '../models/Opportunity.js';
import Skill from '../models/Skill.js';
import College from '../models/College.js';
import RecruiterProfile from '../models/RecruiterProfile.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

try {
  await connectDB();
await Promise.all([User.deleteMany({}), StudentProfile.deleteMany({}), Opportunity.deleteMany({}), Skill.deleteMany({}), College.deleteMany({})]);
const password = await bcrypt.hash('demo123', 10);
const college = await College.create({ name: 'Northstar Institute of Technology', city: 'Bengaluru' });
const [tpo, recruiter, student, secondStudent] = await User.create([
  { name: 'Ananya Rao', email: 'tpo@skillsetu.demo', password, role: 'college' },
  { name: 'Rohan Mehta', email: 'recruiter@skillsetu.demo', password, role: 'recruiter' },
  { name: 'Ishaan Verma', email: 'student@skillsetu.demo', password, role: 'student', college: college._id, preferences: { location: 'Bengaluru', domain: 'Product Engineering' } },
  { name: 'Meera Shah', email: 'meera@skillsetu.demo', password, role: 'student', college: college._id }
]);
tpo.college = college._id; await tpo.save();
college.admins = [tpo._id]; await college.save();
await RecruiterProfile.create({ user: recruiter._id, company: 'Orbit Labs', verified: true });
await StudentProfile.create([
  { user: student._id, xp: 860, level: 4, skills: [{ name: 'javascript', proficiency: 88, source: 'assessment' }, { name: 'react', proficiency: 78, source: 'manual' }, { name: 'node.js', proficiency: 64, source: 'resume' }, { name: 'sql', proficiency: 52, source: 'assessment' }], badges: [{ name: 'Builder', description: 'Completed a full-stack assessment', earnedAt: new Date() }] },
  { user: secondStudent._id, xp: 420, level: 2, skills: [{ name: 'python', proficiency: 82, source: 'assessment' }, { name: 'data analysis', proficiency: 70, source: 'manual' }] }
]);
await Skill.insertMany(['javascript','react','node.js','python','sql','data analysis','communication','figma'].map(name => ({ name })));
await Opportunity.insertMany([
  { recruiter: recruiter._id, title: 'Frontend Product Engineer', company: 'Orbit Labs', description: 'Build accessible product experiences with a small senior team.', location: 'Bengaluru', domain: 'Product Engineering', type: 'Internship', requiredSkills: [{ name: 'javascript', proficiency: 70 }, { name: 'react', proficiency: 65 }, { name: 'communication', proficiency: 55 }], deadline: new Date(Date.now() + 30 * 86400000) },
  { recruiter: recruiter._id, title: 'Data Automation Associate', company: 'CivicStack', description: 'Turn public data into decision-ready insights.', location: 'Remote', domain: 'Data', type: 'Full-time', requiredSkills: [{ name: 'python', proficiency: 70 }, { name: 'sql', proficiency: 65 }, { name: 'data analysis', proficiency: 70 }], deadline: new Date(Date.now() + 45 * 86400000) }
]);
  console.log('Seeded SkillSetu demo data. Password for all demo users: demo123');
} catch (error) {
  console.error(`❌ Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
