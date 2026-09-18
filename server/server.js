import dotenv from 'dotenv';
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { body, validationResult } from 'express-validator';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import StudentProfile from './models/StudentProfile.js';
import Opportunity from './models/Opportunity.js';
import Application from './models/Application.js';
import Feedback from './models/Feedback.js';
import Notification from './models/Notification.js';
import Assessment from './models/Assessment.js';
import RecruiterProfile from './models/RecruiterProfile.js';
import { protect, roleCheck } from './middleware/auth.js';
import { extractSkills } from './utils/skillExtractor.js';
import { scoreOpportunity, rankCandidates } from './utils/matchingAlgorithm.js';
import { generateHash } from './utils/generateHash.js';
import { fileURLToPath } from 'node:url';
import { upload } from './middleware/upload.js';

dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)) });

const app = express(); const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174', 'http://127.0.0.1:5175'] } });
const PORT = process.env.PORT || 5000;
const allowedOrigins = new Set(['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174', 'http://127.0.0.1:5175']);
app.use(cors({ origin: (origin, callback) => !origin || allowedOrigins.has(origin) ? callback(null, true) : callback(new Error(`Origin not allowed: ${origin}`)), methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'], credentials: true })); app.use(express.json()); app.use('/uploads', express.static('uploads'));
io.on('connection', socket => socket.on('join', userId => socket.join(String(userId))));
const issueToken = user => jwt.sign({ id: user._id, role: user.role, name: user.name, email: user.email }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
const valid = (req, res, next) => { const errors = validationResult(req); return errors.isEmpty() ? next() : res.status(400).json({ message: errors.array()[0].msg }); };
const notify = async (userId, title, message, type = 'system') => { const item = await Notification.create({ user: userId, title, message, type }); io.to(String(userId)).emit('notification', item); return item; };

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'SkillSetu API', timestamp: new Date().toISOString() }));
app.post('/api/auth/signup', [body('name').trim().notEmpty().withMessage('Name is required'), body('email').isEmail().withMessage('Enter a valid email'), body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'), body('role').isIn(['student','college','recruiter']).withMessage('Choose a valid role')], valid, async (req, res, next) => { try { const { name, email, password, role, collegeId, company } = req.body; if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' }); const user = await User.create({ name, email: email.toLowerCase(), password: await bcrypt.hash(password, 10), role, college: collegeId || undefined }); if (role === 'student') await StudentProfile.create({ user: user._id }); if (role === 'college') { const college = await (await import('./models/College.js')).default.create({ name: company || `${name}'s College`, admins: [user._id] }); user.college = college._id; await user.save(); } if (role === 'recruiter') await RecruiterProfile.create({ user: user._id, company: company || name }); res.status(201).json({ token: issueToken(user), user: { id: user._id, name, email: user.email, role } }); } catch (e) { next(e); } });
app.post('/api/auth/login', [body('email').isEmail(), body('password').notEmpty()], valid, async (req, res, next) => { try { const user = await User.findOne({ email: req.body.email }); if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ message: 'Invalid email or password' }); res.json({ token: issueToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } }); } catch (e) { next(e); } });
app.get('/api/auth/me', protect, async (req, res) => res.json({ user: await User.findById(req.user.id).select('-password') }));

