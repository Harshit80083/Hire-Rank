import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { 
  Building2,
  Plus, 
  CheckCircle2, 
  AlertCircle,
  Briefcase,
  MapPin,
  Clock,
  ChevronRight,
  Users
} from 'lucide-react';
import { API_BASE_URL } from '../constants';
import PremiumButton from './PremiumButton';

interface RecruiterJob {
  id: string;
  title: string;
  location: string;
  jobType: string;
  postedAt: string;
  tenure?: string;
  startDate?: string;
  deadline?: string;
  _count?: {
      applications: number;
  };
}

export default function RecruiterPortal() {
  const [activeJobs, setActiveJobs] = useState<RecruiterJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Company Profile State
  const [companyProfile, setCompanyProfile] = useState<any>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [setupData, setSetupData] = useState({
    companyName: '',
    industry: '',
    location: '',
    description: ''
  });

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    jobType: 'full-time',
    salaryMin: '',
    salaryMax: '',
    requirements: '',
    tenure: '',
    startDate: '',
    deadline: '',
    experienceLevel: 'Entry Level',
    requiredSkills: '',
    yearsOfExperience: ''
  });

  const fetchRecruiterData = async () => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    
    if (role !== 'employer') {
        setLoading(false);
        return;
    }

    try {
      // 1. Fetch Profile to check completeness
      const profileRes = await axios.get(`${API_BASE_URL}/api/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const profile = profileRes.data;
      setCompanyProfile(profile);
      
      // If companyName is missing, we need setup
      if (!profile.companyName) {
        setShowSetup(true);
        setSetupData({
          companyName: profile.companyName || '',
          industry: profile.industry || '',
          location: profile.location || '',
          description: profile.description || ''
        });
      }

      // 2. Fetch Jobs
      const jobsRes = await axios.get(`${API_BASE_URL}/api/jobs/my-listings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveJobs(jobsRes.data);
    } catch (err) {
      console.error("Failed to fetch recruiter data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecruiterData();
  }, []);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setError(null);

    const token = localStorage.getItem('token');
    try {
      await axios.put(`${API_BASE_URL}/api/profile`, setupData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowSetup(false);
      fetchRecruiterData();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to save company profile.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPosting(true);
    setError(null);
    setSuccess(null);

    const token = localStorage.getItem('token');
    try {
      await axios.post(`${API_BASE_URL}/api/jobs`, {
        ...formData,
        salaryMin: formData.salaryMin ? Number(formData.salaryMin) : undefined,
        salaryMax: formData.salaryMax ? Number(formData.salaryMax) : undefined,
        deadline: formData.deadline || undefined,
        startDate: formData.startDate || undefined,
        tenure: formData.tenure || undefined,
        experienceLevel: formData.experienceLevel,
        requiredSkills: formData.requiredSkills,
        yearsOfExperience: formData.yearsOfExperience
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccess("Job posted successfully!");
      setFormData({
        title: '',
        description: '',
        location: '',
        jobType: 'full-time',
        salaryMin: '',
        salaryMax: '',
        requirements: '',
        tenure: '',
        startDate: '',
        deadline: '',
        experienceLevel: 'Entry Level',
        requiredSkills: '',
        yearsOfExperience: ''
      });
      fetchRecruiterData();
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to post job. Please ensure your company profile is set up.");
    } finally {
      setIsPosting(false);
    }
  };

  if (showSetup) {
    return (
        <div className="w-full max-w-[800px] mx-auto px-4 md:px-8 pt-32 pb-24">
            <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/80 backdrop-blur-2xl rounded-[3rem] border border-orange-200 p-12 shadow-2xl"
            >
                <div className="flex items-center gap-4 mb-8">
                    <div className="p-4 bg-orange-500 rounded-2xl shadow-lg shadow-orange-500/20">
                        <Building2 className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-stone-900 tracking-tight">Setup Your Company</h1>
                        <p className="text-stone-500 font-medium">Tell us about your organization to start hiring.</p>
                    </div>
                </div>

                <form onSubmit={handleSaveCompany} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                        <label className="text-xs font-black text-stone-400 uppercase tracking-widest mb-2 block ml-1">Company Name</label>
                        <input 
                            required
                            type="text" 
                            className="w-full px-6 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-bold"
                            placeholder="e.g. Acme Corporation"
                            value={setupData.companyName}
                            onChange={e => setSetupData({...setupData, companyName: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-xs font-black text-stone-400 uppercase tracking-widest mb-2 block ml-1">Industry</label>
                        <select 
                            required
                            className="w-full px-6 py-4 bg-stone-50 border border-stone-200 rounded-2xl outline-none font-bold"
                            value={setupData.industry}
                            onChange={e => setSetupData({...setupData, industry: e.target.value})}
                        >
                            <option value="">Select Industry</option>
                            <option value="Tech">Tech</option>
                            <option value="Finance">Finance</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Education">Education</option>
                            <option value="Retail">Retail</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-black text-stone-400 uppercase tracking-widest mb-2 block ml-1">HQ Location</label>
                        <input 
                            required
                            type="text" 
                            className="w-full px-6 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-bold"
                            placeholder="e.g. California, US"
                            value={setupData.location}
                            onChange={e => setSetupData({...setupData, location: e.target.value})}
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="text-xs font-black text-stone-400 uppercase tracking-widest mb-2 block ml-1">Company Description</label>
                        <textarea 
                            required
                            className="w-full px-6 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-medium h-32 resize-none"
                            placeholder="Briefly describe what your company does..."
                            value={setupData.description}
                            onChange={e => setSetupData({...setupData, description: e.target.value})}
                        />
                    </div>

                    {error && (
                        <div className="md:col-span-2 p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100 mb-2">
                             {error}
                        </div>
                    )}

                    <PremiumButton 
                        type="submit"
                        variant="primary" 
                        className="md:col-span-2 py-5 mt-4 text-lg" 
                        disabled={isSavingProfile}
                    >
                        {isSavingProfile ? 'Saving...' : 'Complete Setup & Enter Portal'}
                    </PremiumButton>
                </form>
            </motion.div>
        </div>
    );
  }

  const role = localStorage.getItem('role');
  if (role !== 'employer') {
    return (
        <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8 pt-32 pb-24 text-center">
            <div className="bg-white/70 backdrop-blur-2xl rounded-[3rem] border border-orange-200 p-16 shadow-2xl">
                <Building2 className="w-20 h-20 text-orange-500 mx-auto mb-8" />
                <h1 className="text-4xl font-black text-stone-900 mb-4">Empower Your Campus Hiring</h1>
                <p className="text-stone-500 text-lg max-w-2xl mx-auto mb-12">
                    HireRank is built for recruiters looking to capture the best campus talent. 
                    Please sign in with an <strong>Employer Account</strong> to access the board and post jobs.
                </p>
                <div className="flex justify-center gap-4">
                    <PremiumButton variant="primary" onClick={() => window.location.href = '/login'}>
                        Recruiter Sign In
                    </PremiumButton>
                    <PremiumButton variant="secondary" onClick={() => window.location.href = '/register'}>
                        Create Company Profile
                    </PremiumButton>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 md:px-8 pt-24 pb-24">
      {/* Header & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2">
            <h1 className="text-5xl font-black text-stone-900 tracking-tight mb-2">Recruiter Portal</h1>
            <p className="text-stone-500 font-medium text-lg">Manage your listings and discover the next generation of industry leaders.</p>
        </div>
        <div className="flex gap-4">
            <div className="flex-1 bg-white p-6 rounded-3xl border border-stone-100 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-green-50 rounded-xl"><CheckCircle2 className="w-5 h-5 text-green-600" /></div>
                    <span className="text-xs font-black text-stone-400 uppercase tracking-widest">Active Posts</span>
                </div>
                <p className="text-3xl font-black text-stone-900">{activeJobs.length}</p>
            </div>
            <div className="flex-1 bg-stone-900 p-6 rounded-3xl shadow-xl shadow-stone-900/20">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-white/10 rounded-xl"><Users className="w-5 h-5 text-orange-400" /></div>
                    <span className="text-xs font-black text-white/40 uppercase tracking-widest">Total Applicants</span>
                </div>
                <p className="text-3xl font-black text-white">
                    {activeJobs.reduce((sum, job) => sum + (job._count?.applications || 0), 0)}
                </p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Post Job Form */}
        <div className="lg:col-span-4">
          <div className="bg-white/80 backdrop-blur-xl p-8 rounded-[2.5rem] border border-stone-200/60 shadow-xl sticky top-24">
            <h3 className="text-xl font-black text-stone-900 mb-8 flex items-center gap-3">
                <Plus className="w-6 h-6 text-orange-500" /> Post New Job
            </h3>
            
            <form onSubmit={handlePostJob} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Job Title</label>
                        <input 
                            type="text" 
                            required
                            className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-4 focus:ring-orange-500/10 outline-none transition-all text-sm font-bold"
                            placeholder="e.g. Senior Software Engineer"
                            value={formData.title}
                            onChange={e => setFormData({...formData, title: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Location</label>
                        <input 
                            type="text" 
                            required
                            className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-4 focus:ring-orange-500/10 outline-none transition-all text-sm font-bold"
                            placeholder="e.g. Remote"
                            value={formData.location}
                            onChange={e => setFormData({...formData, location: e.target.value})}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Job Type</label>
                        <select 
                            className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-xs font-bold"
                            value={formData.jobType}
                            onChange={e => setFormData({...formData, jobType: e.target.value})}
                        >
                            <option value="full-time">Full Time</option>
                            <option value="part-time">Part Time</option>
                            <option value="internship">Internship</option>
                            <option value="contract">Contract</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Salary (Monthly)</label>
                        <input 
                            type="number" 
                            className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm font-bold"
                            placeholder="50000"
                            value={formData.salaryMin}
                            onChange={e => setFormData({...formData, salaryMin: e.target.value})}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Experience Level</label>
                        <select 
                            className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-xs font-bold"
                            value={formData.experienceLevel}
                            onChange={e => setFormData({...formData, experienceLevel: e.target.value})}
                        >
                            <option value="Entry Level">Entry Level</option>
                            <option value="Junior">Junior</option>
                            <option value="Mid-level">Mid-level</option>
                            <option value="Senior">Senior</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Job Tenure</label>
                        <input 
                            type="text" 
                            className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm font-bold"
                            placeholder="e.g. 6 Months"
                            value={formData.tenure}
                            onChange={e => setFormData({...formData, tenure: e.target.value})}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Start Date</label>
                        <input 
                            type="text" 
                            className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm font-bold"
                            placeholder="Immediate"
                            value={formData.startDate}
                            onChange={e => setFormData({...formData, startDate: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Deadline</label>
                        <input 
                            type="date" 
                            className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm font-bold"
                            value={formData.deadline}
                            onChange={e => setFormData({...formData, deadline: e.target.value})}
                        />
                    </div>
                </div>

                <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Required Skills</label>
                    <input 
                        type="text" 
                        className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm font-bold"
                        placeholder="React, Node.js, etc."
                        value={formData.requiredSkills}
                        onChange={e => setFormData({...formData, requiredSkills: e.target.value})}
                    />
                </div>

                <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Experience Needed</label>
                    <input 
                        type="text" 
                        className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm font-bold"
                        placeholder="e.g. 2+ Years"
                        value={formData.yearsOfExperience}
                        onChange={e => setFormData({...formData, yearsOfExperience: e.target.value})}
                    />
                </div>

                <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest ml-1 mb-1.5 block">Description</label>
                    <textarea 
                        required
                        className="w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-4 focus:ring-orange-500/10 outline-none transition-all text-sm font-medium h-24 resize-none"
                        placeholder="Tell them about the role..."
                        value={formData.description}
                        onChange={e => setFormData({...formData, description: e.target.value})}
                    />
                </div>

                {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-[11px] font-bold flex items-center gap-2 border border-red-100">
                        <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                    </div>
                )}
                {success && (
                    <div className="p-4 bg-green-50 text-green-600 rounded-2xl text-[11px] font-bold flex items-center gap-2 border border-green-100">
                        <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
                    </div>
                )}

                <PremiumButton 
                    type="submit"
                    variant="primary" 
                    className="w-full py-4 mt-4" 
                    disabled={isPosting}
                >
                    {isPosting ? 'Publishing...' : 'Publish Listing'}
                </PremiumButton>
            </form>
          </div>
        </div>

        {/* Listings View */}
        <div className="lg:col-span-8">
            <div className="bg-[#fcfbf9]/60 backdrop-blur-xl rounded-[3rem] border border-stone-200/50 min-h-full p-10">
                <div className="flex items-center justify-between mb-10">
                    <h3 className="text-2xl font-black text-stone-900">Your Active Listings</h3>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Sort:</span>
                        <select className="bg-transparent border-none text-xs font-bold text-stone-900 focus:ring-0">
                            <option>Newest</option>
                            <option>Most Applicants</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-6">
                        {[1,2,3].map(i => <div key={i} className="h-32 bg-stone-100 animate-pulse rounded-[2rem]" />)}
                    </div>
                ) : activeJobs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 text-center">
                        <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mb-6">
                            <Briefcase className="w-10 h-10 text-stone-200" />
                        </div>
                        <h4 className="text-xl font-bold text-stone-900 mb-2">No active jobs</h4>
                        <p className="text-stone-400 text-sm max-w-xs mx-auto">Start your recruitment journey by posting your first job opening on the left.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6">
                        {activeJobs.map(job => (
                            <motion.div 
                                key={job.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white p-7 rounded-[2.5rem] border border-stone-200/60 shadow-sm hover:shadow-xl hover:shadow-stone-900/5 transition-all group flex items-center justify-between"
                            >
                                <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-500 font-black text-2xl">
                                        {job.title.charAt(0)}
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-bold text-stone-900 mb-1 group-hover:text-orange-500 transition-colors uppercase tracking-tight">{job.title}</h4>
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-400">
                                                <MapPin className="w-3.5 h-3.5" /> {job.location}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-stone-400">
                                                <Clock className="w-3.5 h-3.5" /> {new Date(job.postedAt).toLocaleDateString()}
                                            </div>
                                            {job.tenure && (
                                                <div className="text-[10px] font-black bg-stone-100 text-stone-500 px-2 py-0.5 rounded-md uppercase tracking-tighter">
                                                     {job.tenure}
                                                </div>
                                            )}
                                            {job.deadline && (
                                                <div className="text-[10px] font-black bg-red-50 text-red-500 px-2 py-0.5 rounded-md uppercase tracking-tighter">
                                                     Ends: {new Date(job.deadline).toLocaleDateString()}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-12">
                                    <div className="text-center">
                                        <p className="text-2xl font-black text-stone-900Leading-none">
                                            {job._count?.applications || 0}
                                        </p>
                                        <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mt-1">Applicants</p>
                                    </div>
                                    <button className="p-4 bg-stone-50 rounded-2xl text-stone-400 group-hover:bg-orange-500 group-hover:text-white transition-all shadow-sm">
                                        <ChevronRight className="w-6 h-6" />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
}
