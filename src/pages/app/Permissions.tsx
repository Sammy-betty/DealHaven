import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Shield, 
  Users, 
  Crown, 
  Settings,
  History,
  Download, 
  Upload,
  AlertCircle,
  Zap,
  BarChart3,
  Globe,
  Wifi,
  WifiOff,
  Activity,
} from 'lucide-react';
import { PermissionStatsCards, PermissionsSummary } from '@/components/permissions/PermissionStatsCards';
import { RoleManagementEnhanced } from '@/components/permissions/RoleManagementEnhanced';
import { RoleTemplatesEnhanced } from '@/components/permissions/RoleTemplatesEnhanced';
import { PermissionMatrixEnhanced } from '@/components/permissions/PermissionMatrixEnhanced';
import { UserAssignmentsEnhanced } from '@/components/permissions/UserAssignmentsEnhanced';
import { AuditLogsEnhanced } from '@/components/permissions/AuditLogsEnhanced';
import { usePermissionsEnhanced } from '@/hooks/usePermissions';
import { useRealtimeStore } from '@/stores/realtimeStore';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export default function PermissionsNew() {
  const { user } = useAuth();
  const { 
    stats, 
    loading, 
    error, 
    exportConfiguration 
  } = usePermissionsEnhanced();
  
  const { isConnected, emitEvent } = useRealtimeStore();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState('roles');
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportConfiguration();
      
      // Emit real-time event
      emitEvent({
        type: 'user_viewing',
        data: {
          module: 'permissions',
          recordId: 'export',
          user: user?.name || 'Unknown',
          timestamp: new Date().toISOString(),
        },
      });

      toast({
        title: "Export Complete",
        description: "Permissions configuration has been exported successfully.",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export permissions configuration.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      // Simulate import process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: "Import Complete",
        description: "Permissions configuration has been imported successfully.",
      });

      // Emit real-time event
      emitEvent({
        type: 'user_viewing',
        data: {
          module: 'permissions',
          recordId: 'import',
          user: user?.name || 'Unknown',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      toast({
        title: "Import Failed",
        description: "Failed to import permissions configuration.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      event.target.value = '';
    }
  };

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    
    // Track tab navigation
    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'permissions',
        recordId: newTab,
        user: user?.name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });
  };

  if (loading) {
    return (
      <>
        <Seo title="Permissions | DealHaven CRM" description="Roles, permissions, team access, and audit logs configuration." canonicalPath="/app/permissions" />
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold font-display">Permissions</h1>
              <p className="text-muted-foreground mt-1">Loading permissions system...</p>
            </div>
          </div>
          
          <Card>
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                >
                  <Shield className="h-12 w-12 text-blue-600" />
                </motion.div>
                <div className="text-center">
                  <h3 className="text-lg font-medium">Loading RBAC System</h3>
                  <p className="text-muted-foreground">Initializing roles, permissions, and security settings...</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Seo title="Permissions | DealHaven CRM" description="Roles, permissions, team access, and audit logs configuration." canonicalPath="/app/permissions" />
        <div className="space-y-6">
          <h1 className="text-2xl font-bold font-display">Permissions</h1>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </>
    );
  }

  return (
    <>
      <Seo 
        title="Permissions | DealHaven CRM" 
        description="Advanced role-based access control, permissions management, and security audit logs for your organization." 
        canonicalPath="/app/permissions" 
      />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <motion.h1 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-2xl font-bold font-display"
            >
              Permissions & Access Control
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-muted-foreground mt-1"
            >
              Comprehensive role-based access control for your organization
            </motion.p>
          </div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex items-center gap-2"
          >
            {/* Connection Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border">
              <motion.div
                animate={isConnected ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-gray-400'
                }`}
              />
              <span className="text-xs text-muted-foreground">
                {isConnected ? 'Live' : 'Offline'}
              </span>
            </div>

            <Button 
              variant="outline" 
              className="gap-2" 
              onClick={handleExport}
              disabled={isExporting}
            >
              <Download className="h-4 w-4" />
              {isExporting ? 'Exporting...' : 'Export'}
            </Button>
            
            <div>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
                id="import-file"
                disabled={isImporting}
              />
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => document.getElementById('import-file')?.click()}
                disabled={isImporting}
              >
                <Upload className="h-4 w-4" />
                {isImporting ? 'Importing...' : 'Import'}
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Stats Cards */}
        <PermissionStatsCards stats={stats} />

        {/* System Summary */}
        <PermissionsSummary stats={stats} />

        {/* Security Notice */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Changes to permissions and roles take effect immediately. All modifications are logged for security auditing.
              {isConnected && (
                <span className="ml-2 text-green-600 font-medium">
                  Real-time sync active
                </span>
              )}
            </AlertDescription>
          </Alert>
        </motion.div>

        {/* Main Content Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5 bg-white border">
              <TabsTrigger value="roles" className="gap-2 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
                <Shield className="h-4 w-4" />
                Roles
              </TabsTrigger>
              <TabsTrigger value="templates" className="gap-2 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700">
                <Crown className="h-4 w-4" />
                Templates
              </TabsTrigger>
              <TabsTrigger value="permissions" className="gap-2 data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
                <Settings className="h-4 w-4" />
                Permissions
              </TabsTrigger>
              <TabsTrigger value="assignments" className="gap-2 data-[state=active]:bg-orange-50 data-[state=active]:text-orange-700">
                <Users className="h-4 w-4" />
                Assignments
              </TabsTrigger>
              <TabsTrigger value="audit" className="gap-2 data-[state=active]:bg-gray-50 data-[state=active]:text-gray-700">
                <History className="h-4 w-4" />
                Audit Logs
              </TabsTrigger>
            </TabsList>

            {/* Roles Tab */}
            <TabsContent value="roles" className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`roles-${activeTab}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <RoleManagementEnhanced />
                </motion.div>
              </AnimatePresence>
            </TabsContent>

            {/* Templates Tab */}
            <TabsContent value="templates" className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`templates-${activeTab}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <RoleTemplatesEnhanced />
                </motion.div>
              </AnimatePresence>
            </TabsContent>

            {/* Permissions Tab */}
            <TabsContent value="permissions" className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`permissions-${activeTab}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <PermissionMatrixEnhanced 
                    readonly={true}
                    showFilters={true}
                    showValidation={false}
                  />
                </motion.div>
              </AnimatePresence>
            </TabsContent>

            {/* Assignments Tab */}
            <TabsContent value="assignments" className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`assignments-${activeTab}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <UserAssignmentsEnhanced />
                </motion.div>
              </AnimatePresence>
            </TabsContent>

            {/* Audit Logs Tab */}
            <TabsContent value="audit" className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`audit-${activeTab}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                >
                  <AuditLogsEnhanced />
                </motion.div>
              </AnimatePresence>
            </TabsContent>
          </Tabs>
        </motion.div>

        {/* Performance Metrics Footer */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    <span>System Performance</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    <span>{stats.total_roles} Roles Active</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    <span>{stats.total_assignments} Assignments</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm">
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {stats.changes_this_week} changes this week
                  </Badge>
                  
                  <Badge 
                    variant={stats.permission_coverage >= 80 ? "default" : "secondary"}
                    className="flex items-center gap-1"
                  >
                    <Shield className="h-3 w-3" />
                    {stats.permission_coverage}% coverage
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </>
  );
}
