import React, { useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

export interface VirtualizedColumn<T> {
  key: string;
  header: string;
  width?: number;
  render: (item: T) => React.ReactNode;
  sortable?: boolean;
}

interface VirtualizedTableProps<T> {
  data: T[];
  columns: VirtualizedColumn<T>[];
  className?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  rowHeight?: number;
  estimateSize?: number;
  getRowId?: (item: T) => string;
  onRowClick?: (item: T) => void;
}

export function VirtualizedTable<T>({
  data,
  columns,
  className,
  searchable = false,
  searchPlaceholder = "Search...",
  rowHeight = 80,
  estimateSize = 80,
  getRowId = (item: T, index: number) => index.toString(),
  onRowClick,
}: VirtualizedTableProps<T>) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sortConfig, setSortConfig] = React.useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);

  const parentRef = React.useRef<HTMLDivElement>(null);

  // Filter data based on search query
  const filteredData = useMemo(() => {
    if (!searchQuery) return data;
    
    return data.filter((item) => {
      return columns.some(column => {
        const cellContent = column.render(item);
        if (typeof cellContent === 'string') {
          return cellContent.toLowerCase().includes(searchQuery.toLowerCase());
        }
        return false;
      });
    });
  }, [data, searchQuery, columns]);

  // Sort data
  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;

    return [...filteredData].sort((a, b) => {
      const column = columns.find(col => col.key === sortConfig.key);
      if (!column) return 0;

      const aValue = column.render(a);
      const bValue = column.render(b);

      // Simple string comparison for now
      const aStr = typeof aValue === 'string' ? aValue : String(aValue);
      const bStr = typeof bValue === 'string' ? bValue : String(bValue);

      if (sortConfig.direction === 'asc') {
        return aStr.localeCompare(bStr);
      } else {
        return bStr.localeCompare(aStr);
      }
    });
  }, [filteredData, sortConfig, columns]);

  const rowVirtualizer = useVirtualizer({
    count: sortedData.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize,
    overscan: 10,
  });

  const handleSort = (columnKey: string) => {
    const column = columns.find(col => col.key === columnKey);
    if (!column?.sortable) return;

    setSortConfig(prev => {
      if (prev?.key === columnKey) {
        return prev.direction === 'asc' 
          ? { key: columnKey, direction: 'desc' }
          : null;
      }
      return { key: columnKey, direction: 'asc' };
    });
  };

  const getSortIcon = (columnKey: string) => {
    if (sortConfig?.key !== columnKey) return null;
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  return (
    <div className={cn("border rounded-lg bg-background", className)}>
      {/* Search Bar */}
      {searchable && (
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      )}

      {/* Table Header */}
      <div className="grid border-b bg-muted/50" style={{
        gridTemplateColumns: columns.map(col => col.width ? `${col.width}px` : '1fr').join(' ')
      }}>
        {columns.map((column) => (
          <div
            key={column.key}
            className={cn(
              "p-4 text-sm font-medium text-left",
              column.sortable && "cursor-pointer hover:bg-muted/80 select-none"
            )}
            onClick={() => handleSort(column.key)}
          >
            <div className="flex items-center gap-2">
              {column.header}
              {column.sortable && (
                <span className="text-xs text-muted-foreground">
                  {getSortIcon(column.key) || '↕'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Virtualized Table Body */}
      <div
        ref={parentRef}
        className="relative overflow-auto"
        style={{ height: '600px' }}
      >
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualItem) => {
            const item = sortedData[virtualItem.index];
            const itemId = getRowId(item, virtualItem.index);

            return (
              <div
                key={itemId}
                className={cn(
                  "absolute top-0 left-0 w-full grid border-b hover:bg-muted/50 transition-colors",
                  onRowClick && "cursor-pointer"
                )}
                style={{
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`,
                  gridTemplateColumns: columns.map(col => col.width ? `${col.width}px` : '1fr').join(' ')
                }}
                onClick={() => onRowClick?.(item)}
              >
                {columns.map((column) => (
                  <div
                    key={column.key}
                    className="p-4 flex items-center text-sm overflow-hidden"
                  >
                    {column.render(item)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer with count */}
      <div className="p-3 border-t bg-muted/20 text-sm text-muted-foreground text-center">
        Showing {sortedData.length} of {data.length} items
        {searchQuery && ` (filtered by "${searchQuery}")`}
      </div>
    </div>
  );
}
