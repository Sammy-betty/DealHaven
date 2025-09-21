import { useState } from "react";
import { motion } from "framer-motion";
import { addDays, startOfMonth, endOfMonth } from "date-fns";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useDashboard } from "@/hooks/useDashboard";
import { useAuth } from "@/hooks/useAuth";
import { QuickAddButton } from "@/components/dashboard/QuickAddModal";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { ClientModal } from "@/components/clients/ClientModal";
import { LeadModal } from "@/components/leads/LeadModal";
import { DealModal } from "@/components/deals/DealModal";
import { AppointmentModal } from "@/components/appointments/AppointmentModal";
import { EnhancedPropertyModal } from "@/components/properties/EnhancedPropertyModal";
import { DateRangePicker, DateRange } from "@/components/ui/date-range-picker";
import { LiveDashboard } from "@/components/dashboard/LiveDashboard";

import { TeamMember } from "@/hooks/useTeam";
import { Lead } from "@/hooks/useLeads";
import { Deal } from "@/hooks/useDeals";
import { Appointment } from "@/hooks/useAppointments";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Handshake,
  UserPlus,
  DollarSign,
  Activity,
  Calendar,
  Phone,
  Mail,
  CheckSquare,
  Clock,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Zap,
  MessageCircle,
  FileText,
  Home,
  Eye,
  TrendingDown,
  Percent,
  AlertCircle,
  Wifi,
  RefreshCw
} from "lucide-react";
import "@/styles/gradients.css";

