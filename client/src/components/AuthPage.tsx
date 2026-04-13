import { useState, SyntheticEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Briefcase, ArrowRight, Mail, Key } from 'lucide-react';
import PremiumButton from './PremiumButton';
import { API_BASE_URL } from '../constants';

interface AuthPageProps {
  defaultMode: 'login' | 'register';
}

export default function AuthPage({ defaultMode }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'job_seeker' | 'employer'>('job_seeker');
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [industry, setIndustry] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await axios.post(`${API_BASE_URL}/api/auth/login`, { email, password });
        localStorage.setItem('token', res.data.accessToken);
        localStorage.setItem('role', res.data.role);
        localStorage.setItem('userId', res.data.userId);
        navigate('/');
      } else if (mode === 'register') {
        const res = await axios.post(`${API_BASE_URL}/api/auth/register`, { 
            email, 
            password, 
            role,
            ...(role === 'employer' ? { 
                companyName, 
                companyAddress, 
                industry 
            } : {})
        });
        if (res.status === 201) {
          setMode('login');
          setError('Registration successful! Please sign in.'); 
        }
      }
    } catch (err: any) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 pt-24 relative overflow-hidden">
      {/* Background shapes */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-orange-100/40 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[500px] h-[500px] bg-amber-50/60 rounded-full blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white/70 backdrop-blur-xl border border-stone-200/50 shadow-2xl shadow-stone-200/50 p-8 sm:p-10 rounded-[2rem] relative z-10"
      >
        <div className="flex justify-center mb-8">
          <Link to="/" className="p-3 bg-[#F97316] rounded-2xl shadow-lg shadow-orange-500/20 hover:scale-105 transition-transform">
            <Briefcase className="w-8 h-8 text-white" />
          </Link>
        </div>

        <h2 className="text-3xl font-black text-center text-stone-900 mb-2 tracking-tight">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h2>
        <p className="text-center text-stone-500 font-medium mb-8">
          {mode === 'login' 
            ? 'Enter your credentials to access your account.' 
            : 'Join HireRank today and elevate your career.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className={`p-4 text-sm font-semibold rounded-2xl text-center ${error.includes('successful') ? 'bg-green-100 text-green-700' : 'bg-red-50 text-red-600'}`}>
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-stone-700 mb-2 pl-1">
                {(mode === 'register' && role === 'employer') ? 'Owner Email ID' : 'Email Address'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-stone-400" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-11 pr-4 py-3.5 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-shadow transition-colors"
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-stone-700 mb-2 pl-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Key className="h-5 w-5 text-stone-400" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-11 pr-4 py-3.5 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-shadow transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          <AnimatePresence>
            {mode === 'register' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <label className="block text-sm font-bold text-stone-700 mb-2 pl-1 mt-1">I am a...</label>
                <div className="flex bg-stone-100 p-1.5 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setRole('job_seeker')}
                    className={`flex-1 py-2 font-bold text-sm rounded-xl transition-all ${role === 'job_seeker' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
                  >
                    Job Seeker
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('employer')}
                    className={`flex-1 py-2 font-bold text-sm rounded-xl transition-all ${role === 'employer' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
                  >
                    Employer
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {mode === 'register' && role === 'employer' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <label className="block text-sm font-bold text-stone-700 mb-2 pl-1 mt-3">Company Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Briefcase className="h-5 w-5 text-stone-400" />
                  </div>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="block w-full pl-11 pr-4 py-3.5 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-shadow transition-colors"
                    placeholder="e.g. Acme Corp"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                        <label className="block text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5 ml-1">Industry</label>
                        <select 
                            value={industry}
                            onChange={(e) => setIndustry(e.target.value)}
                            className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl text-[11px] font-bold focus:ring-2 focus:ring-orange-500/20 outline-none"
                        >
                            <option value="">Select Sector</option>
                            <option value="Tech">Tech</option>
                            <option value="Finance">Finance</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Education">Education</option>
                            <option value="Retail">Retail</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5 ml-1">Company Address</label>
                        <input
                            type="text"
                            required
                            value={companyAddress}
                            onChange={(e) => setCompanyAddress(e.target.value)}
                            className="block w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl text-[11px] font-bold placeholder-stone-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
                            placeholder="City/Region"
                        />
                    </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <PremiumButton
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-3.5 rounded-2xl"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                {mode === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </PremiumButton>
        </form>

        <div className="mt-8 text-center flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            className="text-stone-500 font-bold text-sm hover:text-orange-600 transition-colors"
          >
            {mode === 'login' 
              ? "Don't have an account? Sign up" 
              : "Already have an account? Sign in"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
