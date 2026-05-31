/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { RefreshCw } from "lucide-react";

interface PremiumButtonProps {
  id: string; // Enforce unique ID for tracking/style compliance
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  variant?: "primary" | "secondary" | "danger" | "slate" | "ghost" | "glass";
  type?: "button" | "submit" | "reset";
  fullWidth?: boolean;
}

export default function PremiumButton({
  id,
  onClick,
  children,
  className = "",
  disabled = false,
  loading = false,
  loadingText,
  variant = "primary",
  type = "button",
  fullWidth = false,
}: PremiumButtonProps) {
  // Variant theme mapping
  const baseStyle = "relative overflow-hidden inline-flex items-center justify-center font-display font-bold text-xs uppercase tracking-wider rounded-xl transition-colors btn-premium py-3 px-5 text-center cursor-pointer select-none border";
  
  const variantStyles = {
    primary: "bg-linear-to-r from-blue-600 via-indigo-600 to-violet-600 border-indigo-500/20 text-white shadow-[0_4px_15px_rgba(79,70,229,0.25)]",
    secondary: "bg-linear-to-r from-emerald-600 to-teal-600 border-emerald-500/20 text-white shadow-[0_4px_15px_rgba(16,185,129,0.25)]",
    danger: "bg-linear-to-r from-rose-600 to-red-600 border-rose-500/20 text-white shadow-[0_4px_15px_rgba(225,29,72,0.25)]",
    slate: "bg-slate-900 hover:bg-slate-850 border-slate-800 text-slate-100 shadow-md",
    ghost: "bg-transparent border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-900/40",
    glass: "glass-card hover:bg-slate-900/60 text-slate-100 border-slate-800/50 shadow-md",
  };

  // Shadow/glow customizations mapping for Framer Motion
  const glowShadow = {
    primary: "rgba(99, 102, 241, 0.45)",
    secondary: "rgba(16, 185, 129, 0.45)",
    danger: "rgba(225, 29, 72, 0.45)",
    slate: "rgba(255, 255, 255, 0.05)",
    ghost: "rgba(0, 0, 0, 0)",
    glass: "rgba(99, 102, 241, 0.15)",
  };

  const selectedGlow = glowShadow[variant];
  const isInteractable = !disabled && !loading;

  return (
    <motion.button
      id={id}
      type={type}
      onClick={isInteractable ? onClick : undefined}
      disabled={disabled || loading}
      className={`
        ${baseStyle} 
        ${variantStyles[variant]} 
        ${fullWidth ? "w-full" : ""} 
        ${disabled ? "opacity-40 cursor-not-allowed" : ""} 
        ${className}
      `}
      whileHover={
        isInteractable
          ? {
              scale: 1.025,
              translateY: -1,
              boxShadow: `0 8px 25px ${selectedGlow}, 0 0 10px ${selectedGlow}`,
            }
          : {}
      }
      whileTap={
        isInteractable
          ? {
              scale: 0.97,
              translateY: 1,
            }
          : {}
      }
      transition={{ type: "spring", stiffness: 450, damping: 14 }}
    >
      {/* Ripple wave background animation layer */}
      {isInteractable && (
        <span className="absolute inset-0 w-full h-full bg-white/10 opacity-0 hover:opacity-10 active:opacity-20 transition-opacity pointer-events-none" />
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 animate-pulse">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
          <span className="font-sans lowercase first-letter:uppercase">
            {loadingText || "Sincronizando..."}
          </span>
        </div>
      ) : (
        <span className="flex items-center justify-center gap-1.5">{children}</span>
      )}
    </motion.button>
  );
}
