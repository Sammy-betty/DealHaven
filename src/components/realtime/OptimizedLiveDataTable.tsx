import React, { useState, useMemo, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  useVirtualization, 
  useDebounce, 
  useThrottle, 
  usePerformanceMonitor,
  useMemoryOptimizedData 
} from '@/lib/performance/optimizations';
import { Search, ChevronUp, ChevronDown, Activity } from 'lucide-react';
import "@/styles/gradients.css";

export interface TableColumn<T = any> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, item: T) => React.ReactNode;
}

interface OptimizedLiveDataTableProps<T = any> {
  data: T[];
  columns: TableColumn<T>[];
  searchable?: boolean;
  searchPlaceholder?: string;
  onRowHover?: (item: T | null) => void;
  hoveredRowData?: string | null;
  gradientTheme?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'neutral';
  maxHeight?: string;
  loading?: boolean;
  itemHeight?: number;
  enableVirtualization?: boolean;
  maxItems?: number;
}

// Memoized row component for performance
const TableRow = memo<{
  item: any;
  columns: TableColumn[];
  index: number;
  onHover: (item: any | null) => void;
  gradientTheme: string;
}>(({ item, columns, index, onHover, gradientTheme }) => {
  const handleMouseEnter = useCallback(() => onHover(item), [item, onHover]);
  const handleMouseLeave = useCallback(() => onHover(null), [onHover]);

  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.02 }}
      className={`border-b hover:bg-gradient-subtle-${gradientTheme} transition-colors cursor-pointer`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {columns.map((column) => (
        <td key={column.key} className="p-3 text-sm">
          {column.render 
            ? column.render(item[column.key], item)
            : item[column.key]?.toString() || '—'
          }
        </td>
      ))}
    </motion.tr>
  );
});

TableRow.displayName = 'TableRow';

// Memoized header component
const TableHeader = memo<{
  columns: TableColumn[];
  sortColumn: string | null;
  sortDirection: 'asc' | 'desc';
  onSort: (column: string) => void;
  gradientTheme: string;
}>(({ columns, sortColumn, sortDirection, onSort, gradientTheme }) => (
  <thead className={`bg-gradient-subtle-${gradientTheme}`}>
    <tr>
      {columns.map((column) => (
        <th
          key={column.key}
          className={`p-3 text-left text-sm font-medium text-muted-foreground ${
            column.sortable ? 'cursor-pointer hover:text-foreground' : ''
          }`}
          onClick={column.sortable ? () => onSort(column.key) : undefined}
        >
          <div className="flex items-center gap-2">
            {column.label}
            {column.sortable && (
              <div className="flex flex-col">
                <ChevronUp 
                  className={`h-3 w-3 ${
                    sortColumn === column.key && sortDirection === 'asc' 
                      ? 'text-foreground' 
                      : 'text-muted-foreground/50'
                  }`} 
                />
                <ChevronDown 
                  className={`h-3 w-3 -mt-1 ${
                    sortColumn === column.key && sortDirection === 'desc' 
                      ? 'text-foreground' 
                      : 'text-muted-foreground/50'
                  }`} 
                />
              </div>
            )}
          </div>
        </th>
      ))}
    </tr>
  </thead>
));

TableHeader.displayName = 'TableHeader';

