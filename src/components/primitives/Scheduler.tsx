import * as React from "react";
import { format, isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type SchedulerEvent = {
  id: string;
  title: string;
  start: Date;
  end?: Date;
  location?: string;
};

export type SchedulerProps = {
  events: SchedulerEvent[];
  date?: Date;
  onDateChange?: (d: Date | undefined) => void;
  className?: string;
};

export function Scheduler({ events, date, onDateChange, className }: SchedulerProps) {
  const [selected, setSelected] = React.useState<Date | undefined>(date ?? new Date());

  React.useEffect(() => setSelected(date), [date]);

  const todays = events.filter((e) => (selected ? isSameDay(e.start, selected) : false));

  return (
    <div className={cn("grid gap-4 md:grid-cols-2", className)}>
      <Card>
        <CardHeader>
          <CardTitle>Calendar</CardTitle>
        </CardHeader>
        <CardContent>
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(d) => {
              setSelected(d);
              onDateChange?.(d);
            }}
            initialFocus
            className={cn("p-3 pointer-events-auto")}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{selected ? format(selected, "PPP") : "Select a date"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {todays.length === 0 ? (
            <div className="text-sm text-muted-foreground">No events.</div>
          ) : (
            todays.map((e) => (
              <div key={e.id} className="rounded-md border p-3">
                <div className="text-sm font-medium">{e.title}</div>
                <div className="text-xs text-muted-foreground">
                  {format(e.start, "p")} {e.end ? `– ${format(e.end, "p")}` : null}
                  {e.location ? ` • ${e.location}` : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
