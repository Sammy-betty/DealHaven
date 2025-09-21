// Finance Filters Component for Commissions and Invoices
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Commission, Invoice } from '@/hooks/useFinance';
import { 
  Search, 
  Filter, 
  X, 
  Calendar,
  DollarSign,
  User,
  FileText
} from 'lucide-react';

export interface CommissionFilterState {
  search?: string;
  status?: Commission['status'] | 'all';
  agent?: string;
  dateRange?: string;
  minAmount?: number;
  maxAmount?: number;
}

export interface InvoiceFilterState {
  search?: string;
  status?: Invoice['status'] | 'all';
  dateRange?: string;
  minAmount?: number;
  maxAmount?: number;
}

interface CommissionFiltersProps {
  commissions: Commission[];
  filters: CommissionFilterState;
  onFiltersChange: (filters: CommissionFilterState) => void;
}

interface InvoiceFiltersProps {
  invoices: Invoice[];
  filters: InvoiceFilterState;
  onFiltersChange: (filters: InvoiceFilterState) => void;
}

const COMMISSION_STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const INVOICE_STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'cancelled', label: 'Cancelled' },
];

const DATE_RANGE_OPTIONS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
];

export function CommissionFilters({ commissions, filters, onFiltersChange }: CommissionFiltersProps) {
  const [localFilters, setLocalFilters] = useState<CommissionFilterState>(filters);

  // Get unique agents from commissions
  const uniqueAgents = Array.from(new Set(commissions.map(c => c.agent_name))).sort();

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      onFiltersChange(localFilters);
    }, 300);

    return () => clearTimeout(timer);
  }, [localFilters, onFiltersChange]);

  const updateFilter = (key: keyof CommissionFilterState, value: any) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value === 'all' ? undefined : value
    }));
  };

  const clearFilters = () => {
    const clearedFilters = {};
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const hasActiveFilters = Object.keys(localFilters).some(key => 
    localFilters[key as keyof CommissionFilterState] !== undefined && 
    localFilters[key as keyof CommissionFilterState] !== ''
  );

  // Calculate filtered results count
  const filteredCommissions = commissions.filter(commission => {
    if (localFilters.search) {
      const searchLower = localFilters.search.toLowerCase();
      if (!commission.deal_title.toLowerCase().includes(searchLower) &&
          !commission.client_name.toLowerCase().includes(searchLower) &&
          !commission.agent_name.toLowerCase().includes(searchLower)) {
        return false;
      }
    }

    if (localFilters.status && localFilters.status !== 'all' && commission.status !== localFilters.status) {
      return false;
    }

    if (localFilters.agent && commission.agent_name !== localFilters.agent) {
      return false;
    }

    if (localFilters.minAmount && commission.commission_amount < localFilters.minAmount) {
      return false;
    }

    if (localFilters.maxAmount && commission.commission_amount > localFilters.maxAmount) {
      return false;
    }

    if (localFilters.dateRange && localFilters.dateRange !== 'all') {
      const dueDate = new Date(commission.due_date);
      const now = new Date();
      
      switch (localFilters.dateRange) {
        case 'today':
          if (dueDate.toDateString() !== now.toDateString()) return false;
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (dueDate < weekAgo || dueDate > now) return false;
          break;
        case 'month':
          if (dueDate.getMonth() !== now.getMonth() || dueDate.getFullYear() !== now.getFullYear()) return false;
          break;
        case 'quarter':
          const quarter = Math.floor(now.getMonth() / 3);
          const commissionQuarter = Math.floor(dueDate.getMonth() / 3);
          if (commissionQuarter !== quarter || dueDate.getFullYear() !== now.getFullYear()) return false;
          break;
        case 'year':
          if (dueDate.getFullYear() !== now.getFullYear()) return false;
          break;
      }
    }

    return true;
  });

  const totalValue = filteredCommissions.reduce((sum, c) => sum + c.commission_amount, 0);

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {/* Search and Primary Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search commissions by deal, client, or agent..."
            value={localFilters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="flex gap-2">
          <Select
            value={localFilters.status || 'all'}
            onValueChange={(value) => updateFilter('status', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {COMMISSION_STATUS_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={localFilters.agent || 'all'}
            onValueChange={(value) => updateFilter('agent', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agents</SelectItem>
              {uniqueAgents.map(agent => (
                <SelectItem key={agent} value={agent}>
                  {agent}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={localFilters.dateRange || 'all'}
            onValueChange={(value) => updateFilter('dateRange', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGE_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Amount Range Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Amount Range:</span>
          <Input
            type="number"
            placeholder="Min"
            value={localFilters.minAmount || ''}
            onChange={(e) => updateFilter('minAmount', e.target.value ? parseFloat(e.target.value) : undefined)}
            className="w-24"
          />
          <span className="text-muted-foreground">-</span>
          <Input
            type="number"
            placeholder="Max"
            value={localFilters.maxAmount || ''}
            onChange={(e) => updateFilter('maxAmount', e.target.value ? parseFloat(e.target.value) : undefined)}
            className="w-24"
          />
        </div>

        <div className="flex items-center gap-4 ml-auto">
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Clear Filters
            </Button>
          )}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between py-2 border-t">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="font-medium">
            {filteredCommissions.length} commission{filteredCommissions.length !== 1 ? 's' : ''} found
          </Badge>
          <Badge variant="secondary" className="font-medium">
            Total: ${totalValue.toLocaleString()}
          </Badge>
        </div>
        
        {hasActiveFilters && (
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filters active</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function InvoiceFilters({ invoices, filters, onFiltersChange }: InvoiceFiltersProps) {
  const [localFilters, setLocalFilters] = useState<InvoiceFilterState>(filters);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      onFiltersChange(localFilters);
    }, 300);

    return () => clearTimeout(timer);
  }, [localFilters, onFiltersChange]);

  const updateFilter = (key: keyof InvoiceFilterState, value: any) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value === 'all' ? undefined : value
    }));
  };

  const clearFilters = () => {
    const clearedFilters = {};
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const hasActiveFilters = Object.keys(localFilters).some(key => 
    localFilters[key as keyof InvoiceFilterState] !== undefined && 
    localFilters[key as keyof InvoiceFilterState] !== ''
  );

  // Calculate filtered results count
  const filteredInvoices = invoices.filter(invoice => {
    if (localFilters.search) {
      const searchLower = localFilters.search.toLowerCase();
      if (!invoice.client_name.toLowerCase().includes(searchLower) &&
          !invoice.invoice_number.toLowerCase().includes(searchLower) &&
          !invoice.description.toLowerCase().includes(searchLower)) {
        return false;
      }
    }

    if (localFilters.status && localFilters.status !== 'all' && invoice.status !== localFilters.status) {
      return false;
    }

    if (localFilters.minAmount && invoice.total_amount < localFilters.minAmount) {
      return false;
    }

    if (localFilters.maxAmount && invoice.total_amount > localFilters.maxAmount) {
      return false;
    }

    if (localFilters.dateRange && localFilters.dateRange !== 'all') {
      const dueDate = new Date(invoice.due_date);
      const now = new Date();
      
      switch (localFilters.dateRange) {
        case 'today':
          if (dueDate.toDateString() !== now.toDateString()) return false;
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (dueDate < weekAgo || dueDate > now) return false;
          break;
        case 'month':
          if (dueDate.getMonth() !== now.getMonth() || dueDate.getFullYear() !== now.getFullYear()) return false;
          break;
        case 'quarter':
          const quarter = Math.floor(now.getMonth() / 3);
          const invoiceQuarter = Math.floor(dueDate.getMonth() / 3);
          if (invoiceQuarter !== quarter || dueDate.getFullYear() !== now.getFullYear()) return false;
          break;
        case 'year':
          if (dueDate.getFullYear() !== now.getFullYear()) return false;
          break;
      }
    }

    return true;
  });

  const totalValue = filteredInvoices.reduce((sum, i) => sum + i.total_amount, 0);

  return (
    <motion.div
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      {/* Search and Primary Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search invoices by client, number, or description..."
            value={localFilters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="flex gap-2">
          <Select
            value={localFilters.status || 'all'}
            onValueChange={(value) => updateFilter('status', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {INVOICE_STATUS_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={localFilters.dateRange || 'all'}
            onValueChange={(value) => updateFilter('dateRange', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Date Range" />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGE_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Amount Range Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Amount Range:</span>
          <Input
            type="number"
            placeholder="Min"
            value={localFilters.minAmount || ''}
            onChange={(e) => updateFilter('minAmount', e.target.value ? parseFloat(e.target.value) : undefined)}
            className="w-24"
          />
          <span className="text-muted-foreground">-</span>
          <Input
            type="number"
            placeholder="Max"
            value={localFilters.maxAmount || ''}
            onChange={(e) => updateFilter('maxAmount', e.target.value ? parseFloat(e.target.value) : undefined)}
            className="w-24"
          />
        </div>

        <div className="flex items-center gap-4 ml-auto">
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Clear Filters
            </Button>
          )}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between py-2 border-t">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="font-medium">
            {filteredInvoices.length} invoice{filteredInvoices.length !== 1 ? 's' : ''} found
          </Badge>
          <Badge variant="secondary" className="font-medium">
            Total: ${totalValue.toLocaleString()}
          </Badge>
        </div>
        
        {hasActiveFilters && (
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filters active</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

