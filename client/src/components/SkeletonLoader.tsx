import { motion } from 'framer-motion';

interface SkeletonProps {
  className?: string;
  count?: number;
}

const Shimmer = () => (
  <motion.div
    initial={{ x: '-100%' }}
    animate={{ x: '100%' }}
    transition={{
      repeat: Infinity,
      duration: 1.5,
      ease: 'linear',
    }}
    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent z-10"
  />
);

export const SkeletonCard = ({ className = '' }: { className?: string }) => (
  <div className={`bg-stone-100 rounded-3xl overflow-hidden relative ${className}`}>
    <Shimmer />
    <div className="p-7 space-y-6">
      <div className="flex justify-between items-start">
        <div className="w-14 h-14 rounded-2xl bg-stone-200" />
        <div className="flex gap-2">
          <div className="w-8 h-8 rounded-full bg-stone-200" />
          <div className="w-16 h-7 rounded-full bg-stone-200" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-6 bg-stone-200 rounded-lg w-3/4" />
        <div className="h-4 bg-stone-200 rounded-lg w-1/2" />
      </div>
      <div className="flex gap-4 pt-4">
        <div className="h-4 bg-stone-200 rounded-lg w-20" />
        <div className="h-4 bg-stone-200 rounded-lg w-24" />
      </div>
    </div>
  </div>
);

export const SkeletonList = ({ count = 4, className = 'grid grid-cols-1 md:grid-cols-2 gap-6' }: SkeletonProps) => (
  <div className={className}>
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
  </div>
);

export default SkeletonList;
