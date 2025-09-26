/**
 * Virtual Scrolling Hook
 *
 * Implements windowing/virtualization for large lists to improve performance.
 * Only renders visible items plus a buffer to provide smooth scrolling experience.
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

interface VirtualScrollingOptions {
  itemHeight: number;
  containerHeight: number;
  overscan?: number; // Buffer size (number of items to render outside visible area)
  scrollingDelay?: number; // Delay for scroll event throttling
}

interface VirtualScrollingResult<T> {
  virtualItems: Array<{
    index: number;
    item: T;
    offsetTop: number;
  }>;
  totalHeight: number;
  scrollElementProps: {
    ref: React.RefObject<HTMLDivElement>;
    onScroll: (event: React.UIEvent<HTMLDivElement>) => void;
    style: React.CSSProperties;
  };
  wrapperProps: {
    style: React.CSSProperties;
  };
}

export function useVirtualScrolling<T>(
  items: T[],
  options: VirtualScrollingOptions
): VirtualScrollingResult<T> {
  const {
    itemHeight,
    containerHeight,
    overscan = 5,
    scrollingDelay = 50,
  } = options;

  const [scrollTop, setScrollTop] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollElementRef = useRef<HTMLDivElement>(null);
  const scrollingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate visible range
  const visibleRange = useMemo(() => {
    const visibleStartIndex = Math.floor(scrollTop / itemHeight);
    const visibleEndIndex = Math.min(
      visibleStartIndex + Math.ceil(containerHeight / itemHeight),
      items.length - 1
    );

    // Add overscan buffer
    const startIndex = Math.max(0, visibleStartIndex - overscan);
    const endIndex = Math.min(items.length - 1, visibleEndIndex + overscan);

    return { startIndex, endIndex, visibleStartIndex, visibleEndIndex };
  }, [scrollTop, itemHeight, containerHeight, items.length, overscan]);

  // Generate virtual items
  const virtualItems = useMemo(() => {
    const { startIndex, endIndex } = visibleRange;
    const result = [];

    for (let i = startIndex; i <= endIndex; i++) {
      result.push({
        index: i,
        item: items[i],
        offsetTop: i * itemHeight,
      });
    }

    return result;
  }, [items, visibleRange, itemHeight]);

  // Total height for scrollbar
  const totalHeight = items.length * itemHeight;

  // Handle scroll with throttling
  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const newScrollTop = event.currentTarget.scrollTop;
      setScrollTop(newScrollTop);

      // Set scrolling state
      if (!isScrolling) {
        setIsScrolling(true);
      }

      // Clear existing timeout
      if (scrollingTimeoutRef.current) {
        clearTimeout(scrollingTimeoutRef.current);
      }

      // Set timeout to detect when scrolling stops
      scrollingTimeoutRef.current = setTimeout(() => {
        setIsScrolling(false);
      }, scrollingDelay);
    },
    [isScrolling, scrollingDelay]
  );

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollingTimeoutRef.current) {
        clearTimeout(scrollingTimeoutRef.current);
      }
    };
  }, []);

  // Scroll to specific index
  const scrollToIndex = useCallback(
    (index: number, align: 'start' | 'center' | 'end' = 'start') => {
      if (!scrollElementRef.current) return;

      let scrollTop: number;
      const itemTop = index * itemHeight;

      switch (align) {
        case 'start':
          scrollTop = itemTop;
          break;
        case 'center':
          scrollTop = itemTop - containerHeight / 2 + itemHeight / 2;
          break;
        case 'end':
          scrollTop = itemTop - containerHeight + itemHeight;
          break;
      }

      // Ensure scroll top is within bounds
      scrollTop = Math.max(
        0,
        Math.min(scrollTop, totalHeight - containerHeight)
      );

      scrollElementRef.current.scrollTop = scrollTop;
      setScrollTop(scrollTop);
    },
    [itemHeight, containerHeight, totalHeight]
  );

  // Scroll to specific item
  const scrollToItem = useCallback(
    (item: T, align: 'start' | 'center' | 'end' = 'start') => {
      const index = items.indexOf(item);
      if (index !== -1) {
        scrollToIndex(index, align);
      }
    },
    [items, scrollToIndex]
  );

  // Performance optimizations
  const scrollElementProps = useMemo(
    () => ({
      ref: scrollElementRef,
      onScroll: handleScroll,
      style: {
        height: containerHeight,
        overflowY: 'auto' as const,
        overflowX: 'hidden' as const,
      },
    }),
    [handleScroll, containerHeight]
  );

  const wrapperProps = useMemo(
    () => ({
      style: {
        height: totalHeight,
        position: 'relative' as const,
      },
    }),
    [totalHeight]
  );

  return {
    virtualItems,
    totalHeight,
    scrollElementProps,
    wrapperProps,
    // Additional utilities (not part of main interface but useful)
    scrollToIndex,
    scrollToItem,
    isScrolling,
    visibleRange,
  } as VirtualScrollingResult<T> & {
    scrollToIndex: (index: number, align?: 'start' | 'center' | 'end') => void;
    scrollToItem: (item: T, align?: 'start' | 'center' | 'end') => void;
    isScrolling: boolean;
    visibleRange: {
      startIndex: number;
      endIndex: number;
      visibleStartIndex: number;
      visibleEndIndex: number;
    };
  };
}

// Hook for dynamic item heights (more complex implementation)
interface DynamicVirtualScrollingOptions {
  estimateHeight: (index: number) => number;
  containerHeight: number;
  overscan?: number;
  scrollingDelay?: number;
}

export function useDynamicVirtualScrolling<T>(
  items: T[],
  options: DynamicVirtualScrollingOptions
) {
  const {
    estimateHeight,
    containerHeight,
    overscan = 5,
    scrollingDelay = 50,
  } = options;
  const [scrollTop, setScrollTop] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollElementRef = useRef<HTMLDivElement>(null);
  const scrollingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const measurementsRef = useRef<Map<number, number>>(new Map());

  // Get measured or estimated height for item
  const getItemHeight = useCallback(
    (index: number): number => {
      return measurementsRef.current.get(index) ?? estimateHeight(index);
    },
    [estimateHeight]
  );

  // Calculate item offsets
  const itemOffsets = useMemo(() => {
    const offsets = [0];
    for (let i = 1; i < items.length; i++) {
      offsets[i] = offsets[i - 1] + getItemHeight(i - 1);
    }
    return offsets;
  }, [items.length, getItemHeight]);

  // Find visible range using binary search for performance
  const visibleRange = useMemo(() => {
    if (items.length === 0) {
      return {
        startIndex: 0,
        endIndex: 0,
        visibleStartIndex: 0,
        visibleEndIndex: 0,
      };
    }

    // Binary search for start index
    let startIndex = 0;
    let endIndex = items.length - 1;

    while (startIndex < endIndex) {
      const middleIndex = Math.floor((startIndex + endIndex) / 2);
      if (itemOffsets[middleIndex] < scrollTop) {
        startIndex = middleIndex + 1;
      } else {
        endIndex = middleIndex;
      }
    }

    const visibleStartIndex = startIndex;

    // Find end index
    let visibleEndIndex = visibleStartIndex;
    let accumulatedHeight = 0;

    while (
      visibleEndIndex < items.length &&
      accumulatedHeight < containerHeight
    ) {
      accumulatedHeight += getItemHeight(visibleEndIndex);
      visibleEndIndex++;
    }

    visibleEndIndex = Math.min(visibleEndIndex, items.length - 1);

    // Apply overscan
    const bufferedStartIndex = Math.max(0, visibleStartIndex - overscan);
    const bufferedEndIndex = Math.min(
      items.length - 1,
      visibleEndIndex + overscan
    );

    return {
      startIndex: bufferedStartIndex,
      endIndex: bufferedEndIndex,
      visibleStartIndex,
      visibleEndIndex,
    };
  }, [
    scrollTop,
    items.length,
    itemOffsets,
    getItemHeight,
    containerHeight,
    overscan,
  ]);

  // Generate virtual items
  const virtualItems = useMemo(() => {
    const { startIndex, endIndex } = visibleRange;
    const result = [];

    for (let i = startIndex; i <= endIndex; i++) {
      result.push({
        index: i,
        item: items[i],
        offsetTop: itemOffsets[i],
      });
    }

    return result;
  }, [items, visibleRange, itemOffsets]);

  // Calculate total height
  const totalHeight = useMemo(() => {
    if (items.length === 0) return 0;
    return itemOffsets[items.length - 1] + getItemHeight(items.length - 1);
  }, [items.length, itemOffsets, getItemHeight]);

  // Handle scroll
  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const newScrollTop = event.currentTarget.scrollTop;
      setScrollTop(newScrollTop);

      if (!isScrolling) {
        setIsScrolling(true);
      }

      if (scrollingTimeoutRef.current) {
        clearTimeout(scrollingTimeoutRef.current);
      }

      scrollingTimeoutRef.current = setTimeout(() => {
        setIsScrolling(false);
      }, scrollingDelay);
    },
    [isScrolling, scrollingDelay]
  );

  // Measure item height
  const measureItem = useCallback((index: number, height: number) => {
    measurementsRef.current.set(index, height);
  }, []);

  // Clean up
  useEffect(() => {
    return () => {
      if (scrollingTimeoutRef.current) {
        clearTimeout(scrollingTimeoutRef.current);
      }
    };
  }, []);

  return {
    virtualItems,
    totalHeight,
    scrollElementProps: {
      ref: scrollElementRef,
      onScroll: handleScroll,
      style: {
        height: containerHeight,
        overflowY: 'auto' as const,
        overflowX: 'hidden' as const,
      },
    },
    wrapperProps: {
      style: {
        height: totalHeight,
        position: 'relative' as const,
      },
    },
    measureItem,
    isScrolling,
    visibleRange,
  };
}
