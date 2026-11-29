import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;

  const styles = {
    success: 'bg-[var(--bg-card)] border-emerald-400/50 text-emerald-100',
    warning: 'bg-[var(--bg-card)] border-amber-400/50 text-amber-100',
    error: 'bg-[var(--bg-card)] border-red-400/60 text-red-100',
    info: 'bg-[var(--bg-card)] border-[var(--color-accent)] text-[var(--text-main)]',
  }[toast.tone];

  const Icon = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: AlertCircle,
    info: Info,
  }[toast.tone];

  const iconColor = {
    success: 'text-emerald-400',
    warning: 'text-amber-400',
    error: 'text-red-400',
    info: 'text-[var(--color-accent)]',
  }[toast.tone];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-sm z-50 pointer-events-none flex justify-center md:justify-end"
    >
      <div
        className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border backdrop-blur-md text-sm font-medium shadow-card ${styles}`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
        <span>{toast.text}</span>
      </div>
    </div>
  );
};
