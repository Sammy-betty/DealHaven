// Appointment Filters Component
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
import { Appointment } from '@/hooks/useAppointments';
import { 
  Search, 
  Filter, 
  X, 
  Calendar,
  User,
  MapPin,
  Building,
  Clock,
  CheckCircle
} from 'lucide-react';

export interface AppointmentFilterState {
  search?: string;
  status?: Appointment['status'] | 'all';
  type?: Appointment['appointment_type'] | 'all';
  agent?: string;
  dateRange?: 'today' | 'week' | 'month' | 'all';
  location?: string;
  sortBy?: 'start_time' | 'client_name' | 'status' | 'created_at';
  sortOrder?: 'asc' | 'desc';
}

interface AppointmentFiltersProps {
  appointments: Appointment[];
  filters: AppointmentFilterState;
  onFiltersChange: (filters: AppointmentFilterState) => void;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses', color: 'text-gray-600' },
  { value: 'scheduled', label: 'Scheduled', color: 'text-blue-600' },
  { value: 'confirmed', label: 'Confirmed', color: 'text-green-600' },
  { value: 'completed', label: 'Completed', color: 'text-purple-600' },
  { value: 'cancelled', label: 'Cancelled', color: 'text-red-600' },
  { value: 'no-show', label: 'No Show', color: 'text-orange-600' },
];

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Types' },
  { value: 'showing', label: 'Property Showing' },
  { value: 'consultation', label: 'Consultation' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'inspection', label: 'Inspection' },
  { value: 'closing', label: 'Closing' },
  { value: 'other', label: 'Other' },
];

const DATE_RANGE_OPTIONS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
];

const SORT_OPTIONS = [
  { value: 'start_time', label: 'Date & Time' },
  { value: 'client_name', label: 'Client Name' },
  { value: 'status', label: 'Status' },
  { value: 'created_at', label: 'Created Date' },
];

