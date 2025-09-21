import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface Appointment {
  id: string;
  title: string;
  client_name: string;
  client_phone?: string;
  client_email?: string;
  property_address?: string;
  appointment_type: "showing" | "consultation" | "meeting" | "inspection" | "closing" | "other";
  start_time: Date;
  end_time: Date;
  notes?: string;
  status: "scheduled" | "confirmed" | "completed" | "cancelled" | "no-show";
  assigned_agent?: string;
  location?: string;
  related_property?: string;
  related_client?: string;
  duration?: number; // in minutes
  created_at: string;
  updated_at: string;
}

export interface AppointmentsState {
  appointments: Appointment[];
  total: number;
  loading: boolean;
  error: string | null;
  stats: {
    totalAppointments: number;
    upcomingAppointments: number;
    completedAppointments: number;
    avgDuration: number;
    newAppointments: number;
    cancelledRate: number;
  };
}

export function useAppointments() {
  const [state, setState] = useState<AppointmentsState>({
    appointments: [],
    total: 0,
    loading: true,
    error: null,
    stats: {
      totalAppointments: 0,
      upcomingAppointments: 0,
      completedAppointments: 0,
      avgDuration: 0,
      newAppointments: 0,
      cancelledRate: 0
    }
  });
  const { user } = useAuth();

  // Mock data with enhanced structure
  useEffect(() => {
    const loadAppointments = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const now = new Date();
        const mockAppointments: Appointment[] = [
          {
            id: "1",
            title: "Luxury Condo Viewing",
            client_name: "Jennifer Martinez",
            client_phone: "(555) 123-4567",
            client_email: "jennifer@email.com",
            property_address: "123 Main St, Unit 5A",
            appointment_type: "showing",
            start_time: new Date(now.getTime() + 2 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() + 3 * 60 * 60 * 1000),
            notes: "Client interested in luxury amenities and city views. Pre-approved for $800K.",
            status: "confirmed",
            assigned_agent: "Sarah Wilson",
            location: "Downtown Showroom",
            related_property: "Luxury Condo - Unit 5A",
            related_client: "Jennifer Martinez",
            duration: 60,
            created_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "2",
            title: "First-time Buyer Consultation",
            client_name: "Robert Chen",
            client_phone: "(555) 234-5678",
            client_email: "robert.chen@email.com",
            appointment_type: "consultation",
            start_time: new Date(now.getTime() + 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() + 25 * 60 * 60 * 1000),
            notes: "Discuss mortgage pre-approval process and available properties in $400-500K range.",
            status: "scheduled",
            assigned_agent: "Mike Chen",
            location: "Main Office",
            related_client: "Robert Chen",
            duration: 60,
            created_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "3",
            title: "Family Home Showing",
            client_name: "David & Lisa Park",
            client_phone: "(555) 456-7890",
            client_email: "dpark@email.com",
            property_address: "456 Oak Ave",
            appointment_type: "showing",
            start_time: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
            notes: "Cash buyers looking for family home with good school district. Ready to move quickly.",
            status: "scheduled",
            assigned_agent: "Lisa Park",
            location: "Property Location",
            related_property: "4BR Family Home - Oak Ave",
            related_client: "David & Lisa Park",
            duration: 90,
            created_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "4",
            title: "Property Inspection",
            client_name: "Amanda Rogers",
            client_phone: "(555) 567-8901",
            client_email: "amanda.rogers@email.com",
            property_address: "789 Pine Street",
            appointment_type: "inspection",
            start_time: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
            notes: "Professional home inspection with certified inspector. Buyer will attend.",
            status: "confirmed",
            assigned_agent: "Tom Johnson",
            location: "Property Location",
            related_property: "Victorian Home - Pine Street",
            related_client: "Amanda Rogers",
            duration: 120,
            created_at: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "5",
            title: "Closing Meeting",
            client_name: "James Thompson",
            client_phone: "(555) 678-9012",
            client_email: "jthompson@email.com",
            property_address: "321 Maple Drive",
            appointment_type: "closing",
            start_time: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
            notes: "Final closing documents signing. Bring photo ID and certified funds.",
            status: "confirmed",
            assigned_agent: "Sarah Wilson",
            location: "Title Company Office",
            related_property: "Townhouse - Maple Drive",
            related_client: "James Thompson",
            duration: 60,
            created_at: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "6",
            title: "Investment Property Meeting",
            client_name: "Capital Ventures LLC",
            client_phone: "(555) 789-0123",
            client_email: "contact@capitalventures.com",
            appointment_type: "meeting",
            start_time: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
            notes: "Discuss commercial property portfolio acquisition. Multiple properties under consideration.",
            status: "scheduled",
            assigned_agent: "Alex Rodriguez",
            location: "Conference Room A",
            related_client: "Capital Ventures LLC",
            duration: 120,
            created_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "7",
            title: "Property Showing - Cancelled",
            client_name: "Maria Santos",
            client_phone: "(555) 890-1234",
            client_email: "maria.santos@email.com",
            property_address: "654 Elm Street",
            appointment_type: "showing",
            start_time: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
            notes: "Client cancelled due to scheduling conflict. Reschedule for next week.",
            status: "cancelled",
            assigned_agent: "Emma Davis",
            location: "Property Location",
            related_property: "Starter Home - Elm Street",
            related_client: "Maria Santos",
            duration: 60,
            created_at: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "8",
            title: "Seller Consultation - Completed",
            client_name: "Michael Brown",
            client_phone: "(555) 901-2345",
            client_email: "mbrown@email.com",
            appointment_type: "consultation",
            start_time: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
            end_time: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
            notes: "Discussed home valuation and marketing strategy. Listed property for $650K.",
            status: "completed",
            assigned_agent: "James Brown",
            location: "Client's Home",
            related_client: "Michael Brown",
            duration: 90,
            created_at: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            updated_at: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const upcomingAppointments = mockAppointments.filter(apt => 
          apt.start_time > now && (apt.status === 'scheduled' || apt.status === 'confirmed')
        );
        const completedAppointments = mockAppointments.filter(apt => apt.status === 'completed');
        const cancelledAppointments = mockAppointments.filter(apt => apt.status === 'cancelled' || apt.status === 'no-show');
        const avgDuration = mockAppointments.length > 0 
          ? Math.round(mockAppointments.reduce((sum, apt) => sum + (apt.duration || 60), 0) / mockAppointments.length)
          : 0;
        const newAppointments = mockAppointments.filter(apt => new Date(apt.created_at) > oneWeekAgo);

        const stats = {
          totalAppointments: mockAppointments.length,
          upcomingAppointments: upcomingAppointments.length,
          completedAppointments: completedAppointments.length,
          avgDuration,
          newAppointments: newAppointments.length,
          cancelledRate: mockAppointments.length > 0 
            ? Math.round((cancelledAppointments.length / mockAppointments.length) * 100)
            : 0
        };

        setState({
          appointments: mockAppointments,
          total: mockAppointments.length,
          loading: false,
          error: null,
          stats
        });
      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load appointments'
        }));
      }
    };

    loadAppointments();
  }, [user]);

  const addAppointment = (newAppointment: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => {
    const appointment: Appointment = {
      ...newAppointment,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    setState(prev => {
      const appointments = [appointment, ...prev.appointments];
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const upcomingAppointments = appointments.filter(apt => 
        apt.start_time > now && (apt.status === 'scheduled' || apt.status === 'confirmed')
      );
      const completedAppointments = appointments.filter(apt => apt.status === 'completed');
      const cancelledAppointments = appointments.filter(apt => apt.status === 'cancelled' || apt.status === 'no-show');
      const avgDuration = appointments.length > 0 
        ? Math.round(appointments.reduce((sum, apt) => sum + (apt.duration || 60), 0) / appointments.length)
        : 0;
      const newAppointments = appointments.filter(apt => new Date(apt.created_at) > oneWeekAgo);

      const stats = {
        totalAppointments: appointments.length,
        upcomingAppointments: upcomingAppointments.length,
        completedAppointments: completedAppointments.length,
        avgDuration,
        newAppointments: newAppointments.length,
        cancelledRate: appointments.length > 0 
          ? Math.round((cancelledAppointments.length / appointments.length) * 100)
          : 0
      };

      return {
        ...prev,
        appointments,
        total: appointments.length,
        stats
      };
    });

    return appointment;
  };

  const updateAppointment = (id: string, updates: Partial<Appointment>) => {
    setState(prev => {
      const appointments = prev.appointments.map(appointment => 
        appointment.id === id 
          ? { ...appointment, ...updates, updated_at: new Date().toISOString() }
          : appointment
      );

      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const upcomingAppointments = appointments.filter(apt => 
        apt.start_time > now && (apt.status === 'scheduled' || apt.status === 'confirmed')
      );
      const completedAppointments = appointments.filter(apt => apt.status === 'completed');
      const cancelledAppointments = appointments.filter(apt => apt.status === 'cancelled' || apt.status === 'no-show');
      const avgDuration = appointments.length > 0 
        ? Math.round(appointments.reduce((sum, apt) => sum + (apt.duration || 60), 0) / appointments.length)
        : 0;
      const newAppointments = appointments.filter(apt => new Date(apt.created_at) > oneWeekAgo);

      const stats = {
        totalAppointments: appointments.length,
        upcomingAppointments: upcomingAppointments.length,
        completedAppointments: completedAppointments.length,
        avgDuration,
        newAppointments: newAppointments.length,
        cancelledRate: appointments.length > 0 
          ? Math.round((cancelledAppointments.length / appointments.length) * 100)
          : 0
      };

      return {
        ...prev,
        appointments,
        stats
      };
    });
  };

  const deleteAppointment = (id: string) => {
    setState(prev => {
      const appointments = prev.appointments.filter(appointment => appointment.id !== id);
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const upcomingAppointments = appointments.filter(apt => 
        apt.start_time > now && (apt.status === 'scheduled' || apt.status === 'confirmed')
      );
      const completedAppointments = appointments.filter(apt => apt.status === 'completed');
      const cancelledAppointments = appointments.filter(apt => apt.status === 'cancelled' || apt.status === 'no-show');
      const avgDuration = appointments.length > 0 
        ? Math.round(appointments.reduce((sum, apt) => sum + (apt.duration || 60), 0) / appointments.length)
        : 0;
      const newAppointments = appointments.filter(apt => new Date(apt.created_at) > oneWeekAgo);

      const stats = {
        totalAppointments: appointments.length,
        upcomingAppointments: upcomingAppointments.length,
        completedAppointments: completedAppointments.length,
        avgDuration,
        newAppointments: newAppointments.length,
        cancelledRate: appointments.length > 0 
          ? Math.round((cancelledAppointments.length / appointments.length) * 100)
          : 0
      };

      return {
        ...prev,
        appointments,
        total: appointments.length,
        stats
      };
    });
  };

  const getAppointmentById = (id: string) => {
    return state.appointments.find(appointment => appointment.id === id);
  };

  // Legacy methods for backward compatibility
  const updateAppointmentStatus = async (appointmentId: string, newStatus: Appointment["status"]) => {
    updateAppointment(appointmentId, { status: newStatus });
  };

  const createAppointment = async (appointmentData: Omit<Appointment, "id" | "created_at" | "updated_at">) => {
    return addAppointment(appointmentData);
  };

  return {
    ...state,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    getAppointmentById,
    updateAppointmentStatus, // Legacy
    createAppointment // Legacy
  };
}
