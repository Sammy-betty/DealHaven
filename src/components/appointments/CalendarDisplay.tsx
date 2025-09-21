// Enhanced Calendar Display Component
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Appointment } from '@/hooks/useAppointments';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  MapPin,
  User,
  Phone,
  Mail,
  Plus,
  Grid,
  List
} from 'lucide-react';
import { format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths
} from 'date-fns';

interface CalendarDisplayProps {
  appointments: Appointment[];
  onAppointmentClick: (appointment: Appointment) => void;
  onDateClick: (date: Date) => void;
  onAddAppointment: () => void;
  selectedDate?: Date;
  className?: string;
}

type ViewMode = 'month' | 'week' | 'day';

export function CalendarDisplay({
  appointments,
  onAppointmentClick,
  onDateClick,
  onAddAppointment,
  selectedDate = new Date(),
  className = ''
}: CalendarDisplayProps) {
  const [currentDate, setCurrentDate] = useState(selectedDate);
  const [viewMode, setViewMode] = useState<ViewMode>('month');

  // Generate calendar days for the current month
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);

    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentDate]);

  // Group appointments by date
  const appointmentsByDate = useMemo(() => {
    const grouped: Record<string, Appointment[]> = {};
    
    appointments.forEach(appointment => {
      const dateKey = format(new Date(appointment.start_time), 'yyyy-MM-dd');
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(appointment);
    });

    // Sort appointments by start time for each date
    Object.keys(grouped).forEach(dateKey => {
      grouped[dateKey].sort((a, b) => 
        new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
      );
    });

    return grouped;
  }, [appointments]);

  const getAppointmentsForDate = (date: Date) => {
    const dateKey = format(date, 'yyyy-MM-dd');
    return appointmentsByDate[dateKey] || [];
  };

  const getStatusColor = (status: Appointment['status']) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-500 text-white';
      case 'confirmed': return 'bg-green-500 text-white';
      case 'completed': return 'bg-purple-500 text-white';
      case 'cancelled': return 'bg-red-500 text-white';
      case 'no-show': return 'bg-orange-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getTypeIcon = (type: Appointment['appointment_type']) => {
    switch (type) {
      case 'showing': return '🏠';
      case 'consultation': return '💼';
      case 'meeting': return '🤝';
      case 'inspection': return '🔍';
      case 'closing': return '✅';
      default: return '📅';
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => 
      direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    onDateClick(date);
  };

  const renderCalendarDay = (date: Date, index: number) => {
    const dayAppointments = getAppointmentsForDate(date);
    const isCurrentMonth = isSameMonth(date, currentDate);
    const isDayToday = isToday(date);
    const isSelected = selectedDate && isSameDay(date, selectedDate);

    return (
      <motion.div
        key={date.toISOString()}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, delay: index * 0.01 }}
        className={`min-h-[120px] border border-gray-200 p-2 cursor-pointer transition-all duration-200 ${
          isCurrentMonth ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 opacity-60'
        } ${isDayToday ? 'ring-2 ring-blue-500' : ''} ${
          isSelected ? 'bg-blue-50 border-blue-300' : ''
        }`}
        onClick={() => handleDateClick(date)}
        whileHover={{ scale: 1.02 }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className={`text-sm font-medium ${
            isDayToday ? 'text-blue-600 font-bold' : 
            isCurrentMonth ? 'text-gray-900' : 'text-gray-400'
          }`}>
            {format(date, 'd')}
          </span>
          {dayAppointments.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {dayAppointments.length}
            </Badge>
          )}
        </div>

        <div className="space-y-1">
          <AnimatePresence>
            {dayAppointments.slice(0, 3).map((appointment, idx) => (
              <motion.div
                key={appointment.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, delay: idx * 0.05 }}
                className={`text-xs p-1 rounded cursor-pointer transition-all duration-200 ${getStatusColor(appointment.status)}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onAppointmentClick(appointment);
                }}
                whileHover={{ scale: 1.05 }}
              >
                <div className="flex items-center gap-1">
                  <span>{getTypeIcon(appointment.appointment_type)}</span>
                  <span className="truncate font-medium">
                    {format(new Date(appointment.start_time), 'HH:mm')}
                  </span>
                </div>
                <div className="truncate opacity-90">
                  {appointment.title}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {dayAppointments.length > 3 && (
            <div className="text-xs text-gray-500 text-center py-1">
              +{dayAppointments.length - 3} more
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  const renderDayView = () => {
    const dayAppointments = getAppointmentsForDate(currentDate);
    
    return (
      <div className="space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-semibold">
            {format(currentDate, 'EEEE, MMMM d, yyyy')}
          </h3>
          <p className="text-sm text-muted-foreground">
            {dayAppointments.length} appointment{dayAppointments.length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="space-y-3">
          <AnimatePresence>
            {dayAppointments.map((appointment, index) => (
              <motion.div
                key={appointment.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="border rounded-lg p-4 hover:shadow-md transition-all cursor-pointer"
                onClick={() => onAppointmentClick(appointment)}
                whileHover={{ scale: 1.02 }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">
                      {getTypeIcon(appointment.appointment_type)}
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-semibold">{appointment.title}</h4>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {format(new Date(appointment.start_time), 'h:mm a')} - 
                          {format(new Date(appointment.end_time), 'h:mm a')}
                        </div>
                        {appointment.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {appointment.location}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src="" alt={appointment.client_name} />
                          <AvatarFallback className="text-xs">
                            {appointment.client_name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{appointment.client_name}</span>
                      </div>
                    </div>
                  </div>
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {dayAppointments.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No appointments today
              </h3>
              <p className="text-muted-foreground mb-4">
                Schedule a new appointment to get started.
              </p>
              <Button onClick={onAddAppointment}>
                <Plus className="h-4 w-4 mr-2" />
                Add Appointment
              </Button>
            </motion.div>
          )}
        </div>
      </div>
    );
  };

  return (
    <Card className={`h-full ${className}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Calendar
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
              <Button
                variant={viewMode === 'month' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('month')}
                className="h-8 px-3"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'day' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('day')}
                className="h-8 px-3"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            {/* Navigation */}
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateMonth('prev')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="min-w-[80px]"
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateMonth('next')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <Button size="sm" onClick={onAddAppointment}>
              <Plus className="h-4 w-4 mr-2" />
              Add
            </Button>
          </div>
        </div>

        {viewMode === 'month' && (
          <div className="text-center">
            <h2 className="text-xl font-semibold">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {appointments.length} total appointment{appointments.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {viewMode === 'month' ? (
          <div className="p-4">
            {/* Calendar Header */}
            <div className="grid grid-cols-7 gap-0 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-0 border-l border-t border-gray-200">
              {calendarDays.map((date, index) => renderCalendarDay(date, index))}
            </div>
          </div>
        ) : (
          <div className="p-4">
            {renderDayView()}
          </div>
        )}
      </CardContent>
    </Card>
  );
}