app.get('/api/opportunities', protect, async (req, res, next) => { try { const filter = req.user.role === 'recruiter' ? { recruiter: req.user.id } : {}; const opportunities = await Opportunity.find(filter).populate('recruiter', 'name'); if (req.user.role !== 'student') return res.json(opportunities); const profile = await StudentProfile.findOne({ user: req.user.id }).populate('user', 'preferences'); res.json(opportunities.map(item => ({ ...item.toObject(), matchScore: scoreOpportunity(profile, item) })).sort((a, b) => b.matchScore - a.matchScore)); } catch (e) { next(e); } });
app.post('/api/opportunities', protect, roleCheck('recruiter'), async (req, res, next) => { try { res.status(201).json(await Opportunity.create({ ...req.body, recruiter: req.user.id })); } catch (e) { next(e); } });
app.get('/api/opportunities/:id', protect, async (req, res, next) => { try { res.json(await Opportunity.findById(req.params.id).populate('recruiter', 'name email')); } catch (e) { next(e); } });
app.get('/api/opportunities/:id/gap-analysis', protect, roleCheck('student'), async (req, res, next) => { try { const [opportunity, profile] = await Promise.all([Opportunity.findById(req.params.id), StudentProfile.findOne({ user: req.user.id })]); if (!opportunity) return res.status(404).json({ message: 'Opportunity not found' }); const current = new Map((profile?.skills || []).map(skill => [skill.name.toLowerCase(), skill.proficiency])); res.json(opportunity.requiredSkills.map(skill => ({ skill: skill.name, required: skill.proficiency || 70, current: current.get(skill.name.toLowerCase()) || 0, gap: Math.max(0, (skill.proficiency || 70) - (current.get(skill.name.toLowerCase()) || 0)) }))); } catch (e) { next(e); } });
app.get('/api/skills', protect, roleCheck('student'), async (req, res, next) => { try { const Skill = (await import('./models/Skill.js')).default; res.json(await Skill.find().sort('name')); } catch (e) { next(e); } });
app.get('/api/opportunities/:id/candidates', protect, roleCheck('recruiter'), async (req, res, next) => { try { const opportunity = await Opportunity.findOne({ _id: req.params.id, recruiter: req.user.id }); if (!opportunity) return res.status(404).json({ message: 'Opportunity not found' }); const profiles = await StudentProfile.find().populate('user', 'name email preferences'); const applications = await Application.find({ opportunity: opportunity._id }).select('student status'); const statusByStudent = new Map(applications.map(application => [String(application.student), application.status])); res.json(rankCandidates(profiles, opportunity).map(item => ({ ...item.profile.toObject(), matchScore: item.score, applicationStatus: statusByStudent.get(String(item.profile.user?._id)) || 'Not applied' }))); } catch (e) { next(e); } });

