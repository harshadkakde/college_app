import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { X } from 'lucide-react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Card({
  className,
  children,
  interactive = false,
  ...props
}: HTMLMotionProps<'div'> & { interactive?: boolean }) {
  return (
    <motion.div
      whileHover={interactive ? { y: -2 } : undefined}
      transition={{ duration: 0.16 }}
      className={cn(
        'rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs',
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading,
  className,
  children,
  disabled,
  ...props
}: Omit<HTMLMotionProps<'button'>, 'children'> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  children?: React.ReactNode;
}) {
  const styles = {
    primary: 'bg-[#c94c4c] text-white hover:bg-[#b43e3e] shadow-xs',
    secondary: 'bg-[#f1f1f4] text-[#141416] hover:bg-[#e4e4e7] border border-[#e4e4e7]',
    outline: 'bg-transparent text-[#141416] border border-[#d4d4d8] hover:bg-[#f7f7f8]',
    danger: 'bg-[#dc2626] text-white hover:bg-[#b91c1c]',
    ghost: 'bg-transparent text-[#4a4a52] hover:bg-[#f1f1f4]',
  };
  const sizes = {
    sm: 'h-9 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none',
        styles[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {isLoading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </motion.button>
  );
}

export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  className?: string;
  children: React.ReactNode;
}) {
  const map = {
    primary: 'bg-[rgba(201,76,76,0.12)] text-[#c94c4c]',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200',
    danger: 'bg-red-50 text-red-700 border border-red-200',
    neutral: 'bg-[#f1f1f4] text-[#4a4a52] border border-[#e4e4e7]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        map[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-default)] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <h3 className="text-base font-bold">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </motion.div>
    </div>
  );
}
