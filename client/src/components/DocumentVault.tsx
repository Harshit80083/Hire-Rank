import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FileText,
  Upload,
  Trash2,
  Eye,
  Plus,
  CheckCircle2,
  AlertCircle,
  FileBadge,
  GraduationCap,
  ShieldCheck
} from 'lucide-react';
import PremiumButton from './PremiumButton';
import { SkeletonList } from './SkeletonLoader';
import { API_BASE_URL } from '../constants';

interface UserDocument {
  id: string;
  name: string;
  type: string;
  fileUrl: string;
  uploadedAt: string;
}

const DOCUMENT_TYPES = [
  { label: 'ID Card', icon: ShieldCheck, color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: 'Degree', icon: GraduationCap, color: 'text-purple-600', bg: 'bg-purple-50' },
  { label: 'Certificate', icon: FileBadge, color: 'text-orange-600', bg: 'bg-orange-50' },
  { label: 'Other', icon: FileText, color: 'text-stone-600', bg: 'bg-stone-50' },
];

export default function DocumentVault() {
  const [documents, setDocuments] = useState<UserDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedType, setSelectedType] = useState('ID Card');
  const [error, setError] = useState<string | null>(null);

  const fetchDocuments = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await axios.get(`${API_BASE_URL}/api/profile/documents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDocuments(res.data);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
      setError("Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('document', file);
    formData.append('type', selectedType);
    formData.append('name', file.name);

    const token = localStorage.getItem('token');
    try {
      await axios.post(`${API_BASE_URL}/api/profile/documents`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      fetchDocuments();
    } catch (err) {
      console.error("Upload failed:", err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`${API_BASE_URL}/api/profile/documents/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDocuments(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      console.error("Delete failed:", err);
      setError("Failed to delete document.");
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8 pt-32 pb-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <span className="inline-block py-1.5 px-3 rounded-full bg-orange-100 text-orange-600 font-bold text-[10px] tracking-widest uppercase mb-4 shadow-sm border border-orange-200/50">
            Personal Asset Management
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-stone-900 tracking-tight mb-2">
            Document Vault
          </h1>
          <p className="text-stone-500 font-medium">
            Securely manage your identity proofs, educational degrees, and professional certificates.
          </p>
        </div>

        <div className="flex bg-stone-100 p-1 rounded-2xl border border-stone-200 shadow-inner">
          {DOCUMENT_TYPES.map(type => (
            <button
              key={type.label}
              onClick={() => setSelectedType(type.label)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${selectedType === type.label
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-400 hover:text-stone-600'
                }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm sticky top-28">
            <h3 className="text-lg font-bold text-stone-800 mb-6 flex items-center gap-2">
              <Upload className="w-5 h-5 text-orange-500" />
              Add Document
            </h3>

            <div className="space-y-4">
              <div className="relative group">
                <input
                  type="file"
                  onChange={handleUpload}
                  disabled={uploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`
                  w-full aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-6 transition-all
                  ${uploading ? 'bg-stone-50 border-stone-200' : 'bg-orange-50/30 border-orange-200 group-hover:border-orange-400 group-hover:bg-orange-50'}
                `}>
                  {uploading ? (
                    <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent animate-spin rounded-full mb-4" />
                  ) : (
                    <Plus className="w-12 h-12 text-orange-400 mb-4 group-hover:scale-110 transition-transform" />
                  )}
                  <p className="text-xs font-bold text-stone-600 text-center uppercase tracking-wider leading-relaxed">
                    {uploading ? 'Uploading...' : `Upload your ${selectedType}`}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-2">PDF, JPG, PNG up to 5MB</p>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-xl text-[11px] font-bold flex items-center gap-2 border border-red-100">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="pt-4 border-t border-stone-100">
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4">Storage Priority</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-[11px] font-bold text-stone-600">Encrypted transmission</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <span className="text-[11px] font-bold text-stone-600">Local asset isolation</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Documents Grid */}
        <div className="lg:col-span-3">
          {loading ? (
            <SkeletonList count={6} />
          ) : documents.length === 0 ? (
            <div className="bg-stone-50 rounded-[2.5rem] border-2 border-dashed border-stone-200 p-20 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mb-6">
                <ShieldCheck className="w-10 h-10 text-stone-200" />
              </div>
              <h3 className="text-xl font-black text-stone-900 mb-2">Your Vault is Empty</h3>
              <p className="text-stone-400 text-sm max-w-sm font-medium">
                Start building your professional asset collection. Upload your degrees and identification for easier job applications.
              </p>
            </div>
          ) : (
            <motion.div
              layout
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.1,
                    ease: [0.17, 0.67, 0.35, 1.0]
                  }
                }
              }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <AnimatePresence mode="popLayout">
                {documents.map((doc) => {
                  const typeInfo = DOCUMENT_TYPES.find(t => t.label === doc.type) || DOCUMENT_TYPES[3];
                  const Icon = typeInfo.icon;

                  return (
                    <motion.div
                      key={doc.id}
                      layout
                      variants={{
                        hidden: { opacity: 0, y: 20, scale: 0.95 },
                        visible: {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: { type: 'spring', stiffness: 300, damping: 24 }
                        }
                      }}
                      whileHover={{ y: -5, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm hover:shadow-xl hover:shadow-stone-200 transition-shadow group relative overflow-hidden"
                    >
                      {/* Decorative Background */}
                      <div className={`absolute top-0 right-0 w-24 h-24 ${typeInfo.bg} rounded-bl-full opacity-50 -mr-4 -mt-4 transition-transform group-hover:scale-110`} />

                      <div className="flex items-start justify-between mb-8 relative">
                        <div className={`p-4 ${typeInfo.bg} rounded-2xl shadow-sm`}>
                          <Icon className={`w-8 h-8 ${typeInfo.color}`} />
                        </div>
                        <div className="flex gap-2">
                          <Link to={`${API_BASE_URL}${doc.fileUrl}`} target="_blank">
                            <PremiumButton
                              variant="secondary"
                              className="p-2 bg-stone-50 text-stone-400 hover:text-stone-900 rounded-xl"
                              showParticles={false}
                            >
                              <Eye className="w-4 h-4" />
                            </PremiumButton>
                          </Link>
                          <PremiumButton
                            variant="secondary"
                            className="p-2 bg-red-50 text-red-300 hover:text-red-500 rounded-xl"
                            onClick={() => handleDelete(doc.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </PremiumButton>
                        </div>
                      </div>

                      <div className="relative">
                        <h4 className="font-black text-stone-900 truncate mb-1 pr-10" title={doc.name}>
                          {doc.name}
                        </h4>
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-black uppercase tracking-widest ${typeInfo.color}`}>
                            {doc.type}
                          </span>
                          <span className="w-1 h-1 rounded-full bg-stone-300" />
                          <span className="text-[10px] font-bold text-stone-400">
                            {new Date(doc.uploadedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between">
                        <div className="flex -space-x-2">
                          <div className="w-6 h-6 rounded-full border-2 border-white bg-green-500 flex items-center justify-center">
                            <CheckCircle2 className="w-3 h-3 text-white" />
                          </div>
                        </div>
                        <button className="text-[10px] font-black uppercase tracking-widest text-[#F97316] hover:underline flex items-center gap-1 group/btn">
                          Details
                          <Plus className="w-3 h-3 transition-transform group-hover/btn:rotate-90" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
