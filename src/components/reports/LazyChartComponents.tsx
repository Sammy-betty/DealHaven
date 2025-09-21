// Lazy-loaded Chart Components for Reports
import React, { Suspense, lazy } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

// Lazy load chart components
const RevenueTrendChart = lazy(() => import('./RevenueTrendChart').then(module => ({ default: module.RevenueTrendChart })));
const LeadSourcesChart = lazy(() => import('./LeadSourcesChart').then(module => ({ default: module.LeadSourcesChart })));

// Enhanced chart loading skeleton
const ChartSkeleton = () => (
  <Card>
    <CardHeader>
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-20" />
        </div>
      </div>
    </CardHeader>
    <CardContent>
      <Skeleton className="h-64 w-full mb-4" />
      <div className="grid grid-cols-4 gap-4">
        <div className="text-center space-y-1">
          <Skeleton className="h-6 w-12 mx-auto" />
          <Skeleton className="h-3 w-16 mx-auto" />
        </div>
        <div className="text-center space-y-1">
          <Skeleton className="h-6 w-16 mx-auto" />
          <Skeleton className="h-3 w-20 mx-auto" />
        </div>
        <div className="text-center space-y-1">
          <Skeleton className="h-6 w-8 mx-auto" />
          <Skeleton className="h-3 w-12 mx-auto" />
        </div>
        <div className="text-center space-y-1">
          <Skeleton className="h-6 w-12 mx-auto" />
          <Skeleton className="h-3 w-16 mx-auto" />
        </div>
      </div>
    </CardContent>
  </Card>
);

// Wrapper components with suspense
export const LazyRevenueTrendChart = (props: any) => (
  <Suspense fallback={<ChartSkeleton />}>
    <RevenueTrendChart {...props} />
  </Suspense>
);

export const LazyLeadSourcesChart = (props: any) => (
  <Suspense fallback={<ChartSkeleton />}>
    <LeadSourcesChart {...props} />
  </Suspense>
);

// Additional chart components can be added here when needed
// Example:
// const PropertyAnalyticsChart = lazy(() => 
//   import('./PropertyAnalyticsChart').then(module => ({ default: module.PropertyAnalyticsChart }))
// );

// Dynamic chart loader for on-demand features
export const loadChartComponent = async (chartType: string) => {
  switch (chartType) {
    case 'revenue-trend':
      return import('./RevenueTrendChart');
    case 'lead-sources':
      return import('./LeadSourcesChart');
    default:
      throw new Error(`Unknown chart type: ${chartType}`);
  }
};
