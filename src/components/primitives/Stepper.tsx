import * as React from "react";
import { cn } from "@/lib/utils";

export type Step = { id: string; title: string; description?: string };

export type StepperProps = {
  steps: Step[];
  current: number;
  onChange?: (index: number) => void;
  className?: string;
};

export function Stepper({ steps, current, onChange, className }: StepperProps) {
  return (
    <nav aria-label="Progress" className={cn("w-full", className)}>
      <ol className="grid gap-3 sm:grid-cols-3 md:grid-cols-5">
        {steps.map((s, i) => {
          const active = i === current;
          const complete = i < current;
          return (
            <li key={s.id} className={cn("rounded-md border p-3", active ? "border-primary" : complete ? "border-muted-foreground/30" : "border-border")}
                onClick={() => onChange?.(i)} role={onChange ? "button" : undefined}>
              <div className="flex items-center gap-2">
                <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                  complete ? "bg-primary text-primary-foreground" : active ? "border border-primary text-primary" : "border")}>{i + 1}</span>
                <div>
                  <div className="text-sm font-medium">{s.title}</div>
                  {s.description && <div className="text-xs text-muted-foreground">{s.description}</div>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
