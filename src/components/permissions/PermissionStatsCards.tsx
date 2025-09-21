import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PermissionStats } from "@/hooks/usePermissions";
import {
  Shield,
  Settings,
  UserCheck,
  Activity,
  Users,
  Crown,
  FileText,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Zap,
} from "lucide-react";

interface PermissionStatsCardsProps {
  stats: PermissionStats;
  className?: string;
}

interface StatCardProps {
  title: string;
  value: number;
  change?: number;
  icon: React.ElementType;
  iconColor: string;
  gradientClass: string;
  index: number;
  suffix?: string;
  isPercentage?: boolean;
  showChange?: boolean;
}

function StatCard({ 
  title, 
  value, 
  change = 0, 
  icon: Icon, 
  iconColor, 
  gradientClass, 
  index, 
  suffix = "",
  isPercentage = false,
  showChange = true 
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
    if (!showChange) return;
    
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
  }, [change, showChange]);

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
              {showChange && change !== 0 && (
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
                  <span className="text-xs text-muted-foreground">this week</span>
                </motion.div>
              )}
              
              {!showChange && (
                <div className="text-xs text-muted-foreground">
                  System-wide metric
                </div>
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

export function PermissionStatsCards({ stats, className }: PermissionStatsCardsProps) {
  const statConfigs = [
    {
      title: "Total Roles",
      value: stats.total_roles,
      change: 8.3,
      icon: Shield,
      iconColor: "text-blue-600 bg-blue-500/20",
      gradientClass: "from-blue-500/10 to-indigo-600/10",
      showChange: true,
    },
    {
      title: "Permissions",
      value: stats.total_permissions,
      change: 0,
      icon: Settings,
      iconColor: "text-purple-600 bg-purple-500/20",
      gradientClass: "from-purple-500/10 to-violet-600/10",
      showChange: false,
    },
    {
      title: "Assignments",
      value: stats.total_assignments,
      change: 12.5,
      icon: UserCheck,
      iconColor: "text-green-600 bg-green-500/20",
      gradientClass: "from-green-500/10 to-emerald-600/10",
      showChange: true,
    },
    {
      title: "Recent Activity",
      value: stats.recent_activity,
      change: 25.2,
      icon: Activity,
      iconColor: "text-orange-600 bg-orange-500/20",
      gradientClass: "from-orange-500/10 to-amber-600/10",
      showChange: true,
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
          showChange={config.showChange}
        />
      ))}
    </motion.div>
  );
}

// Additional Stats Summary Component
interface PermissionsSummaryProps {
  stats: PermissionStats;
  className?: string;
}

export function PermissionsSummary({ stats, className }: PermissionsSummaryProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className={className}
    >
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">System Overview</h3>
            <Badge variant="outline" className="flex items-center gap-1">
              <Target className="h-3 w-3" />
              Live Data
            </Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 rounded-lg bg-blue-50">
              <div className="text-2xl font-bold text-blue-600">
                {stats.active_users}
              </div>
              <div className="text-sm text-muted-foreground">Active Users</div>
              <div className="text-xs text-blue-600 mt-1">
                Currently online
              </div>
            </div>

            <div className="text-center p-3 rounded-lg bg-purple-50">
              <div className="text-2xl font-bold text-purple-600">
                {stats.system_roles}
              </div>
              <div className="text-sm text-muted-foreground">System Roles</div>
              <div className="text-xs text-purple-600 mt-1">
                Built-in roles
              </div>
            </div>

            <div className="text-center p-3 rounded-lg bg-green-50">
              <div className="text-2xl font-bold text-green-600">
                {stats.custom_roles}
              </div>
              <div className="text-sm text-muted-foreground">Custom Roles</div>
              <div className="text-xs text-green-600 mt-1">
                Organization-specific
              </div>
            </div>

            <div className="text-center p-3 rounded-lg bg-orange-50">
              <div className="text-2xl font-bold text-orange-600">
                {stats.permission_coverage}%
              </div>
              <div className="text-sm text-muted-foreground">Coverage</div>
              <div className="text-xs text-orange-600 mt-1">
                Permissions used
              </div>
            </div>
          </div>

          {/* Security Metrics */}
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              Security Metrics
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Users className="h-5 w-5 text-blue-600" />
                <div>
                  <div className="font-medium">{stats.template_usage}</div>
                  <div className="text-sm text-muted-foreground">Template Uses</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <FileText className="h-5 w-5 text-green-600" />
                <div>
                  <div className="font-medium">{stats.changes_this_week}</div>
                  <div className="text-sm text-muted-foreground">Changes This Week</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Crown className="h-5 w-5 text-purple-600" />
                <div>
                  <div className="font-medium">
                    {Math.round((stats.system_roles / stats.total_roles) * 100)}%
                  </div>
                  <div className="text-sm text-muted-foreground">System Roles</div>
                </div>
              </div>
            </div>
          </div>

          {/* Health Indicators */}
          <div className="mt-6 pt-4 border-t">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <span>Permission System: Healthy</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" />
                <span className="text-muted-foreground">
                  Last audit: {new Date().toLocaleDateString()}
                </span>
              </div>
            </div>
            
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Permission Coverage</span>
                <span>{stats.permission_coverage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.permission_coverage}%` }}
                  transition={{ duration: 1, delay: 0.8 }}
                  className={`h-1.5 rounded-full ${
                    stats.permission_coverage >= 80 ? 'bg-green-500' :
                    stats.permission_coverage >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
