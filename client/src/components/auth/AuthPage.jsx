import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';

const roleLabels = { student: 'Student', college: 'College / TPO', recruiter: 'Recruiter' };

function errorMessage(error) {
  if (!error.response) return 'Cannot reach SkillSetu API. Check that the backend is running on port 5000.';
  if (error.response.status === 400) return error.response.data?.message || 'Check the highlighted form fields.';
  if (error.response.status === 409) return 'That email is already registered. Try signing in instead.';
  if (error.response.status >= 500) return 'SkillSetu encountered a server error. Check the API logs and try again.';
  return error.response.data?.message || 'Authentication failed. Please try again.';
}

export default function AuthPage({ mode }) {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === 'signup';

  const validate = () => {
    const next = {};
    if (isSignup && !form.name.trim()) next.name = 'Name is required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email.';
    if (isSignup && form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (!isSignup && !form.password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async event => {
    event.preventDefault();
    setRequestError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (isSignup) await signup(form);
      else await login({ email: form.email, password: form.password });
      navigate('/app', { replace: true });
    } catch (error) {
      console.error('SkillSetu authentication request failed:', error);
      setRequestError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const update = field => event => { setForm(value => ({ ...value, [field]: event.target.value })); setErrors(value => ({ ...value, [field]: '' })); };

  return <div className="auth-page"><Link to="/" className="brand"><span className="brand-mark"><Zap size={18} fill="currentColor" /></span>skill<span>setu</span></Link><motion.form className="auth-card" onSubmit={submit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} noValidate><span className="eyebrow teal-text">{isSignup ? 'Join the signal' : 'Welcome back'}</span><h1>{isSignup ? 'Make your next move count.' : 'Continue your journey.'}</h1><p>{isSignup ? 'One profile connecting you to the right people, roles, and learning.' : 'Your skills, opportunities, and momentum are waiting.'}</p>{requestError && <div className="error-box" role="alert">{requestError}</div>}{isSignup && <label>Full name<input autoComplete="name" value={form.name} onChange={update('name')} placeholder="Your name" aria-invalid={Boolean(errors.name)} />{errors.name && <small className="field-error">{errors.name}</small>}</label>}<label>Email<input autoComplete="email" type="email" value={form.email} onChange={update('email')} placeholder="Work or college email" aria-invalid={Boolean(errors.email)} />{errors.email && <small className="field-error">{errors.email}</small>}</label><label>Password<div className="password-field"><input autoComplete={isSignup ? 'new-password' : 'current-password'} type={showPassword ? 'text' : 'password'} value={form.password} onChange={update('password')} placeholder={isSignup ? 'At least 8 characters' : 'Your password'} aria-invalid={Boolean(errors.password)} /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>{errors.password && <small className="field-error">{errors.password}</small>}</label>{isSignup && <div className="role-select" aria-label="Choose your role">{Object.entries(roleLabels).map(([role, label]) => <button type="button" className={form.role === role ? 'selected' : ''} onClick={() => setForm(value => ({ ...value, role }))} key={role}>{label}</button>)}</div>}<button className="button primary full auth-submit" type="submit" disabled={submitting}>{submitting && <LoaderCircle size={16} className="spin" />}{submitting ? 'Connecting...' : isSignup ? 'Create account' : 'Open workspace'} {!submitting && <ArrowRight size={16} />}</button><div className="auth-switch">{isSignup ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to SkillSetu? <Link to="/signup">Create account</Link></>}</div></motion.form></div>;
}
