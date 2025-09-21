// Comprehensive metrics dashboard for monitoring system health and performance

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMetrics, useAlerts, metricsCollector, MetricsSnapshot } from '@/lib/monitoring/metrics';
import { useHealthMonitor } from '@/lib/monitoring/health-checks';
import { useCanaryDeployment } from '@/lib/deployment/canary-rollout';
import { 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Database, 
  Gauge, 
  TrendingUp, 
  Users, 
  Zap,
  AlertTriangle,
  Info
} from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'stable';
  status?: 'healthy' | 'warning' | 'error';
  icon: React.ReactNode;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  status = 'healthy',
  icon,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getTrendIcon = (trend?: string) => {
    if (!trend || trend === 'stable') return null;
    return trend === 'up' ? 
      <TrendingUp className="w-4 h-4 text-green-500" /> : 
      <TrendingUp className="w-4 h-4 text-red-500 rotate-180" />;
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className={`${getStatusColor(status)}`}>
            {icon}
          </div>
          {getTrendIcon(trend)}
        </div>
        <div className="mt-4">
          <div className="text-2xl font-bold">{value}</div>
          <p className="text-sm text-muted-foreground">{title}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const AlertsPanel: React.FC = () => {
  const { alerts, acknowledge } = useAlerts();
  const [user] = useState('current-user'); // Would come from auth context

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'high': return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case 'medium': return <Info className="w-4 h-4 text-yellow-500" />;
      default: return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-4">
      {alerts.length === 0 ? (
        <Alert>
          <CheckCircle className="w-4 h-4" />
          <AlertTitle>All Clear</AlertTitle>
          <AlertDescription>
            No active alerts. All systems are functioning normally.
          </AlertDescription>
        </Alert>
      ) : (
        alerts.map((alert) => (
          <Alert key={alert.id} variant={getSeverityColor(alert.severity)}>
            <div className="flex items-start justify-between w-full">
              <div className="flex items-start space-x-2">
                {getSeverityIcon(alert.severity)}
                <div>
                  <AlertTitle className="flex items-center space-x-2">
                    <span>{alert.message}</span>
                    <Badge variant="outline">{alert.severity}</Badge>
                  </AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 space-y-1 text-sm">
                      <div>Metric: {alert.metric}</div>
                      <div>Value: {alert.value.toFixed(2)}</div>
                      <div>Threshold: {alert.threshold}</div>
                      <div>Triggered: {alert.triggeredAt.toLocaleString()}</div>
                    </div>
                  </AlertDescription>
                </div>
              </div>
              <div className="flex flex-col space-y-2">
                {!alert.acknowledged && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => acknowledge(alert.id, user)}
                  >
                    Acknowledge
                  </Button>
                )}
                {alert.acknowledged && (
                  <Badge variant="secondary">
                    Acked by {alert.acknowledgedBy}
                  </Badge>
                )}
              </div>
            </div>
          </Alert>
        ))
      )}
    </div>
  );
};

const PerformancePanel: React.FC = () => {
  const responseTimeMetrics = useMetrics('performance.avg_resource_time');
  const errorRateMetrics = useMetrics('performance.error_rate');
  const memoryMetrics = useMetrics('memory.used');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <MetricCard
        title="Average Response Time"
        value={responseTimeMetrics.stats ? `${responseTimeMetrics.stats.average.toFixed(0)}ms` : 'Loading...'}
        subtitle="Last hour average"
        icon={<Clock className="w-6 h-6" />}
        status={responseTimeMetrics.stats && responseTimeMetrics.stats.average > 2000 ? 'warning' : 'healthy'}
      />
      <MetricCard
        title="Error Rate"
        value={errorRateMetrics.stats ? `${(errorRateMetrics.stats.average * 100).toFixed(2)}%` : 'Loading...'}
        subtitle="Errors per request"
        icon={<AlertCircle className="w-6 h-6" />}
        status={errorRateMetrics.stats && errorRateMetrics.stats.average > 0.05 ? 'error' : 'healthy'}
      />
      <MetricCard
        title="Memory Usage"
        value={memoryMetrics.stats ? `${(memoryMetrics.stats.average / 1024 / 1024).toFixed(1)}MB` : 'Loading...'}
        subtitle="Heap memory used"
        icon={<Gauge className="w-6 h-6" />}
        status={memoryMetrics.stats && memoryMetrics.stats.average > 100 * 1024 * 1024 ? 'warning' : 'healthy'}
      />
    </div>
  );
};

