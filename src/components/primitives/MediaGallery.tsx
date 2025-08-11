import * as React from "react";
import { cn } from "@/lib/utils";
import { AspectRatio } from "@/components/ui/aspect-ratio";

export type MediaItem = { id: string; type: "image" | "video" | "embed"; src: string; alt?: string };

export type MediaGalleryProps = {
  items: MediaItem[];
  className?: string;
};

export function MediaGallery({ items, className }: MediaGalleryProps) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((m) => (
        <div key={m.id} className="rounded-md border overflow-hidden bg-muted/20">
          <AspectRatio ratio={16 / 9}>
            {m.type === "image" && (
              <img src={m.src} alt={m.alt ?? "media image"} className="h-full w-full object-cover" loading="lazy" />
            )}
            {m.type === "video" && (
              <video controls className="h-full w-full">
                <source src={m.src} />
              </video>
            )}
            {m.type === "embed" && (
              <iframe src={m.src} title={m.alt ?? "embedded media"} className="h-full w-full" loading="lazy" />
            )}
          </AspectRatio>
        </div>
      ))}
    </div>
  );
}
