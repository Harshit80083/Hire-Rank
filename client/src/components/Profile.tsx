import { useState, useEffect, SyntheticEvent } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { User, Sparkles, Briefcase, GraduationCap, Code, Camera, ExternalLink, Phone, Calendar, Home, Building2 } from 'lucide-react';
import { API_BASE_URL } from '../constants';

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [fullName, setFullName] = useState('');
  const [location, setLocation] = useState('');
  const [skills, setSkills] = useState('');
  const [workHistory, setWorkHistory] = useState('');
  const [ugDegree, setUgDegree] = useState('');
  const [ugCollege, setUgCollege] = useState('');
  const [pgDegree, setPgDegree] = useState('');
  const [pgCollege, setPgCollege] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [linkedIn, setLinkedIn] = useState('');
  const [github, setGithub] = useState('');
  const [hireRankRank, setHireRankRank] = useState('');
  const [gfgRank, setGfgRank] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  
  // Employer Specific States
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [description, setDescription] = useState('');
  const [role, setRole] = useState(localStorage.getItem('role') || 'job_seeker');
  
  const [generatedResume, setGeneratedResume] = useState<string | null>(null);
  const [resumeScore, setResumeScore] = useState<number | null>(null);
  const [marketFeedback, setMarketFeedback] = useState<string[]>([]);
  const [educationGaps, setEducationGaps] = useState<string[]>([]);
  const [courseLinks, setCourseLinks] = useState<{title: string, url: string}[]>([]);
  const [similarProfiles, setSimilarProfiles] = useState<{name: string, role: string, skills: string[], matchScore: number}[]>([]);
  const [skillScores, setSkillScores] = useState<{dsa: number, backend: number, systemDesign: number} | null>(null);

  const countryCodes = [
    { code: '+91', flag: '🇮🇳', name: 'India' },
    { code: '+1', flag: '🇺🇸', name: 'United States' },
    { code: '+44', flag: '🇬🇧', name: 'United Kingdom' },
    { code: '+971', flag: '🇦🇪', name: 'United Arab Emirates' },
    { code: '+61', flag: '🇦🇺', name: 'Australia' },
    { code: '+1', flag: '🇨🇦', name: 'Canada' },
    { code: '+81', flag: '🇯🇵', name: 'Japan' },
    { code: '+49', flag: '🇩🇪', name: 'Germany' },
    { code: '+33', flag: '🇫🇷', name: 'France' },
    { code: '+65', flag: '🇸🇬', name: 'Singapore' },
    { code: '+82', flag: '🇰🇷', name: 'South Korea' },
    { code: '+86', flag: '🇨🇳', name: 'China' },
    { code: '+7', flag: '🇷🇺', name: 'Russia' },
    { code: '+55', flag: '🇧🇷', name: 'Brazil' },
    { code: '+27', flag: '🇿🇦', name: 'South Africa' },
  ];
  
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }

    axios.get(`${API_BASE_URL}/api/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      const data = res.data;
      setFullName(data.fullName || '');
      setLocation(data.location || '');
      setSkills(Array.isArray(data.skills) ? data.skills.join(', ') : '');
      setWorkHistory(Array.isArray(data.workHistory) ? data.workHistory.join('\n\n') : '');
      const edu = data.education || [];
      if (Array.isArray(edu)) {
        const ug = edu.find((e: any) => e.type === 'UG');
        const pg = edu.find((e: any) => e.type === 'PG');
        if (ug) {
          setUgDegree(ug.degree || '');
          setUgCollege(ug.college || '');
        } else if (typeof edu[0] === 'string') {
          setUgDegree(edu[0]);
        }
        if (pg) {
          setPgDegree(pg.degree || '');
          setPgCollege(pg.college || '');
        }
      }
      setPhotoUrl(data.photoUrl || null);
      
      // Parse phone number into country code and number
      const phoneStr = data.phoneNumber || '';
      if (phoneStr.startsWith('+')) {
        const match = countryCodes.find(c => phoneStr.startsWith(c.code));
        if (match) {
          setCountryCode(match.code);
          setPhoneNumber(phoneStr.replace(match.code, '').trim());
        } else {
          setPhoneNumber(phoneStr);
        }
      } else {
        setPhoneNumber(phoneStr);
      }

      setGender(data.gender || '');
      if (data.dateOfBirth) {
        setDateOfBirth(new Date(data.dateOfBirth).toISOString().split('T')[0]);
      }
      setAddress(data.address || '');
      setLinkedIn(data.linkedIn || '');
      setGithub(data.github || '');
      setHireRankRank(data.hireRankRank || '');
      setGfgRank(data.gfgRank || '');
      
      // Load Employer Data
      if (role === 'employer') {
          setCompanyName(data.companyName || '');
          setIndustry(data.industry || '');
          setLocation(data.location || ''); // mapped to headquarters/location
          setDescription(data.description || '');
          setPhotoUrl(data.logoUrl || null);
      }

      setLoading(false);
    })
    .catch(() => {
      setError('Failed to load profile.');
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: SyntheticEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      if (role === 'employer') {
          await axios.put(`${API_BASE_URL}/api/profile`, {
            companyName,
            location,
            industry,
            description,
            photoUrl
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
      } else {
        await axios.put(`${API_BASE_URL}/api/profile`, {
            fullName,
            location,
            skills: skills.split(',').map(s => s.trim()),
            workHistory: [workHistory],
            education: [
            { type: 'UG', degree: ugDegree, college: ugCollege },
            { type: 'PG', degree: pgDegree, college: pgCollege }
            ],
            phoneNumber: `${countryCode} ${phoneNumber.trim()}`,
            gender,
            dateOfBirth: dateOfBirth || undefined,
            address,
            linkedIn,
            github,
            hireRankRank,
            gfgRank
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });
      }
      alert("Profile Saved!");
    } catch (err: any) {
      const errorData = err.response?.data;
      if (errorData?.fields) {
          setError(`Validation failed for: ${errorData.fields.join(', ')}`);
      } else {
          setError(errorData?.error || 'Failed to save profile.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    setError(null);

    const formData = new FormData();
    formData.append('photo', file);

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_BASE_URL}/api/profile/photo`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setPhotoUrl(res.data.photoUrl);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const generateResume = async () => {
    setAiLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_BASE_URL}/api/profile/generate-resume`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGeneratedResume(res.data.markdown);
      setResumeScore(res.data.score);
      setMarketFeedback(res.data.feedback || []);
      setEducationGaps(res.data.educationGaps || []);
      setCourseLinks(res.data.courseLinks || []);
      setSimilarProfiles(res.data.similarProfiles || []);
      setSkillScores(res.data.skillScores || null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to generate resume (Ensure your GEMINI_API_KEY is configured).');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return <div className="pt-32 text-center text-stone-500 font-bold uppercase tracking-widest">Loading Profile Context...</div>;

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8 pt-32 pb-24 flex flex-col md:flex-row gap-8">
      {/* Profile Form */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 bg-white/70 backdrop-blur-xl rounded-[2rem] border border-stone-200/50 shadow-xl p-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl font-black text-stone-900 mb-2">
                {role === 'employer' ? 'Company Branding' : 'My Qualifications'}
            </h2>
            <p className="text-stone-500 font-medium">
                {role === 'employer' ? 'Manage how students see your corporate presence.' : 'Update your details to help AI generate a perfect resume.'}
            </p>
          </div>
          
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-xl bg-stone-100 flex items-center justify-center relative">
              {photoUrl ? (
                <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                role === 'employer' ? <Building2 className="w-10 h-10 text-stone-300" /> : <User className="w-10 h-10 text-stone-300" />
              )}
              {uploadingPhoto && (
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center backdrop-blur-sm">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                </div>
              )}
            </div>
            <label className="absolute bottom-0 right-0 p-2 bg-orange-500 hover:bg-orange-600 text-white rounded-full shadow-lg cursor-pointer transition-transform hover:scale-110 active:scale-95">
              <Camera className="w-4 h-4" />
              <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={uploadingPhoto} />
            </label>
          </div>
        </div>

        {error && <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-bold">{error}</div>}

        <form onSubmit={handleSave} className="space-y-6">
          {role === 'employer' ? (
              <div className="space-y-6">
                  <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-6">
                    <h3 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2 px-1">
                      <Briefcase className="w-4 h-4 text-orange-500"/> Core Business Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Company Name</label>
                        <input value={companyName} onChange={e => setCompanyName(e.target.value)} type="text" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" placeholder="Acme Inc." />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">HQ Location / Address</label>
                        <input value={location} onChange={e => setLocation(e.target.value)} type="text" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" placeholder="New York, NY" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Industry Sector</label>
                        <select 
                            value={industry}
                            onChange={(e) => setIndustry(e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none"
                        >
                            <option value="">Select Sector</option>
                            <option value="Tech">Tech</option>
                            <option value="Finance">Finance</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Education">Education</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-6">
                    <h3 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2 px-1">
                      <Home className="w-4 h-4 text-orange-500"/> About the Company
                    </h3>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} rows={6} placeholder="Tell candidates about your company culture and mission..." className="w-full px-4 py-4 bg-white border border-stone-200 rounded-[2rem] text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" />
                  </div>
              </div>
          ) : (
            <>
              {/* Section 1: Personal Details */}
              <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-6">
                <h3 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2 px-1">
                  <User className="w-4 h-4 text-orange-500"/> Personal Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Full Name</label>
                    <input value={fullName} onChange={e => setFullName(e.target.value)} type="text" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Location</label>
                    <input value={location} onChange={e => setLocation(e.target.value)} type="text" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Gender</label>
                    <select value={gender} onChange={e => setGender(e.target.value)} className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none appearance-none">
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Date of Birth</label>
                    <div className="relative">
                      <input value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} type="date" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" />
                      <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300 pointer-events-none" />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Current Address</label>
                  <div className="relative">
                    <input value={address} onChange={e => setAddress(e.target.value)} type="text" placeholder="House No, Street, City, ZIP" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" />
                    <Home className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Section 2: Contact & Social */}
              <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-6">
                <h3 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2 px-1">
                  <Phone className="w-4 h-4 text-orange-500"/> Contact & Social Links
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Phone Number</label>
                    <div className="flex gap-2">
                      <div className="relative w-32 flex-shrink-0">
                        <select 
                          value={countryCode} 
                          onChange={e => setCountryCode(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none appearance-none"
                        >
                          {countryCodes.map(c => (
                            <option key={`${c.code}-${c.name}`} value={c.code}>
                              {c.flag} {c.name} ({c.code})
                            </option>
                          ))}
                        </select>
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                          <span className="text-lg">{countryCodes.find(c => c.code === countryCode)?.flag}</span>
                        </div>
                      </div>
                      <div className="relative flex-1">
                        <input 
                          value={phoneNumber} 
                          onChange={e => setPhoneNumber(e.target.value)} 
                          type="tel" 
                          placeholder="12345 67890" 
                          className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" 
                        />
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">LinkedIn Profile</label>
                    <div className="relative">
                      <input value={linkedIn} onChange={e => setLinkedIn(e.target.value)} type="url" placeholder="https://linkedin.com/in/username" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" />
                      <ExternalLink className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300 pointer-events-none" />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">GitHub / Portfolio</label>
                    <div className="relative">
                      <input value={github} onChange={e => setGithub(e.target.value)} type="url" placeholder="https://github.com/username" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" />
                      <Code className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Competitive Programming & Rankings */}
              <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-6">
                <h3 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2 px-1">
                  <Sparkles className="w-4 h-4 text-orange-500"/> Competitive Programming & Rankings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">HireRank Rank / Score</label>
                    <div className="relative">
                      <input value={hireRankRank} onChange={e => setHireRankRank(e.target.value)} type="text" placeholder="e.g. 1250, Top 5%" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" />
                      <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-400/50 pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">GeeksForGeeks (GFG) Rank</label>
                    <div className="relative">
                      <input value={gfgRank} onChange={e => setGfgRank(e.target.value)} type="text" placeholder="e.g. Global Rank 450" className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" />
                      <Code className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500/50 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Professional Info (Existing) */}
              <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-6">
                <h3 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2 px-1">
                  <Briefcase className="w-4 h-4 text-orange-500"/> Professional Skills & Experience
                </h3>
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Skills (comma separated)</label>
                  <div className="relative">
                    <input value={skills} onChange={e => setSkills(e.target.value)} type="text" placeholder="React, Node, Python..." className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none pl-11" />
                    <Code className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-300 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-wider mb-1.5 block pl-1">Work History / About Me</label>
                  <textarea value={workHistory} onChange={e => setWorkHistory(e.target.value)} rows={4} placeholder="Describe your experience and key achievements..." className="w-full px-4 py-4 bg-white border border-stone-200 rounded-[2rem] text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-4">
                  <label className="flex items-center gap-2 text-sm font-black text-stone-900 uppercase tracking-widest pl-1">
                    <GraduationCap className="w-4 h-4 text-orange-500"/> Undergraduate (UG)
                  </label>
                  <div className="space-y-3">
                    <input 
                      value={ugDegree} 
                      onChange={e => setUgDegree(e.target.value)} 
                      type="text" 
                      placeholder="Degree / Course (e.g. B.Tech CSE)" 
                      className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none transition-all placeholder:text-stone-400" 
                    />
                    <input 
                      value={ugCollege} 
                      onChange={e => setUgCollege(e.target.value)} 
                      type="text" 
                      placeholder="College / University Name" 
                      className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none transition-all placeholder:text-stone-400" 
                    />
                  </div>
                </div>

                <div className="p-6 bg-stone-50/50 border border-stone-200 rounded-[2rem] space-y-4">
                  <label className="flex items-center gap-2 text-sm font-black text-stone-900 uppercase tracking-widest pl-1">
                    <GraduationCap className="w-4 h-4 text-orange-500"/> Postgraduate (PG)
                  </label>
                  <div className="space-y-3">
                    <input 
                      value={pgDegree} 
                      onChange={e => setPgDegree(e.target.value)} 
                      type="text" 
                      placeholder="Degree / Course (e.g. M.Tech AI)" 
                      className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none transition-all placeholder:text-stone-400" 
                    />
                    <input 
                      value={pgCollege} 
                      onChange={e => setPgCollege(e.target.value)} 
                      type="text" 
                      placeholder="College / University Name" 
                      className="w-full px-4 py-3 bg-white border border-stone-200 rounded-2xl text-stone-900 font-medium focus:ring-2 focus:ring-orange-500/50 outline-none transition-all placeholder:text-stone-400" 
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="flex gap-4 pt-4">
            <button type="submit" disabled={saving} className="flex-1 bg-stone-900 hover:bg-black text-white px-6 py-3.5 rounded-2xl font-bold transition-all disabled:opacity-70 shadow-lg shadow-stone-900/10">
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
            {role === 'job_seeker' && (
                <button type="button" onClick={generateResume} disabled={aiLoading} className="flex-2 flex items-center justify-center gap-2 bg-[#F97316] hover:bg-orange-600 text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all disabled:opacity-70">
                {aiLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Sparkles className="w-5 h-5" /> Generate AI Resume</>}
                </button>
            )}
          </div>
        </form>
      </motion.div>

      {/* AI Resume Display */}
      {generatedResume && (
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 bg-white rounded-[2rem] border border-stone-200/50 shadow-xl overflow-hidden flex flex-col"
        >
          <div className="bg-gradient-to-r from-stone-800 to-stone-900 px-6 py-5 flex items-center justify-between border-b border-white/5">
            <h3 className="text-white font-bold text-xl flex items-center gap-2.5">
              <div className="p-1.5 bg-orange-500 rounded-lg">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              AI Resume Analyst
            </h3>
            {resumeScore !== null && (
              <div className="flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full border border-white/30 backdrop-blur-md">
                <span className="text-white text-xs font-black uppercase tracking-wider">Score</span>
                <span className="text-white text-lg font-black">{resumeScore.toFixed(1)}</span>
              </div>
            )}
            <button onClick={() => setGeneratedResume(null)} className="text-white/80 hover:text-white font-bold text-sm">Close</button>
          </div>
          
          {/* Market Insight Section */}
          {marketFeedback.length > 0 && (
            <div className="p-6 bg-orange-50/50 border-b border-orange-100">
              <h4 className="text-xs font-black text-orange-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                Market Insights / Opportunities
              </h4>
              <div className="space-y-3">
                {marketFeedback.map((item, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * idx }}
                    key={idx} 
                    className="flex gap-3 items-start"
                  >
                    <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                    <p className="text-sm font-semibold text-stone-700 leading-relaxed">{item}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Education Gaps & Courses Section */}
          {educationGaps.length > 0 && (
            <div className="p-6 bg-indigo-50/50 border-b border-indigo-100">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> Recommended Education & Upskilling
                </h4>
                <span className="text-[10px] font-bold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full uppercase tracking-tight">AI Generated</span>
              </div>
              
              <div className="space-y-4">
                {educationGaps.map((item, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * idx }}
                    key={idx} 
                    className="flex flex-col gap-2"
                  >
                    <div className="flex gap-3 items-start">
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                      <p className="text-sm font-semibold text-stone-700 leading-relaxed">{item}</p>
                    </div>
                    
                    {courseLinks[idx] && (
                      <div className="ml-[1.125rem] pl-4 border-l-2 border-indigo-100 mt-1">
                        <a 
                          href={courseLinks[idx].url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors bg-white px-3 py-1.5 rounded-xl border border-indigo-100 shadow-sm hover:shadow-md"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Free Course: {courseLinks[idx].title}
                        </a>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Skill Dashboard Section */}
          <div className="p-8 bg-stone-50 border-b border-stone-200">
            <h4 className="text-xs font-black text-stone-600 uppercase tracking-widest mb-6 flex items-center gap-2">
              <div className="p-1 px-2 bg-orange-100 rounded-lg">
                <Sparkles className="w-4 h-4 text-orange-500" />
              </div> 
               Skill Dashboard / Proficiency
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { label: 'DSA', score: skillScores?.dsa || 0, color: 'from-orange-400 to-orange-600', icon: '⚡' },
                { label: 'Backend', score: skillScores?.backend || 0, color: 'from-indigo-400 to-indigo-600', icon: '⚙️' },
                { label: 'System Design', score: skillScores?.systemDesign || 0, color: 'from-stone-600 to-stone-800', icon: '🏗️' }
              ].map((skill, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-black text-stone-900 uppercase tracking-wider flex items-center gap-2">
                      <span className="text-base">{skill.icon}</span> {skill.label}
                    </span>
                    <span className="text-sm font-black text-stone-900">{skill.score}%</span>
                  </div>
                  <div className="h-3 w-full bg-stone-200 rounded-full overflow-hidden shadow-inner">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${skill.score}%` }}
                      transition={{ duration: 1.5, delay: 0.2 * idx, ease: "easeOut" }}
                      className={`h-full bg-gradient-to-r ${skill.color} rounded-full shadow-lg`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Similar Profiles Section */}
          {similarProfiles.length > 0 && (
            <div className="p-8 bg-stone-50 border-b border-stone-200">
              <h4 className="text-xs font-black text-stone-600 uppercase tracking-widest mb-6 flex items-center gap-2">
                 Market Peers & Comparison
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {similarProfiles.map((peer, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * idx }}
                    key={idx} 
                    className="bg-white p-5 rounded-[1.5rem] border border-stone-200 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-black text-stone-900 truncate pr-2">{peer.name}</span>
                        <div className="px-1.5 py-0.5 bg-orange-100 text-orange-600 text-[9px] font-black rounded uppercase">
                          {peer.matchScore}% Match
                        </div>
                      </div>
                      <p className="text-[10px] font-bold text-stone-500 mb-3 leading-tight">{peer.role}</p>
                    </div>
                    <button className="w-full py-2 bg-stone-900 hover:bg-black text-white text-[9px] font-black rounded-xl transition-colors uppercase tracking-wider">
                      View Insight
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          <div className="p-8 overflow-y-auto max-h-[800px] prose prose-orange prose-stone max-w-none custom-scrollbar">
            <ReactMarkdown>{generatedResume}</ReactMarkdown>
          </div>
        </motion.div>
      )}
    </div>
  );
}
