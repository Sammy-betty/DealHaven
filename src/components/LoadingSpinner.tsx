import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  text?: string;
  fullScreen?: boolean;
}

export const LoadingSpinner = ({ 
  size = 'md', 
  className,
  text = 'Loading...',
  fullScreen = false 
}: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12'
  };

  const containerClasses = fullScreen 
    ? 'fixed inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50'
    : 'flex items-center justify-center p-8';

  return (
    <div className={containerClasses}>
      <div className="flex flex-col items-center space-y-2">
        <Loader2 
          className={cn(
            'animate-spin text-primary',
            sizeClasses[size],
            className
          )} 
        />
        {text && (
          <p className="text-sm text-muted-foreground font-medium">
            {text}
          </p>
        )}
      </div>
    </div>
  );
};

// Skeleton components for more specific loading states
export const TableSkeleton = ({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex space-x-4">
        {Array.from({ length: cols }).map((_, j) => (
          <div 
            key={j} 
            className="h-4 bg-muted rounded animate-pulse flex-1"
          />
        ))}
      </div>
    ))}
  </div>
);

export const CardSkeleton = () => (
  <div className="rounded-lg border bg-card p-4 space-y-3">
    <div className="h-6 bg-muted rounded animate-pulse w-3/4" />
    <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
    <div className="h-4 bg-muted rounded animate-pulse w-full" />
    <div className="flex space-x-2">
      <div className="h-8 bg-muted rounded animate-pulse w-20" />
      <div className="h-8 bg-muted rounded animate-pulse w-16" />
    </div>
  </div>
);

export const FormSkeleton = () => (
  <div className="space-y-4">
    <div className="h-10 bg-muted rounded animate-pulse w-full" />
    <div className="h-10 bg-muted rounded animate-pulse w-full" />
    <div className="h-24 bg-muted rounded animate-pulse w-full" />
    <div className="flex space-x-2">
      <div className="h-10 bg-muted rounded animate-pulse w-24" />
      <div className="h-10 bg-muted rounded animate-pulse w-20" />
    </div>
  </div>
);
