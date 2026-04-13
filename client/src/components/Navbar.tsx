import { Briefcase, Bell, User, LogOut, Users } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function Navbar() {
  const { scrollY } = useScroll();
  
  // Apple-style transitions based on scroll
  const backgroundColor = useTransform(
    scrollY,
    [0, 50],
    ['rgba(253, 251, 247, 0)', 'rgba(253, 251, 247, 0.8)']
  );
  
  const backdropBlur = useTransform(
    scrollY,
    [0, 50],
    ['blur(0px)', 'blur(20px)']
  );
  
  const borderOpacity = useTransform(
    scrollY,
    [0, 50],
    ['rgba(120, 53, 15, 0)', 'rgba(120, 53, 15, 0.05)']
  );

  const shadowOpacity = useTransform(
    scrollY,
    [0, 50],
    ['0 0 0 rgba(0,0,0,0)', '0 4px 6px -1px rgb(0 0 0 / 0.05)']
  );

  return (
    <motion.nav 
      style={{ 
        backgroundColor, 
        backdropFilter: backdropBlur,
        borderBottomColor: borderOpacity,
        boxShadow: shadowOpacity
      }}
      className="fixed top-0 left-0 right-0 z-50 border-b transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2"
            >
              <div className="p-2 bg-[#F97316] rounded-xl shadow-lg shadow-orange-500/20 group-hover:bg-orange-600 transition-colors">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-stone-900 tracking-tight">
                HireRank
              </span>
            </motion.div>
          </Link>

          {/* Navigation items */}
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="hidden md:flex items-center gap-8"
          >
            {[
              { label: 'Home', path: '/', active: false },
              { label: 'Available Jobs', path: '/', active: true },
              { label: 'For Recruiters', path: '/recruiter', active: false },
            ].map((item) => (
              <Link
                key={item.label}
                to={item.path}
                className={`text-sm font-semibold transition-all relative py-5 ${
                  item.active ? 'text-stone-900' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {item.label}
                {item.active && (
                  <motion.div 
                    layoutId="navTabIndicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#F97316] rounded-full"
                  />
                )}
                {!item.active && (
                  <motion.div 
                    initial={{ scaleX: 0 }}
                    whileHover={{ scaleX: 1 }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-stone-200 origin-left"
                  />
                )}
              </Link>
            ))}
          </motion.div>

          {/* User actions */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-4"
          >
            <button className="p-2 text-stone-400 hover:text-[#F97316] hover:bg-orange-50 rounded-full transition-all">
              <Bell className="w-5 h-5" />
            </button>
            {localStorage.getItem('token') ? (
              <div className="flex items-center gap-4">
                <Link 
                  to="/community"
                  className="hidden sm:flex items-center gap-2 text-sm font-black text-stone-400 hover:text-stone-900 transition-colors uppercase tracking-widest px-2"
                >
                  <Users className="w-4 h-4 text-orange-500" /> Community
                </Link>
                <div className="flex items-center gap-2">
                    <Link 
                      to="/vault"
                      className="hidden sm:flex items-center gap-2 text-sm font-black text-stone-400 hover:text-stone-900 transition-colors uppercase tracking-widest px-2"
                    >
                      Vault
                    </Link>
                    <Link 
                      to="/profile"
                      className="flex items-center gap-2 pl-2 pr-4 py-1.5 bg-white hover:bg-stone-50 rounded-full border border-stone-200 transition-colors shadow-sm"
                    >
                      <div className="p-1.5 bg-stone-100 rounded-full shadow-sm">
                        <User className="w-4 h-4 text-stone-600" />
                      </div>
                      <span className="text-sm font-semibold text-stone-700">Profile</span>
                    </Link>
                  <button 
                    onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('role'); localStorage.removeItem('userId'); window.location.href = '/'; }}
                    className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                    title="Logout"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <a 
                href="/login"
                className="flex items-center gap-2 px-5 py-2 bg-stone-900 hover:bg-black text-white rounded-full font-bold text-sm transition-colors shadow-sm"
              >
                Sign In
              </a>
            )}
          </motion.div>
        </div>
      </div>
    </motion.nav>
  );
}
