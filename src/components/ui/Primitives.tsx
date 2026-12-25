import React from "react";
import { AlertCircle, CheckCircle2, Info, Loader2 } from "lucide-react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "indigo",
}: {
  children: React.ReactNode;
  variant?: "indigo" | "violet" | "cyan" | "success" | "error" | "slate";
}) {
  const styles: Record<string, string> = {
    indigo: "bg-indigo-50 text-[#4338CA] border-indigo-200/80",
    violet: "bg-violet-50 text-[#7C3AED] border-violet-200/80",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-200/80",
    success: "bg-green-50 text-[#16A34A] border-green-200/80",
    error: "bg-red-50 text-[#DC2626] border-red-200/80",
    slate: "bg-slate-100 text-[#64748B] border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[variant]}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  loading = false,
  className = "",
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  loading?: boolean;
}) {
  const variants: Record<string, string> = {
    primary: "bg-[#4338CA] text-white hover:bg-[#3730A3] shadow-xs",
    secondary: "bg-[#7C3AED] text-white hover:bg-[#6D28D9] shadow-xs",
    outline: "border border-slate-300 bg-white text-[#172554] hover:bg-slate-50",
    danger: "bg-[#DC2626] text-white hover:bg-red-700 shadow-xs",
    ghost: "text-[#64748B] hover:bg-slate-100 hover:text-[#172554]",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Alert({
  variant = "info",
  title,
  children,
  className = "",
}: {
  variant?: "info" | "success" | "error";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-cyan-200 bg-cyan-50/70 text-[#172554]",
    success: "border-green-200 bg-green-50/80 text-green-900",
    error: "border-red-200 bg-red-50/80 text-red-900",
  };
  const Icon = variant === "error" ? AlertCircle : variant === "success" ? CheckCircle2 : Info;
  const iconColor =
    variant === "error"
      ? "text-[#DC2626]"
      : variant === "success"
      ? "text-[#16A34A]"
      : "text-[#06B6D4]";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${styles[variant]} ${className}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5 text-xs leading-relaxed opacity-90 sm:text-sm" : ""}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4338CA]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-base font-bold text-[#172554]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#64748B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
