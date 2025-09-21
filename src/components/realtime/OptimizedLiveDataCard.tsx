import React, { useState, useCallback, memo, useMemo } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  useThrottle, 
  usePerformanceMonitor,
  useIntersectionObserver 
} from '@/lib/performance/optimizations';
import { Activity, Clock } from 'lucide-react';
import "@/styles/gradients.css";

interface HoveredContent {
  title: string;
  value: string | number;
  description?: string;
}

interface OptimizedLiveDataCardProps {
  title: string;
  primaryValue: string | number;
  secondaryValue?: string;
  icon?: React.ReactNode;
  hoveredContent?: HoveredContent;
  gradientTheme?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'neutral';
  showLastUpdated?: boolean;
  loading?: boolean;
  animate?: boolean;
  lazyLoad?: boolean;
  onClick?: () => void;
}

// Memoized content component
const CardContent_Optimized = memo<{
  isHovered: boolean;
  title: string;
  primaryValue: string | number;
  secondaryValue?: string;
  icon?: React.ReactNode;
  hoveredContent?: HoveredContent;
  showLastUpdated?: boolean;
  gradientTheme: string;
}>(({ 
  isHovered, 
  title, 
  primaryValue, 
  secondaryValue, 
  icon, 
  hoveredContent, 
  showLastUpdated,
  gradientTheme 
}) => {
  const formattedValue = useMemo(() => {
    if (typeof primaryValue === 'number') {
      return primaryValue.toLocaleString();
    }
    return primaryValue;
  }, [primaryValue]);

  const hoveredFormattedValue = useMemo(() => {
    if (!hoveredContent) return null;
    if (typeof hoveredContent.value === 'number') {
      return hoveredContent.value.toLocaleString();
    }
    return hoveredContent.value;
  }, [hoveredContent]);

  return (
    <CardContent className="p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <motion.p 
            className="text-sm font-medium text-muted-foreground"
            animate={{ 
              opacity: isHovered && hoveredContent ? 0.7 : 1,
              scale: isHovered && hoveredContent ? 0.95 : 1
            }}
            transition={{ duration: 0.2 }}
          >
            {isHovered && hoveredContent ? hoveredContent.title : title}
          </motion.p>
          
          <motion.div
            animate={{ 
              scale: isHovered ? 1.05 : 1,
              color: isHovered ? 'var(--gradient-primary-start)' : 'inherit'
            }}
            transition={{ duration: 0.3, type: "spring", stiffness: 300 }}
          >
            <p className={`text-2xl font-bold ${isHovered ? `text-gradient-${gradientTheme}` : ''}`}>
              {isHovered && hoveredContent ? hoveredFormattedValue : formattedValue}
            </p>
          </motion.div>
          
          {(secondaryValue || (isHovered && hoveredContent?.description)) && (
            <motion.p 
              className="text-xs text-muted-foreground"
              animate={{ opacity: isHovered ? 0.8 : 0.6 }}
              transition={{ duration: 0.2 }}
            >
              {isHovered && hoveredContent?.description 
                ? hoveredContent.description 
                : secondaryValue
              }
            </motion.p>
          )}
          
          {showLastUpdated && (
            <motion.div 
              className="flex items-center gap-1 text-xs text-muted-foreground mt-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              transition={{ delay: 0.5 }}
            >
              <Clock className="h-3 w-3" />
              <span>Updated {new Date().toLocaleTimeString()}</span>
            </motion.div>
          )}
        </div>
        
        {icon && (
          <motion.div
            className={`p-2 rounded-lg bg-gradient-subtle-${gradientTheme}`}
            animate={{ 
              scale: isHovered ? 1.1 : 1,
              rotate: isHovered ? 5 : 0
            }}
            transition={{ duration: 0.3, type: "spring", stiffness: 400 }}
          >
            <div className={`text-gradient-${gradientTheme}`}>
              {icon}
            </div>
          </motion.div>
        )}
      </div>
      
      {/* Real-time indicator */}
      <motion.div
        className={`absolute top-2 right-2 w-2 h-2 rounded-full bg-gradient-${gradientTheme}`}
        animate={{ 
          opacity: [0.3, 1, 0.3],
          scale: [1, 1.2, 1]
        }}
        transition={{ 
          duration: 2, 
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
    </CardContent>
  );
});

CardContent_Optimized.displayName = 'CardContent_Optimized';

export const OptimizedLiveDataCard = memo<OptimizedLiveDataCardProps>(({
  title,
  primaryValue,
  secondaryValue,
  icon,
  hoveredContent,
  gradientTheme = 'primary',
  showLastUpdated = false,
  loading = false,
  animate = true,
  lazyLoad = false,
  onClick
}) => {
  const { measurePerformance, renderCount } = usePerformanceMonitor('OptimizedLiveDataCard');
  const [isHovered, setIsHovered] = useState(false);
  const controls = useAnimation();
  const cardRef = React.useRef<HTMLDivElement>(null);
  
  // Lazy loading with intersection observer
  const isVisible = useIntersectionObserver(cardRef, {
    threshold: 0.1,
    rootMargin: '50px'
  });

  // Throttled hover handlers for performance
  const throttledMouseEnter = useThrottle(
    useCallback(() => {
      measurePerformance('hover', () => {
        setIsHovered(true);
        if (animate) {
          controls.start({
            scale: 1.02,
            boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
            transition: { duration: 0.2 }
          });
        }
      });
    }, [controls, animate, measurePerformance]),
    50
  );

  const throttledMouseLeave = useThrottle(
    useCallback(() => {
      measurePerformance('unhover', () => {
        setIsHovered(false);
        if (animate) {
          controls.start({
            scale: 1,
            boxShadow: "0 0px 0px rgba(0,0,0,0)",
            transition: { duration: 0.2 }
          });
        }
      });
    }, [controls, animate, measurePerformance]),
    50
  );

  // Loading state
  if (loading || (lazyLoad && !isVisible)) {
    return (
      <Card 
        ref={cardRef}
        className={`bg-gradient-subtle-${gradientTheme} border-gradient-${gradientTheme} relative overflow-hidden`}
      >
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-10 w-10 rounded-lg" />
          </div>
          
          {/* Loading indicator */}
          <div className="absolute top-2 right-2">
            <Activity className="h-3 w-3 animate-pulse text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Don't render if lazy loading and not visible
  if (lazyLoad && !isVisible) {
    return <div ref={cardRef} style={{ height: '120px' }} />;
  }

  return (
    <motion.div
      ref={cardRef}
      animate={controls}
      whileHover={animate ? { scale: 1.02 } : undefined}
      whileTap={animate ? { scale: 0.98 } : undefined}
      onMouseEnter={throttledMouseEnter}
      onMouseLeave={throttledMouseLeave}
      onClick={onClick}
      className={onClick ? 'cursor-pointer' : undefined}
    >
      <Card 
        className={`
          bg-gradient-subtle-${gradientTheme} 
          border-gradient-${gradientTheme} 
          relative 
          overflow-hidden
          transition-all 
          duration-300
          ${isHovered ? `hover:bg-gradient-${gradientTheme}` : ''}
          ${onClick ? 'hover:shadow-lg' : ''}
        `}
      >
        <CardContent_Optimized
          isHovered={isHovered}
          title={title}
          primaryValue={primaryValue}
          secondaryValue={secondaryValue}
          icon={icon}
          hoveredContent={hoveredContent}
          showLastUpdated={showLastUpdated}
          gradientTheme={gradientTheme}
        />
        
        {/* Performance debug info in development */}
        {import.meta.env.DEV && (
          <div className="absolute bottom-1 left-1 text-xs text-muted-foreground opacity-50">
            R: {renderCount}
          </div>
        )}
      </Card>
    </motion.div>
  );
});

OptimizedLiveDataCard.displayName = 'OptimizedLiveDataCard';