export function AppointmentFilters({ appointments, filters, onFiltersChange }: AppointmentFiltersProps) {
  const [localFilters, setLocalFilters] = useState<AppointmentFilterState>(filters);

  // Get unique agents and locations from appointments
  const uniqueAgents = Array.from(new Set(appointments.map(a => a.assigned_agent).filter(Boolean))).sort();
  const uniqueLocations = Array.from(new Set(appointments.map(a => a.location).filter(Boolean))).sort();

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      onFiltersChange(localFilters);
    }, 300);

    return () => clearTimeout(timer);
  }, [localFilters, onFiltersChange]);

  const updateFilter = (key: keyof AppointmentFilterState, value: any) => {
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
    localFilters[key as keyof AppointmentFilterState] !== undefined && 
    localFilters[key as keyof AppointmentFilterState] !== ''
  );

  // Calculate filtered results count
  const filteredAppointments = appointments.filter(appointment => {
    // Search filter
    if (localFilters.search) {
      const searchLower = localFilters.search.toLowerCase();
      if (!appointment.title.toLowerCase().includes(searchLower) &&
          !appointment.client_name.toLowerCase().includes(searchLower) &&
          !(appointment.location?.toLowerCase().includes(searchLower)) &&
          !(appointment.notes?.toLowerCase().includes(searchLower))) {
        return false;
      }
    }

    // Status filter
    if (localFilters.status && localFilters.status !== 'all' && appointment.status !== localFilters.status) {
      return false;
    }

    // Type filter
    if (localFilters.type && localFilters.type !== 'all' && appointment.appointment_type !== localFilters.type) {
      return false;
    }

    // Agent filter
    if (localFilters.agent && appointment.assigned_agent !== localFilters.agent) {
      return false;
    }

    // Location filter
    if (localFilters.location && appointment.location !== localFilters.location) {
      return false;
    }

    // Date range filter
    if (localFilters.dateRange && localFilters.dateRange !== 'all') {
      const appointmentDate = new Date(appointment.start_time);
      const now = new Date();
      
      switch (localFilters.dateRange) {
        case 'today':
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
          if (appointmentDate < today || appointmentDate >= tomorrow) return false;
          break;
        case 'week':
          const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
          const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
          if (appointmentDate < weekStart || appointmentDate >= weekEnd) return false;
          break;
        case 'month':
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
          const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
          if (appointmentDate < monthStart || appointmentDate >= monthEnd) return false;
          break;
      }
    }

    return true;
  });

  // Sort filtered appointments
  const sortedAppointments = [...filteredAppointments].sort((a, b) => {
    if (!localFilters.sortBy) return 0;

    let aValue: any = a[localFilters.sortBy];
    let bValue: any = b[localFilters.sortBy];

    // Handle date sorting
    if (localFilters.sortBy === 'start_time' || localFilters.sortBy === 'created_at') {
      aValue = new Date(aValue).getTime();
      bValue = new Date(bValue).getTime();
    }

    // Handle string sorting
    if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = bValue.toLowerCase();
    }

    const order = localFilters.sortOrder === 'desc' ? -1 : 1;

    if (aValue < bValue) return -1 * order;
    if (aValue > bValue) return 1 * order;
    return 0;
  });

  // Calculate statistics for filtered results
  const todayAppointments = sortedAppointments.filter(apt => {
    const aptDate = new Date(apt.start_time);
    const today = new Date();
    return aptDate.toDateString() === today.toDateString();
  }).length;

  const upcomingAppointments = sortedAppointments.filter(apt => {
    const aptDate = new Date(apt.start_time);
    return aptDate > new Date();
  }).length;

  const completedAppointments = sortedAppointments.filter(apt => 
    apt.status === 'completed'
  ).length;

  const avgDuration = sortedAppointments.length > 0 
    ? Math.round(sortedAppointments.reduce((sum, apt) => sum + (apt.duration || 60), 0) / sortedAppointments.length)
    : 0;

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
            placeholder="Search appointments by title, client, location, or notes..."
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
              {STATUS_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex items-center gap-2">
                    <CheckCircle className={`h-4 w-4 ${option.color}`} />
                    {option.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={localFilters.type || 'all'}
            onValueChange={(value) => updateFilter('type', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              {TYPE_OPTIONS.map(option => (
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
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Date" />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGE_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {option.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Secondary Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="flex items-center gap-2">
          {uniqueAgents.length > 0 && (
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
                  <SelectItem key={agent} value={agent!}>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {agent}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {uniqueLocations.length > 0 && (
            <Select
              value={localFilters.location || 'all'}
              onValueChange={(value) => updateFilter('location', value)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {uniqueLocations.map(location => (
                  <SelectItem key={location} value={location!}>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {location}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Sorting Options */}
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm font-medium text-gray-700">Sort by:</span>
          <Select
            value={localFilters.sortBy || 'start_time'}
            onValueChange={(value) => updateFilter('sortBy', value)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={localFilters.sortOrder || 'asc'}
            onValueChange={(value) => updateFilter('sortOrder', value)}
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Order" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="asc">Ascending</SelectItem>
              <SelectItem value="desc">Descending</SelectItem>
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between py-2 border-t">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="font-medium">
            {filteredAppointments.length} appointment{filteredAppointments.length !== 1 ? 's' : ''} found
          </Badge>
          <Badge variant="secondary" className="font-medium">
            {todayAppointments} today
          </Badge>
          <Badge variant="secondary" className="font-medium">
            {upcomingAppointments} upcoming
          </Badge>
          <Badge variant="secondary" className="font-medium">
            {completedAppointments} completed
          </Badge>
        </div>
        
        {hasActiveFilters && (
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filters active</span>
          </div>
        )}
      </div>

      {/* Quick Stats for Filtered Results */}
      {filteredAppointments.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-lg font-bold text-blue-600">
              {todayAppointments}
            </div>
            <div className="text-xs text-muted-foreground">Today</div>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-lg font-bold text-green-600">
              {upcomingAppointments}
            </div>
            <div className="text-xs text-muted-foreground">Upcoming</div>
          </div>
          <div className="text-center p-3 bg-purple-50 rounded-lg">
            <div className="text-lg font-bold text-purple-600">
              {completedAppointments}
            </div>
            <div className="text-xs text-muted-foreground">Completed</div>
          </div>
          <div className="text-center p-3 bg-orange-50 rounded-lg">
            <div className="text-lg font-bold text-orange-600">
              {avgDuration}
            </div>
            <div className="text-xs text-muted-foreground">Avg Minutes</div>
          </div>
        </div>
      )}
    </motion.div>
  );
}





