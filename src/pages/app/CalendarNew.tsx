import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAppointments, Appointment } from "@/hooks/useAppointments";
import { AppointmentModal, AddAppointmentButton } from "@/components/appointments/AppointmentModal";
import { AppointmentActionsMenu } from "@/components/appointments/AppointmentActionsMenu";
import { AppointmentDetailsModal } from "@/components/appointments/AppointmentDetailsModal";
import { AppointmentFilters, AppointmentFilterState } from "@/components/appointments/AppointmentFilters";
import { CalendarDisplay } from "@/components/appointments/CalendarDisplay";
import {
  Calendar as CalendarIcon,
  List,
  Download,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Target
} from "lucide-react";
import "@/styles/gradients.css";
import { format } from "date-fns";

export default function Calendar() {
  const { 
    appointments, 
    stats, 
    loading, 
    error,
    addAppointment,
    updateAppointment,
    deleteAppointment
  } = useAppointments();
  
  const [filters, setFilters] = useState<AppointmentFilterState>({});
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [editAppointment, setEditAppointment] = useState<Appointment | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Filter and sort appointments based on filters
  const filteredAppointments = useMemo(() => {
    let filtered = appointments.filter(appointment => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        if (!appointment.title.toLowerCase().includes(searchLower) &&
            !appointment.client_name.toLowerCase().includes(searchLower) &&
            !(appointment.location?.toLowerCase().includes(searchLower)) &&
            !(appointment.notes?.toLowerCase().includes(searchLower))) {
          return false;
        }
      }

      // Status filter
      if (filters.status && filters.status !== 'all' && appointment.status !== filters.status) {
        return false;
      }

      // Type filter
      if (filters.type && filters.type !== 'all' && appointment.appointment_type !== filters.type) {
        return false;
      }

      // Agent filter
      if (filters.agent && appointment.assigned_agent !== filters.agent) {
        return false;
      }

      // Location filter
      if (filters.location && appointment.location !== filters.location) {
        return false;
      }

      // Date range filter
      if (filters.dateRange && filters.dateRange !== 'all') {
        const appointmentDate = new Date(appointment.start_time);
        const now = new Date();
        
        switch (filters.dateRange) {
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

    // Apply sorting
    if (filters.sortBy) {
      filtered.sort((a, b) => {
        let aValue: any = a[filters.sortBy!];
        let bValue: any = b[filters.sortBy!];

        // Handle date sorting
        if (filters.sortBy === 'start_time' || filters.sortBy === 'created_at') {
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
        }

        // Handle string sorting
        if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = bValue.toLowerCase();
        }

        const order = filters.sortOrder === 'desc' ? -1 : 1;

        if (aValue < bValue) return -1 * order;
        if (aValue > bValue) return 1 * order;
        return 0;
      });
    }

    return filtered;
  }, [appointments, filters]);

  const handleAppointmentAdded = (appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => {
    addAppointment(appointmentData);
  };

  const handleAppointmentUpdated = (appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => {
    if (editAppointment) {
      updateAppointment(editAppointment.id, appointmentData);
      setEditAppointment(null);
      setEditModalOpen(false);
    }
  };

  const handleAppointmentEdit = (appointment: Appointment) => {
    setEditAppointment(appointment);
    setEditModalOpen(true);
  };

  const handleAppointmentDelete = (appointment: Appointment) => {
    deleteAppointment(appointment.id);
  };

  const handleAppointmentStatusChange = (appointment: Appointment, status: Appointment['status']) => {
    updateAppointment(appointment.id, { status });
  };

  const handleAppointmentClick = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setDetailsModalOpen(true);
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setView('calendar');
  };

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      toast({
        title: "Generating PDF",
        description: "Creating appointments report...",
      });

      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          doc.text(String(text || ''), x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          doc.text('Error displaying text', x, y, options);
        }
      };

      // PDF Header
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      addText('Appointments Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      addText(`Generated on ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;

      // Summary Stats
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Summary Statistics', margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total Appointments: ${stats.totalAppointments}`, margin, yPosition);
      yPosition += 6;
      addText(`Upcoming Appointments: ${stats.upcomingAppointments}`, margin, yPosition);
      yPosition += 6;
      addText(`Completed Appointments: ${stats.completedAppointments}`, margin, yPosition);
      yPosition += 6;
      addText(`Average Duration: ${stats.avgDuration} minutes`, margin, yPosition);
      yPosition += 15;

      // Appointments Table
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Appointments List', margin, yPosition);
      yPosition += 10;

      // Table Headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      addText('Date & Time', margin, yPosition);
      addText('Title', margin + 40, yPosition);
      addText('Client', margin + 90, yPosition);
      addText('Type', margin + 130, yPosition);
      addText('Status', margin + 160, yPosition);
      yPosition += 8;

      // Table Content
      doc.setFont('helvetica', 'normal');
      filteredAppointments.forEach((appointment, index) => {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = margin;
        }

        const date = format(new Date(appointment.start_time), 'MMM d');
        const time = format(new Date(appointment.start_time), 'h:mm a');
        
        addText(`${date} ${time}`, margin, yPosition);
        addText(appointment.title.substring(0, 20), margin + 40, yPosition);
        addText(appointment.client_name.substring(0, 15), margin + 90, yPosition);
        addText(appointment.appointment_type, margin + 130, yPosition);
        addText(appointment.status, margin + 160, yPosition);
        yPosition += 6;
      });

      // Footer
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, yPosition, { align: 'center' });

      const fileName = `appointments_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

      toast({
        title: "Export Complete",
        description: `Downloaded ${fileName}`,
      });

    } catch (error) {
      console.error('PDF export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const formatPercentageChange = (change: number) => {
    const isPositive = change >= 0;
    const icon = isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />;
    const color = isPositive ? "text-green-600" : "text-red-600";
    
    return (
      <div className={`flex items-center gap-1 text-xs ${color}`}>
        {icon}
        {Math.abs(change).toFixed(1)}%
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <div className="text-muted-foreground">Loading appointments...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <CalendarIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Failed to load appointments
          </h3>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo title="Calendar | DealHaven CRM" description="Schedule showings and appointments with reminders and calendar sync." canonicalPath="/app/calendar" />
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Calendar & Appointments</h1>
          <p className="text-muted-foreground">
            Manage your schedule and client appointments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPDF}
            disabled={isExporting}
          >
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
          <div className="flex items-center border rounded-md">
            <Button
              variant={view === "calendar" ? "default" : "ghost"}
              size="sm"
              onClick={() => setView("calendar")}
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "list" ? "default" : "ghost"}
              size="sm"
              onClick={() => setView("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
          <AddAppointmentButton onSave={handleAppointmentAdded} />
        </div>
      </div>

      {/* Animated Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 mb-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">New Appointments</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                  >
                    {stats.newAppointments}
                  </motion.p>
                  {formatPercentageChange(5.2)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <CalendarIcon className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Appointments</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    {stats.totalAppointments}
                  </motion.p>
                  {formatPercentageChange(12.8)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <Users className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-amber-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Upcoming</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    {stats.upcomingAppointments}
                  </motion.p>
                  {formatPercentageChange(8.5)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-violet-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Completed</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                  >
                    {stats.completedAppointments}
                  </motion.p>
                  {formatPercentageChange(15.3)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.4 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-blue-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Avg Duration</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                  >
                    {stats.avgDuration}m
                  </motion.p>
                  {formatPercentageChange(2.1)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                  <Target className="h-4 w-4 text-cyan-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.5 }}
          whileHover={{ scale: 1.02 }}
          className="transition-transform duration-200"
        >
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-pink-600/10" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Cancelled Rate</p>
                  <motion.p 
                    className="text-2xl font-bold"
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.6 }}
                  >
                    {stats.cancelledRate.toFixed(1)}%
                  </motion.p>
                  {formatPercentageChange(-3.2)}
                </div>
                <div className="h-8 w-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Main Content */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Appointments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <AppointmentFilters
              appointments={appointments}
              filters={filters}
              onFiltersChange={setFilters}
            />
            
            <AnimatePresence mode="wait">
              {view === "calendar" ? (
                <motion.div
                  key="calendar"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <CalendarDisplay
                    appointments={filteredAppointments}
                    onAppointmentClick={handleAppointmentClick}
                    onDateClick={handleDateClick}
                    onAddAppointment={() => handleAppointmentAdded}
                    selectedDate={selectedDate}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-2"
                >
                  {filteredAppointments.map((appointment, index) => (
                    <motion.div
                      key={appointment.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      whileHover={{ scale: 1.01, backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                      className="p-4 border rounded-lg transition-all duration-200"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold">{appointment.title}</h3>
                            <Badge variant="outline">
                              {appointment.appointment_type}
                            </Badge>
                            <Badge variant={appointment.status === 'completed' ? 'default' : 'secondary'}>
                              {appointment.status}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              {appointment.client_name}
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              {format(new Date(appointment.start_time), 'MMM d, h:mm a')}
                            </div>
                            {appointment.location && (
                              <div className="flex items-center gap-2">
                                <CalendarIcon className="h-4 w-4" />
                                {appointment.location}
                              </div>
                            )}
                          </div>
                        </div>
                        <AppointmentActionsMenu
                          appointment={appointment}
                          onEdit={handleAppointmentEdit}
                          onDelete={handleAppointmentDelete}
                          onStatusChange={handleAppointmentStatusChange}
                        />
                      </div>
                    </motion.div>
                  ))}

                  {filteredAppointments.length === 0 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-12"
                    >
                      <CalendarIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No appointments found
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        {filters.search || Object.keys(filters).length > 0
                          ? 'Try adjusting your filters to find what you\'re looking for.'
                          : 'Schedule your first appointment to get started.'
                        }
                      </p>
                      <AddAppointmentButton onSave={handleAppointmentAdded} />
                    </motion.div>
                  )}
                </div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      {/* Modals */}
      <AppointmentModal
        appointment={editAppointment}
        onSave={handleAppointmentUpdated}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
      />

      <AppointmentDetailsModal
        appointment={selectedAppointment}
        open={detailsModalOpen}
        onOpenChange={setDetailsModalOpen}
        onEdit={(appointment) => {
          setDetailsModalOpen(false);
          handleAppointmentEdit(appointment);
        }}
        onDelete={(appointment) => {
          setDetailsModalOpen(false);
          handleAppointmentDelete(appointment);
        }}
      />
    </>
  );
}
