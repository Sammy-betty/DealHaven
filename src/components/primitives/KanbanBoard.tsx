import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type KanbanItem = { id: string; title: string; meta?: React.ReactNode };
export type KanbanColumn = { id: string; title: string; items: KanbanItem[] };

export type KanbanBoardProps = {
  columns: KanbanColumn[];
  onMove?: (itemId: string, fromColumnId: string, toColumnId: string, index: number) => void;
  className?: string;
};

export function KanbanBoard({ columns, onMove, className }: KanbanBoardProps) {
  const [state, setState] = React.useState(columns);

  React.useEffect(() => setState(columns), [columns]);

  const onDragStart = (e: React.DragEvent, itemId: string, from: string) => {
    e.dataTransfer.setData("text/plain", JSON.stringify({ itemId, from }));
    e.dataTransfer.effectAllowed = "move";
  };
  const onDrop = (e: React.DragEvent, to: string) => {
    e.preventDefault();
    const payload = JSON.parse(e.dataTransfer.getData("text/plain"));
    const { itemId, from } = payload as { itemId: string; from: string };
    if (from === to) return;

    const next = state.map((col) => ({ ...col, items: [...col.items] }));
    const fromCol = next.find((c) => c.id === from)!;
    const toCol = next.find((c) => c.id === to)!;
    const idx = fromCol.items.findIndex((i) => i.id === itemId);
    const [item] = fromCol.items.splice(idx, 1);
    const toIndex = toCol.items.length;
    toCol.items.splice(toIndex, 0, item);
    setState(next);
    onMove?.(itemId, from, to, toIndex);
  };

  return (
    <div className={cn("grid gap-4 md:grid-cols-3", className)}>
      {state.map((col) => (
        <div key={col.id} className="rounded-md border" onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(e, col.id)}>
          <div className="px-3 py-2 border-b bg-muted/50">
            <span className="text-sm font-medium">{col.title}</span>
          </div>
          <div className="p-3 space-y-3 min-h-[200px]">
            {col.items.map((item) => (
              <Card key={item.id} draggable onDragStart={(e) => onDragStart(e, item.id, col.id)} className="cursor-grab active:cursor-grabbing">
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">{item.title}</CardTitle>
                </CardHeader>
                {item.meta && <CardContent className="pt-0 text-xs text-muted-foreground">{item.meta}</CardContent>}
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
