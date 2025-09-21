import { useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { RevenueDataPoint } from "@/hooks/useReports";
import {
  TrendingUp,
  Download,
  FileText,
  FileSpreadsheet,
  Image,
  MoreVertical,
  Target,
  DollarSign,
} from "lucide-react";

interface RevenueTrendChartProps {
  data: RevenueDataPoint[];
  selectedAgent?: string;
  onAgentChange?: (agent?: string) => void;
  onExport?: (format: 'csv' | 'pdf' | 'xlsx' | 'png') => void;
  className?: string;
}

export function RevenueTrendChart({
  data,
  selectedAgent,
  onAgentChange,
  onExport,
  className,
}: RevenueTrendChartProps) {
  const [hoveredData, setHoveredData] = useState<RevenueDataPoint | null>(null);
  const [showTarget, setShowTarget] = useState(true);
  const { toast } = useToast();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatTooltipCurrency = (value: number, name: string) => {
    if (name === 'revenue') {
      return [formatCurrency(value), 'Revenue'];
    }
    if (name === 'target') {
      return [formatCurrency(value), 'Target'];
    }
    return [value, name];
  };

  const calculateGrowth = (current: number, previous: number) => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  const totalRevenue = data.reduce((sum, item) => sum + item.revenue, 0);
  const avgRevenue = totalRevenue / data.length;
  const lastMonth = data[data.length - 1];
  const previousMonth = data[data.length - 2];
  const monthlyGrowth = previousMonth ? calculateGrowth(lastMonth?.revenue || 0, previousMonth.revenue) : 0;

  const handleExport = async (format: 'csv' | 'pdf' | 'xlsx' | 'png') => {
    try {
      if (onExport) {
        onExport(format);
      } else {
        // Default export implementation
        if (format === 'csv') {
          const csvContent = [
            'Month,Revenue,Deals,Properties,Target,Growth',
            ...data.map(item => 
              `${item.name},${item.revenue},${item.deals},${item.properties},${item.target},${item.growth.toFixed(2)}%`
            )
          ].join('\n');
          
          const blob = new Blob([csvContent], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `revenue_trend_${new Date().toISOString().split('T')[0]}.csv`;
          link.click();
          URL.revokeObjectURL(url);
        } else if (format === 'png') {
          // In a real implementation, this would capture the chart as an image
          toast({
            title: "Export Started",
            description: "Chart image export is being prepared...",
          });
        }
      }

      toast({
        title: "Export Complete",
        description: `Revenue trend data exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not export the chart data",
        variant: "destructive",
      });
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const growth = data.growth;
      
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.15 }}
          className="bg-white p-4 border rounded-lg shadow-lg"
        >
          <p className="font-semibold mb-2">{label}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Revenue:</span>
              <span className="font-medium">{formatCurrency(data.revenue)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Target:</span>
              <span className="font-medium">{formatCurrency(data.target)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Deals:</span>
              <span className="font-medium">{data.deals}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Properties:</span>
              <span className="font-medium">{data.properties}</span>
            </div>
            {growth !== 0 && (
              <div className="flex items-center justify-between gap-4 pt-2 border-t">
                <span className="text-sm text-muted-foreground">Growth:</span>
                <span className={`font-medium ${growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {growth >= 0 ? '+' : ''}{growth.toFixed(1)}%
                </span>
              </div>
            )}
          </div>
        </motion.div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  Revenue Trend
                  {selectedAgent && (
                    <Badge variant="secondary" className="text-xs">
                      {selectedAgent}
                    </Badge>
                  )}
                </CardTitle>
                <div className="flex items-center gap-4 mt-1">
                  <span className="text-sm text-muted-foreground">
                    Total: {formatCurrency(totalRevenue)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Avg: {formatCurrency(avgRevenue)}
                  </span>
                  <span className={`text-sm font-medium ${monthlyGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {monthlyGrowth >= 0 ? '+' : ''}{monthlyGrowth.toFixed(1)}% MoM
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Agent Filter */}
              <Select value={selectedAgent || 'all'} onValueChange={(value) => onAgentChange?.(value === 'all' ? undefined : value)}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Agents" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Agents</SelectItem>
                  <SelectItem value="sarah">Sarah Johnson</SelectItem>
                  <SelectItem value="mike">Mike Rodriguez</SelectItem>
                  <SelectItem value="lisa">Lisa Wang</SelectItem>
                  <SelectItem value="david">David Chen</SelectItem>
                </SelectContent>
              </Select>

              {/* Target Toggle */}
              <Button
                variant={showTarget ? "default" : "outline"}
                size="sm"
                onClick={() => setShowTarget(!showTarget)}
              >
                <Target className="h-4 w-4 mr-1" />
                Target
              </Button>

              {/* Export Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-1" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleExport('csv')}>
                    <FileText className="h-4 w-4 mr-2" />
                    Export as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('xlsx')}>
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Export as Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('pdf')}>
                    <FileText className="h-4 w-4 mr-2" />
                    Export as PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('png')}>
                    <Image className="h-4 w-4 mr-2" />
                    Export as Image
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                onMouseMove={(e) => {
                  if (e?.activePayload?.[0]?.payload) {
                    setHoveredData(e.activePayload[0].payload);
                  }
                }}
                onMouseLeave={() => setHoveredData(null)}
              >
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  stroke="#f1f5f9" 
                  vertical={false}
                />
                
                <XAxis 
                  dataKey="name" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                />
                
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
                />
                
                <Tooltip 
                  content={<CustomTooltip />}
                  cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '5 5' }}
                />

                {showTarget && (
                  <ReferenceLine 
                    y={200000} 
                    stroke="#ef4444" 
                    strokeDasharray="8 8" 
                    strokeWidth={2}
                    label={{ value: "Target", position: "topRight", fill: "#ef4444" }}
                  />
                )}
                
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fill="url(#colorRevenue)"
                  dot={{ 
                    fill: '#3b82f6', 
                    strokeWidth: 2, 
                    stroke: '#ffffff', 
                    r: 4 
                  }}
                  activeDot={{ 
                    r: 6, 
                    stroke: '#3b82f6', 
                    strokeWidth: 2,
                    fill: '#ffffff'
                  }}
                  animationDuration={1500}
                  animationBegin={300}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Chart Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-4 border-t">
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">
                {data.length}
              </div>
              <div className="text-xs text-muted-foreground">Months</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold">
                {formatCurrency(Math.max(...data.map(d => d.revenue)))}
              </div>
              <div className="text-xs text-muted-foreground">Peak Revenue</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold">
                {data.reduce((sum, item) => sum + item.deals, 0)}
              </div>
              <div className="text-xs text-muted-foreground">Total Deals</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold">
                {data.reduce((sum, item) => sum + item.properties, 0)}
              </div>
              <div className="text-xs text-muted-foreground">Properties</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
