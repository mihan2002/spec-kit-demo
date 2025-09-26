/**
 * Mobile Optimization Utilities
 * 
 * Comprehensive mobile responsiveness utilities for touch targets,
 * gesture handling, and mobile-specific optimizations.
 *
 * Features:
 * - Touch target size optimization (minimum 44px)
 * - Gesture recognition and handling
 * - Mobile-specific layouts and spacing
 * - Responsive breakpoint utilities
 * - Touch feedback and haptics
 * - Mobile performance optimizations
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useTheme, useMediaQuery } from '@mui/material';
import type { Theme } from '@mui/material/styles';

// Mobile breakpoints and touch target constants
export const MOBILE_BREAKPOINTS = {
  xs: 0,
  sm: 600,
  md: 900,
  lg: 1200,
  xl: 1536,
} as const;

export const TOUCH_TARGET = {
  MINIMUM: 44, // iOS/Android minimum recommended touch target
  COMFORTABLE: 48, // Comfortable touch target size
  LARGE: 56, // Large touch target for primary actions
} as const;

export const MOBILE_SPACING = {
  COMPACT: 8,
  NORMAL: 16,
  LOOSE: 24,
  EXTRA_LOOSE: 32,
} as const;

// Hook for detecting mobile device and screen size
export function useMobileDetection() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'lg'));
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const isLandscape = useMediaQuery('(orientation: landscape)');
  
  // Detect touch device
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  
  useEffect(() => {
    setIsTouchDevice(
      'ontouchstart' in window || 
      navigator.maxTouchPoints > 0 || 
      // @ts-ignore - for older browsers
      navigator.msMaxTouchPoints > 0
    );
  }, []);

  return {
    isMobile,
    isTablet,
    isSmallScreen,
    isLandscape,
    isTouchDevice,
    breakpoint: {
      xs: useMediaQuery(theme.breakpoints.only('xs')),
      sm: useMediaQuery(theme.breakpoints.only('sm')),
      md: useMediaQuery(theme.breakpoints.only('md')),
      lg: useMediaQuery(theme.breakpoints.only('lg')),
      xl: useMediaQuery(theme.breakpoints.only('xl')),
    },
  };
}

// Hook for responsive spacing based on screen size
export function useResponsiveSpacing() {
  const { isMobile, isSmallScreen } = useMobileDetection();
  
  return {
    containerPadding: isSmallScreen ? MOBILE_SPACING.COMPACT : MOBILE_SPACING.NORMAL,
    sectionSpacing: isMobile ? MOBILE_SPACING.NORMAL : MOBILE_SPACING.LOOSE,
    itemSpacing: isSmallScreen ? MOBILE_SPACING.COMPACT : MOBILE_SPACING.NORMAL,
    buttonSpacing: isMobile ? MOBILE_SPACING.NORMAL : MOBILE_SPACING.COMPACT,
  };
}

// Touch target size utilities
export function getTouchTargetSize(size: 'small' | 'medium' | 'large' = 'medium') {
  switch (size) {
    case 'small':
      return TOUCH_TARGET.MINIMUM;
    case 'large':
      return TOUCH_TARGET.LARGE;
    default:
      return TOUCH_TARGET.COMFORTABLE;
  }
}

// Mobile-optimized button props
export function getMobileButtonProps(isMobile: boolean, size: 'small' | 'medium' | 'large' = 'medium') {
  const baseSize = getTouchTargetSize(size);
  
  return {
    sx: {
      minHeight: isMobile ? baseSize : undefined,
      minWidth: isMobile ? baseSize : undefined,
      padding: isMobile ? '12px 16px' : undefined,
      fontSize: isMobile && size === 'small' ? '0.875rem' : undefined,
    },
  };
}

// Gesture handling hook
export function useGestureHandling() {
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  
  const handleTouchStart = useCallback((event: TouchEvent) => {
    const touch = event.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  }, []);
  
  const handleTouchEnd = useCallback((
    event: TouchEvent,
    callbacks: {
      onSwipeLeft?: () => void;
      onSwipeRight?: () => void;
      onSwipeUp?: () => void;
      onSwipeDown?: () => void;
      onTap?: () => void;
      onLongPress?: () => void;
    }
  ) => {
    if (!touchStartRef.current) return;
    
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;
    
    const minSwipeDistance = 50;
    const maxTapTime = 200;
    const longPressTime = 500;
    
    // Long press
    if (deltaTime > longPressTime && Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
      callbacks.onLongPress?.();
      return;
    }
    
    // Tap
    if (deltaTime < maxTapTime && Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
      callbacks.onTap?.();
      return;
    }
    
    // Swipe gestures
    if (Math.abs(deltaX) > minSwipeDistance || Math.abs(deltaY) > minSwipeDistance) {
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (deltaX > 0) {
          callbacks.onSwipeRight?.();
        } else {
          callbacks.onSwipeLeft?.();
        }
      } else {
        // Vertical swipe
        if (deltaY > 0) {
          callbacks.onSwipeDown?.();
        } else {
          callbacks.onSwipeUp?.();
        }
      }
    }
    
    touchStartRef.current = null;
  }, []);
  
  return {
    handleTouchStart,
    handleTouchEnd,
  };
}

// Mobile layout utilities
export function getMobileLayoutProps(isMobile: boolean) {
  return {
    container: {
      sx: {
        paddingLeft: isMobile ? 1 : 2,
        paddingRight: isMobile ? 1 : 2,
        paddingTop: isMobile ? 1 : 2,
        paddingBottom: isMobile ? 1 : 2,
        maxWidth: isMobile ? '100%' : 'lg',
      },
    },
    grid: {
      spacing: isMobile ? 1 : 2,
      sx: {
        '& .MuiGrid-item': {
          paddingLeft: isMobile ? '4px' : undefined,
          paddingTop: isMobile ? '4px' : undefined,
        },
      },
    },
    stack: {
      spacing: isMobile ? 1 : 2,
    },
  };
}

// Responsive font sizes
export function getResponsiveFontSizes(theme: Theme) {
  return {
    h1: {
      fontSize: {
        xs: '2rem',
        sm: '2.5rem',
        md: '3rem',
        lg: '3.5rem',
      },
    },
    h2: {
      fontSize: {
        xs: '1.75rem',
        sm: '2rem',
        md: '2.25rem',
        lg: '2.5rem',
      },
    },
    h3: {
      fontSize: {
        xs: '1.5rem',
        sm: '1.75rem',
        md: '2rem',
        lg: '2.125rem',
      },
    },
    h4: {
      fontSize: {
        xs: '1.25rem',
        sm: '1.5rem',
        md: '1.75rem',
        lg: '1.875rem',
      },
    },
    h5: {
      fontSize: {
        xs: '1.125rem',
        sm: '1.25rem',
        md: '1.375rem',
        lg: '1.5rem',
      },
    },
    h6: {
      fontSize: {
        xs: '1rem',
        sm: '1.125rem',
        md: '1.25rem',
        lg: '1.375rem',
      },
    },
    body1: {
      fontSize: {
        xs: '0.875rem',
        sm: '1rem',
        md: '1rem',
        lg: '1.125rem',
      },
    },
    body2: {
      fontSize: {
        xs: '0.75rem',
        sm: '0.875rem',
        md: '0.875rem',
        lg: '1rem',
      },
    },
  };
}

// Mobile-specific component props
export function getMobileProps(componentType: string, isMobile: boolean) {
  const baseProps: Record<string, any> = {};
  
  switch (componentType) {
    case 'AppBar':
      return {
        ...baseProps,
        sx: {
          height: isMobile ? 56 : 64,
          '& .MuiToolbar-root': {
            minHeight: isMobile ? 56 : 64,
            paddingLeft: isMobile ? 1 : 2,
            paddingRight: isMobile ? 1 : 2,
          },
        },
      };
      
    case 'Drawer':
      return {
        ...baseProps,
        sx: {
          '& .MuiDrawer-paper': {
            width: isMobile ? '85%' : 240,
            maxWidth: isMobile ? 320 : 240,
          },
        },
      };
      
    case 'Dialog':
      return {
        ...baseProps,
        fullScreen: isMobile,
        maxWidth: isMobile ? false : 'sm',
        sx: {
          '& .MuiDialog-paper': {
            margin: isMobile ? 0 : 2,
            width: isMobile ? '100%' : 'auto',
            maxHeight: isMobile ? '100%' : 'calc(100% - 64px)',
          },
        },
      };
      
    case 'Fab':
      return {
        ...baseProps,
        size: isMobile ? 'medium' : 'large',
        sx: {
          position: 'fixed',
          bottom: isMobile ? 16 : 24,
          right: isMobile ? 16 : 24,
          zIndex: 1000,
        },
      };
      
    case 'TextField':
      return {
        ...baseProps,
        size: isMobile ? 'medium' : 'small',
        sx: {
          '& .MuiInputBase-root': {
            minHeight: isMobile ? TOUCH_TARGET.COMFORTABLE : undefined,
          },
        },
      };
      
    case 'IconButton':
      return {
        ...baseProps,
        size: isMobile ? 'medium' : 'small',
        sx: {
          minHeight: isMobile ? TOUCH_TARGET.COMFORTABLE : undefined,
          minWidth: isMobile ? TOUCH_TARGET.COMFORTABLE : undefined,
        },
      };
      
    default:
      return baseProps;
  }
}

// Performance optimization for mobile
export function useMobilePerformance() {
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);
    
    const handler = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);
  
  return {
    isReducedMotion,
    animationDuration: isReducedMotion ? 0 : undefined,
    transition: isReducedMotion ? 'none' : undefined,
  };
}

// Viewport height fix for mobile browsers
export function useViewportHeight() {
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);
  
  useEffect(() => {
    const updateViewportHeight = () => {
      setViewportHeight(window.innerHeight);
      // Set CSS custom property for mobile viewport height
      document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
    };
    
    updateViewportHeight();
    window.addEventListener('resize', updateViewportHeight);
    window.addEventListener('orientationchange', updateViewportHeight);
    
    return () => {
      window.removeEventListener('resize', updateViewportHeight);
      window.removeEventListener('orientationchange', updateViewportHeight);
    };
  }, []);
  
  return viewportHeight;
}

export default {
  useMobileDetection,
  useResponsiveSpacing,
  useGestureHandling,
  useMobilePerformance,
  useViewportHeight,
  getTouchTargetSize,
  getMobileButtonProps,
  getMobileLayoutProps,
  getResponsiveFontSizes,
  getMobileProps,
};