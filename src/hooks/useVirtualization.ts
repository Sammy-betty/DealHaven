import { useMemo, useState, useCallback, useRef, useEffect } from 'react';

interface VirtualizationOptions {
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
  getItemHeight?: (index: number) => number;
}

export const useVirtualization = <T>(
  items: T[],
  options: VirtualizationOptions
) => {
  const {
    itemHeight,
    containerHeight,
    overscan = 5,
    getItemHeight
  } = options;

  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const virtualItems = useMemo(() => {
    if (!items.length) return [];

    let totalHeight = 0;
    const itemHeights: number[] = [];
    
    // Calculate item heights and positions
    for (let i = 0; i < items.length; i++) {
      const height = getItemHeight ? getItemHeight(i) : itemHeight;
      itemHeights.push(height);
      totalHeight += height;
    }

    // Calculate visible range
    let startIndex = 0;
    let accumulatedHeight = 0;
    
    for (let i = 0; i < itemHeights.length; i++) {
      if (accumulatedHeight + itemHeights[i] > scrollTop) {
        startIndex = Math.max(0, i - overscan);
        break;
      }
      accumulatedHeight += itemHeights[i];
    }

    let endIndex = startIndex;
    accumulatedHeight = 0;
    
    for (let i = startIndex; i < itemHeights.length; i++) {
      accumulatedHeight += itemHeights[i];
      if (accumulatedHeight > containerHeight + overscan * itemHeight) {
        endIndex = Math.min(items.length - 1, i + overscan);
        break;
      }
      endIndex = i;
    }

    // Calculate offset for visible items
    let offsetY = 0;
    for (let i = 0; i < startIndex; i++) {
      offsetY += itemHeights[i];
    }

    const visibleItems = [];
    for (let i = startIndex; i <= endIndex; i++) {
      visibleItems.push({
        index: i,
        data: items[i],
        offsetY: offsetY + (i - startIndex) * itemHeight,
        height: itemHeights[i]
      });
    }

    return {
      items: visibleItems,
      totalHeight,
      startIndex,
      endIndex
    };
  }, [items, itemHeight, containerHeight, overscan, scrollTop, getItemHeight]);

  return {
    virtualItems,
    containerRef,
    handleScroll,
    totalHeight: virtualItems.totalHeight
  };
};

// Hook for infinite scrolling with virtualization
export const useInfiniteVirtualization = <T>(
  fetchNextPage: () => Promise<T[]>,
  options: VirtualizationOptions & {
    threshold?: number;
    hasNextPage?: boolean;
    isFetchingNextPage?: boolean;
  }
) => {
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { threshold = 5, hasNextPage = true, isFetchingNextPage = false } = options;

  const virtualization = useVirtualization(items, options);

  const loadMore = useCallback(async () => {
    if (isLoading || isFetchingNextPage || !hasNextPage) return;

    setIsLoading(true);
    try {
      const newItems = await fetchNextPage();
      setItems(prev => [...prev, ...newItems]);
    } catch (error) {
      console.error('Failed to fetch next page:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, isFetchingNextPage, hasNextPage, fetchNextPage]);

  // Check if we need to load more when reaching the threshold
  useEffect(() => {
    const { items: virtualItems, endIndex } = virtualization.virtualItems;
    const totalItems = items.length;
    
    if (endIndex >= totalItems - threshold && hasNextPage && !isLoading) {
      loadMore();
    }
  }, [virtualization.virtualItems, threshold, hasNextPage, isLoading, loadMore, items.length]);

  return {
    ...virtualization,
    items,
    setItems,
    loadMore,
    isLoading: isLoading || isFetchingNextPage
  };
};
