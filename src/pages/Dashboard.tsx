import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Seo } from "@/components/seo/Seo";
import { KPIStat, TrendLineChart } from "@/components/primitives/AnalyticsWidgets";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, TrendingUp, Users, Building2, Handshake, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Mock data - in real app this would come from React Query
const kpiData = {
  totalProperties: 45,
  activeLeads: 23,
  dealsPipeline: 12,
  monthlyRevenue: 125000,
  conversionRate: 18.5
};

const pipelineData = [
  { name: "Jan", value: 65000 },
  { name: "Feb", value: 75000 },
  { name: "Mar", value: 85000 },
  { name: "Apr", value: 95000 },
  { name: "May", value: 125000 },
];

const recentActivities = [
  { id: 1, type: "deal", title: "New deal created", subtitle: "Downtown Condo - $450k", time: "2 hours ago" },
  { id: 2, type: "lead", title: "Lead converted", subtitle: "John Smith became a client", time: "4 hours ago" },
  { id: 3, type: "property", title: "Property listed", subtitle: "Luxury Villa - $1.2M", time: "6 hours ago" },
  { id: 4, type: "appointment", title: "Appointment scheduled", subtitle: "Property viewing tomorrow", time: "8 hours ago" },
];

const upcomingTasks = [
  { id: 1, title: "Follow up with Sarah Johnson", priority: "high", due: "Today" },
  { id: 2, title: "Prepare contract documents", priority: "medium", due: "Tomorrow" },
  { id: 3, title: "Property inspection scheduling", priority: "low", due: "This week" },
];

export default function Dashboard() {
  return (
    <>
      <Seo title="Dashboard | DealHaven CRM" description="Overview of your Real Estate CRM." canonicalPath="/app" />
      
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening with your business.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <Calendar className="h-4 w-4 mr-2" />
              Schedule
            </Button>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Quick Add
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <KPIStat
            label="Active Properties"
            value={kpiData.totalProperties}
            change="+12% from last month"
            className="lg:col-span-1"
          />
          <KPIStat
            label="Active Leads"
            value={kpiData.activeLeads}
            change="+8% from last month"
            className="lg:col-span-1"
          />
          <KPIStat
            label="Deals in Pipeline"
            value={kpiData.dealsPipeline}
            change="+15% from last month"
            className="lg:col-span-1"
          />
          <KPIStat
            label="Monthly Revenue"
            value={`$${(kpiData.monthlyRevenue / 1000).toFixed(0)}k`}
            change="+22% from last month"
            className="lg:col-span-1"
          />
          <KPIStat
            label="Conversion Rate"
            value={`${kpiData.conversionRate}%`}
            change="+3.2% from last month"
            className="lg:col-span-1"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Pipeline Chart */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Revenue Pipeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TrendLineChart data={pipelineData} height={300} />
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions & Tasks */}
          <div className="space-y-6">
            {/* Upcoming Tasks */}
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {upcomingTasks.map((task) => (
                    <div key={task.id} className="flex items-start justify-between p-3 rounded-lg border">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{task.title}</p>
                        <p className="text-xs text-muted-foreground">{task.due}</p>
                      </div>
                      <Badge 
                        variant={task.priority === "high" ? "destructive" : task.priority === "medium" ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {task.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Properties</p>
                      <p className="text-xs text-muted-foreground">3 new this week</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">New Leads</p>
                      <p className="text-xs text-muted-foreground">7 this week</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Handshake className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Closed Deals</p>
                      <p className="text-xs text-muted-foreground">2 this month</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    {activity.type === "deal" && <Handshake className="h-4 w-4 text-primary" />}
                    {activity.type === "lead" && <Users className="h-4 w-4 text-primary" />}
                    {activity.type === "property" && <Building2 className="h-4 w-4 text-primary" />}
                    {activity.type === "appointment" && <Calendar className="h-4 w-4 text-primary" />}
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.subtitle}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}