app.get('/api/profile', protect, roleCheck('student'), async (req, res, next) => { try { res.json(await StudentProfile.findOne({ user: req.user.id }).populate('user', 'name email preferences').populate('targetRole.opportunity')); } catch (e) { next(e); } });
app.put('/api/profile', protect, roleCheck('student'), async (req, res, next) => { try { const profile = await StudentProfile.findOneAndUpdate({ user: req.user.id }, { $set: req.body }, { new: true, upsert: true }); res.json(profile); } catch (e) { next(e); } });
app.post('/api/profile/extract', protect, roleCheck('student'), async (req, res, next) => { try { const skills = extractSkills(req.body.text); const current = await StudentProfile.findOne({ user: req.user.id }); const merged = [...(current.skills || [])]; for (const skill of skills) { const index = merged.findIndex(item => item.name.toLowerCase() === skill.name); index >= 0 ? merged[index] = { ...merged[index].toObject?.() || merged[index], ...skill } : merged.push(skill); } res.json(await StudentProfile.findOneAndUpdate({ user: req.user.id }, { skills: merged, resumeText: req.body.text, $inc: { xp: skills.length * 20 } }, { new: true })); } catch (e) { next(e); } });
app.post('/api/profile/resume', protect, roleCheck('student'), upload.single('resume'), async (req, res, next) => { try { if (!req.file) return res.status(400).json({ message: 'Attach a PDF, DOCX, or text resume using the resume field.' }); let text = req.file.buffer.toString('utf8'); if (req.file.mimetype === 'application/pdf') { const pdf = (await import('pdf-parse')).default; text = (await pdf(req.file.buffer)).text; } if (req.file.mimetype.includes('wordprocessingml')) { const mammoth = (await import('mammoth')).default; text = (await mammoth.extractRawText({ buffer: req.file.buffer })).value; } const skills = extractSkills(text); const profile = await StudentProfile.findOne({ user: req.user.id }); const merged = [...(profile?.skills || [])]; for (const skill of skills) { const index = merged.findIndex(item => item.name.toLowerCase() === skill.name); if (index >= 0) merged[index] = { ...merged[index].toObject?.() || merged[index], ...skill }; else merged.push(skill); } res.json(await StudentProfile.findOneAndUpdate({ user: req.user.id }, { skills: merged, resumeText: text, $inc: { xp: skills.length * 20 } }, { new: true })); } catch (e) { next(e); } });
app.put('/api/profile/wizard', protect, roleCheck('student'), async (req, res, next) => { try { const allowed = ['targetRole', 'currentStep', 'skills', 'roadmap']; const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key))); const profile = await StudentProfile.findOneAndUpdate({ user: req.user.id }, { $set: update }, { new: true, upsert: true }); res.json(profile); } catch (e) { next(e); } });
app.patch('/api/profile/roadmap/:index', protect, roleCheck('student'), async (req, res, next) => { try { const profile = await StudentProfile.findOne({ user: req.user.id }); const index = Number(req.params.index); if (!profile?.roadmap?.[index]) return res.status(404).json({ message: 'Roadmap item not found' }); profile.roadmap[index].completed = Boolean(req.body.completed); await profile.save(); res.json(profile); } catch (e) { next(e); } });
app.post('/api/profile/skills', protect, roleCheck('student'), async (req, res, next) => { try { const skill = { name: req.body.name.trim().toLowerCase(), proficiency: Number(req.body.proficiency), source: 'manual' }; const profile = await StudentProfile.findOneAndUpdate({ user: req.user.id }, { $pull: { skills: { name: skill.name } } }, { new: true }); profile.skills.push(skill); profile.xp += 25; profile.level = Math.max(1, Math.floor(profile.xp / 250) + 1); await profile.save(); res.status(201).json(profile); } catch (e) { next(e); } });
app.post('/api/assessments', protect, roleCheck('student'), async (req, res, next) => { try { const score = Math.max(0, Math.min(100, Number(req.body.score))); const assessment = await Assessment.create({ student: req.user.id, skill: req.body.skill, score, questions: req.body.questions || [] }); await StudentProfile.findOneAndUpdate({ user: req.user.id, 'skills.name': req.body.skill.toLowerCase() }, { $set: { 'skills.$.proficiency': score, 'skills.$.source': 'assessment' }, $inc: { xp: 50 } }); res.status(201).json(assessment); } catch (e) { next(e); } });
app.get('/api/assessments', protect, roleCheck('student'), async (req, res, next) => { try { res.json(await Assessment.find({ student: req.user.id }).sort('-createdAt')); } catch (e) { next(e); } });
app.post('/api/profile/certificates', protect, roleCheck('student'), async (req, res, next) => { try { const certificate = { title: req.body.title, filename: req.body.filename, verificationHash: generateHash(req.body.filename || req.body.title) }; const profile = await StudentProfile.findOneAndUpdate({ user: req.user.id }, { $push: { certificates: certificate } }, { new: true }); res.status(201).json(profile); } catch (e) { next(e); } });

app.get('/api/applications', protect, async (req, res, next) => { try { const filter = req.user.role === 'student' ? { student: req.user.id } : {}; res.json(await Application.find(filter).populate('student', 'name email').populate('opportunity')); } catch (e) { next(e); } });
app.post('/api/applications', protect, roleCheck('student'), async (req, res, next) => { try { const existing = await Application.findOne({ student: req.user.id, opportunity: req.body.opportunity }); if (existing) return res.status(409).json({ message: 'Already applied' }); const application = await Application.create({ student: req.user.id, opportunity: req.body.opportunity }); const opportunity = await Opportunity.findById(req.body.opportunity); if (opportunity) await notify(opportunity.recruiter, 'New application', `${req.user.name || 'A student'} applied to ${opportunity.title}`, 'application'); res.status(201).json(await application.populate('opportunity')); } catch (e) { next(e); } });
app.patch('/api/applications/:id', protect, async (req, res, next) => { try { const application = await Application.findById(req.params.id).populate('opportunity'); if (!application) return res.status(404).json({ message: 'Application not found' }); const allowed = req.user.role === 'student' && String(application.student) === req.user.id || req.user.role === 'recruiter' && String(application.opportunity.recruiter) === req.user.id; if (!allowed) return res.status(403).json({ message: 'You cannot update this application' }); application.status = req.body.status; await application.save(); await notify(application.student, 'Application updated', `Your application is now ${application.status}`, 'application'); res.json(application); } catch (e) { next(e); } });

