import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Seo } from "@/components/seo/Seo";
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Palette, 
  Users, 
  Route, 
  FileText,
  Download,
  Upload,
  BarChart3,
  Plus,
  Share2,
  Settings,
  TrendingUp,
  Clock,
} from 'lucide-react';

// Enhanced Components
import { useBrand } from '@/hooks/useBrand';
import { BrandStatsCards, BrandHealthOverview } from '@/components/brand/BrandStatsCards';
import { BrandGuidelinesEnhanced } from '@/components/brand/BrandGuidelinesEnhanced';
import { UserPersonasEnhanced } from '@/components/brand/UserPersonasEnhanced';
import { UserJourneysEnhanced } from '@/components/brand/UserJourneysEnhanced';
import { BrandAssetsManager } from '@/components/brand/BrandAssetsManager';
import { BrandActivityFeed, BrandQuickActions } from '@/components/brand/BrandActivityFeed';
import { BrandExportImport } from '@/components/brand/BrandExportImport';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimeStore } from '@/stores/realtimeStore';

export default function BrandUX() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const { emitEvent } = useRealtimeStore();
  
  const {
    stats,
    loading,
    exportBrandData,
  } = useBrand();

  // Handle tab changes with real-time tracking
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'brand',
        section: tab,
        user: user?.name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });
  };

  const handleQuickExport = async () => {
    try {
      await exportBrandData(['guidelines', 'personas', 'journeys']);
    } catch (error) {
      console.error('Quick export failed:', error);
    }
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "DealHaven Brand & UX Management",
    description: "Comprehensive brand guidelines, user personas, customer journey mapping, and asset management system",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web Browser",
    featureList: [
      "Brand Guidelines Management",
      "User Persona Creation",
      "Customer Journey Mapping",
      "Brand Asset Storage",
      "Real-time Collaboration",
      "Export & Import Tools"
    ]
  };

  return (
    <>
      <Seo
        title="Brand & UX Management | DealHaven CRM"
        description="Manage your brand guidelines, user personas, customer journey mapping, and brand assets in one comprehensive system with real-time collaboration."
        canonicalPath="/app/brand"
        jsonLd={jsonLd}
      />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex-1 space-y-6 p-6"
      >
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Brand & UX</h1>
            <p className="text-muted-foreground">
              Manage your brand guidelines, user personas, customer journey mapping, and brand assets
            </p>
          </div>
          
          <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex items-center gap-2"
          >
            <Button 
              variant="outline" 
              className="gap-2"
              onClick={handleQuickExport}
              disabled={loading}
            >
              <Download className="h-4 w-4" />
              Quick Export
            </Button>
            <Button variant="outline" className="gap-2">
              <Share2 className="h-4 w-4" />
              Share Guidelines
            </Button>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Asset
            </Button>
          </motion.div>
        </motion.div>

        {/* KPI Stats Cards */}
        <BrandStatsCards stats={stats} />

        {/* Main Content */}
        <Tabs 
          value={activeTab} 
          onValueChange={handleTabChange} 
          className="space-y-6"
        >
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="guidelines" className="gap-2">
                <Palette className="h-4 w-4" />
                Guidelines
              </TabsTrigger>
              <TabsTrigger value="personas" className="gap-2">
                <Users className="h-4 w-4" />
                Personas
              </TabsTrigger>
              <TabsTrigger value="journeys" className="gap-2">
                <Route className="h-4 w-4" />
                Journeys
              </TabsTrigger>
            </TabsList>
          </motion.div>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="grid gap-6"
            >
              {/* Brand Health Overview */}
              <BrandHealthOverview stats={stats} />

              <div className="grid gap-6 md:grid-cols-3">
                {/* Recent Activity */}
                <div className="md:col-span-2">
                  <BrandActivityFeed maxItems={8} showFilters={false} />
                </div>

                {/* Quick Actions */}
                <div className="space-y-6">
                  <BrandQuickActions />
                  <BrandExportImport />
                </div>
              </div>

              {/* Brand Assets Preview */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <BrandAssetsManager />
              </motion.div>
            </motion.div>
          </TabsContent>

          {/* Guidelines Tab */}
          <TabsContent value="guidelines">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <BrandGuidelinesEnhanced />
            </motion.div>
          </TabsContent>

          {/* Personas Tab */}
          <TabsContent value="personas">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <UserPersonasEnhanced />
            </motion.div>
          </TabsContent>

          {/* Journeys Tab */}
          <TabsContent value="journeys">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <UserJourneysEnhanced />
            </motion.div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </>
  );
}
