// Revenue Chart Component
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  BarChart,
  Bar
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  Target,
  BarChart3,
  LineChart,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

interface RevenueDataPoint {
  month: string;
  revenue: number;
  target?: number;
}

interface RevenueChartProps {
  data: RevenueDataPoint[];
  title?: string;
  height?: number;
  showTarget?: boolean;
  showComparison?: boolean;
  className?: string;
}

export function RevenueChart({ 
  data, 
  title = "Revenue Pipeline",
  height = 300,
  showTarget = true,
  showComparison = true,
  className = ""
}: RevenueChartProps) {
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [animatedData, setAnimatedData] = useState<RevenueDataPoint[]>([]);

  // Animate data entry
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedData(data);
    }, 100);

    return () => clearTimeout(timer);
  }, [data]);

  // Calculate statistics
  const currentMonth = data[data.length - 1];
  const previousMonth = data[data.length - 2];
  const totalRevenue = data.reduce((sum, month) => sum + month.revenue, 0);
  const averageRevenue = totalRevenue / data.length;
  
  const monthlyChange = previousMonth 
    ? ((currentMonth.revenue - previousMonth.revenue) / previousMonth.revenue) * 100
    : 0;
  
  const targetAchievement = currentMonth?.target 
    ? (currentMonth.revenue / currentMonth.target) * 100
    : 0;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatTooltipValue = (value: number, name: string) => {
    return [formatCurrency(value), name];
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-gray-600">{entry.dataKey}:</span>
              <span className="font-medium">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderAreaChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={animatedData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05}/>
          </linearGradient>
          {showTarget && (
            <linearGradient id="targetGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.05}/>
            </linearGradient>
          )}
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
        <XAxis 
          dataKey="month" 
          className="text-xs text-gray-600"
          tick={{ fontSize: 12 }}
        />
        <YAxis 
          className="text-xs text-gray-600"
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="#3b82f6"
          strokeWidth={2}
          fill="url(#revenueGradient)"
          animationDuration={1500}
          animationBegin={0}
        />
        {showTarget && (
          <Area
            type="monotone"
            dataKey="target"
            stroke="#10b981"
            strokeWidth={1}
            strokeDasharray="5 5"
            fill="url(#targetGradient)"
            animationDuration={1500}
            animationBegin={300}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );

  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={animatedData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
        <XAxis 
          dataKey="month" 
          className="text-xs text-gray-600"
          tick={{ fontSize: 12 }}
        />
        <YAxis 
          className="text-xs text-gray-600"
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar 
          dataKey="revenue" 
          fill="#3b82f6" 
          radius={[4, 4, 0, 0]}
          animationDuration={1500}
        />
        {showTarget && (
          <Bar 
            dataKey="target" 
            fill="#10b981" 
            radius={[4, 4, 0, 0]}
            opacity={0.6}
            animationDuration={1500}
            animationBegin={300}
          />
        )}
      </BarChart>
    </ResponsiveContainer>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <Card className="h-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              <CardTitle>{title}</CardTitle>
            </div>
            
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setChartType('area')}
                className={`p-2 rounded-lg transition-colors ${
                  chartType === 'area' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <LineChart className="h-4 w-4" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setChartType('bar')}
                className={`p-2 rounded-lg transition-colors ${
                  chartType === 'bar' 
                    ? 'bg-blue-100 text-blue-600' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <BarChart3 className="h-4 w-4" />
              </motion.button>
            </div>
          </div>

          {/* Stats Summary */}
          {showComparison && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <DollarSign className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-medium text-blue-700">Current</span>
                </div>
                <div className="text-lg font-bold text-blue-900">
                  {formatCurrency(currentMonth?.revenue || 0)}
                </div>
              </div>

              <div className="bg-green-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium text-green-700">Target</span>
                </div>
                <div className="text-lg font-bold text-green-900">
                  {formatCurrency(currentMonth?.target || 0)}
                </div>
              </div>

              <div className="bg-purple-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  {monthlyChange >= 0 ? (
                    <ArrowUpRight className="h-4 w-4 text-green-600" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4 text-red-600" />
                  )}
                  <span className="text-xs font-medium text-purple-700">Change</span>
                </div>
                <div className={`text-lg font-bold ${
                  monthlyChange >= 0 ? 'text-green-900' : 'text-red-900'
                }`}>
                  {monthlyChange >= 0 ? '+' : ''}{monthlyChange.toFixed(1)}%
                </div>
              </div>

              <div className="bg-orange-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="h-4 w-4 text-orange-600" />
                  <span className="text-xs font-medium text-orange-700">Average</span>
                </div>
                <div className="text-lg font-bold text-orange-900">
                  {formatCurrency(averageRevenue)}
                </div>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {/* Chart */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              {chartType === 'area' ? renderAreaChart() : renderBarChart()}
            </motion.div>

            {/* Performance Indicators */}
            {showTarget && targetAchievement > 0 && (
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Target Achievement:</span>
                  <Badge 
                    variant={targetAchievement >= 100 ? "default" : "secondary"}
                    className={targetAchievement >= 100 ? "bg-green-500" : ""}
                  >
                    {targetAchievement.toFixed(1)}%
                  </Badge>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full" />
                    <span>Revenue</span>
                  </div>
                  {showTarget && (
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full opacity-60" />
                      <span>Target</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}