export function OptimizedLiveDataTable<T = any>({
  data,
  columns,
  searchable = false,
  searchPlaceholder = "Search...",
  onRowHover,
  hoveredRowData,
  gradientTheme = 'primary',
  maxHeight = '400px',
  loading = false,
  itemHeight = 60,
  enableVirtualization = true,
  maxItems = 1000
}: OptimizedLiveDataTableProps<T>) {
  const { measurePerformance, renderCount } = usePerformanceMonitor('OptimizedLiveDataTable');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Optimize data with memory limits
  const optimizedData = useMemoryOptimizedData(data, maxItems);

  // Debounce search input
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Throttle hover events
  const throttledOnRowHover = useThrottle(
    useCallback((item: T | null) => {
      onRowHover?.(item);
    }, [onRowHover]),
    100
  );

  // Memoized filtered and sorted data
  const processedData = useMemo(() => {
    measurePerformance('dataProcessing', () => {
      let filtered = optimizedData;

      // Apply search filter
      if (debouncedSearch && searchable) {
        const query = debouncedSearch.toLowerCase();
        filtered = filtered.filter((item: any) =>
          Object.values(item).some((value: any) =>
            value?.toString().toLowerCase().includes(query)
          )
        );
      }

      // Apply sorting
      if (sortColumn) {
        filtered = [...filtered].sort((a: any, b: any) => {
          const aValue = a[sortColumn];
          const bValue = b[sortColumn];
          
          if (aValue === bValue) return 0;
          
          const comparison = aValue > bValue ? 1 : -1;
          return sortDirection === 'asc' ? comparison : -comparison;
        });
      }

      return filtered;
    });

    return optimizedData;
  }, [optimizedData, debouncedSearch, sortColumn, sortDirection, searchable, measurePerformance]);

  // Virtualization for large datasets
  const {
    visibleItems,
    totalHeight,
    offsetY,
    visibleRange,
    setScrollTop
  } = useVirtualization(processedData, {
    itemHeight,
    containerHeight: parseInt(maxHeight) || 400,
    overscan: 5
  });

  // Handle sort
  const handleSort = useCallback((column: string) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  }, [sortColumn]);

  // Handle scroll for virtualization
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (enableVirtualization) {
      setScrollTop(e.currentTarget.scrollTop);
    }
  }, [enableVirtualization, setScrollTop]);

  // Loading skeleton
  if (loading) {
    return (
      <Card className={`bg-gradient-subtle-${gradientTheme} border-gradient-${gradientTheme}`}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 animate-pulse" />
            Loading data...
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const itemsToRender = enableVirtualization ? visibleItems : processedData;

  return (
    <Card className={`bg-gradient-subtle-${gradientTheme} border-gradient-${gradientTheme}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className={`text-gradient-${gradientTheme}`}>
            {processedData.length} items
            {import.meta.env.DEV && (
              <span className="text-xs text-muted-foreground ml-2">
                (renders: {renderCount})
              </span>
            )}
          </CardTitle>
          
          {hoveredRowData && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`text-sm bg-gradient-${gradientTheme} text-white px-3 py-1 rounded-full`}
            >
              {hoveredRowData}
            </motion.div>
          )}
        </div>
        
        {searchable && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`pl-10 bg-gradient-subtle-secondary border-gradient-secondary`}
            />
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        <div 
          className="relative overflow-auto"
          style={{ maxHeight }}
          onScroll={handleScroll}
        >
          {enableVirtualization && (
            <div style={{ height: totalHeight, position: 'relative' }}>
              <div style={{ transform: `translateY(${offsetY}px)` }}>
                <table className="w-full">
                  <TableHeader
                    columns={columns}
                    sortColumn={sortColumn}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    gradientTheme={gradientTheme}
                  />
                  <tbody>
                    <AnimatePresence mode="popLayout">
                      {itemsToRender.map((item: any, index: number) => (
                        <TableRow
                          key={item.id || `row-${visibleRange.startIndex + index}`}
                          item={item}
                          columns={columns}
                          index={index}
                          onHover={throttledOnRowHover}
                          gradientTheme={gradientTheme}
                        />
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </div>
          ) || (
            <table className="w-full">
              <TableHeader
                columns={columns}
                sortColumn={sortColumn}
                sortDirection={sortDirection}
                onSort={handleSort}
                gradientTheme={gradientTheme}
              />
              <tbody>
                <AnimatePresence mode="popLayout">
                  {itemsToRender.map((item: any, index: number) => (
                    <TableRow
                      key={item.id || `row-${index}`}
                      item={item}
                      columns={columns}
                      index={index}
                      onHover={throttledOnRowHover}
                      gradientTheme={gradientTheme}
                    />
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
          
          {processedData.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No data found
              {searchQuery && ` matching "${searchQuery}"`}
            </div>
          )}
        </div>
        
        {processedData.length > maxItems && (
          <div className="mt-4 text-center text-sm text-muted-foreground">
            Showing {Math.min(processedData.length, maxItems)} of {data.length} items
            <br />
            <span className="text-xs">Data limited for performance</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