const BusinessPanel: React.FC = () => {
  const activeUsersMetrics = useMetrics('business.active_users');
  const pageViewsMetrics = useMetrics('business.page_views');
  const interactionsMetrics = useMetrics('business.user_interactions');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <MetricCard
        title="Active Users"
        value={activeUsersMetrics.stats?.average.toFixed(0) || 'Loading...'}
        subtitle="Currently online"
        icon={<Users className="w-6 h-6" />}
        status="healthy"
      />
      <MetricCard
        title="Page Views"
        value={pageViewsMetrics.stats?.average.toFixed(0) || 'Loading...'}
        subtitle="Last hour"
        icon={<Activity className="w-6 h-6" />}
        status="healthy"
      />
      <MetricCard
        title="User Interactions"
        value={interactionsMetrics.stats?.average.toFixed(0) || 'Loading...'}
        subtitle="Clicks, keys, scrolls"
        icon={<Zap className="w-6 h-6" />}
        status="healthy"
      />
    </div>
  );
};

const SystemPanel: React.FC = () => {
  const { healthStatus } = useHealthMonitor(30000);
  const { status: canaryStatus } = useCanaryDeployment();
  const [snapshot, setSnapshot] = useState<MetricsSnapshot | null>(null);

  useEffect(() => {
    const updateSnapshot = async () => {
      try {
        const newSnapshot = await metricsCollector.generateSnapshot();
        setSnapshot(newSnapshot);
      } catch (error) {
        console.error('Failed to generate metrics snapshot:', error);
      }
    };

    updateSnapshot();
    const interval = setInterval(updateSnapshot, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const getHealthStatus = () => {
    if (!healthStatus) return { label: 'Unknown', status: 'warning' as const };
    
    switch (healthStatus.overall) {
      case 'healthy': return { label: 'Healthy', status: 'healthy' as const };
      case 'degraded': return { label: 'Degraded', status: 'warning' as const };
      case 'unhealthy': return { label: 'Unhealthy', status: 'error' as const };
      default: return { label: 'Unknown', status: 'warning' as const };
    }
  };

  const health = getHealthStatus();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="System Health"
          value={health.label}
          subtitle={healthStatus ? `${healthStatus.checks.filter(c => c.status === 'healthy').length}/${healthStatus.checks.length} checks passing` : ''}
          icon={<Database className="w-6 h-6" />}
          status={health.status}
        />
        <MetricCard
          title="Uptime"
          value={snapshot ? `${Math.floor(snapshot.application.uptime / 1000 / 60)}m` : 'Loading...'}
          subtitle="Application runtime"
          icon={<Clock className="w-6 h-6" />}
          status="healthy"
        />
        <MetricCard
          title="Environment"
          value={snapshot?.application.environment || 'Loading...'}
          subtitle={snapshot?.application.version || ''}
          icon={<Activity className="w-6 h-6" />}
          status="healthy"
        />
        <MetricCard
          title="Canary Status"
          value={canaryStatus ? canaryStatus.phase : 'None'}
          subtitle={canaryStatus ? `${canaryStatus.percentage}% rollout` : ''}
          icon={<Zap className="w-6 h-6" />}
          status={canaryStatus?.phase === 'rollback' ? 'warning' : 'healthy'}
        />
      </div>

      {healthStatus && (
        <Card>
          <CardHeader>
            <CardTitle>Health Check Details</CardTitle>
            <CardDescription>
              Detailed status of system components
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {healthStatus.checks.map((check, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded">
                  <div className="flex items-center space-x-3">
                    {check.status === 'healthy' ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <div>
                      <div className="font-medium">{check.name}</div>
                      {check.message && (
                        <div className="text-sm text-muted-foreground">{check.message}</div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={check.status === 'healthy' ? 'default' : 'destructive'}>
                      {check.status}
                    </Badge>
                    <div className="text-xs text-muted-foreground mt-1">
                      {check.responseTime}ms
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

const MetricsDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const { alerts } = useAlerts();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">System Monitoring Dashboard</h1>
        <div className="flex items-center space-x-2">
          <Badge variant={alerts.length > 0 ? 'destructive' : 'default'}>
            {alerts.length} Active Alerts
          </Badge>
          <Button variant="outline" size="sm">
            Export Data
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="alerts">
            Alerts
            {alerts.length > 0 && (
              <Badge variant="destructive" className="ml-2 text-xs">
                {alerts.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>System Status</CardTitle>
                <CardDescription>Current health and performance</CardDescription>
              </CardHeader>
              <CardContent>
                <SystemPanel />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Key Metrics</CardTitle>
                <CardDescription>Most important performance indicators</CardDescription>
              </CardHeader>
              <CardContent>
                <PerformancePanel />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle>Active Alerts</CardTitle>
              <CardDescription>
                System alerts requiring attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AlertsPanel />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>
                Application performance and response times
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PerformancePanel />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="business">
          <Card>
            <CardHeader>
              <CardTitle>Business Metrics</CardTitle>
              <CardDescription>
                User engagement and business KPIs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BusinessPanel />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system">
          <Card>
            <CardHeader>
              <CardTitle>System Health</CardTitle>
              <CardDescription>
                Infrastructure and deployment status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SystemPanel />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MetricsDashboard;
