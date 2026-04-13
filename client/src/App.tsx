import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import JobBoard from './components/JobBoard';
import AuthPage from './components/AuthPage';
import Profile from './components/Profile';
import CommunityChat from './components/CommunityChat';
import DocumentVault from './components/DocumentVault';
import RecruiterPortal from './components/RecruiterPortal';

function App() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fcf7ef] via-[#f7f2ea] to-[#eef4ef] font-sans selection:bg-orange-200 text-stone-900 flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col"
          >
            <Routes location={location}>
              <Route path="/" element={<JobBoard />} />
              <Route path="/login" element={<AuthPage defaultMode="login" />} />
              <Route path="/register" element={<AuthPage defaultMode="register" />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/community" element={<CommunityChat />} />
              <Route path="/vault" element={<DocumentVault />} />
              <Route path="/recruiter" element={<RecruiterPortal />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
