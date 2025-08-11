import * as React from "react";
import { cn } from "@/lib/utils";

export type TimelineItem = {
  id: string;
  title: string;
  timestamp: string | Date;
  description?: string;
  meta?: React.ReactNode;
};

export type TimelineProps = {
  items: TimelineItem[];
  className?: string;
};

export function Timeline({ items, className }: TimelineProps) {
  return (
    <ol className={cn("relative border-l pl-4", className)}>
      {items.map((it) => (
        <li key={it.id} className="mb-6 ml-2">
          <span className="absolute -left-[9px] mt-1 h-3 w-3 rounded-full bg-primary" aria-hidden />
          <div className="text-sm font-medium">{it.title}</div>
          <div className="text-xs text-muted-foreground">{typeof it.timestamp === 'string' ? it.timestamp : it.timestamp.toLocaleString()}</div>
          {it.description && <p className="mt-1 text-sm text-muted-foreground">{it.description}</p>}
          {it.meta && <div className="mt-2">{it.meta}</div>}
        </li>
      ))}
    </ol>
  );
}
