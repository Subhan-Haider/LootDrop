'use client';

import React, { useState, useEffect } from 'react';
import { Clock, AlertCircle } from 'lucide-react';

interface CountdownTimerProps {
  targetDate: string;
  prefix?: string;
  variant?: 'badge' | 'inline' | 'compact';
}

export function CountdownTimer({ targetDate, prefix = 'Ends in', variant = 'badge' }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isPast: boolean;
    isUrgent: boolean;
  }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isPast: false,
    isUrgent: false,
  });

  useEffect(() => {
    function calculate() {
      const difference = new Date(targetDate).getTime() - Date.now();
      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true, isUrgent: false });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);
      const isUrgent = difference <= 24 * 60 * 60 * 1000;

      setTimeLeft({ days, hours, minutes, seconds, isPast: false, isUrgent });
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (timeLeft.isPast) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
        <Clock className="w-3.5 h-3.5" />
        Promotion ended
      </span>
    );
  }

  let text = '';
  if (timeLeft.days > 0) {
    text = `${timeLeft.days}d ${timeLeft.hours}h left`;
  } else if (timeLeft.hours > 0) {
    text = `${timeLeft.hours}h ${timeLeft.minutes}m ${timeLeft.seconds}s`;
  } else {
    text = `${timeLeft.minutes}m ${timeLeft.seconds}s`;
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${timeLeft.isUrgent ? 'text-amber-400 animate-pulse' : 'text-slate-300'}`}>
        <Clock className="w-3 h-3" />
        {text}
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md transition-colors ${
        timeLeft.isUrgent
          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
          : 'bg-slate-800/80 text-amber-300 border border-amber-500/30'
      }`}
      title={`Ends on ${new Date(targetDate).toLocaleString()}`}
    >
      {timeLeft.isUrgent ? <AlertCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
      <span>{prefix} {text}</span>
    </div>
  );
}
