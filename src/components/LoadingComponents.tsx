/**
 * LoadingSpinner Component
 * 
 * A customizable loading spinner with various sizes and styles.
 * Provides smooth animations and accessibility features.
 * 
 * Features:
 * - Multiple size variants
 * - Color customization
 * - Accessibility labels
 * - Smooth CSS animations
 * - Material-UI integration
 */

import React from 'react';
import { Box, CircularProgress, Typography, Skeleton } from '@mui/material';
import { styled, keyframes } from '@mui/material/styles';

export interface LoadingSpinnerProps {
  /** Size variant of the spinner */
  size?: 'small' | 'medium' | 'large';
  /** Custom size in pixels */
  customSize?: number;
  /** Loading message to display */
  message?: string;
  /** Whether to show the message */
  showMessage?: boolean;
  /** Color of the spinner */
  color?: 'primary' | 'secondary' | 'inherit';
  /** Center the spinner in its container */
  centered?: boolean;
  /** Overlay the spinner over content */
  overlay?: boolean;
  /** Custom className */
  className?: string;
}

const pulse = keyframes`
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
  100% {
    opacity: 1;
  }
`;

const SpinnerContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'centered' && prop !== 'overlay',
})<{ centered?: boolean; overlay?: boolean }>(({ theme, centered, overlay }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(2),
  ...(centered && {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
  }),
  ...(overlay && {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1300,
  }),
}));

const LoadingMessage = styled(Typography)(({ theme }) => ({
  animation: `${pulse} 1.5s ease-in-out infinite`,
  color: theme.palette.text.secondary,
  textAlign: 'center',
}));

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  customSize,
  message = 'Loading...',
  showMessage = false,
  color = 'primary',
  centered = false,
  overlay = false,
  className,
}) => {
  const getSize = () => {
    if (customSize) return customSize;
    switch (size) {
      case 'small':
        return 24;
      case 'large':
        return 64;
      default:
        return 40;
    }
  };

  return (
    <SpinnerContainer 
      className={className}
      centered={centered}
      overlay={overlay}
      role="status"
      aria-label={message}
    >
      <CircularProgress 
        size={getSize()}
        color={color}
        aria-hidden="true"
      />
      {showMessage && (
        <LoadingMessage variant="body2">
          {message}
        </LoadingMessage>
      )}
    </SpinnerContainer>
  );
};

/**
 * SkeletonLoader Component
 * 
 * Provides skeleton screens for content that's loading.
 * Mimics the structure of the actual content.
 */

export interface SkeletonLoaderProps {
  /** Type of skeleton to display */
  variant?: 'entry-card' | 'entry-list' | 'entry-form' | 'search-bar' | 'custom';
  /** Number of skeleton items to display */
  count?: number;
  /** Custom skeleton configuration */
  lines?: number;
  /** Width of the skeleton */
  width?: string | number;
  /** Height of the skeleton */
  height?: string | number;
  /** Animation style */
  animation?: 'pulse' | 'wave' | false;
  /** Custom className */
  className?: string;
}

const SkeletonContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
}));

const EntryCardSkeleton: React.FC<{ animation?: 'pulse' | 'wave' | false }> = ({ animation = 'wave' }) => (
  <SkeletonContainer>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
      <Skeleton variant="circular" width={40} height={40} animation={animation} />
      <Box sx={{ flex: 1 }}>
        <Skeleton variant="text" width="60%" height={24} animation={animation} />
        <Skeleton variant="text" width="40%" height={16} animation={animation} />
      </Box>
    </Box>
    <Skeleton variant="text" width="100%" height={20} animation={animation} />
    <Skeleton variant="text" width="90%" height={20} animation={animation} />
    <Skeleton variant="text" width="70%" height={20} animation={animation} />
    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
      <Skeleton variant="rounded" width={60} height={24} animation={animation} />
      <Skeleton variant="rounded" width={80} height={24} animation={animation} />
      <Skeleton variant="rounded" width={70} height={24} animation={animation} />
    </Box>
  </SkeletonContainer>
);

