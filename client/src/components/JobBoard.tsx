import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Search, MapPin, Briefcase, BookmarkX, Clock, Heart } from 'lucide-react';
import EmptyState from './EmptyState';
import PremiumButton from './PremiumButton';
import SkeletonList from './SkeletonLoader';
import { API_BASE_URL } from '../constants';



function RotatingWord() {
  const words = ['candidates', 'recruiters', 'talent teams'];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="inline-block relative h-[1.2em] align-top min-w-[300px] md:min-w-[500px] text-orange-500" style={{ perspective: '300px' }}>
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={{ opacity: 0, rotateX: -90, y: 20 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          exit={{ opacity: 0, rotateX: 90, y: -20 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface Job {
  id: string;
  title: string;
  company: { companyName: string };
  location: string;
  jobType: string;
  salaryMin?: number;
  salaryMax?: number;
  postedAt: string;
  tenure?: string;
  startDate?: string;
  deadline?: string;
  experienceLevel?: string;
  requiredSkills?: string;
  yearsOfExperience?: string;
  isFavorite?: boolean;
}

// Sub-component to handle per-job animations correctly (fix for hook violation)
function JobCard({ job, onToggleFavorite }: { job: Job, onToggleFavorite: (id: string, status: boolean) => void }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x);
  const mouseYSpring = useSpring(y);
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["5deg", "-5deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-5deg", "5deg"]);

  return (
    <motion.div 
      layout
      variants={{ 
        hidden: { opacity: 0, y: 20, scale: 0.95 }, 
        visible: { 
          opacity: 1, 
          y: 0, 
          scale: 1,
          transition: { type: 'spring', stiffness: 260, damping: 24 }
        } 
      }}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - rect.left) / rect.width - 0.5);
        y.set((e.clientY - rect.top) / rect.height - 0.5);
      }}
      onMouseLeave={() => { x.set(0); y.set(0); }}
      whileHover={{ y: -6, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      className="bg-white p-7 rounded-3xl border border-stone-200/60 shadow-sm hover:shadow-2xl hover:shadow-orange-900/10 transition-shadow cursor-pointer group relative overflow-hidden"
    >
      <div className="flex justify-between items-start mb-6">
        <motion.div 
          whileHover={{ rotate: 5, scale: 1.1 }}
          className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-50 flex items-center justify-center text-orange-600 font-black text-2xl shadow-sm"
        >
          {job.company.companyName.charAt(0)}
        </motion.div>
        <div className="flex items-center gap-2">
          <button 
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(job.id, !!job.isFavorite); }}
            className={`p-2 rounded-full transition-all ${job.isFavorite ? 'bg-red-50 text-red-500' : 'bg-stone-50 text-stone-300 hover:text-red-400'}`}
          >
            <Heart className={`w-4 h-4 ${job.isFavorite ? 'fill-current' : ''}`} />
          </button>
          <span className="text-xs font-bold px-3 py-1.5 bg-stone-100 text-stone-600 rounded-full">{job.jobType}</span>
        </div>
      </div>
      <h3 className="text-xl font-bold text-stone-900 mb-2 leading-tight group-hover:text-orange-600 transition-colors uppercase tracking-tight">
        {job.title}
      </h3>
      <p className="text-sm font-semibold text-stone-500 mb-6">{job.company.companyName}</p>
      
      <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-stone-400 mb-4">
        <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-orange-400" />{job.location}</div>
        <div className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-orange-400" />{new Date(job.postedAt).toLocaleDateString()}</div>
        {job.tenure && <div className="flex items-center gap-1.5 bg-stone-50 px-2 py-1 rounded-lg text-stone-500 uppercase tracking-tighter text-[9px]">Tenure: {job.tenure}</div>}
        {job.deadline && <div className="flex items-center gap-1.5 bg-red-50 px-2 py-1 rounded-lg text-red-500 uppercase tracking-tighter text-[9px]">Deadline: {new Date(job.deadline).toLocaleDateString()}</div>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {job.experienceLevel && (
          <span className="px-3 py-1 bg-orange-50 text-orange-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-orange-100/50">
            {job.experienceLevel}
          </span>
        )}
        {job.yearsOfExperience && (
          <span className="px-3 py-1 bg-stone-100 text-stone-500 rounded-full text-[10px] font-black uppercase tracking-widest">
            {job.yearsOfExperience} Exp
          </span>
        )}
        {job.requiredSkills && job.requiredSkills.split(',').slice(0, 3).map((skill, i) => (
          <span key={i} className="px-3 py-1 bg-stone-50 text-stone-400 rounded-full text-[10px] font-bold">
            {skill.trim()}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

export default function JobBoard() {
  const [activeTab, setActiveTab] = useState<'browse' | 'applications'>('browse');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);

  const jobTypes = ['Full-time', 'Part-time', 'Contract', 'Internship'];

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (activeTab === 'browse') {
      setLoading(true);
      axios.get(`${API_BASE_URL}/api/jobs`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
        .then(res => {
          setJobs(res.data);
          setLoading(false);
        })
        .catch(err => {
          console.error("Failed to fetch jobs:", err);
          setLoading(false);
        });
    }
  }, [activeTab]);

  const toggleFavorite = async (jobId: string, currentStatus: boolean) => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }

    try {
      if (currentStatus) {
        await axios.delete(`${API_BASE_URL}/api/jobs/${jobId}/favorite`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(`${API_BASE_URL}/api/jobs/${jobId}/favorite`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      // Update local state
      setJobs(prev => prev.map(job => 
        job.id === jobId ? { ...job, isFavorite: !currentStatus } : job
      ));
    } catch (err) {
      console.error("Failed to toggle favorite:", err);
    }
  };

  const filteredJobs = jobs.filter(job => {
    const matchesTitle = job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        job.company.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLocation = job.location.toLowerCase().includes(locationSearch.toLowerCase());
    const matchesType = !selectedType || job.jobType === selectedType;
    const matchesFavorite = !showOnlyFavorites || job.isFavorite;
    return matchesTitle && matchesLocation && matchesType && matchesFavorite;
  });

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8 pt-32 pb-24 text-center">
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="mb-16 max-w-3xl mx-auto"
      >
        <motion.span 
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="inline-block py-1.5 px-4 rounded-full bg-orange-100 text-orange-600 font-bold text-[10px] tracking-widest uppercase mb-6 shadow-sm border border-orange-200/50"
        >
          Where Skills Get Hired
        </motion.span>
        <h1 className="text-5xl md:text-[68px] font-extrabold text-stone-900 leading-[1.05] mb-8 tracking-tighter">
          A job hiring website built for <br />
          <RotatingWord />
        </h1>
        <p className="text-stone-500 text-lg leading-relaxed max-w-2xl mx-auto font-medium mb-10">
          HireRank brings job discovery, smart applications, recruiter workflows, and project documentation together in one professional experience.
        </p>

        <div className="flex items-center justify-center gap-4 mb-14">
          <PremiumButton variant="primary" className="px-10 py-4">
            See Features
          </PremiumButton>
          <Link to="/vault">
            <PremiumButton variant="secondary" className="px-10 py-4">
              View Design Docs
            </PremiumButton>
          </Link>
        </div>

        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.2, delayChildren: 0.4 }
            }
          }}
          className="flex items-center justify-center gap-12 pt-10 border-t border-stone-200"
        >
          {[
            { value: '3', label: 'Primary roles' },
            { value: '8', label: 'Core sections' },
            { value: '12', label: 'Week roadmap' }
          ].map((stat, i) => (
            <motion.div 
              key={i}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
              }}
            >
              <h4 className="text-3xl font-black text-stone-900">{stat.value}</h4>
              <p className="text-[10px] text-stone-400 font-black uppercase tracking-wider mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {activeTab === 'browse' && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-8"
          >
            <div className="w-full flex bg-white rounded-2xl shadow-lg shadow-stone-900/5 border border-stone-200/80 p-1.5 relative z-20 mb-6">
              <div className="flex-1 flex items-center px-4 gap-3">
                <Search className="w-5 h-5 text-stone-400" />
                <input 
                  type="text" 
                  placeholder="Job title or keywords" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-stone-900 placeholder-stone-400 font-medium text-sm" 
                />
              </div>
              <div className="flex-1 flex items-center px-4 gap-3 hidden border-l border-stone-100 md:flex">
                <MapPin className="w-5 h-5 text-stone-400" />
                <input 
                  type="text" 
                  placeholder="Location" 
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  className="w-full bg-transparent border-none outline-none text-stone-900 placeholder-stone-400 font-medium text-sm" 
                />
              </div>
              <PremiumButton 
                variant="primary" 
                className="rounded-xl px-8 py-3"
              >
                Find Jobs
              </PremiumButton>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-widest mr-2">Filter By:</span>
              <button 
                onClick={() => setSelectedType(null)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${!selectedType ? 'bg-stone-900 text-white shadow-lg' : 'bg-white border border-stone-200 text-stone-500 hover:bg-stone-50'}`}
              >
                All Types
              </button>
              {jobTypes.map(type => (
                <button 
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${selectedType === type ? 'bg-stone-900 text-white shadow-lg' : 'bg-white border border-stone-200 text-stone-500 hover:bg-stone-50'}`}
                >
                  {type}
                </button>
              ))}
              <button 
                onClick={() => setShowOnlyFavorites(prev => !prev)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${showOnlyFavorites ? 'bg-red-500 text-white shadow-lg' : 'bg-white border border-stone-200 text-stone-500 hover:bg-stone-50'}`}
              >
                <Heart className={`w-3 h-3 ${showOnlyFavorites ? 'fill-current' : ''}`} />
                Favorites
              </button>
              {(searchTerm || locationSearch || selectedType || showOnlyFavorites) && (
                <button 
                  onClick={() => { setSearchTerm(''); setLocationSearch(''); setSelectedType(null); setShowOnlyFavorites(false); }}
                  className="ml-auto text-xs font-bold text-orange-600 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-[#fcfbf9]/90 backdrop-blur-xl rounded-[2rem] min-h-[500px] border border-stone-200/60 shadow-xl overflow-hidden flex flex-col">
        <div className="flex border-b border-stone-200/60 bg-white/50 px-6 pt-6 gap-8">
          <button
            onClick={() => setActiveTab('browse')}
            className={`pb-4 font-bold text-sm transition-colors relative ${activeTab === 'browse' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-700'}`}
          >
            Browse Jobs
            {activeTab === 'browse' && (
              <motion.div layoutId="activeTabIndicator" className="absolute bottom-0 left-0 right-0 h-1 rounded-t-full bg-orange-500" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`pb-4 font-bold text-sm transition-colors relative ${activeTab === 'applications' ? 'text-stone-900' : 'text-stone-400 hover:text-stone-700'}`}
          >
            My Applications
            {activeTab === 'applications' && (
              <motion.div layoutId="activeTabIndicator" className="absolute bottom-0 left-0 right-0 h-1 rounded-t-full bg-orange-500" />
            )}
          </button>
        </div>

        <div className="flex-1 p-8 sm:p-12">
          <AnimatePresence mode="wait">
            {activeTab === 'browse' ? (
              <motion.div key="browse" layout className="flex-1">
                {loading ? (
                  <SkeletonList />
                ) : jobs.length === 0 ? (
                  <EmptyState 
                    icon={Briefcase} 
                    title="No Jobs Posted Yet" 
                    description="We're rolling out features quickly. Configure your timeline tags and prepare to capture your first role." 
                  />
                ) : (
                  <motion.div 
                    layout
                    initial="hidden" 
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.1 }}
                    variants={{ 
                      hidden: { opacity: 0 }, 
                      visible: { 
                        opacity: 1, 
                        transition: { 
                          staggerChildren: 0.08,
                          delayChildren: 0.1,
                          ease: [0.17, 0.67, 0.35, 1.0]
                        } 
                      } 
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6"
                  >
                    <AnimatePresence mode="popLayout">
                      {filteredJobs.length === 0 ? (
                        <motion.div layout key="no-jobs" className="col-span-full">
                          <EmptyState 
                            icon={Search} 
                            title="No Matching Jobs" 
                            description="Try adjusting your search terms or filters to find more relevant roles." 
                          />
                        </motion.div>
                      ) : (
                        filteredJobs.map(job => (
                          <JobCard 
                            key={job.id} 
                            job={job} 
                            onToggleFavorite={toggleFavorite} 
                          />
                        ))
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              <motion.div key="applications" layout className="flex-1">
                <EmptyState 
                  icon={BookmarkX} 
                  title="No Applications Found" 
                  description="Use your candidate profile to track and organize your job applications here." 
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
