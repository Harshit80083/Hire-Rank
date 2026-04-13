import { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Sparkles, ShieldCheck, Zap, Star } from 'lucide-react';

export default function Hero3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Track scroll progress
  const { scrollYProgress } = useScroll({
    offset: ["start end", "end start"]
  });

  // Smooth movement
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Map scroll progress to 3D transforms (mapped specifically for side view)
  const rotateX = useTransform(smoothProgress, [0, 1], [15, -15]);
  const rotateY = useTransform(smoothProgress, [0, 1], [-20, 20]);
  const scale = useTransform(smoothProgress, [0, 0.5, 1], [0.9, 1.05, 0.9]);

  return (
    <div ref={containerRef} className="relative w-full h-[400px] md:h-[600px] flex items-center justify-center p-4">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-orange-200/20 rounded-full blur-[80px] pointer-events-none" />
      
      <motion.div 
        style={{ perspective: 1500, rotateX, rotateY, scale, transformStyle: "preserve-3d" }}
        className="relative w-full max-w-[500px] aspect-[16/10]"
      >
        {/* The 3D "HireCard" */}
        <div className="absolute inset-0 bg-white/40 backdrop-blur-3xl rounded-[2.5rem] border border-white/60 shadow-2xl flex flex-col p-8 overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-orange-400/20 to-orange-600/20 rounded-bl-full blur-2xl -mr-12 -mt-12" />

            <div className="relative z-10 flex flex-col h-full justify-between">
                <div className="flex justify-between items-start">
                    <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-900 text-white text-[8px] font-black uppercase tracking-widest rounded-full">
                            <Sparkles className="w-2.5 h-2.5 text-orange-400" /> Premium
                        </div>
                        <h2 className="text-3xl font-black text-stone-900 tracking-tight leading-none">
                            Priority <br /> Selection
                        </h2>
                    </div>
                    <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                        <ShieldCheck className="w-6 h-6 text-white" />
                    </div>
                </div>

                <div className="flex items-end justify-between">
                    <div className="space-y-0.5">
                        <p className="text-[8px] font-black text-stone-400 uppercase tracking-widest">Protocol Delta</p>
                        <p className="text-sm font-bold text-stone-800">VX-449-P</p>
                    </div>
                    <div className="flex gap-2">
                        {[Zap, Star].map((Icon, i) => (
                            <div key={i} className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-300 border border-stone-200/30">
                                <Icon className="w-4 h-4" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Glass Polish */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/20 via-transparent to-white/10 pointer-events-none" />
        </div>

        {/* Floating Shadow */}
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-[80%] h-8 bg-stone-900/5 rounded-full blur-xl" />
      </motion.div>
    </div>
  );
}
