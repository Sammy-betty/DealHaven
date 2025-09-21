import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface RoutePreloaderProps {
  routes: { [path: string]: () => Promise<any> };
  preloadOnHover?: boolean;
  preloadOnIdle?: boolean;
}

export const RoutePreloader = ({ 
  routes, 
  preloadOnHover = true,
  preloadOnIdle = true 
}: RoutePreloaderProps) => {
  const location = useLocation();

  // Preload likely next routes based on current route
  useEffect(() => {
    if (!preloadOnIdle) return;

    const preloadRoutes = () => {
      const currentPath = location.pathname;
      const routesToPreload: string[] = [];

      // Define route relationships for intelligent preloading
      const routeRelations: { [key: string]: string[] } = {
        '/app': ['/app/leads', '/app/properties', '/app/deals'],
        '/app/leads': ['/app/deals', '/app/clients'],
        '/app/properties': ['/app/deals', '/app/documents'],
        '/app/deals': ['/app/finance', '/app/documents'],
        '/app/clients': ['/app/deals', '/app/documents'],
        '/app/calendar': ['/app/deals', '/app/messaging'],
        '/app/finance': ['/app/reports', '/app/deals'],
        '/app/team': ['/app/reports', '/app/permissions'],
        '/app/reports': ['/app/analytics', '/app/finance'],
        '/app/settings': ['/app/permissions', '/app/brand-ux']
      };

      // Add related routes for preloading
      const relatedRoutes = routeRelations[currentPath] || [];
      routesToPreload.push(...relatedRoutes);

      // Preload routes when browser is idle
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => {
          routesToPreload.forEach(route => {
            const routeLoader = routes[route];
            if (routeLoader && !document.querySelector(`link[rel="modulepreload"][href*="${route}"]`)) {
              routeLoader().catch(() => {
                // Silently fail preloading
              });
            }
          });
        });
      } else {
        // Fallback for browsers without requestIdleCallback
        setTimeout(() => {
          routesToPreload.forEach(route => {
            const routeLoader = routes[route];
            if (routeLoader) {
              routeLoader().catch(() => {});
            }
          });
        }, 1000);
      }
    };

    preloadRoutes();
  }, [location.pathname, routes, preloadOnIdle]);

  // Add hover preloading to navigation links
  useEffect(() => {
    if (!preloadOnHover) return;

    const handleLinkHover = (event: Event) => {
      const target = event.target as HTMLAnchorElement;
      if (target.tagName === 'A' && target.href) {
        const url = new URL(target.href);
        const path = url.pathname;
        const routeLoader = routes[path];
        
        if (routeLoader) {
          // Add a small delay to avoid preloading on quick mouse movements
          setTimeout(() => {
            routeLoader().catch(() => {});
          }, 100);
        }
      }
    };

    document.addEventListener('mouseover', handleLinkHover);
    return () => document.removeEventListener('mouseover', handleLinkHover);
  }, [routes, preloadOnHover]);

  return null;
};

// Hook for programmatic route preloading
export const useRoutePreloader = (routes: { [path: string]: () => Promise<any> }) => {
  const preloadRoute = (path: string) => {
    const routeLoader = routes[path];
    if (routeLoader) {
      return routeLoader();
    }
    return Promise.resolve();
  };

  const preloadMultipleRoutes = (paths: string[]) => {
    return Promise.all(paths.map(preloadRoute));
  };

  return {
    preloadRoute,
    preloadMultipleRoutes
  };
};
