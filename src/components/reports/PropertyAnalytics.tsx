import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PropertyTypeData, MarketInsight } from "@/hooks/useReports";
import {
  Home,
  Building2,
  TrendingUp,
  TrendingDown,
  Clock,
  DollarSign,
  BarChart3,
  PieChart as PieChartIcon,
  Calendar,
  Target,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

interface PropertyAnalyticsProps {
  propertyTypes: PropertyTypeData[];
  marketInsights: MarketInsight[];
  className?: string;
}

const PROPERTY_COLORS = [
  '#3b82f6', // Houses - Blue
  '#10b981', // Condos - Green
  '#f59e0b', // Townhouses - Orange
  '#8b5cf6', // Commercial - Purple
  '#ef4444', // Land - Red
];

const PROPERTY_ICONS = {
  Houses: Home,
  Condos: Building2,
  Townhouses: Home,
  Commercial: Building2,
  Land: MapPin,
};

export function PropertyAnalytics({ propertyTypes, marketInsights, className }: PropertyAnalyticsProps) {
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
  const [sortBy, setSortBy] = useState<'count' | 'sales' | 'avgPrice'>('count');
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null);

  const sortedPropertyTypes = [...propertyTypes].sort((a, b) => {
    switch (sortBy) {
      case 'sales':
        return b.sales - a.sales;
      case 'avgPrice':
        return b.avgPrice - a.avgPrice;
      default:
        return b.count - a.count;
    }
  });

  const totalProperties = propertyTypes.reduce((sum, type) => sum + type.count, 0);
  const totalSales = propertyTypes.reduce((sum, type) => sum + type.sales, 0);
  const avgMarketTime = propertyTypes.reduce((sum, type) => sum + type.avgDaysOnMarket, 0) / propertyTypes.length;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDays = (days: number) => {
    return `${days} day${days !== 1 ? 's' : ''}`;
  };

  const CustomBarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.15 }}
          className="bg-white p-4 border rounded-lg shadow-lg"
        >
          <p className="font-semibold mb-2">{label}</p>
          <div className="space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Total Count:</span>
              <span className="font-medium">{data.count}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Sales:</span>
              <span className="font-medium">{data.sales}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Avg Price:</span>
              <span className="font-medium">{formatCurrency(data.avgPrice)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Days on Market:</span>
              <span className="font-medium">{formatDays(data.avgDaysOnMarket)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Inventory:</span>
              <span className="font-medium">{data.inventory}</span>
            </div>
          </div>
        </motion.div>
      );
    }
    return null;
  };

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.15 }}
          className="bg-white p-4 border rounded-lg shadow-lg"
        >
          <p className="font-semibold mb-2">{data.name}</p>
          <div className="space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Percentage:</span>
              <span className="font-medium">{data.percentage}%</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Count:</span>
              <span className="font-medium">{data.count}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-sm text-muted-foreground">Sales:</span>
              <span className="font-medium">{data.sales}</span>
            </div>
          </div>
        </motion.div>
      );
    }
    return null;
  };

  const getInsightIcon = (trend: 'up' | 'down' | 'neutral') => {
    if (trend === 'up') return TrendingUp;
    if (trend === 'down') return TrendingDown;
    return Target;
  };

  const getInsightColor = (trend: 'up' | 'down' | 'neutral') => {
    if (trend === 'up') return 'text-green-600 bg-green-100';
    if (trend === 'down') return 'text-red-600 bg-red-100';
    return 'text-gray-600 bg-gray-100';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className={className}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Property Types Chart */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-orange-500/20">
                    <Home className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <CardTitle>Property Types Distribution</CardTitle>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-sm text-muted-foreground">
                        Total: {totalProperties.toLocaleString()} properties
                      </span>
                      <span className="text-sm text-muted-foreground">
                        Sales: {totalSales} this month
                      </span>
                      <span className="text-sm text-muted-foreground">
                        Avg Market Time: {formatDays(Math.round(avgMarketTime))}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="count">By Count</SelectItem>
                      <SelectItem value="sales">By Sales</SelectItem>
                      <SelectItem value="avgPrice">By Price</SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="flex border rounded-md">
                    <Button
                      variant={chartType === 'bar' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setChartType('bar')}
                    >
                      <BarChart3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={chartType === 'pie' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setChartType('pie')}
                    >
                      <PieChartIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <Tabs value={chartType} onValueChange={(value: any) => setChartType(value)}>
                <TabsContent value="bar" className="mt-0">
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={sortedPropertyTypes}
                        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                        onClick={(data) => {
                          if (data?.activePayload?.[0]?.payload) {
                            const property = data.activePayload[0].payload.name;
                            setSelectedProperty(selectedProperty === property ? null : property);
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="name" 
                          tick={{ fontSize: 12, fill: '#64748b' }}
                          axisLine={false}
                        />
                        <YAxis 
                          tick={{ fontSize: 12, fill: '#64748b' }}
                          axisLine={false}
                        />
                        <Tooltip content={<CustomBarTooltip />} />
                        <Bar 
                          dataKey={sortBy === 'avgPrice' ? 'avgPrice' : sortBy}
                          fill="#3b82f6"
                          radius={[4, 4, 0, 0]}
                          animationDuration={1000}
                        >
                          {sortedPropertyTypes.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={PROPERTY_COLORS[index % PROPERTY_COLORS.length]}
                              style={{
                                cursor: 'pointer',
                                opacity: selectedProperty && selectedProperty !== entry.name ? 0.6 : 1,
                              }}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>

                <TabsContent value="pie" className="mt-0">
                  <div className="h-[350px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={propertyTypes}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percentage }) => `${name}: ${percentage}%`}
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="percentage"
                          animationDuration={1000}
                        >
                          {propertyTypes.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={PROPERTY_COLORS[index % PROPERTY_COLORS.length]}
                              style={{ cursor: 'pointer' }}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomPieTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Property Type Legend */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4 pt-4 border-t">
                {sortedPropertyTypes.map((type, index) => {
                  const Icon = PROPERTY_ICONS[type.name as keyof typeof PROPERTY_ICONS] || Home;
                  const isSelected = selectedProperty === type.name;
                  
                  return (
                    <motion.div
                      key={type.name}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`p-3 rounded-lg border transition-all duration-200 cursor-pointer ${
                        isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedProperty(isSelected ? null : type.name)}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: PROPERTY_COLORS[index % PROPERTY_COLORS.length] }}
                        />
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{type.name}</span>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold">{type.count}</div>
                        <div className="text-xs text-muted-foreground">{type.percentage}%</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Market Insights */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Market Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {marketInsights.map((insight, index) => {
                const Icon = getInsightIcon(insight.trend);
                const colorClass = getInsightColor(insight.trend);
                
                return (
                  <motion.div
                    key={insight.metric}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="p-4 rounded-lg border bg-gradient-to-r from-gray-50 to-white"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-sm">{insight.metric}</h4>
                        <p className="text-2xl font-bold mt-1">{insight.value}</p>
                      </div>
                      <div className={`p-2 rounded-full ${colorClass}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={insight.trend === 'up' ? 'default' : insight.trend === 'down' ? 'destructive' : 'secondary'}>
                        {insight.change >= 0 ? '+' : ''}{insight.change.toFixed(1)}%
                      </Badge>
                      <span className="text-xs text-muted-foreground">vs last month</span>
                    </div>
                    
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>

          {/* Additional Property Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Key Metrics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 rounded-lg bg-blue-50">
                  <DollarSign className="h-5 w-5 text-blue-600 mx-auto mb-1" />
                  <div className="text-lg font-bold">
                    {formatCurrency(propertyTypes.reduce((sum, type) => sum + type.avgPrice, 0) / propertyTypes.length)}
                  </div>
                  <div className="text-xs text-muted-foreground">Avg Price</div>
                </div>
                
                <div className="text-center p-3 rounded-lg bg-green-50">
                  <Clock className="h-5 w-5 text-green-600 mx-auto mb-1" />
                  <div className="text-lg font-bold">
                    {Math.round(avgMarketTime)}
                  </div>
                  <div className="text-xs text-muted-foreground">Days on Market</div>
                </div>
                
                <div className="text-center p-3 rounded-lg bg-orange-50">
                  <Home className="h-5 w-5 text-orange-600 mx-auto mb-1" />
                  <div className="text-lg font-bold">
                    {propertyTypes.reduce((sum, type) => sum + type.inventory, 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">Inventory</div>
                </div>
                
                <div className="text-center p-3 rounded-lg bg-purple-50">
                  <Target className="h-5 w-5 text-purple-600 mx-auto mb-1" />
                  <div className="text-lg font-bold">
                    {((totalSales / totalProperties) * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Sales Rate</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