export default function Dashboard() {
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [showLiveDashboard, setShowLiveDashboard] = useState(false);
  
  // Default to current month
  const [dateRange, setDateRange] = useState<DateRange>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date())
  });

  const {
    stats,
    todayPerformance,
    revenueData,
    activityFeed,
    upcomingTasks,
    quickActions,
    loading,
    error,
    searchActivities,
    filterActivities,
    clients,
    leads,
    deals,
    appointments,
    messages
  } = useDashboard(dateRange);

  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  // Get user's first name for personalization
  const getUserName = () => {
    if (user?.user_metadata?.full_name) {
      return user.user_metadata.full_name.split(' ')[0];
    }
    if (user?.email) {
      return user.email.split('@')[0];
    }
    return 'there';
  };

  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleClientAdded = (clientData: any) => {
    clients.addClient(clientData as any);
    toast({
      title: "Client Added",
      description: "New client has been added successfully.",
    });
  };

  const handleLeadAdded = (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => {
    leads.addLead(leadData);
    toast({
      title: "Lead Added",
      description: "New lead has been captured successfully.",
    });
  };

  const handleDealAdded = (dealData: Omit<Deal, 'id' | 'created_at' | 'updated_at'>) => {
    deals.addDeal(dealData);
    toast({
      title: "Deal Added",
      description: "New deal has been created successfully.",
    });
  };

  const handleAppointmentAdded = (appointmentData: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => {
    appointments.addAppointment(appointmentData);
    toast({
      title: "Appointment Scheduled",
      description: "New appointment has been scheduled successfully.",
    });
  };

  const handlePropertyAdded = (propertyData: any) => {
    // This would connect to the properties hook when available
    toast({
      title: "Property Added",
      description: "New property listing has been created successfully.",
    });
  };

  const handleActivityClick = (activity: any) => {
    switch (activity.type) {
      case 'client':
        navigate('/app/clients');
        break;
      case 'lead':
        navigate('/app/leads');
        break;
      case 'deal':
        navigate('/app/deals');
        break;
      case 'appointment':
        navigate('/app/calendar');
        break;
      case 'message':
        navigate('/app/messages');
        break;
      case 'commission':
      case 'invoice':
        navigate('/app/finance');
        break;
      default:
        break;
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
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent"
          />
          <div className="text-muted-foreground">Loading your dashboard...</div>
          <div className="text-xs text-muted-foreground">Gathering data from all modules</div>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Dashboard Error
          </h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button 
            onClick={() => window.location.reload()} 
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo title="Dashboard | DealHaven CRM" description="Overview of your Real Estate CRM." canonicalPath="/app" />
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <motion.h1 
              initial={{ x: -20 }}
              animate={{ x: 0 }}
              className="text-3xl font-bold tracking-tight"
            >
              {getGreeting()}, {getUserName()}!
            </motion.h1>
            <p className="text-muted-foreground">Here's what's happening with your real estate business today.</p>
          </div>
          <div className="flex gap-2">
            <DateRangePicker
              value={dateRange}
              onChange={(range) => {
                if (range) {
                  setDateRange(range);
                }
              }}
              placeholder="Select date range"
              className="w-auto"
            />
            <Button 
              variant="outline" 
              className="transition-all duration-200"
              onClick={() => setShowLiveDashboard(!showLiveDashboard)}
            >
              <Wifi className="h-4 w-4 mr-2" />
              {showLiveDashboard ? 'Hide' : 'Show'} Live Data
            </Button>
            <Button 
              variant="outline" 
              className="transition-all duration-200"
              onClick={() => navigate('/app/calendar')}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Schedule
            </Button>
            <QuickAddButton
              onAddClient={() => setClientModalOpen(true)}
              onAddLead={() => setLeadModalOpen(true)}
              onAddDeal={() => setDealModalOpen(true)}
              onAddAppointment={() => setAppointmentModalOpen(true)}
              onAddProperty={() => setPropertyModalOpen(true)}
            />
          </div>
        </div>

        {/* Partial Error Indicator */}
        {error && stats && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4"
          >
            <Card className="border-l-4 border-l-yellow-500 bg-yellow-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-yellow-800">
                      Partial Data Loading
                    </p>
                    <p className="text-xs text-yellow-700">
                      {error} - Some features may be limited.
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.location.reload()}
                    className="text-yellow-700 border-yellow-300 hover:bg-yellow-100"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Refresh
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Live Dashboard Section */}
        {showLiveDashboard && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-6"
          >
            <LiveDashboard />
          </motion.div>
        )}

        {/* Live Stats Cards - Core Business */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0 }}
            whileHover={{ scale: 1.02 }}
            className="transition-transform duration-200"
          >
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/clients')}>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-indigo-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Clients</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.1 }}
                    >
                      {String(stats?.totalClients ?? 0)}
                    </motion.p>
                    {formatPercentageChange(stats?.totalClientsChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Users className="h-4 w-4 text-blue-600" />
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
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/deals')}>
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-violet-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Active Deals</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                    >
                      {String(stats?.activeDeals ?? 0)}
                    </motion.p>
                    {formatPercentageChange(stats?.activeDealsChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Handshake className="h-4 w-4 text-purple-600" />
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
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/leads')}>
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Today's Leads</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.3 }}
                    >
                      {String(stats?.todayLeads ?? 0)}
                    </motion.p>
                    {formatPercentageChange(stats?.todayLeadsChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                    <UserPlus className="h-4 w-4 text-green-600" />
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
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/finance')}>
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-teal-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.4 }}
                    >
                      ${((stats?.monthlyRevenue ?? 0) / 1000).toFixed(0)}k
                    </motion.p>
                    {formatPercentageChange(stats?.monthlyRevenueChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <DollarSign className="h-4 w-4 text-emerald-600" />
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
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-amber-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Performance</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.5 }}
                    >
                      {String(stats?.performance ?? 0)}
                    </motion.p>
                    {formatPercentageChange(stats?.performanceChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                    <Activity className="h-4 w-4 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Real Estate KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.5 }}
            whileHover={{ scale: 1.02 }}
            className="transition-transform duration-200"
          >
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/properties')}>
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-blue-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Active Listings</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.6 }}
                    >
                      {String(stats?.activeListings ?? 0)}
                    </motion.p>
                    {formatPercentageChange(stats?.activeListingsChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                    <Home className="h-4 w-4 text-indigo-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            whileHover={{ scale: 1.02 }}
            className="transition-transform duration-200"
          >
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/calendar')}>
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-teal-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Showings</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.7 }}
                    >
                      {String(stats?.totalShowings ?? 0)}
                    </motion.p>
                    {formatPercentageChange(stats?.totalShowingsChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                    <Eye className="h-4 w-4 text-cyan-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.7 }}
            whileHover={{ scale: 1.02 }}
            className="transition-transform duration-200"
          >
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/reports')}>
              <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-orange-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Avg Days on Market</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.8 }}
                    >
                      {String(stats?.averageDaysOnMarket ?? 0)} days
                    </motion.p>
                    {formatPercentageChange(stats?.averageDaysOnMarketChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <TrendingDown className="h-4 w-4 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.8 }}
            whileHover={{ scale: 1.02 }}
            className="transition-transform duration-200"
          >
            <Card className="relative overflow-hidden cursor-pointer" onClick={() => navigate('/app/reports')}>
              <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 to-pink-600/10" />
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Conversion Rate</p>
                    <motion.p 
                      className="text-2xl font-bold"
                      initial={{ scale: 0.5 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.9 }}
                    >
                      {String(stats?.conversionRate ?? 0)}%
                    </motion.p>
                    {formatPercentageChange(stats?.conversionRateChange ?? 0)}
                  </div>
                  <div className="h-8 w-8 rounded-lg bg-rose-500/20 flex items-center justify-center">
                    <Percent className="h-4 w-4 text-rose-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Quick Actions Bar */}
        {quickActions && quickActions.length > 0 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Zap className="h-5 w-5 text-amber-600" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {quickActions.map((action, index) => {
                    const IconComponent = action.icon === 'Users' ? Users 
                      : action.icon === 'Calendar' ? Calendar
                      : action.icon === 'Phone' ? Phone
                      : action.icon === 'FileText' ? FileText
                      : Activity;
                    
                    return (
                      <motion.div
                        key={action.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: index * 0.1 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Button
                          variant="outline"
                          className="h-auto p-4 flex-col items-start text-left w-full"
                          onClick={() => {
                            // Handle specific actions
                            if (action.id === 'add-client') {
                              setClientModalOpen(true);
                            } else if (action.id === 'schedule-meeting') {
                              setAppointmentModalOpen(true);
                            } else if (action.id === 'follow-leads') {
                              navigate('/app/leads');
                            } else if (action.id === 'generate-report') {
                              navigate('/app/reports');
                            } else {
                              action.action();
                            }
                          }}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <IconComponent className="h-4 w-4" />
                            <span className="font-medium">{action.label}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{action.description}</span>
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Main Dashboard Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Revenue Chart */}
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <RevenueChart 
              data={revenueData}
              height={350}
              showTarget={true}
              showComparison={true}
            />
          </motion.div>

          {/* Today's Performance */}
          <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-orange-600" />
                  Today's Performance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="p-4 bg-blue-50 rounded-lg cursor-pointer transition-all"
                  onClick={() => navigate('/app/messages')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Calls</p>
                        <p className="text-sm text-muted-foreground">Today</p>
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                      {todayPerformance.calls}
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="p-4 bg-purple-50 rounded-lg cursor-pointer transition-all"
                  onClick={() => navigate('/app/calendar')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-purple-600" />
                      <div>
                        <p className="font-medium">Meetings</p>
                        <p className="text-sm text-muted-foreground">Today</p>
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-purple-600">
                      {todayPerformance.meetings}
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="p-4 bg-green-50 rounded-lg cursor-pointer transition-all"
                  onClick={() => navigate('/app/messages')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Emails</p>
                        <p className="text-sm text-muted-foreground">Today</p>
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-green-600">
                      {todayPerformance.emails}
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="p-4 bg-orange-50 rounded-lg cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CheckSquare className="h-5 w-5 text-orange-600" />
                      <div>
                        <p className="font-medium">Tasks</p>
                        <p className="text-sm text-muted-foreground">Today</p>
                      </div>
                    </div>
                    <div className="text-2xl font-bold text-orange-600">
                      {todayPerformance.tasks}
                    </div>
                  </div>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Activity Feed and Upcoming Tasks */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Activity Feed */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="lg:col-span-2"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-gray-600" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ActivityFeed
                  activities={Array.isArray(activityFeed) ? activityFeed.filter(activity => activity && typeof activity === 'object') : []}
                  onActivityClick={handleActivityClick}
                  searchFunction={searchActivities}
                  filterFunction={filterActivities}
                  maxHeight="400px"
                />
              </CardContent>
            </Card>
          </motion.div>

          {/* Upcoming Tasks */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-600" />
                  Upcoming Tasks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {upcomingTasks.slice(0, 5).map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                      className="p-3 rounded-lg border hover:bg-gray-50 transition-all cursor-pointer"
                      onClick={() => handleActivityClick(task)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1 flex-1">
                          <p className="text-sm font-medium leading-none">{String(task.title || '')}</p>
                          <p className="text-xs text-muted-foreground">{String(task.description || '')}</p>
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">
                              {new Date(task.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {String(task.type || '')}
                        </Badge>
                      </div>
                    </motion.div>
                  ))}

                  {upcomingTasks.length === 0 && (
                    <div className="text-center py-8">
                      <CheckSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No upcoming tasks
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        You're all caught up! New tasks will appear here.
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Quick Stats Summary */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{String(messages?.conversations?.length ?? 0)}</div>
                  <div className="text-sm text-muted-foreground">Conversations</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{String(appointments?.appointments?.length ?? 0)}</div>
                  <div className="text-sm text-muted-foreground">Appointments</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">{String(deals?.deals?.length ?? 0)}</div>
                  <div className="text-sm text-muted-foreground">Total Deals</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">{String(leads?.leads?.length ?? 0)}</div>
                  <div className="text-sm text-muted-foreground">Total Leads</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-cyan-600">{String(clients?.clients?.length ?? 0)}</div>
                  <div className="text-sm text-muted-foreground">All Clients</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-emerald-600">
                    {String(messages?.getTotalUnreadCount?.() ?? 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Unread Messages</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Modals */}
      <ClientModal
        onSave={handleClientAdded}
        open={clientModalOpen}
        onOpenChange={setClientModalOpen}
      />

      <LeadModal
        onSave={handleLeadAdded}
        open={leadModalOpen}
        onOpenChange={setLeadModalOpen}
      />

      <DealModal
        onSave={handleDealAdded}
        open={dealModalOpen}
        onOpenChange={setDealModalOpen}
      />

      <AppointmentModal
        onSave={handleAppointmentAdded}
        open={appointmentModalOpen}
        onOpenChange={setAppointmentModalOpen}
      />

      <EnhancedPropertyModal
        onPropertySaved={handlePropertyAdded}
        open={propertyModalOpen}
        onOpenChange={setPropertyModalOpen}
      />
    </>
  );
}
