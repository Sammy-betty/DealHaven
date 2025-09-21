// Lazy loading for heavy components to reduce bundle size
import React, { Suspense, lazy } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Chart Loading Skeleton
const ChartSkeleton = () => (
  <Card>
    <CardHeader>
      <Skeleton className="h-6 w-1/3" />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-64 w-full" />
      <div className="flex justify-between mt-4">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-16" />
      </div>
    </CardContent>
  </Card>
);

// Component Loading Skeleton
const ComponentSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-8 w-1/2" />
    <Skeleton className="h-64 w-full" />
    <div className="grid grid-cols-3 gap-4">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  </div>
);

// Lazy load heavy chart components
const LazyRevenueChart = lazy(() => 
  import('@/components/dashboard/RevenueChart').then(module => ({ default: module.RevenueChart }))
);

const LazyAnalyticsWidgets = lazy(() => 
  import('@/components/primitives/AnalyticsWidgets').then(module => ({ default: module.AnalyticsWidgets }))
);

// Lazy load document processing components
const LazyDocumentViewer = lazy(() =>
  import('@/components/documents/DocumentViewer').catch(() => ({
    default: () => <div>Document viewer not available</div>
  }))
);

const LazyPDFExport = lazy(() =>
  import('@/lib/services/pdfExport').then(module => ({ default: module }))
);

// Lazy load calendar components  
const LazyCalendarDisplay = lazy(() =>
  import('@/components/appointments/CalendarDisplay').then(module => ({ default: module.CalendarDisplay }))
);

// Lazy load rich text editor
const LazyRichTextEditor = lazy(() =>
  Promise.resolve().then(() => {
    // Fallback to simple textarea if rich editor not available
    return { default: ({ value, onChange, placeholder }: any) => (
      <textarea 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-32 p-3 border rounded-md"
      />
    )};
  })
);

// Wrapper components with suspense
export const LazyRevenueChartWrapper = (props: any) => (
  <Suspense fallback={<ChartSkeleton />}>
    <LazyRevenueChart {...props} />
  </Suspense>
);

export const LazyAnalyticsWidgetsWrapper = (props: any) => (
  <Suspense fallback={<ComponentSkeleton />}>
    <LazyAnalyticsWidgets {...props} />
  </Suspense>
);

export const LazyDocumentViewerWrapper = (props: any) => (
  <Suspense fallback={<ComponentSkeleton />}>
    <LazyDocumentViewer {...props} />
  </Suspense>
);

export const LazyCalendarDisplayWrapper = (props: any) => (
  <Suspense fallback={<ChartSkeleton />}>
    <LazyCalendarDisplay {...props} />
  </Suspense>
);

export const LazyRichTextEditorWrapper = (props: any) => (
  <Suspense fallback={<Skeleton className="h-32 w-full" />}>
    <LazyRichTextEditor {...props} />
  </Suspense>
);

// Dynamic loaders for heavy libraries
export const loadJsPDF = () => import('jspdf');
export const loadHtml2Canvas = () => import('html2canvas');
export const loadChartJS = () => import('chart.js');
export const loadRecharts = () => import('recharts');

// File upload utilities
export const loadFileUploadHelpers = () => import('@/lib/utils/fileUploadHelpers');

// Export utilities for dynamic imports
export const LazyComponentLoader = {
  loadJsPDF,
  loadHtml2Canvas,
  loadChartJS,
  loadRecharts,
  loadFileUploadHelpers,
};
