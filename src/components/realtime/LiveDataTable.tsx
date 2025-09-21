// Enhanced table component with live data and hover states
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRealtimeData } from '@/store/realtimeStore';
import { cn } from '@/lib/utils';
import { Search, ArrowUp, ArrowDown, MoreHorizontal } from 'lucide-react';

interface LiveDataTableProps<T = any> {
  data: T[];
  columns: {
    key: string;
    label: string;
    sortable?: boolean;
    render?: (value: any, row: T, index: number) => React.ReactNode;
    className?: string;
  }[];
  searchable?: boolean;
  searchPlaceholder?: string;
  onRowClick?: (row: T, index: number) => void;
  onRowHover?: (row: T | null, index?: number) => void;
  hoveredRowData?: any;
  gradientTheme?: 'primary' | 'secondary' | 'accent';
  maxHeight?: string;
  stickyHeader?: boolean;
  zebra?: boolean;
  compact?: boolean;
  loading?: boolean;
}

export function LiveDataTable<T = any>({
  data = [],
  columns,
  searchable = true,
  searchPlaceholder = 'Search...',
  onRowClick,
  onRowHover,
  hoveredRowData,
  gradientTheme = 'primary',
  maxHeight = '400px',
  stickyHeader = true,
  zebra = true,
  compact = false,
  loading = false,
}: LiveDataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);
  const [hoveredRowIndex, setHoveredRowIndex] = useState<number | null>(null);

  const filteredAndSortedData = useMemo(() => {
    let result = [...data];

    // Apply search filter
    if (searchQuery) {
      result = result.filter((item) =>
        Object.values(item as any).some((value) =>
          String(value).toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }

    // Apply sorting
    if (sortConfig) {
      result.sort((a, b) => {
        const aValue = (a as any)[sortConfig.key];
        const bValue = (b as any)[sortConfig.key];

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return result;
  }, [data, searchQuery, sortConfig]);

  const handleSort = (key: string) => {
    const column = columns.find((col) => col.key === key);
    if (!column?.sortable) return;

    setSortConfig((current) => {
      if (current?.key === key) {
        return {
          key,
          direction: current.direction === 'asc' ? 'desc' : 'asc',
        };
      }
      return { key, direction: 'asc' };
    });
  };

  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) return null;
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    );
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {searchable && (
          <div className="animate-pulse h-10 bg-gradient-subtle-primary rounded" />
        )}
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="animate-pulse h-12 bg-gradient-subtle-primary rounded"
              style={{ animationDelay: `${i * 0.1}s` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {searchable && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative"
        >
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-gradient-subtle-primary border-gradient-primary"
          />
        </motion.div>
      )}

      <div
        className={cn(
          'relative overflow-auto rounded-lg border bg-background/95 backdrop-blur-sm',
          stickyHeader && 'max-h-96'
        )}
        style={{ maxHeight }}
      >
        <Table>
          <TableHeader className={stickyHeader ? 'sticky top-0 bg-background z-10' : ''}>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={cn(
                    'font-medium transition-colors duration-200',
                    column.sortable && 'cursor-pointer hover:bg-gradient-subtle-primary',
                    column.className
                  )}
                  onClick={() => handleSort(column.key)}
                >
                  <div className="flex items-center gap-2">
                    {column.label}
                    {column.sortable && getSortIcon(column.key)}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          
          <TableBody>
            <AnimatePresence>
              {filteredAndSortedData.map((row, index) => (
                <motion.tr
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2, delay: index * 0.05 }}
                  className={cn(
                    'group transition-all duration-200 hover:shadow-sm',
                    zebra && index % 2 === 0 && 'bg-muted/30',
                    hoveredRowIndex === index && `bg-gradient-subtle-${gradientTheme}`,
                    onRowClick && 'cursor-pointer',
                    compact ? 'h-10' : 'h-12'
                  )}
                  onMouseEnter={() => {
                    setHoveredRowIndex(index);
                    onRowHover?.(row, index);
                  }}
                  onMouseLeave={() => {
                    setHoveredRowIndex(null);
                    onRowHover?.(null);
                  }}
                  onClick={() => onRowClick?.(row, index)}
                >
                  {columns.map((column) => (
                    <TableCell
                      key={column.key}
                      className={cn(
                        'transition-all duration-200',
                        hoveredRowIndex === index && 'font-medium',
                        compact ? 'py-2' : 'py-3',
                        column.className
                      )}
                    >
                      <motion.div
                        animate={{
                          scale: hoveredRowIndex === index ? 1.02 : 1,
                        }}
                        transition={{ duration: 0.1 }}
                      >
                        {column.render
                          ? column.render((row as any)[column.key], row, index)
                          : (row as any)[column.key]}
                      </motion.div>
                    </TableCell>
                  ))}
                </motion.tr>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>

        {filteredAndSortedData.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-center py-8 text-muted-foreground"
          >
            <div className="text-center">
              <div className="text-lg mb-2">No data found</div>
              <div className="text-sm">
                {searchQuery ? 'Try adjusting your search' : 'No records available'}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Table stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center justify-between text-xs text-muted-foreground"
      >
        <span>
          Showing {filteredAndSortedData.length} of {data.length} records
        </span>
        {hoveredRowIndex !== null && hoveredRowData && (
          <span className="text-gradient-primary font-medium">
            Row {hoveredRowIndex + 1}: {hoveredRowData}
          </span>
        )}
      </motion.div>
    </div>
  );
}

// Status badge component for table cells
export const StatusBadge: React.FC<{
  status: string;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
}> = ({ status, variant = 'default' }) => {
  const getVariantByStatus = (status: string) => {
    const lowercaseStatus = status.toLowerCase();
    if (lowercaseStatus.includes('active') || lowercaseStatus.includes('success')) {
      return 'default';
    }
    if (lowercaseStatus.includes('pending') || lowercaseStatus.includes('warning')) {
      return 'secondary';
    }
    if (lowercaseStatus.includes('failed') || lowercaseStatus.includes('error')) {
      return 'destructive';
    }
    return 'outline';
  };

  return (
    <Badge variant={variant === 'default' ? getVariantByStatus(status) : variant}>
      {status}
    </Badge>
  );
};

// Action button component for table cells
export const TableActionButton: React.FC<{
  onClick: () => void;
  icon?: React.ReactNode;
  label?: string;
  variant?: 'ghost' | 'outline' | 'default';
}> = ({ onClick, icon = <MoreHorizontal className="h-4 w-4" />, label, variant = 'ghost' }) => {
  return (
    <Button
      variant={variant}
      size="sm"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
    >
      {icon}
      {label && <span className="ml-1">{label}</span>}
    </Button>
  );
};
