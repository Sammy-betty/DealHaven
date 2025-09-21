import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { LineChart, Line, ResponsiveContainer, AreaChart, Area } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KPIMetric } from "@/hooks/useReports";
import {
  Users,
  Home,
  Calendar,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

interface QuickStatsGridProps {
  stats: {
    activeClients: KPIMetric;
    propertiesListed: KPIMetric;
    showings: KPIMetric;
    closeRate: KPIMetric;
  };
  className?: string;
}

interface MiniSparklineProps {
  data: number[];
  color: string;
  trend: 'up' | 'down' | 'neutral';
  type?: 'line' | 'area';
}

function MiniSparkline({ data, color, trend, type = 'line' }: MiniSparklineProps) {
  const sparklineData = data.map((value, index) => ({ value, index }));

  if (type === 'area') {
    return (
      <div className="h-8 w-16">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sparklineData}>
            <defs>
              <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={color} stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#gradient-${color})`}
              dot={false}
              animationDuration={1000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-8 w-16">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={sparklineData}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            animationDuration={1000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface QuickStatCardProps {
  stat: KPIMetric;
  icon: React.ElementType;
  index: number;
  sparklineColor: string;
  gradientClass: string;
  iconColorClass: string;
}

function QuickStatCard({ 
  stat, 
  icon: Icon, 
  index, 
  sparklineColor, 
  gradientClass, 
  iconColorClass 
}: QuickStatCardProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [animatedChange, setAnimatedChange] = useState(0);

  // Animate the main value
  useEffect(() => {
    const isPercentage = stat.formattedValue.includes('%');
    const targetValue = isPercentage ? stat.value : Math.floor(stat.value);
    
    const duration = 1500;
    const steps = 45;
    const increment = targetValue / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= targetValue) {
        setAnimatedValue(targetValue);
        clearInterval(timer);
      } else {
        setAnimatedValue(isPercentage ? current : Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [stat.value, stat.formattedValue]);

  // Animate the change percentage
  useEffect(() => {
    const targetChange = stat.change;
    const duration = 1000;
    const steps = 30;
    const increment = targetChange / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (Math.abs(current) >= Math.abs(targetChange)) {
        setAnimatedChange(targetChange);
        clearInterval(timer);
      } else {
        setAnimatedChange(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [stat.change]);

  const getTrendIcon = () => {
    if (stat.trend === 'up') return ArrowUpRight;
    if (stat.trend === 'down') return ArrowDownRight;
    return Minus;
  };

  const getTrendColor = () => {
    if (stat.trend === 'up') return 'text-green-600 bg-green-100';
    if (stat.trend === 'down') return 'text-red-600 bg-red-100';
    return 'text-gray-600 bg-gray-100';
  };

  const formatDisplayValue = () => {
    const isPercentage = stat.formattedValue.includes('%');
    return isPercentage ? `${animatedValue.toFixed(1)}%` : animatedValue.toString();
  };

  const TrendIcon = getTrendIcon();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      whileHover={{ 
        scale: 1.03,
        transition: { duration: 0.2 }
      }}
      className="transition-transform duration-200"
    >
      <Card className="relative overflow-hidden h-full">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass}`} />
        <CardContent className="p-4 relative">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground mb-1">
                {stat.label}
              </p>
              
              {/* Animated Value */}
              <motion.div
                key={animatedValue}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-2xl font-bold mb-2"
              >
                {formatDisplayValue()}
              </motion.div>

              {/* Change Indicator */}
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex items-center gap-2"
              >
                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getTrendColor()}`}>
                  <TrendIcon className="h-3 w-3" />
                  <span>
                    {animatedChange >= 0 ? '+' : ''}{animatedChange.toFixed(1)}%
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </motion.div>
            </div>

            {/* Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ 
                duration: 0.5, 
                delay: index * 0.1 + 0.2,
                type: "spring",
                stiffness: 200 
              }}
              className={`h-10 w-10 rounded-lg flex items-center justify-center ${iconColorClass}`}
            >
              <Icon className="h-5 w-5" />
            </motion.div>
          </div>

          {/* Sparkline */}
          {stat.sparklineData && stat.sparklineData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200/50"
            >
              <div className="flex items-center gap-2">
                <div className="text-xs text-muted-foreground">Trend</div>
                <Badge variant="outline" className="text-xs">
                  6M
                </Badge>
              </div>
              <MiniSparkline
                data={stat.sparklineData}
                color={sparklineColor}
                trend={stat.trend}
                type="area"
              />
            </motion.div>
          )}

          {/* Performance Indicator */}
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(Math.abs(stat.change) * 2, 100)}%` }}
            transition={{ duration: 1, delay: 0.8 }}
            className={`absolute bottom-0 left-0 h-1 ${
              stat.trend === 'up' 
                ? 'bg-green-500' 
                : stat.trend === 'down'
                ? 'bg-red-500'
                : 'bg-gray-500'
            }`}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function QuickStatsGrid({ stats, className }: QuickStatsGridProps) {
  const statConfigs = [
    {
      stat: stats.activeClients,
      icon: Users,
      sparklineColor: '#3b82f6',
      gradientClass: 'from-blue-500/10 to-indigo-600/10',
      iconColorClass: 'bg-blue-500/20 text-blue-600',
    },
    {
      stat: stats.propertiesListed,
      icon: Home,
      sparklineColor: '#10b981',
      gradientClass: 'from-green-500/10 to-emerald-600/10',
      iconColorClass: 'bg-green-500/20 text-green-600',
    },
    {
      stat: stats.showings,
      icon: Calendar,
      sparklineColor: '#f59e0b',
      gradientClass: 'from-orange-500/10 to-amber-600/10',
      iconColorClass: 'bg-orange-500/20 text-orange-600',
    },
    {
      stat: stats.closeRate,
      icon: Target,
      sparklineColor: '#8b5cf6',
      gradientClass: 'from-purple-500/10 to-violet-600/10',
      iconColorClass: 'bg-purple-500/20 text-purple-600',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className={`grid gap-4 md:grid-cols-2 lg:grid-cols-4 ${className}`}
    >
      {statConfigs.map((config, index) => (
        <QuickStatCard
          key={config.stat.label}
          stat={config.stat}
          icon={config.icon}
          index={index}
          sparklineColor={config.sparklineColor}
          gradientClass={config.gradientClass}
          iconColorClass={config.iconColorClass}
        />
      ))}
    </motion.div>
  );
}

// Additional component for larger stat cards with more detail
interface DetailedStatCardProps {
  stat: KPIMetric;
  title: string;
  description?: string;
  additionalMetrics?: Array<{
    label: string;
    value: string;
    change?: number;
  }>;
  sparklineColor: string;
  className?: string;
}

export function DetailedStatCard({ 
  stat, 
  title, 
  description, 
  additionalMetrics,
  sparklineColor,
  className 
}: DetailedStatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ scale: 1.02 }}
      className={`transition-transform duration-200 ${className}`}
    >
      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-50 to-gray-100" />
        <CardContent className="p-6 relative">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold mb-1">{title}</h3>
              {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
              )}
            </div>
            
            {stat.sparklineData && (
              <div className="h-12 w-24">
                <MiniSparkline
                  data={stat.sparklineData}
                  color={sparklineColor}
                  trend={stat.trend}
                  type="area"
                />
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-3xl font-bold">{stat.formattedValue}</span>
            <Badge variant={stat.trend === 'up' ? 'default' : 'secondary'}>
              {stat.changeFormatted}
            </Badge>
          </div>

          {additionalMetrics && (
            <div className="grid grid-cols-2 gap-4 pt-3 border-t">
              {additionalMetrics.map((metric, index) => (
                <div key={index} className="text-center">
                  <div className="text-sm font-medium">{metric.value}</div>
                  <div className="text-xs text-muted-foreground">{metric.label}</div>
                  {metric.change !== undefined && (
                    <div className={`text-xs ${metric.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {metric.change >= 0 ? '+' : ''}{metric.change.toFixed(1)}%
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