const EntryFormSkeleton: React.FC<{ animation?: 'pulse' | 'wave' | false }> = ({ animation = 'wave' }) => (
  <SkeletonContainer>
    <Skeleton variant="text" width="30%" height={32} animation={animation} />
    <Skeleton variant="rectangular" width="100%" height={56} animation={animation} />
    <Skeleton variant="text" width="20%" height={32} animation={animation} />
    <Skeleton variant="rectangular" width="100%" height={200} animation={animation} />
    <Skeleton variant="text" width="15%" height={32} animation={animation} />
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Skeleton variant="rounded" width={80} height={32} animation={animation} />
      <Skeleton variant="rounded" width={100} height={32} animation={animation} />
      <Skeleton variant="rounded" width={90} height={32} animation={animation} />
    </Box>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
      <Skeleton variant="rounded" width={100} height={36} animation={animation} />
      <Skeleton variant="rounded" width={120} height={36} animation={animation} />
    </Box>
  </SkeletonContainer>
);

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'custom',
  count = 1,
  lines = 3,
  width = '100%',
  height = 20,
  animation = 'wave',
  className,
}) => {
  const renderSkeleton = () => {
    switch (variant) {
      case 'entry-card':
        return Array.from({ length: count }, (_, index) => (
          <EntryCardSkeleton key={index} animation={animation} />
        ));
      
      case 'entry-form':
        return <EntryFormSkeleton animation={animation} />;
      
      case 'entry-list':
        return Array.from({ length: count }, (_, index) => (
          <EntryCardSkeleton key={index} animation={animation} />
        ));
      
      case 'search-bar':
        return (
          <SkeletonContainer>
            <Skeleton variant="rounded" width="100%" height={56} animation={animation} />
          </SkeletonContainer>
        );
      
      default:
        return Array.from({ length: lines }, (_, index) => (
          <Skeleton 
            key={index}
            variant="text" 
            width={width} 
            height={height} 
            animation={animation}
          />
        ));
    }
  };

  return (
    <Box className={className} role="status" aria-label="Loading content">
      {renderSkeleton()}
    </Box>
  );
};

/**
 * FadeTransition Component
 * 
 * Provides smooth fade-in/fade-out transitions for content changes.
 */

export interface FadeTransitionProps {
  /** Whether the content should be visible */
  show: boolean;
  /** Duration of the transition in ms */
  duration?: number;
  /** Children to animate */
  children: React.ReactNode;
  /** Custom className */
  className?: string;
}

const FadeContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'show' && prop !== 'duration',
})<{ show: boolean; duration: number }>(({ show, duration }) => ({
  opacity: show ? 1 : 0,
  transition: `opacity ${duration}ms ease-in-out`,
  display: show ? 'block' : 'none',
}));

export const FadeTransition: React.FC<FadeTransitionProps> = ({
  show,
  duration = 300,
  children,
  className,
}) => {
  return (
    <FadeContainer 
      show={show} 
      duration={duration}
      className={className}
    >
      {children}
    </FadeContainer>
  );
};

/**
 * SlideTransition Component
 * 
 * Provides smooth slide transitions for content.
 */

export interface SlideTransitionProps {
  /** Whether the content should be visible */
  show: boolean;
  /** Direction of the slide */
  direction?: 'up' | 'down' | 'left' | 'right';
  /** Duration of the transition in ms */
  duration?: number;
  /** Distance to slide in pixels */
  distance?: number;
  /** Children to animate */
  children: React.ReactNode;
  /** Custom className */
  className?: string;
}

const SlideContainer = styled(Box, {
  shouldForwardProp: (prop) => 
    prop !== 'show' && prop !== 'direction' && prop !== 'duration' && prop !== 'distance',
})<{ 
  show: boolean; 
  direction: 'up' | 'down' | 'left' | 'right';
  duration: number;
  distance: number;
}>(({ show, direction, duration, distance }) => {
  const getTransform = () => {
    if (show) return 'translate(0, 0)';
    
    switch (direction) {
      case 'up':
        return `translate(0, ${distance}px)`;
      case 'down':
        return `translate(0, -${distance}px)`;
      case 'left':
        return `translate(${distance}px, 0)`;
      case 'right':
        return `translate(-${distance}px, 0)`;
      default:
        return `translate(0, ${distance}px)`;
    }
  };

  return {
    opacity: show ? 1 : 0,
    transform: getTransform(),
    transition: `all ${duration}ms ease-in-out`,
  };
});

export const SlideTransition: React.FC<SlideTransitionProps> = ({
  show,
  direction = 'up',
  duration = 300,
  distance = 20,
  children,
  className,
}) => {
  return (
    <SlideContainer 
      show={show}
      direction={direction}
      duration={duration}
      distance={distance}
      className={className}
    >
      {children}
    </SlideContainer>
  );
};