import React, { useState } from 'react';
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Palette, 
  Users, 
  Route, 
  FileText,
  Download,
  Upload,
  Search,
  TrendingUp,
  Star,
  Clock,
  Eye,
  Edit,
  Plus,
  BarChart3,
  Settings,
  Share2,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { PersonasManagement } from '@/components/brand/PersonasManagement';
import { UserJourneyMapping } from '@/components/brand/UserJourneyMapping';
import { BrandGuidelines } from '@/components/brand/BrandGuidelines';
import { useBrandGuidelines, usePersonas, useUserJourneys, useBrandAssets } from '@/hooks/useBrand';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export default function BrandUX() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  
  const { guidelines, loading: guidelinesLoading } = useBrandGuidelines(user?.id || '');
  const { personas, loading: personasLoading } = usePersonas(user?.id || '');
  const { journeys, loading: journeysLoading } = useUserJourneys(user?.id || '');
  const { assets, loading: assetsLoading } = useBrandAssets(user?.id || '');

  const stats = [
    {
      title: 'Brand Guidelines',
      value: guidelines.length,
      icon: Palette,
      description: 'Active guideline sets',
      trend: '+2 this month',
      color: 'text-blue-600',
    },
    {
      title: 'User Personas',
      value: personas.length,
      icon: Users,
      description: 'Defined personas',
      trend: '+1 this week',
      color: 'text-green-600',
    },
    {
      title: 'User Journeys',
      value: journeys.length,
      icon: Route,
      description: 'Mapped journeys',
      trend: '+3 this month',
      color: 'text-purple-600',
    },
    {
      title: 'Brand Assets',
      value: assets.length,
      icon: FileText,
      description: 'Available assets',
      trend: '+5 this week',
      color: 'text-orange-600',
    },
  ];

  const recentActivity = [
    {
      id: '1',
      action: 'Updated color palette',
      resource: 'Primary Brand Guidelines',
      user: 'Sarah Johnson',
      time: '2 hours ago',
      type: 'guidelines',
    },
    {
      id: '2',
      action: 'Created new persona',
      resource: 'Tech-Savvy Manager',
      user: 'Mike Chen',
      time: '4 hours ago',
      type: 'persona',
    },
    {
      id: '3',
      action: 'Mapped onboarding journey',
      resource: 'New User Experience',
      user: 'Emily Davis',
      time: '1 day ago',
      type: 'journey',
    },
    {
      id: '4',
      action: 'Uploaded logo variations',
      resource: 'Logo Assets',
      user: 'Alex Rodriguez',
      time: '2 days ago',
      type: 'asset',
    },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'guidelines': return Palette;
      case 'persona': return Users;
      case 'journey': return Route;
      case 'asset': return FileText;
      default: return Edit;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'guidelines': return 'text-blue-600';
      case 'persona': return 'text-green-600';
      case 'journey': return 'text-purple-600';
      case 'asset': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "DealHaven Brand & UX Management",
    description: "Comprehensive brand guidelines, user personas, and customer journey mapping system",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web Browser"
  };

  return (
    <>
      <Seo
        title="Brand & UX Management | DealHaven CRM"
        description="Manage your brand guidelines, user personas, and customer journey mapping in one comprehensive system."
        canonicalPath="/app/brand-ux"
        jsonLd={jsonLd}
      />

      <div className="flex-1 space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Brand & UX</h1>
            <p className="text-muted-foreground">
              Manage your brand guidelines, user personas, and customer journey mapping
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2">
              <Upload className="h-4 w-4" />
              Import
            </Button>
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Asset
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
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

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Stats Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <Card key={stat.title}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        {stat.title}
                      </CardTitle>
                      <Icon className={cn("h-4 w-4", stat.color)} />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{stat.value}</div>
                      <p className="text-xs text-muted-foreground">
                        {stat.description}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <TrendingUp className="h-3 w-3 text-green-600" />
                        <span className="text-xs text-green-600">{stat.trend}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* Recent Activity */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {recentActivity.map((activity) => {
                    const Icon = getActivityIcon(activity.type);
                    return (
                      <div key={activity.id} className="flex items-center gap-3 p-3 border rounded-lg">
                        <Icon className={cn("h-4 w-4", getActivityColor(activity.type))} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{activity.action}</p>
                          <p className="text-xs text-muted-foreground">{activity.resource}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-medium">{activity.user}</p>
                          <p className="text-xs text-muted-foreground">{activity.time}</p>
                        </div>
                      </div>
                    );
                  })}
                  
                  <Button variant="ghost" className="w-full gap-2">
                    <Eye className="h-4 w-4" />
                    View All Activity
                  </Button>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start gap-2"
                    onClick={() => setActiveTab('guidelines')}
                  >
                    <Palette className="h-4 w-4" />
                    Create Brand Guidelines
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start gap-2"
                    onClick={() => setActiveTab('personas')}
                  >
                    <Users className="h-4 w-4" />
                    Add User Persona
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start gap-2"
                    onClick={() => setActiveTab('journeys')}
                  >
                    <Route className="h-4 w-4" />
                    Map User Journey
                  </Button>
                  
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Upload className="h-4 w-4" />
                    Upload Brand Asset
                  </Button>
                  
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Share2 className="h-4 w-4" />
                    Share Guidelines
                  </Button>
                  
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Settings className="h-4 w-4" />
                    Brand Settings
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Brand Health Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  Brand Health Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Guidelines Completeness</span>
                      <Badge variant="secondary">85%</Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-green-600 h-2 rounded-full" style={{ width: '85%' }}></div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Persona Coverage</span>
                      <Badge variant="secondary">92%</Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: '92%' }}></div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Journey Mapping</span>
                      <Badge variant="secondary">78%</Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-purple-600 h-2 rounded-full" style={{ width: '78%' }}></div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm text-green-800">All guidelines defined</span>
                  </div>
                  
                  <div className="flex items-center gap-2 p-3 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm text-yellow-800">2 journeys need review</span>
                  </div>
                  
                  <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                    <Info className="h-4 w-4 text-blue-600" />
                    <span className="text-sm text-blue-800">Assets up to date</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Guidelines Tab */}
          <TabsContent value="guidelines">
            <BrandGuidelines />
          </TabsContent>

          {/* Personas Tab */}
          <TabsContent value="personas">
            <PersonasManagement />
          </TabsContent>

          {/* Journeys Tab */}
          <TabsContent value="journeys">
            <UserJourneyMapping />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
