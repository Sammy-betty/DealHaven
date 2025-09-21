// Demo mockup component showing interactive CRM interface

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DemoStep } from '@/lib/demo/demo-system';
import { 
  BarChart3, 
  Users, 
  Building2, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Phone,
  Mail,
  MapPin,
  Clock
} from 'lucide-react';

interface DemoMockupProps {
  step: DemoStep;
  showHighlight: boolean;
  onInteraction: () => void;
}

export const DemoMockup: React.FC<DemoMockupProps> = ({
  step,
  showHighlight,
  onInteraction,
}) => {
  const [highlightPulse, setHighlightPulse] = useState(false);

  useEffect(() => {
    if (showHighlight) {
      const pulse = setInterval(() => {
        setHighlightPulse(prev => !prev);
      }, 1000);
      return () => clearInterval(pulse);
    }
  }, [showHighlight]);

  const getHighlightClasses = (elementId: string) => {
    if (!showHighlight || step.targetElement !== elementId) return '';
    return `ring-4 ring-primary ring-opacity-50 ${highlightPulse ? 'ring-opacity-80' : 'ring-opacity-30'} transition-all duration-300`;
  };

  const handleElementClick = (elementId: string) => {
    if (step.targetElement === elementId && step.action === 'click') {
      onInteraction();
    }
  };

  const handleElementHover = (elementId: string) => {
    if (step.targetElement === elementId && step.action === 'hover') {
      onInteraction();
    }
  };

  return (
    <div className="w-full h-full bg-gray-50 overflow-hidden">
      {/* Mockup CRM Interface */}
      <div className="flex h-full">
        {/* Sidebar */}
        <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
          {/* Logo */}
          <div className="p-6 border-b border-gray-100">
            <div className="font-bold text-lg">
              DealHaven <span className="text-primary">Suite</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <div className="space-y-2">
              <div className="px-3 py-2 bg-primary/10 text-primary rounded-lg font-medium text-sm">
                Dashboard
              </div>
              <div className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm cursor-pointer">
                Leads
              </div>
              <div className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm cursor-pointer">
                Deals
              </div>
              <div className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm cursor-pointer">
                Properties
              </div>
              <div className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm cursor-pointer">
                Clients
              </div>
              <div className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm cursor-pointer">
                Calendar
              </div>
              <div className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm cursor-pointer">
                Reports
              </div>
            </div>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Dashboard</h1>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Search..." 
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
                <Avatar>
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
              </div>
            </div>
          </header>

          {/* Dashboard Content */}
          <main className="flex-1 p-6 overflow-auto">
            <div className="space-y-6">
              {/* Stats Cards */}
              <div 
                id="dashboard-overview"
                className={`grid grid-cols-4 gap-6 ${getHighlightClasses('#dashboard-overview')}`}
              >
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Total Leads</p>
                        <p className="text-3xl font-bold">247</p>
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          +12% from last month
                        </p>
                      </div>
                      <div className="bg-blue-100 p-3 rounded-full">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Active Deals</p>
                        <p className="text-3xl font-bold">34</p>
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          +8% from last month
                        </p>
                      </div>
                      <div className="bg-green-100 p-3 rounded-full">
                        <DollarSign className="w-6 h-6 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Properties</p>
                        <p className="text-3xl font-bold">128</p>
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          +5% from last month
                        </p>
                      </div>
                      <div className="bg-purple-100 p-3 rounded-full">
                        <Building2 className="w-6 h-6 text-purple-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Revenue</p>
                        <p className="text-3xl font-bold">$420K</p>
                        <p className="text-xs text-green-600 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          +18% from last month
                        </p>
                      </div>
                      <div className="bg-yellow-100 p-3 rounded-full">
                        <BarChart3 className="w-6 h-6 text-yellow-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Two Column Layout */}
              <div className="grid grid-cols-2 gap-6">
                {/* Recent Leads */}
                <Card 
                  id="leads-section"
                  className={getHighlightClasses('#leads-section')}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Recent Leads</CardTitle>
                      <Button 
                        size="sm"
                        onClick={() => handleElementClick('#leads-section')}
                        onMouseEnter={() => handleElementHover('#leads-section')}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add Lead
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      {[
                        { name: 'Sarah Johnson', email: 'sarah@example.com', status: 'Hot', time: '2 min ago' },
                        { name: 'Mike Chen', email: 'mike@example.com', status: 'Warm', time: '15 min ago' },
                        { name: 'Emma Davis', email: 'emma@example.com', status: 'Cold', time: '1 hour ago' },
                      ].map((lead, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                          <div className="flex items-center gap-3">
                            <Avatar className="w-8 h-8">
                              <AvatarFallback className="text-xs">
                                {lead.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">{lead.name}</p>
                              <p className="text-xs text-gray-500">{lead.email}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant={lead.status === 'Hot' ? 'destructive' : lead.status === 'Warm' ? 'default' : 'secondary'} className="text-xs">
                              {lead.status}
                            </Badge>
                            <p className="text-xs text-gray-500 mt-1">{lead.time}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Deal Pipeline */}
                <Card 
                  id="deals-pipeline"
                  className={getHighlightClasses('#deals-pipeline')}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Deal Pipeline</CardTitle>
                      <Button 
                        size="sm"
                        id="new-deal-button"
                        className={getHighlightClasses('#new-deal-button')}
                        onClick={() => handleElementClick('#new-deal-button')}
                        onMouseEnter={() => handleElementHover('#deals-pipeline')}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        New Deal
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div 
                      id="pipeline-stages"
                      className={`grid grid-cols-4 gap-2 mb-4 ${getHighlightClasses('#pipeline-stages')}`}
                    >
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">8</div>
                        <div className="text-xs text-gray-500">Qualified</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-600">12</div>
                        <div className="text-xs text-gray-500">Proposal</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">6</div>
                        <div className="text-xs text-gray-500">Negotiation</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">8</div>
                        <div className="text-xs text-gray-500">Closed</div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      {[
                        { property: '123 Oak Street', client: 'Johnson Family', value: '$420K', stage: 'Negotiation' },
                        { property: '456 Pine Ave', client: 'Smith Corp', value: '$1.2M', stage: 'Proposal' },
                        { property: '789 Elm Drive', client: 'Davis LLC', value: '$850K', stage: 'Qualified' },
                      ].map((deal, index) => (
                        <div key={index} className="p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-medium text-sm">{deal.property}</p>
                              <p className="text-xs text-gray-500">{deal.client}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-sm">{deal.value}</p>
                              <Badge variant="outline" className="text-xs">
                                {deal.stage}
                              </Badge>
                            </div>
                          </div>
                          <Progress value={Math.random() * 100} className="h-1" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Analytics Section */}
              <Card 
                id="analytics-widgets"
                className={getHighlightClasses('#analytics-widgets')}
              >
                <CardHeader>
                  <CardTitle 
                    className="text-lg"
                    id="performance-widgets"
                  >
                    Performance Analytics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">73%</div>
                      <div className="text-sm text-gray-600">Conversion Rate</div>
                      <div className="text-xs text-green-600">+5% this month</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">18</div>
                      <div className="text-sm text-gray-600">Avg Days to Close</div>
                      <div className="text-xs text-green-600">-2 days improvement</div>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary mb-2">$485K</div>
                      <div className="text-sm text-gray-600">Avg Deal Size</div>
                      <div className="text-xs text-green-600">+12% increase</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};
