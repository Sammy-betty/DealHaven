// Property skeleton loading components
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface PropertySkeletonProps {
  count?: number;
  view?: 'grid' | 'list';
  compact?: boolean;
}

export function PropertySkeleton({ count = 8, view = 'grid', compact = false }: PropertySkeletonProps) {
  if (view === 'list') {
    return <PropertyListSkeleton count={count} />;
  }
  
  return <PropertyGridSkeleton count={count} compact={compact} />;
}

function PropertyGridSkeleton({ count, compact }: { count: number; compact: boolean }) {
  return (
    <div className={cn(
      "grid gap-4 sm:gap-6",
      "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
      compact && "gap-3 lg:grid-cols-4 xl:grid-cols-5"
    )}>
      {Array.from({ length: count }).map((_, index) => (
        <PropertyCardSkeleton key={index} compact={compact} />
      ))}
    </div>
  );
}

function PropertyCardSkeleton({ compact }: { compact: boolean }) {
  return (
    <Card className="overflow-hidden">
      {/* Image skeleton */}
      <Skeleton className={cn(
        "w-full rounded-t-lg rounded-b-none",
        compact ? "aspect-[16/10]" : "aspect-[16/11]"
      )} />
      
      <CardContent className={cn(
        "space-y-3",
        compact ? "p-3" : "p-4"
      )}>
        {/* Title */}
        <Skeleton className={cn(
          "w-4/5",
          compact ? "h-4" : "h-5"
        )} />
        
        {/* Address */}
        <Skeleton className={cn(
          "w-3/4",
          compact ? "h-3" : "h-4"
        )} />
        
        {/* Price */}
        <Skeleton className={cn(
          "w-1/2",
          compact ? "h-5" : "h-6"
        )} />
        
        {/* Details */}
        <div className="flex gap-4">
          <Skeleton className={cn(
            "w-8",
            compact ? "h-3" : "h-4"
          )} />
          <Skeleton className={cn(
            "w-8",
            compact ? "h-3" : "h-4"
          )} />
          <Skeleton className={cn(
            "w-16",
            compact ? "h-3" : "h-4"
          )} />
        </div>
        
        {/* Footer */}
        <div className="flex justify-between items-center">
          <Skeleton className={cn(
            "w-20",
            compact ? "h-3" : "h-4"
          )} />
          <Skeleton className={cn(
            "w-8",
            compact ? "h-3" : "h-4"
          )} />
        </div>
        
        {/* Badges */}
        <div className="flex gap-2">
          <Skeleton className={cn(
            "w-16",
            compact ? "h-4" : "h-5"
          )} />
          <Skeleton className={cn(
            "w-12",
            compact ? "h-4" : "h-5"
          )} />
        </div>
      </CardContent>
    </Card>
  );
}

function PropertyListSkeleton({ count }: { count: number }) {
  return (
    <div className="rounded-lg border bg-card">
      <div className="p-4 border-b">
        <div className="flex gap-4">
          <Skeleton className="w-16 h-4" />
          <Skeleton className="w-24 h-4" />
          <Skeleton className="w-20 h-4" />
          <Skeleton className="w-16 h-4" />
          <Skeleton className="w-20 h-4" />
          <Skeleton className="w-16 h-4" />
        </div>
      </div>
      
      <div className="divide-y">
        {Array.from({ length: count }).map((_, index) => (
          <PropertyListRowSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

function PropertyListRowSkeleton() {
  return (
    <div className="p-4">
      <div className="flex items-center gap-4">
        {/* Image */}
        <Skeleton className="w-12 h-12 rounded-lg" />
        
        {/* Property info */}
        <div className="flex-1 space-y-2">
          <Skeleton className="w-3/4 h-4" />
          <Skeleton className="w-1/2 h-3" />
          <div className="flex gap-2">
            <Skeleton className="w-12 h-4" />
            <Skeleton className="w-10 h-4" />
          </div>
        </div>
        
        {/* Price */}
        <div className="w-24">
          <Skeleton className="w-full h-5" />
        </div>
        
        {/* Details */}
        <div className="w-20 space-y-1">
          <div className="flex gap-2">
            <Skeleton className="w-6 h-3" />
            <Skeleton className="w-6 h-3" />
          </div>
          <Skeleton className="w-16 h-3" />
        </div>
        
        {/* Status */}
        <Skeleton className="w-16 h-5" />
        
        {/* Date */}
        <Skeleton className="w-12 h-3" />
        
        {/* Actions */}
        <Skeleton className="w-6 h-6" />
      </div>
    </div>
  );
}

// Individual skeleton components for specific use cases
export function PropertyCardSkeletonComponent({ compact = false }: { compact?: boolean }) {
  return <PropertyCardSkeleton compact={compact} />;
}

export function PropertyListRowSkeletonComponent() {
  return <PropertyListRowSkeleton />;
}

// Stats card skeleton
export function PropertyStatsCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="w-6 h-6 rounded" />
          <Skeleton className="w-4 h-4" />
        </div>
        <Skeleton className="w-16 h-8" />
        <Skeleton className="w-20 h-3" />
      </CardContent>
    </Card>
  );
}

// Filter skeleton
export function PropertyFiltersSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <Skeleton className="flex-1 h-10" />
          <Skeleton className="w-32 h-10" />
          <Skeleton className="w-32 h-10" />
          <Skeleton className="w-24 h-10" />
        </div>
      </CardContent>
    </Card>
  );
}
