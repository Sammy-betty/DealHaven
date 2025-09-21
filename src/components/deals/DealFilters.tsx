// Deal Filters Component
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Deal } from '@/hooks/useDeals';
import { Search, X, SlidersHorizontal } from 'lucide-react';

export interface DealFilterState {
  search?: string;
  stage?: string;
  status?: string;
  agent?: string;
  valueRange?: string;
}

interface DealFiltersProps {
  deals: Deal[];
  filters: DealFilterState;
  onFiltersChange: (filters: DealFilterState) => void;
  isLoading?: boolean;
  resultsCount: number;
}

const STAGE_OPTIONS = [
  { value: 'all', label: 'All Stages' },
  { value: 'lead', label: '🔍 Lead' },
  { value: 'qualified', label: '✅ Qualified' },
  { value: 'proposal', label: '📋 Proposal' },
  { value: 'negotiation', label: '💬 Negotiation' },
  { value: 'closed-won', label: '🎉 Closed Won' },
  { value: 'closed-lost', label: '❌ Closed Lost' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'on-hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const VALUE_RANGE_OPTIONS = [
  { value: 'all', label: 'All Values' },
  { value: '0-100k', label: 'Under $100K' },
  { value: '100k-500k', label: '$100K - $500K' },
  { value: '500k-1m', label: '$500K - $1M' },
  { value: '1m+', label: 'Over $1M' },
];

export function DealFilters({ 
  deals, 
  filters, 
  onFiltersChange, 
  isLoading, 
  resultsCount 
}: DealFiltersProps) {
  const [localFilters, setLocalFilters] = useState<DealFilterState>(filters);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Debounced search update
  useEffect(() => {
    const timer = setTimeout(() => {
      onFiltersChange(localFilters);
    }, 300);

    return () => clearTimeout(timer);
  }, [localFilters, onFiltersChange]);

  // Sync with external filter changes
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const updateFilter = (key: keyof DealFilterState, value: string | undefined) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const clearFilters = () => {
    const clearedFilters: DealFilterState = {};
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const hasActiveFilters = () => {
    return Boolean(
      localFilters.search ||
      (localFilters.stage && localFilters.stage !== 'all') ||
      (localFilters.status && localFilters.status !== 'all') ||
      (localFilters.agent && localFilters.agent !== 'all') ||
      (localFilters.valueRange && localFilters.valueRange !== 'all')
    );
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (localFilters.search) count++;
    if (localFilters.stage && localFilters.stage !== 'all') count++;
    if (localFilters.status && localFilters.status !== 'all') count++;
    if (localFilters.agent && localFilters.agent !== 'all') count++;
    if (localFilters.valueRange && localFilters.valueRange !== 'all') count++;
    return count;
  };

  // Get unique agents from deals
  const agents = Array.from(new Set(deals.map(deal => deal.assigned_agent).filter(Boolean)));
  const agentOptions = [
    { value: 'all', label: 'All Agents' },
    { value: 'unassigned', label: 'Unassigned' },
    ...agents.map(agent => ({ value: agent!, label: agent! }))
  ];

  return (
    <Card className="bg-gradient-subtle-primary border-gradient-primary">
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Primary Filters Row */}
          <div className="flex flex-col lg:flex-row gap-3 lg:gap-4">
            {/* Search */}
            <motion.div 
              className="flex-1 min-w-0"
              whileHover={{ scale: 1.01 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search deals by name, client, or notes..."
                  value={localFilters.search || ''}
                  onChange={(e) => updateFilter('search', e.target.value)}
                  className="pl-10 bg-background/50 transition-all duration-200 hover:border-primary/50 focus:scale-[1.01]"
                />
              </div>
            </motion.div>

            {/* Filter Controls Row */}
            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4">
              {/* Stage Filter */}
              <motion.div 
                className="w-full sm:w-40 lg:w-44"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Select
                  value={localFilters.stage || 'all'}
                  onValueChange={(value) => updateFilter('stage', value === 'all' ? undefined : value)}
                >
                  <SelectTrigger className="bg-background/50 transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Stages" />
                  </SelectTrigger>
                  <SelectContent>
                    {STAGE_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </motion.div>

              {/* Status Filter */}
              <motion.div 
                className="w-full sm:w-40 lg:w-44"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Select
                  value={localFilters.status || 'all'}
                  onValueChange={(value) => updateFilter('status', value === 'all' ? undefined : value)}
                >
                  <SelectTrigger className="bg-background/50 transition-all duration-200 hover:border-primary/50">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </motion.div>

              {/* Advanced Filters Toggle */}
              <div className="flex gap-2">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className={`transition-all duration-200 hover:bg-gradient-subtle-secondary hover:border-primary/50 ${
                      showAdvanced ? 'bg-gradient-subtle-secondary border-primary/50' : ''
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Filters</span>
                    <span className="sm:hidden">More</span>
                    {getActiveFilterCount() > 0 && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      >
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {getActiveFilterCount()}
                        </Badge>
                      </motion.div>
                    )}
                  </Button>
                </motion.div>

                {hasActiveFilters() && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, x: 10 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8, x: 10 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearFilters}
                      className="transition-all duration-200 hover:bg-gradient-subtle-danger hover:text-red-600 hover:border-red-300"
                    >
                      <X className="h-4 w-4 mr-1" />
                      <span className="hidden sm:inline">Clear</span>
                    </Button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          {/* Advanced Filters */}
          {showAdvanced && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="border-t pt-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Agent Filter */}
                  {agents.length > 0 && (
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    >
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Assigned Agent</label>
                        <Select
                          value={localFilters.agent || 'all'}
                          onValueChange={(value) => updateFilter('agent', value === 'all' ? undefined : value)}
                        >
                          <SelectTrigger className="bg-background/50 transition-all duration-200 hover:border-primary/50">
                            <SelectValue placeholder="All Agents" />
                          </SelectTrigger>
                          <SelectContent>
                            {agentOptions.map(option => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </motion.div>
                  )}

                  {/* Value Range Filter */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  >
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Deal Value</label>
                      <Select
                        value={localFilters.valueRange || 'all'}
                        onValueChange={(value) => updateFilter('valueRange', value === 'all' ? undefined : value)}
                      >
                        <SelectTrigger className="bg-background/50 transition-all duration-200 hover:border-primary/50">
                          <SelectValue placeholder="All Values" />
                        </SelectTrigger>
                        <SelectContent>
                          {VALUE_RANGE_OPTIONS.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Results Summary */}
          <motion.div 
            className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t"
            key={resultsCount}
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div>
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary"></div>
                  Loading deals...
                </div>
              ) : (
                `${resultsCount} ${resultsCount === 1 ? 'deal' : 'deals'} found`
              )}
            </div>
            
            {hasActiveFilters() && !isLoading && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-1"
              >
                <span>Filtered</span>
                <Badge variant="secondary" className="text-xs">
                  {getActiveFilterCount()}
                </Badge>
              </motion.div>
            )}
          </motion.div>
        </div>
      </CardContent>
    </Card>
  );
}

