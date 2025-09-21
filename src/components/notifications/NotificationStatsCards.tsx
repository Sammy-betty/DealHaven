import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NotificationStats } from "@/hooks/useNotificationsEnhanced";
import {
  Bell,
  Mail,
  CheckCircle,
  Eye,
  Settings,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Target,
} from "lucide-react";

interface NotificationStatsCardsProps {
  stats: NotificationStats;
  className?: string;
}

interface StatCardProps {
  title: string;
  value: number | string;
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
    const numericValue = typeof value === 'string' ? parseFloat(value) : value;
    const targetValue = isPercentage ? numericValue : Math.floor(numericValue);
    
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
        setAnimatedValue(Math.floor(current));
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
              className={`h-12 w-12 rounded-xl flex items-center justify-center ${iconColor}`}
            >
              <Icon className="h-6 w-6" />
            </motion.div>
          </div>

          {/* Performance Indicator Bar */}
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(Math.abs(change) * 3, 100)}%` }}
            transition={{ duration: 1, delay: 0.8 }}
            className={`absolute bottom-0 left-0 h-1 ${
              change >= 0 ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function NotificationStatsCards({ stats, className }: NotificationStatsCardsProps) {
  const statConfigs = [
    {
      title: "Total Notifications",
      value: stats.total_sent,
      change: stats.total_sent_change,
      icon: Bell,
      iconColor: "text-blue-600 bg-blue-500/20",
      gradientClass: "from-blue-500/10 to-indigo-600/10",
    },
    {
      title: "Unread",
      value: stats.unread_count,
      change: 0, // Calculate based on trend
      icon: Mail,
      iconColor: "text-orange-600 bg-orange-500/20",
      gradientClass: "from-orange-500/10 to-amber-600/10",
    },
    {
      title: "Delivery Rate",
      value: stats.delivery_rate,
      change: stats.delivery_rate_change,
      icon: CheckCircle,
      iconColor: "text-green-600 bg-green-500/20",
      gradientClass: "from-green-500/10 to-emerald-600/10",
      suffix: "",
      isPercentage: true,
    },
    {
      title: "Read Rate",
      value: stats.read_rate,
      change: stats.read_rate_change,
      icon: Eye,
      iconColor: "text-purple-600 bg-purple-500/20",
      gradientClass: "from-purple-500/10 to-violet-600/10",
      suffix: "",
      isPercentage: true,
    },
    {
      title: "Active Rules",
      value: stats.active_rules_count,
      change: 0, // Rules don't have trend data
      icon: Settings,
      iconColor: "text-cyan-600 bg-cyan-500/20",
      gradientClass: "from-cyan-500/10 to-blue-600/10",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={`grid gap-4 md:grid-cols-2 lg:grid-cols-5 ${className}`}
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
          suffix={config.suffix}
          isPercentage={config.isPercentage}
        />
      ))}
    </motion.div>
  );
}

// Quick Stats Summary Component
interface QuickStatsSummaryProps {
  stats: NotificationStats;
  className?: string;
}

export function QuickStatsSummary({ stats, className }: QuickStatsSummaryProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
      className={className}
    >
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Performance Summary</h3>
            <Badge variant="outline" className="flex items-center gap-1">
              <Target className="h-3 w-3" />
              Live Data
            </Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 rounded-lg bg-blue-50">
              <div className="text-2xl font-bold text-blue-600">
                {stats.total_delivered}
              </div>
              <div className="text-sm text-muted-foreground">Delivered</div>
              <div className="text-xs text-blue-600 mt-1">
                {((stats.total_delivered / stats.total_sent) * 100).toFixed(1)}% success
              </div>
            </div>

            <div className="text-center p-3 rounded-lg bg-green-50">
              <div className="text-2xl font-bold text-green-600">
                {stats.total_read}
              </div>
              <div className="text-sm text-muted-foreground">Read</div>
              <div className="text-xs text-green-600 mt-1">
                {((stats.total_read / stats.total_delivered) * 100).toFixed(1)}% engagement
              </div>
            </div>

            <div className="text-center p-3 rounded-lg bg-orange-50">
              <div className="text-2xl font-bold text-orange-600">
                {stats.unread_count}
              </div>
              <div className="text-sm text-muted-foreground">Pending</div>
              <div className="text-xs text-orange-600 mt-1">
                Needs attention
              </div>
            </div>

            <div className="text-center p-3 rounded-lg bg-purple-50">
              <div className="text-2xl font-bold text-purple-600">
                {stats.active_rules_count}
              </div>
              <div className="text-sm text-muted-foreground">Rules</div>
              <div className="text-xs text-purple-600 mt-1">
                Automation active
              </div>
            </div>
          </div>

          {/* Performance Indicators */}
          <div className="mt-6 pt-4 border-t">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <span>System Performance: Excellent</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" />
                <span className="text-muted-foreground">
                  Avg Response: &lt;2s
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
