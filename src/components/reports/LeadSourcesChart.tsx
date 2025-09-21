import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { LeadSourceData } from "@/hooks/useReports";
import {
  Users,
  Download,
  FileText,
  Share2,
  Globe,
  UserCheck,
  Heart,
  Megaphone,
  MapPin,
  TrendingUp,
  DollarSign,
  Target,
} from "lucide-react";

interface LeadSourcesChartProps {
  data: LeadSourceData[];
  onSourceSelect?: (source?: string) => void;
  selectedSource?: string;
  onExport?: (format: 'csv' | 'pdf') => void;
  className?: string;
}

const SOURCE_ICONS = {
  Website: Globe,
  Referrals: UserCheck,
  'Social Media': Heart,
  Advertising: Megaphone,
  'Walk-ins': MapPin,
};

export function LeadSourcesChart({
  data,
  onSourceSelect,
  selectedSource,
  onExport,
  className,
}: LeadSourcesChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<LeadSourceData | null>(null);
  const { toast } = useToast();

  const totalLeads = data.reduce((sum, item) => sum + item.count, 0);
  const totalRevenue = data.reduce((sum, item) => sum + item.revenue, 0);
  const avgConversion = data.reduce((sum, item) => sum + item.conversionRate, 0) / data.length;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handlePieClick = (data: any, index: number) => {
    const source = data.name;
    if (selectedSource === source) {
      // Deselect if clicking the same source
      onSourceSelect?.(undefined);
      setActiveIndex(null);
    } else {
      // Select new source
      onSourceSelect?.(source);
      setActiveIndex(index);
      
      toast({
        title: "Lead Source Selected",
        description: `Filtering data by ${source}`,
      });
    }
  };

  const handleExport = (format: 'csv' | 'pdf') => {
    try {
      if (onExport) {
        onExport(format);
      } else {
        // Default export implementation
        if (format === 'csv') {
          const csvContent = [
            'Source,Percentage,Count,Revenue,Conversion Rate',
            ...data.map(item => 
              `${item.name},${item.value}%,${item.count},${item.revenue},${item.conversionRate}%`
            )
          ].join('\n');
          
          const blob = new Blob([csvContent], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `lead_sources_${new Date().toISOString().split('T')[0]}.csv`;
          link.click();
          URL.revokeObjectURL(url);
        }
      }

      toast({
        title: "Export Complete",
        description: `Lead sources data exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not export the data",
        variant: "destructive",
      });
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    // Use useEffect to handle state updates to avoid setState during render
    useEffect(() => {
      if (active && payload && payload.length) {
        const data = payload[0].payload;
        setHoveredSegment(data);
      } else {
        setHoveredSegment(null);
      }
    }, [active, payload]);

    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.15 }}
          className="bg-white p-4 border rounded-lg shadow-lg min-w-[200px]"
        >
          <div className="flex items-center gap-2 mb-3">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <span className="font-semibold">{data.name}</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Percentage:</span>
              <span className="font-medium">{data.value}%</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Count:</span>
              <span className="font-medium">{data.count}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Revenue:</span>
              <span className="font-medium">{formatCurrency(data.revenue)}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">Conversion:</span>
              <span className="font-medium">{data.conversionRate}%</span>
            </div>
          </div>
        </motion.div>
      );
    }
    return null;
  };

  const CustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null; // Don't show labels for very small segments
    
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={12}
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className={className}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <CardTitle>Lead Sources</CardTitle>
                <div className="flex items-center gap-4 mt-1">
                  <span className="text-sm text-muted-foreground">
                    Total: {totalLeads.toLocaleString()} leads
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Revenue: {formatCurrency(totalRevenue)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Avg Conversion: {avgConversion.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedSource && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <span>Filtered by {selectedSource}</span>
                  <button
                    onClick={() => {
                      onSourceSelect?.(undefined);
                      setActiveIndex(null);
                    }}
                    className="ml-1 text-xs hover:text-red-600"
                  >
                    ×
                  </button>
                </Badge>
              )}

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
                  <DropdownMenuItem onClick={() => handleExport('pdf')}>
                    <FileText className="h-4 w-4 mr-2" />
                    Export as PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div className="h-[300px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={CustomizedLabel}
                    outerRadius={110}
                    innerRadius={60}
                    paddingAngle={2}
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={1000}
                    onClick={handlePieClick}
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    {data.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color}
                        stroke={selectedSource === entry.name ? "#ffffff" : "none"}
                        strokeWidth={selectedSource === entry.name ? 3 : 0}
                        style={{
                          filter: activeIndex === index ? 'brightness(1.1)' : 'brightness(1)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Label */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <div className="text-2xl font-bold">{totalLeads.toLocaleString()}</div>
                  <div className="text-sm text-muted-foreground">Total Leads</div>
                </div>
              </div>
            </div>

            {/* Legend and Details */}
            <div className="space-y-4">
              <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                Source Breakdown
              </h4>
              
              <div className="space-y-3">
                <AnimatePresence>
                  {data.map((source, index) => {
                    const Icon = SOURCE_ICONS[source.name as keyof typeof SOURCE_ICONS] || Users;
                    const isSelected = selectedSource === source.name;
                    const isHovered = activeIndex === index;
                    
                    return (
                      <motion.div
                        key={source.name}
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.2, delay: index * 0.1 }}
                        whileHover={{ scale: 1.02 }}
                        className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50' 
                            : isHovered
                            ? 'border-gray-300 bg-gray-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => handlePieClick(source, index)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: source.color }}
                            />
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{source.name}</span>
                          </div>
                          
                          <div className="ml-auto text-right">
                            <div className="font-bold">{source.value}%</div>
                            <div className="text-xs text-muted-foreground">
                              {source.count} leads
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-gray-200">
                          <div className="text-center">
                            <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                              <DollarSign className="h-3 w-3" />
                              Revenue
                            </div>
                            <div className="text-sm font-medium">
                              {formatCurrency(source.revenue)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                              <Target className="h-3 w-3" />
                              Conv Rate
                            </div>
                            <div className="text-sm font-medium">
                              {source.conversionRate}%
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                              <TrendingUp className="h-3 w-3" />
                              Avg Value
                            </div>
                            <div className="text-sm font-medium">
                              {formatCurrency(source.revenue / source.count)}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t">
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => toast({
                      title: "Lead Sources",
                      description: "Opening detailed lead source analysis...",
                    })}
                  >
                    <Share2 className="h-4 w-4 mr-1" />
                    Analyze
                  </Button>
                  {selectedSource && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        onSourceSelect?.(undefined);
                        setActiveIndex(null);
                      }}
                    >
                      Clear Filter
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
