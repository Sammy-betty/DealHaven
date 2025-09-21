// Lazy-loaded Calendar Components
import React, { Suspense, lazy } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar as CalendarIcon } from 'lucide-react';

// Lazy load calendar components
const CalendarDisplay = lazy(() => import('./CalendarDisplay').then(module => ({ default: module.CalendarDisplay })));
const AppointmentModal = lazy(() => import('./AppointmentModal').then(module => ({ default: module.AppointmentModal })));

// Calendar loading skeleton
const CalendarSkeleton = () => (
  <div className="space-y-4">
    {/* Header skeleton */}
    <div className="flex items-center justify-between">
      <Skeleton className="h-8 w-48" />
      <div className="flex gap-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
    
    {/* Calendar grid skeleton */}
    <div className="grid grid-cols-7 gap-1">
      {/* Days header */}
      {Array.from({ length: 7 }).map((_, i) => (
        <Skeleton key={i} className="h-8 w-full" />
      ))}
      
      {/* Calendar days */}
      {Array.from({ length: 35 }).map((_, i) => (
        <div key={i} className="aspect-square border rounded p-1">
          <Skeleton className="h-6 w-6" />
          <div className="mt-1 space-y-1">
            {Math.random() > 0.7 && <Skeleton className="h-2 w-full" />}
            {Math.random() > 0.8 && <Skeleton className="h-2 w-3/4" />}
          </div>
        </div>
      ))}
    </div>
  </div>
);

// Appointment loading skeleton
const AppointmentSkeleton = () => (
  <div className="space-y-4">
    <div className="flex items-center gap-3">
      <CalendarIcon className="h-8 w-8 text-muted-foreground animate-pulse" />
      <div className="space-y-2 flex-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  </div>
);

// Wrapper components with suspense
export const LazyCalendarDisplay = (props: any) => (
  <Suspense fallback={<CalendarSkeleton />}>
    <CalendarDisplay {...props} />
  </Suspense>
);

export const LazyAppointmentModal = (props: any) => (
  <Suspense fallback={<AppointmentSkeleton />}>
    <AppointmentModal {...props} />
  </Suspense>
);

// Additional calendar views can be added here when created
// export const LazyWeeklyView = ...
// export const LazyMonthlyView = ...
// export const LazyDayView = ...

// Dynamic calendar loader for specific views
export const loadCalendarView = async (viewType: string) => {
  switch (viewType) {
    default:
      return import('./CalendarDisplay');
  }
};

// Date picker utilities - lazy loaded
export const loadDatePickerUtils = async () => {
  const dateFns = await import('date-fns');
  return { dateFns };
};
