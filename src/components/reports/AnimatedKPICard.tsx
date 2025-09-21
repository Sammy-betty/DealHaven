import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { KPIMetric } from "@/hooks/useReports";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Users,
  Target,
  Home,
} from "lucide-react";

interface AnimatedKPICardProps {
  metric: KPIMetric;
  index: number;
  className?: string;
}

const ICON_MAP = {
  'Total Revenue': DollarSign,
  'Deals Closed': Target,
  'Active Listings': Home,
  'Conversion Rate': TrendingUp,
  'Active Clients': Users,
  'Properties Listed': Home,
  'Showings': Users,
  'Close Rate': Target,
};

export function AnimatedKPICard({ metric, index, className }: AnimatedKPICardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const [displayChange, setDisplayChange] = useState(0);

  // Animate the value counting up
  useEffect(() => {
    const isPercentage = metric.formattedValue.includes('%');
    const targetValue = isPercentage ? metric.value : Math.floor(metric.value / 1000); // Simplify large numbers for animation
    
    const duration = 2000; // 2 seconds
    const steps = 60; // 60 fps
    const increment = targetValue / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= targetValue) {
        setDisplayValue(targetValue);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [metric.value, metric.formattedValue]);

  // Animate the change percentage
  useEffect(() => {
    const targetChange = metric.change;
    const duration = 1500;
    const steps = 45;
    const increment = targetChange / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (Math.abs(current) >= Math.abs(targetChange)) {
        setDisplayChange(targetChange);
        clearInterval(timer);
      } else {
        setDisplayChange(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [metric.change]);

  const getIcon = () => {
    const IconComponent = ICON_MAP[metric.label as keyof typeof ICON_MAP] || Target;
    return IconComponent;
  };

  const getTrendIcon = () => {
    if (metric.trend === 'up') return ArrowUpRight;
    if (metric.trend === 'down') return ArrowDownRight;
    return Minus;
  };

  const getTrendColor = () => {
    if (metric.trend === 'up') return 'text-green-600';
    if (metric.trend === 'down') return 'text-red-600';
    return 'text-gray-600';
  };

  const getGradientColor = () => {
    switch (metric.label) {
      case 'Total Revenue':
        return 'from-blue-500/10 to-indigo-600/10';
      case 'Deals Closed':
        return 'from-green-500/10 to-emerald-600/10';
      case 'Active Listings':
        return 'from-orange-500/10 to-amber-600/10';
      case 'Conversion Rate':
        return 'from-purple-500/10 to-violet-600/10';
      case 'Active Clients':
        return 'from-cyan-500/10 to-blue-600/10';
      case 'Properties Listed':
        return 'from-pink-500/10 to-rose-600/10';
      case 'Showings':
        return 'from-yellow-500/10 to-orange-600/10';
      case 'Close Rate':
        return 'from-red-500/10 to-pink-600/10';
      default:
        return 'from-gray-500/10 to-slate-600/10';
    }
  };

  const getIconColor = () => {
    switch (metric.label) {
      case 'Total Revenue':
        return 'text-blue-600 bg-blue-500/20';
      case 'Deals Closed':
        return 'text-green-600 bg-green-500/20';
      case 'Active Listings':
        return 'text-orange-600 bg-orange-500/20';
      case 'Conversion Rate':
        return 'text-purple-600 bg-purple-500/20';
      case 'Active Clients':
        return 'text-cyan-600 bg-cyan-500/20';
      case 'Properties Listed':
        return 'text-pink-600 bg-pink-500/20';
      case 'Showings':
        return 'text-yellow-600 bg-yellow-500/20';
      case 'Close Rate':
        return 'text-red-600 bg-red-500/20';
      default:
        return 'text-gray-600 bg-gray-500/20';
    }
  };

  const formatDisplayValue = () => {
    const isPercentage = metric.formattedValue.includes('%');
    const isCurrency = metric.formattedValue.includes('$');
    
    if (isPercentage) {
      return `${displayValue.toFixed(1)}%`;
    } else if (isCurrency) {
      const value = displayValue * 1000; // Reverse the simplification
      if (value >= 1000000) {
        return `$${(value / 1000000).toFixed(1)}M`;
      } else if (value >= 1000) {
        return `$${(value / 1000).toFixed(0)}K`;
      }
      return `$${value.toLocaleString()}`;
    } else {
      return displayValue.toString();
    }
  };

  const Icon = getIcon();
  const TrendIcon = getTrendIcon();

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      whileHover={{ 
        scale: 1.05,
        transition: { duration: 0.2 }
      }}
      className={`transition-transform duration-200 ${className}`}
    >
      <Card className="relative overflow-hidden h-full">
        <div className={`absolute inset-0 bg-gradient-to-br ${getGradientColor()}`} />
        <CardContent className="p-6 relative">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground mb-2">
                {metric.label}
              </p>
              
              {/* Animated Value */}
              <motion.div
                key={displayValue}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-3xl font-bold mb-2"
              >
                {formatDisplayValue()}
              </motion.div>

              {/* Change Indicator */}
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className={`flex items-center gap-1 text-sm ${getTrendColor()}`}
              >
                <TrendIcon className="h-3 w-3" />
                <span>
                  {displayChange >= 0 ? '+' : ''}{displayChange.toFixed(1)}%
                </span>
                <span className="text-muted-foreground text-xs">vs last month</span>
              </motion.div>
            </div>

            {/* Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ 
                duration: 0.6, 
                delay: index * 0.1 + 0.2,
                type: "spring",
                stiffness: 200 
              }}
              className={`h-12 w-12 rounded-xl flex items-center justify-center ${getIconColor()}`}
            >
              <Icon className="h-6 w-6" />
            </motion.div>
          </div>

          {/* Sparkline */}
          {metric.sparklineData && metric.sparklineData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              className="mt-4"
            >
              <div className="h-8 flex items-end space-x-1">
                {metric.sparklineData.map((value, i) => {
                  const max = Math.max(...metric.sparklineData!);
                  const height = (value / max) * 32; // 32px = h-8
                  
                  return (
                    <motion.div
                      key={i}
                      initial={{ height: 0 }}
                      animate={{ height: `${height}px` }}
                      transition={{ 
                        duration: 0.5, 
                        delay: 0.9 + i * 0.1,
                        ease: "easeOut"
                      }}
                      className={`flex-1 rounded-sm ${
                        metric.trend === 'up' 
                          ? 'bg-green-500/60' 
                          : metric.trend === 'down'
                          ? 'bg-red-500/60'
                          : 'bg-gray-500/60'
                      }`}
                    />
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Hover Effect Overlay */}
          <motion.div
            className="absolute inset-0 bg-white/5 opacity-0"
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}

// Grid container for KPI cards
interface AnimatedKPIGridProps {
  metrics: KPIMetric[];
  className?: string;
}

export function AnimatedKPIGrid({ metrics, className }: AnimatedKPIGridProps) {
  return (
    <div className={`grid gap-4 md:grid-cols-2 lg:grid-cols-4 ${className}`}>
      {metrics.map((metric, index) => (
        <AnimatedKPICard
          key={metric.label}
          metric={metric}
          index={index}
        />
      ))}
    </div>
  );
}
