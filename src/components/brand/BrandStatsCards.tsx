import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BrandStats } from "@/hooks/useBrand";
import {
  Palette,
  Users,
  Route,
  FileText,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Target,
  BarChart3,
  CheckCircle,
} from "lucide-react";

interface BrandStatsCardsProps {
  stats: BrandStats;
  className?: string;
}

interface StatCardProps {
  title: string;
  value: number;
  change: number;
  icon: React.ElementType;
  iconColor: string;
  gradientClass: string;
  index: number;
  suffix?: string;
  isPercentage?: boolean;
}

function StatCard({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  iconColor, 
  gradientClass, 
  index, 
  suffix = "",
  isPercentage = false 
}: StatCardProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [animatedChange, setAnimatedChange] = useState(0);

  // Animate the main value
  useEffect(() => {
    const targetValue = isPercentage ? value : Math.floor(value);
    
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
  }, [value, isPercentage]);

  // Animate the change percentage
  useEffect(() => {
    const duration = 1000;
    const steps = 30;
    const increment = change / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (Math.abs(current) >= Math.abs(change)) {
        setAnimatedChange(change);
        clearInterval(timer);
      } else {
        setAnimatedChange(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [change]);

  const getTrendIcon = () => {
    if (change >= 0) return ArrowUpRight;
    return ArrowDownRight;
  };

  const getTrendColor = () => {
    if (change >= 0) return 'text-green-600 bg-green-100';
    return 'text-red-600 bg-red-100';
  };

  const formatDisplayValue = () => {
    if (isPercentage) {
      return `${animatedValue.toFixed(1)}%`;
    }
    return animatedValue.toLocaleString() + suffix;
  };

  const TrendIcon = getTrendIcon();

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      whileHover={{ 
        scale: 1.03,
        transition: { duration: 0.2 }
      }}
      className="transition-transform duration-200"
    >
      <Card className="relative overflow-hidden h-full">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass}`} />
        <CardContent className="p-6 relative">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground mb-2">
                {title}
              </p>
              
              {/* Animated Value */}
              <motion.div
                key={animatedValue}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-3xl font-bold mb-3"
              >
                {formatDisplayValue()}
              </motion.div>

              {/* Change Indicator */}
              {change !== 0 && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="flex items-center gap-2"
                >
                  <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getTrendColor()}`}>
                    <TrendIcon className="h-3 w-3" />
                    <span>
                      {animatedChange >= 0 ? '+' : ''}{animatedChange.toFixed(1)}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">this month</span>
                </motion.div>
              )}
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
              className={`h-12 w-12 rounded-xl flex items-center justify-center ${iconColor}`}
            >
              <Icon className="h-6 w-6" />
            </motion.div>
          </div>

          {/* Performance Indicator Bar */}
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(Math.abs(change || 20) * 2, 100)}%` }}
            transition={{ duration: 1, delay: 0.8 }}
            className={`absolute bottom-0 left-0 h-1 ${
              (change || 5) >= 0 ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function BrandStatsCards({ stats, className }: BrandStatsCardsProps) {
  const statConfigs = [
    {
      title: "Brand Guidelines",
      value: stats.total_guidelines,
      change: 2,
      icon: Palette,
      iconColor: "text-blue-600 bg-blue-500/20",
      gradientClass: "from-blue-500/10 to-indigo-600/10",
    },
    {
      title: "User Personas",
      value: stats.total_personas,
      change: 1,
      icon: Users,
      iconColor: "text-green-600 bg-green-500/20",
      gradientClass: "from-green-500/10 to-emerald-600/10",
    },
    {
      title: "User Journeys",
      value: stats.total_journeys,
      change: 3,
      icon: Route,
      iconColor: "text-purple-600 bg-purple-500/20",
      gradientClass: "from-purple-500/10 to-violet-600/10",
    },
    {
      title: "Brand Assets",
      value: stats.total_assets,
      change: 5,
      icon: FileText,
      iconColor: "text-orange-600 bg-orange-500/20",
      gradientClass: "from-orange-500/10 to-amber-600/10",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={`grid gap-4 md:grid-cols-2 lg:grid-cols-4 ${className}`}
    >
      {statConfigs.map((config, index) => (
        <StatCard
          key={config.title}
          title={config.title}
          value={config.value}
          change={config.change}
          icon={config.icon}
          iconColor={config.iconColor}
          gradientClass={config.gradientClass}
          index={index}
        />
      ))}
    </motion.div>
  );
}

// Brand Health Overview Component
interface BrandHealthOverviewProps {
  stats: BrandStats;
  className?: string;
}

export function BrandHealthOverview({ stats, className }: BrandHealthOverviewProps) {
  const healthMetrics = [
    {
      name: "Guidelines Completeness",
      value: stats.guidelines_completeness,
      color: "bg-green-600",
      status: "All guidelines defined",
      icon: CheckCircle,
      statusColor: "text-green-800 bg-green-50",
    },
    {
      name: "Persona Coverage", 
      value: stats.persona_coverage,
      color: "bg-blue-600",
      status: "Target segments covered",
      icon: Target,
      statusColor: "text-blue-800 bg-blue-50",
    },
    {
      name: "Journey Mapping",
      value: stats.journey_mapping_progress,
      color: "bg-purple-600", 
      status: "2 journeys need review",
      icon: BarChart3,
      statusColor: "text-yellow-800 bg-yellow-50",
    },
    {
      name: "Assets Health",
      value: stats.assets_health,
      color: "bg-orange-600",
      status: "Assets up to date",
      icon: Zap,
      statusColor: "text-green-800 bg-green-50",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className={className}
    >
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold">Brand Health Overview</h3>
            <Badge variant="outline" className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3" />
              Live Monitoring
            </Badge>
          </div>

          {/* Progress Bars */}
          <div className="space-y-4 mb-6">
            {healthMetrics.map((metric, index) => (
              <motion.div
                key={metric.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{metric.name}</span>
                  <Badge variant="secondary">{metric.value}%</Badge>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${metric.value}%` }}
                    transition={{ duration: 1, delay: 0.5 + index * 0.1 }}
                    className={`h-2 rounded-full ${metric.color}`}
                  />
                </div>
              </motion.div>
            ))}
          </div>

          {/* Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {healthMetrics.map((metric, index) => {
              const StatusIcon = metric.icon;
              return (
                <motion.div
                  key={`status-${metric.name}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: 0.8 + index * 0.05 }}
                  className={`flex items-center gap-2 p-3 rounded-lg ${metric.statusColor}`}
                >
                  <StatusIcon className="h-4 w-4 flex-shrink-0" />
                  <span className="text-sm font-medium">{metric.status}</span>
                </motion.div>
              );
            })}
          </div>

          {/* Quick Stats */}
          <div className="mt-6 pt-4 border-t">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.5, delay: 1.2 }}
                  className="text-2xl font-bold text-blue-600"
                >
                  {stats.changes_this_week}
                </motion.div>
                <div className="text-xs text-muted-foreground">Changes This Week</div>
              </div>
              
              <div>
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.5, delay: 1.3 }}
                  className="text-2xl font-bold text-green-600"
                >
                  {stats.recent_activity_count}
                </motion.div>
                <div className="text-xs text-muted-foreground">Recent Activities</div>
              </div>
              
              <div>
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.5, delay: 1.4 }}
                  className="text-2xl font-bold text-purple-600"
                >
                  94%
                </motion.div>
                <div className="text-xs text-muted-foreground">Overall Health</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
