"use client";

import { clsx } from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Panel({
  title,
  meta,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  meta?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={clsx(
        "glass-panel flex min-h-0 flex-col overflow-hidden rounded-2xl",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="label truncate text-cream/60">{title}</h2>
          {meta && <span className="meta truncate">{meta}</span>}
        </div>
        {action}
      </header>
      <div
        className={clsx(
          "thin-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4",
          bodyClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function Section({
  title,
  meta,
  action,
  children,
  className,
}: {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "border-t border-white/[0.06] py-3.5 first:border-t-0 first:pt-0",
        className,
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="label">{title}</span>
        <div className="flex items-center gap-2">
          {meta && <span className="meta">{meta}</span>}
          {action}
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  valueLabel,
  accent = "#f5efe2",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  valueLabel?: string;
  accent?: string;
}) {
  const percent = Math.max(
    0,
    Math.min(100, ((value - min) / (max - min)) * 100),
  );
  return (
    <label className="block select-none">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[9.5px] uppercase tracking-[0.16em] text-cream/45">
          {label}
        </span>
        <span className="font-mono text-[10.5px] tabular-nums text-cream/85">
          {valueLabel ?? value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{
          background: `linear-gradient(90deg, ${accent} ${percent}%, rgba(245,239,226,0.12) ${percent}%)`,
        }}
        className="ch-range h-[2px] w-full rounded-full"
      />
    </label>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  compact = false,
}: {
  options: { value: T; label: string; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={clsx(
        "flex rounded-lg border border-white/10 bg-white/[0.025] p-0.5",
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          title={option.title}
          onClick={() => onChange(option.value)}
          className={clsx(
            "flex-1 whitespace-nowrap rounded-md uppercase transition",
            compact
              ? "px-1.5 py-1 text-[8.5px] tracking-[0.1em]"
              : "px-2 py-1.5 text-[9.5px] tracking-[0.12em]",
            value === option.value
              ? "bg-cream text-[#151510] shadow-sm"
              : "text-cream/45 hover:bg-white/[0.04] hover:text-cream/80",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  accent = "#9c7be0",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  accent?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex items-center gap-2"
    >
      <span
        className="relative h-[15px] w-[26px] rounded-full border border-white/10 transition-colors"
        style={{
          background: checked ? `${accent}bb` : "rgba(245,239,226,0.1)",
        }}
      >
        <span
          className={clsx(
            "absolute top-[1.5px] h-[10px] w-[10px] rounded-full bg-cream transition-all",
            checked ? "left-[13px]" : "left-[2px]",
          )}
        />
      </span>
      {label && (
        <span className="text-[9px] uppercase tracking-[0.14em] text-cream/45 group-hover:text-cream/70">
          {label}
        </span>
      )}
    </button>
  );
}

export function Vec3Input({
  label,
  value,
  onChange,
  min = -12,
  max = 12,
  step = 0.1,
}: {
  label: string;
  value: [number, number, number];
  onChange: (value: [number, number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  const axes = ["x", "y", "z"] as const;
  return (
    <div>
      <div className="mb-1.5 text-[9.5px] uppercase tracking-[0.16em] text-cream/45">
        {label}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {axes.map((axis, index) => (
          <label
            key={axis}
            className="flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-1 transition focus-within:border-lilac/50"
          >
            <span className="font-mono text-[8.5px] uppercase text-cream/35">
              {axis}
            </span>
            <input
              type="number"
              value={Number(value[index].toFixed(2))}
              min={min}
              max={max}
              step={step}
              onChange={(event) => {
                const next = [...value] as [number, number, number];
                const parsed = Number(event.target.value);
                next[index] = Number.isFinite(parsed) ? parsed : 0;
                onChange(next);
              }}
              className="w-full min-w-0 bg-transparent font-mono text-[10px] text-cream/85 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export function IconButton({
  active,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={clsx(
        "inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-cream/55 transition hover:border-white/25 hover:text-cream disabled:cursor-not-allowed disabled:opacity-30",
        active && "border-lilac/50 bg-lilac/15 text-cream",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function ActionButton({
  active,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 font-mono text-[8.5px] uppercase tracking-[0.12em] text-cream/55 transition hover:border-white/25 hover:text-cream disabled:cursor-not-allowed disabled:opacity-30",
        active && "border-lilac/50 bg-lilac/15 text-cream",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Dot({ color, size = 6 }: { color: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: color,
        boxShadow: `0 0 8px ${color}aa`,
      }}
    />
  );
}
