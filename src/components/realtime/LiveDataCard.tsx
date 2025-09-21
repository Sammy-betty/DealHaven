// Enhanced card component with live data and hover states
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useRealtimeData } from '@/store/realtimeStore';
import { cn } from '@/lib/utils';

interface LiveDataCardProps {
  title: string;
  primaryValue: string | number;
  secondaryValue?: string | number;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  hoveredContent?: {
    title?: string;
    value?: string | number;
    description?: string;
  };
  gradientTheme?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showLastUpdated?: boolean;
}

export const LiveDataCard: React.FC<LiveDataCardProps> = ({
  title,
  primaryValue,
  secondaryValue,
  icon,
  trend = 'neutral',
  trendValue,
  hoveredContent,
  gradientTheme = 'primary',
  className,
  size = 'md',
  showLastUpdated = false,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const { data, lastUpdated } = useRealtimeData();

  const sizeClasses = {
    sm: 'p-2 sm:p-3',
    md: 'p-3 sm:p-4 md:p-6',
    lg: 'p-4 sm:p-6 md:p-8',
  };

  const titleSizeClasses = {
    sm: 'text-xs sm:text-sm',
    md: 'text-sm sm:text-base',
    lg: 'text-base sm:text-lg',
  };

  const valueSizeClasses = {
    sm: 'text-base sm:text-lg',
    md: 'text-lg sm:text-xl md:text-2xl',
    lg: 'text-xl sm:text-2xl md:text-3xl',
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-muted-foreground';
    }
  };

  const getGradientClasses = (isHovered: boolean) => {
    const baseGradient = `bg-gradient-${gradientTheme}`;
    const hoveredGradient = `bg-gradient-subtle-${gradientTheme}`;
    
    if (isHovered && hoveredContent) {
      return hoveredGradient;
    }
    return 'bg-background';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ 
        scale: 1.02,
        transition: { duration: 0.2 }
      }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="h-full w-full" // Ensure full container usage
    >
      <Card 
        className={cn(
          'transition-all duration-300 hover:shadow-lg border-gradient-primary cursor-pointer',
          'h-full flex flex-col min-h-[120px] sm:min-h-[140px] md:min-h-[160px]', // Dynamic minimum heights
          'w-full max-w-full', // Responsive width
          getGradientClasses(isHovered),
          className
        )}
      >
        <CardHeader className={cn(
          'flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2',
          'flex-shrink-0', // Prevent header from shrinking
          sizeClasses[size]
        )}>
          <CardTitle className={cn('font-medium', titleSizeClasses[size])}>
            <AnimatePresence mode="wait">
              <motion.span
                key={isHovered && hoveredContent ? 'hovered' : 'default'}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
              >
                {isHovered && hoveredContent?.title ? hoveredContent.title : title}
              </motion.span>
            </AnimatePresence>
          </CardTitle>
          <motion.div
            animate={{ 
              scale: isHovered ? 1.1 : 1,
              rotate: isHovered ? 5 : 0
            }}
            transition={{ duration: 0.2 }}
            className={cn('text-muted-foreground', gradientTheme && `text-gradient-${gradientTheme}`)}
          >
            {icon}
          </motion.div>
        </CardHeader>
        
        <CardContent className={cn(
          'flex-grow flex flex-col justify-center',
          sizeClasses[size]
        )}>
          <AnimatePresence mode="wait">
            <motion.div
              key={isHovered && hoveredContent ? 'hovered' : 'default'}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
            >
              <div className={cn('font-bold', valueSizeClasses[size])}>
                {isHovered && hoveredContent?.value !== undefined 
                  ? hoveredContent.value 
                  : primaryValue
                }
              </div>
              
              {((secondaryValue && !isHovered) || (hoveredContent?.description && isHovered)) && (
                <motion.p 
                  className="text-xs text-muted-foreground mt-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  {isHovered && hoveredContent?.description 
                    ? hoveredContent.description 
                    : secondaryValue
                  }
                </motion.p>
              )}
              
              <div className="flex items-center justify-between mt-2">
                {trendValue && (
                  <Badge 
                    variant="outline" 
                    className={cn('text-xs', getTrendColor())}
                  >
                    {trend === 'up' && '↑'} 
                    {trend === 'down' && '↓'} 
                    {trendValue}
                  </Badge>
                )}
                
                {showLastUpdated && (
                  <span className="text-xs text-muted-foreground">
                    {new Date(lastUpdated).toLocaleTimeString()}
                  </span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Specialized dashboard stat card
export const DashboardStatCard: React.FC<{
  stat: keyof typeof data.dashboard;
  hoveredStat?: keyof typeof data.dashboard;
  icon: React.ReactNode;
  title: string;
  hoveredTitle?: string;
  gradientTheme?: LiveDataCardProps['gradientTheme'];
}> = ({ stat, hoveredStat, icon, title, hoveredTitle, gradientTheme = 'primary' }) => {
  const { data } = useRealtimeData();
  const dashboardData = data.dashboard;

  const formatValue = (value: any) => {
    if (typeof value === 'number') {
      if (stat === 'monthlyRevenue' || stat === 'averageDealValue') {
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(value);
      }
      if (stat === 'conversionRate') {
        return `${value.toFixed(1)}%`;
      }
      return value.toLocaleString();
    }
    return value;
  };

  const primaryValue = formatValue(dashboardData[stat]);
  const hoveredValue = hoveredStat ? formatValue(dashboardData[hoveredStat]) : undefined;

  return (
    <LiveDataCard
      title={title}
      primaryValue={primaryValue}
      icon={icon}
      gradientTheme={gradientTheme}
      hoveredContent={
        hoveredValue ? {
          title: hoveredTitle,
          value: hoveredValue,
          description: `Updated ${new Date().toLocaleTimeString()}`,
        } : undefined
      }
      showLastUpdated
    />
  );
};
