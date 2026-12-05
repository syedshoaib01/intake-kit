"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "cn";

export function QuestionBlock({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-foreground sm:text-[15px]"
        >
          {label}
          {required ? (
            <span className="ml-1 text-terracotta" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {hint ? (
          <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ChoiceCard({
  title,
  description,
  selected,
  disabled,
  onClick,
}: {
  title: string;
  description?: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group relative flex min-h-[56px] w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        selected
          ? "border-primary bg-primary/[0.06] shadow-xs"
          : "border-border bg-card hover:border-primary/40 hover:bg-secondary/40",
        disabled && !selected && "cursor-not-allowed opacity-50"
      )}
    >
      <div className="space-y-1">
        <span className="block text-sm font-medium text-foreground">
          {title}
        </span>
        {description ? (
          <span className="block text-xs leading-relaxed text-muted-foreground">
            {description}
          </span>
        ) : null}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
          selected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-input bg-background group-hover:border-primary/50"
        )}
      >
        {selected ? <Check className="size-3" /> : null}
      </span>
    </button>
  );
}

export function ChoiceChip({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-sm transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        selected
          ? "border-primary bg-primary text-primary-foreground font-medium"
          : "border-border bg-card text-foreground hover:border-primary/45 hover:bg-secondary/50",
        disabled && !selected && "cursor-not-allowed opacity-45"
      )}
    >
      {selected ? <Check className="size-3.5 shrink-0" /> : null}
      <span>{label}</span>
    </button>
  );
}
