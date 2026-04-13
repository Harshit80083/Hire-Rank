import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export default function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="flex flex-col items-center justify-center py-20 px-6 mt-8 rounded-[2rem] bg-white border border-stone-200/50 shadow-xl shadow-stone-200/40 relative overflow-hidden"
    >
      {/* Decorative blurred gradients matching the reference image */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-80px] left-[-80px] w-[300px] h-[300px] bg-orange-100/50 rounded-full blur-[70px]" />
        <div className="absolute bottom-[-80px] right-[-80px] w-[350px] h-[350px] bg-amber-50/70 rounded-full blur-[90px]" />
      </div>

      <motion.div 
        initial={{ y: 20 }}
        animate={{ y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
        className="relative z-10 w-28 h-28 flex items-center justify-center rounded-[2rem] bg-gradient-to-tr from-[#F97316] to-[#f59e0b] shadow-2xl shadow-orange-500/20 mb-8"
      >
        <div className="absolute inset-x-0 top-0 h-1/2 bg-white/10 backdrop-blur-md rounded-t-[2rem]"></div>
        <Icon className="w-12 h-12 text-white drop-shadow-md z-20" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center space-y-4 relative z-10 max-w-sm"
      >
        <h3 className="text-3xl font-black text-stone-900 tracking-tight">{title}</h3>
        <p className="text-stone-500 font-medium leading-relaxed">
          {description}
        </p>
      </motion.div>
      
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-10 relative z-10 bg-stone-900 text-white px-8 py-3.5 rounded-full font-bold text-sm hover:bg-black transition-colors shadow-lg shadow-stone-900/10 flex items-center gap-2"
      >
        Update Preferences
      </motion.button>
    </motion.div>
  );
}
