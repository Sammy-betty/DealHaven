import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Activity, 
  Zap, 
  Eye, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Smartphone,
  Download,
  ChevronUp,
  ChevronDown,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { useLighthouseOptimization, LighthouseMetrics } from '@/lib/performance/lighthouse-optimizer';

interface LighthouseMonitorProps {
  showInDevelopment?: boolean;
  autoReport?: boolean;
  reportInterval?: number; // minutes
}

export const LighthouseMonitor = ({
  showInDevelopment = true,
  autoReport = false,
  reportInterval = 5
}: LighthouseMonitorProps) => {
  const { getMetrics, generateReport } = useLighthouseOptimization();
  const [metrics, setMetrics] = useState<Partial<LighthouseMetrics['metrics']>>({});
  const [report, setReport] = useState<LighthouseMetrics | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    // Only show in development or when explicitly enabled
    if (import.meta.env.DEV && showInDevelopment) {
      setIsVisible(true);
    } else if (import.meta.env.PROD && autoReport) {
      setIsVisible(true);
    }

    // Update metrics periodically
    const interval = setInterval(() => {
      setMetrics(getMetrics());
      
      if (autoReport) {
        const newReport = generateReport();
        if (newReport) {
          setReport(newReport);
        }
      }
    }, reportInterval * 60 * 1000);

    return () => clearInterval(interval);
  }, [getMetrics, generateReport, autoReport, reportInterval, showInDevelopment]);

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 90) return <CheckCircle className="h-4 w-4 text-green-600" />;
    if (score >= 50) return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
    return <XCircle className="h-4 w-4 text-red-600" />;
  };

  const getMetricStatus = (metric: string, value: number) => {
    const thresholds: { [key: string]: { good: number; poor: number } } = {
      fcp: { good: 1800, poor: 3000 },
      lcp: { good: 2500, poor: 4000 },
      fid: { good: 100, poor: 300 },
      cls: { good: 0.1, poor: 0.25 },
      tbt: { good: 200, poor: 600 }
    };

    const threshold = thresholds[metric];
    if (!threshold) return 'unknown';

    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
  };

  const getStatusBadge = (status: string) => {
    const variants: { [key: string]: any } = {
      good: 'default',
      'needs-improvement': 'secondary',
      poor: 'destructive',
      unknown: 'outline'
    };

    const labels = {
      good: 'Good',
      'needs-improvement': 'Needs Improvement',
      poor: 'Poor',
      unknown: 'Unknown'
    };

    return (
      <Badge variant={variants[status] || 'outline'}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  const handleGenerateReport = () => {
    const newReport = generateReport();
    setReport(newReport);
  };

  const downloadReport = () => {
    if (!report) return;

    const data = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      ...report
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lighthouse-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isVisible) return null;

  // Minimized state - just a small floating badge
  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsMinimized(false)}
          className="w-12 h-12 rounded-full shadow-lg bg-background/95 backdrop-blur-sm border hover:bg-accent"
        >
          <Activity className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 max-h-96 overflow-hidden">
      <Card className="shadow-lg bg-background/95 backdrop-blur-sm border">
        <CardHeader className="pb-2 cursor-pointer" onClick={() => setIsCollapsed(!isCollapsed)}>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="h-4 w-4" />
              Performance Monitor
              {import.meta.env.DEV && (
                <Badge variant="outline" className="text-xs">DEV</Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMinimized(true);
                }}
                className="h-6 w-6 p-0"
              >
                <Minimize2 className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCollapsed(!isCollapsed);
                }}
                className="h-6 w-6 p-0"
              >
                {isCollapsed ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        {!isCollapsed && (
          <CardContent className="space-y-3 max-h-80 overflow-y-auto">
            {/* Core Web Vitals */}
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground">Core Web Vitals</h4>
              
              {Object.entries(metrics).map(([key, value]) => {
                if (!value) return null;
                
                const status = getMetricStatus(key, value);
                const labels: { [key: string]: string } = {
                  fcp: 'FCP',
                  lcp: 'LCP',
                  fid: 'FID',
                  cls: 'CLS',
                  tbt: 'TBT',
                  si: 'SI'
                };

                return (
                  <div key={key} className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium">{labels[key] || key.toUpperCase()}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs">
                        {key === 'cls' ? value.toFixed(3) : `${Math.round(value)}ms`}
                      </span>
                      {getStatusBadge(status)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Lighthouse Scores */}
            {report && (
              <div className="space-y-2 pt-2 border-t">
                <h4 className="text-xs font-medium text-muted-foreground">Lighthouse Scores</h4>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3" />
                      Perf
                    </span>
                    <span className={`font-bold ${getScoreColor(report.performanceScore)}`}>
                      {report.performanceScore}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      A11y
                    </span>
                    <span className={`font-bold ${getScoreColor(report.accessibilityScore)}`}>
                      {report.accessibilityScore}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" />
                      BP
                    </span>
                    <span className={`font-bold ${getScoreColor(report.bestPracticesScore)}`}>
                      {report.bestPracticesScore}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Smartphone className="h-3 w-3" />
                      PWA
                    </span>
                    <span className={`font-bold ${getScoreColor(report.pwaScore)}`}>
                      {report.pwaScore}
                    </span>
                  </div>
                </div>

                <Progress 
                  value={report.performanceScore} 
                  className="h-1.5" 
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t">
              <Button 
                size="sm" 
                variant="outline" 
                onClick={handleGenerateReport}
                className="flex-1 text-xs h-7"
              >
                Generate Report
              </Button>
              
              {report && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={downloadReport}
                  className="h-7 px-2"
                >
                  <Download className="h-3 w-3" />
                </Button>
              )}
            </div>

            {/* Quick Tips - Only show if there's space */}
            {Object.keys(metrics).length === 0 && (
              <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
                <p className="font-medium">Quick Tips:</p>
                <ul className="text-xs space-y-0.5">
                  <li>• Image optimization</li>
                  <li>• Minimize layout shifts</li>
                  <li>• Code splitting</li>
                </ul>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
};

// Wrapper component for conditional rendering
export const LighthouseMonitorWrapper = (props: LighthouseMonitorProps) => {
  const shouldShow = import.meta.env.DEV || props.autoReport;
  
  if (!shouldShow) return null;
  
  return <LighthouseMonitor {...props} />;
};
