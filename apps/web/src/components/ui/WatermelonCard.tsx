import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { cn } from '../../lib/utils';

interface WatermelonCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'amber' | 'champagne' | 'crimson' | 'violet' | 'cyan' | 'pink' | 'emerald' | 'purple' | 'none';
  enableTilt?: boolean;
  tiltIntensity?: number;
}

export const WatermelonCard: React.FC<WatermelonCardProps> = ({
  children,
  className,
  glowColor = 'none',
  enableTilt = true,
  tiltIntensity = 15,
  ...props
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 260, damping: 25 });
  const mouseYSpring = useSpring(y, { stiffness: 260, damping: 25 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [`${tiltIntensity}deg`, `-${tiltIntensity}deg`]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [`-${tiltIntensity}deg`, `${tiltIntensity}deg`]);
  
  // Specular sheen highlight coordinates
  const sheenX = useTransform(mouseXSpring, [-0.5, 0.5], ['0%', '100%']);
  const sheenY = useTransform(mouseYSpring, [-0.5, 0.5], ['0%', '100%']);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;

    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const glowStyles = {
    amber: 'hover:shadow-[0_0_35px_-5px_rgba(200,121,44,0.35)] hover:border-amber/50',
    champagne: 'hover:shadow-[0_0_35px_-5px_rgba(244,217,160,0.30)] hover:border-champagne/50',
    crimson: 'hover:shadow-[0_0_35px_-5px_rgba(163,28,27,0.35)] hover:border-[#A31C1B]/50',
    violet: 'hover:shadow-[0_0_35px_-5px_rgba(139,92,246,0.38)] hover:border-violet-500/50',
    cyan: 'hover:shadow-[0_0_35px_-5px_rgba(34,211,238,0.32)] hover:border-cyan-400/50',
    pink: 'hover:shadow-[0_0_35px_-5px_rgba(244,63,94,0.35)] hover:border-watermelon-500/40',
    emerald: 'hover:shadow-[0_0_35px_-5px_rgba(16,185,129,0.35)] hover:border-emerald-500/40',
    purple: 'hover:shadow-[0_0_35px_-5px_rgba(139,92,246,0.35)] hover:border-violet-500/40',
    none: 'hover:border-app-border',
  };

  return (
    <div className="perspective-1000 w-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX: enableTilt ? rotateX : 0,
          rotateY: enableTilt ? rotateY : 0,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ scale: 1.015 }}
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        className={cn(
          'relative rounded-2xl bg-app-surface/90 p-6',
          'border border-app-border backdrop-blur-xl',
          'transition-shadow duration-300 overflow-hidden',
          glowStyles[glowColor],
          className
        )}
        {...(props as any)}
      >
        {/* Ambient Top Glow Line */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-slate-600/30 to-transparent pointer-events-none" />

        {/* Dynamic Specular Sheen */}
        {enableTilt && (
          <motion.div
            className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.08) 0%, transparent 60%)`,
            }}
          />
        )}

        <div className="relative z-10 preserve-3d">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

