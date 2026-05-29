import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface CountUpProps {
  end: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimalPlaces?: number;
  useLocale?: boolean;
}

export function CountUp({
  end,
  duration = 1000,
  prefix = '',
  suffix = '',
  decimalPlaces = 0,
  useLocale = true,
}: CountUpProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    const startValue = 0;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      
      // Easing: easeOutQuad
      const easeProgress = progress * (2 - progress);
      const currentValue = startValue + easeProgress * (end - startValue);

      setCount(currentValue);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(end); // Ensure we end up exactly at target
      }
    };

    let frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [end, duration]);

  const formattedValue = useLocale 
    ? count.toLocaleString(undefined, { 
        minimumFractionDigits: decimalPlaces, 
        maximumFractionDigits: decimalPlaces 
      })
    : count.toFixed(decimalPlaces);

  return (
    <span>
      {prefix}
      {formattedValue}
      {suffix}
    </span>
  );
}

interface KPICardProps {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimalPlaces?: number;
  children?: React.ReactNode;
  delayIndex?: number;
  valueClassName?: string;
}

export function KPICard({
  title,
  value,
  prefix = '',
  suffix = '',
  decimalPlaces = 0,
  children,
  delayIndex = 0,
  valueClassName = 'text-2xl font-black text-white tracking-tight',
}: KPICardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        duration: 0.5, 
        delay: delayIndex * 0.1,
        ease: [0.25, 0.1, 0.25, 1.0] // smooth ease-out
      }}
      className="bg-[#161b22] p-4.5 rounded-xl border border-slate-800 shadow-md flex flex-col justify-between"
    >
      <div>
        <span className="text-slate-500 text-[10px] font-black uppercase tracking-wider block mb-1">
          {title}
        </span>
        <div className={valueClassName}>
          <CountUp 
            end={value} 
            prefix={prefix} 
            suffix={suffix} 
            decimalPlaces={decimalPlaces} 
            duration={1200}
          />
        </div>
      </div>
      {children}
    </motion.div>
  );
}