app.get('/api/college/students', protect, roleCheck('college'), async (req, res, next) => { try { const students = await User.find({ role: 'student', college: req.user.college }).select('-password'); const profiles = await StudentProfile.find({ user: { $in: students.map(student => student._id) } }).populate('user', 'name email'); res.json(profiles); } catch (e) { next(e); } });
app.patch('/api/college/students/:studentId/certificates/:certificateId/verify', protect, roleCheck('college'), async (req, res, next) => { try { const student = await User.findOne({ _id: req.params.studentId, role: 'student', college: req.user.college }); if (!student) return res.status(404).json({ message: 'Student not found in this college' }); const profile = await StudentProfile.findOneAndUpdate({ user: student._id, 'certificates._id': req.params.certificateId }, { $set: { 'certificates.$.verified': true } }, { new: true }); await notify(student._id, 'Credential verified', 'Your college verified a digital credential.', 'credential'); res.json(profile); } catch (e) { next(e); } });
app.get('/api/analytics', protect, roleCheck('college'), async (req, res, next) => { try { const students = await User.find({ role: 'student', college: req.user.college }).select('_id'); const studentIds = students.map(student => student._id); const [applications, feedback] = await Promise.all([Application.aggregate([{ $match: { student: { $in: studentIds } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]), Feedback.find({ student: { $in: studentIds } }).lean()]); const gaps = {}; feedback.flatMap(item => item.ratings || []).forEach(rating => { gaps[rating.skill] ||= { total: 0, count: 0 }; gaps[rating.skill].total += rating.score; gaps[rating.skill].count++; }); res.json({ students: students.length, funnel: applications, curriculumGaps: Object.entries(gaps).map(([skill, value]) => ({ skill, average: Math.round(value.total / value.count) })) }); } catch (e) { next(e); } });
app.get('/api/notifications', protect, async (req, res, next) => { try { res.json(await Notification.find({ user: req.user.id }).sort('-createdAt').limit(30)); } catch (e) { next(e); } });
app.post('/api/feedback', protect, roleCheck('recruiter'), async (req, res, next) => { try { const opportunity = await Opportunity.findOne({ _id: req.body.opportunity, recruiter: req.user.id }); if (!opportunity) return res.status(403).json({ message: 'Opportunity is not owned by this recruiter' }); const item = await Feedback.create({ ...req.body, recruiter: req.user.id }); const application = await Application.findOneAndUpdate({ student: req.body.student, opportunity: opportunity._id }, { status: 'Placed' }, { new: true }); await notify(req.body.student, 'Industry feedback received', 'Your placement feedback is now available.', 'feedback'); if (application) await notify(req.body.student, 'Congratulations, you are placed', `You were placed at ${opportunity.company}.`, 'placement'); res.status(201).json(item); } catch (e) { next(e); } });
app.post('/api/credentials/hash', protect, roleCheck('student'), async (req, res) => res.json({ verificationCode: generateHash(req.body.filename || req.body.title || 'credential') }));
app.use((error, req, res, next) => {
	const status = error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500;
	res.status(status).json({ message: error.message || 'Server error' });
});

async function start() {
	try {
		await connectDB();
		server.once('error', error => {
			if (error.code === 'EADDRINUSE') {
				console.error(`Port ${PORT} is already in use. Stop the other process (netstat -ano | findstr :${PORT}, then taskkill /PID <pid> /F) and restart.`);
				process.exit(1);
			}
			console.error('HTTP server error:', error);
			process.exit(1);
		});
		server.listen(PORT, () => console.log(`SkillSetu API listening on http://localhost:${PORT}`));
	} catch (error) {
		console.error(`❌ MongoDB connection failed: ${error.message}`);
		process.exit(1);
	}
}

let shuttingDown = false;
async function shutdown(signal) {
	if (shuttingDown) return;
	shuttingDown = true;
	console.log(`${signal} received. Shutting down SkillSetu...`);
	await new Promise(resolve => server.close(resolve));
	await mongoose.connection.close();
	process.exit(0);
}

['SIGINT', 'SIGTERM', 'SIGUSR2'].forEach(signal => process.once(signal, () => shutdown(signal)));

start();
