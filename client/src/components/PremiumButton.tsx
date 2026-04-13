import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Particle {
  id: number;
  x: number;
  y: number;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface PremiumButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  showParticles?: boolean;
}

const PremiumButton: React.FC<PremiumButtonProps> = ({
  children,
  onClick,
  className = '',
  variant = 'primary',
  type = 'button',
  disabled = false,
  showParticles = true,
}) => {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const size = Math.max(rect.width, rect.height) * 2;

    const newRipple = { id: Date.now(), x, y, size };
    setRipples(prev => [...prev, newRipple]);

    if (showParticles) {
      const newParticles = Array.from({ length: 8 }).map((_, i) => ({
        id: Date.now() + i,
        x,
        y,
      }));
      setParticles(prev => [...prev, ...newParticles]);
      
      // Clear particles after animation
      setTimeout(() => {
        setParticles(prev => prev.filter(p => !newParticles.find(np => np.id === p.id)));
      }, 700);
    }

    // Clear ripple after animation
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== newRipple.id));
    }, 600);

    onClick?.();
  }, [disabled, onClick, showParticles]);

  const variants = {
    primary: 'bg-[#F97316] text-white hover:bg-orange-600 shadow-md shadow-orange-500/20',
    secondary: 'bg-white text-stone-900 border border-stone-200 hover:bg-stone-50 shadow-sm',
    outline: 'bg-transparent border-2 border-orange-500 text-orange-600 hover:bg-orange-50',
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      whileHover={{ scale: 1.05, y: -1 }}
      whileTap={{ scale: 0.95, y: 0 }}
      className={`
        relative overflow-hidden transition-all active:scale-95 text-sm
        flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${className}
      `}
    >
      {/* Ripple Effects */}
      <AnimatePresence>
        {ripples.map(ripple => (
          <motion.span
            key={ripple.id}
            initial={{ scale: 0, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{
              position: 'absolute',
              top: ripple.y - ripple.size / 2,
              left: ripple.x - ripple.size / 2,
              width: ripple.size,
              height: ripple.size,
              borderRadius: '50%',
              backgroundColor: variant === 'primary' ? 'rgba(255, 255, 255, 0.4)' : 'rgba(249, 115, 22, 0.2)',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />
        ))}
      </AnimatePresence>

      {/* Particle Bursts */}
      {particles.map(particle => (
        <motion.span
          key={particle.id}
          initial={{ x: particle.x, y: particle.y, opacity: 1, scale: 1 }}
          animate={{ 
            x: particle.x + (Math.random() - 0.5) * 100, 
            y: particle.y + (Math.random() - 0.5) * 100, 
            opacity: 0,
            scale: 0 
          }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{
            position: 'absolute',
            width: 4,
            height: 4,
            borderRadius: '50%',
            backgroundColor: variant === 'primary' ? '#fff' : '#F97316',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      ))}

      <span className="relative z-10 flex items-center gap-2">
        {children}
      </span>
    </motion.button>
  );
};

export default PremiumButton;
