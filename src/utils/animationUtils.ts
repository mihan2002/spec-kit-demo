import { keyframes } from '@mui/material/styles';
import { alpha } from '@mui/material/styles';
import type { SxProps, Theme } from '@mui/material/styles';

// Animation keyframes
export const animations = {
  // Fade animations
  fadeIn: keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
  `,
  
  fadeOut: keyframes`
    from { opacity: 1; }
    to { opacity: 0; }
  `,

  fadeInUp: keyframes`
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  `,

  fadeInDown: keyframes`
    from {
      opacity: 0;
      transform: translateY(-20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  `,

  // Scale animations
  scaleIn: keyframes`
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  `,

  scaleOut: keyframes`
    from {
      opacity: 1;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(0.95);
    }
  `,

  // Slide animations
  slideInLeft: keyframes`
    from {
      opacity: 0;
      transform: translateX(-100%);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  `,

  slideInRight: keyframes`
    from {
      opacity: 0;
      transform: translateX(100%);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  `,

  // Bounce animations
  bounceIn: keyframes`
    0% {
      opacity: 0;
      transform: scale(0.3);
    }
    50% {
      opacity: 1;
      transform: scale(1.05);
    }
    70% {
      transform: scale(0.9);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  `,

  // Pulse animation
  pulse: keyframes`
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.05);
    }
    100% {
      transform: scale(1);
    }
  `,

  // Shake animation for errors
  shake: keyframes`
    0%, 100% {
      transform: translateX(0);
    }
    10%, 30%, 50%, 70%, 90% {
      transform: translateX(-3px);
    }
    20%, 40%, 60%, 80% {
      transform: translateX(3px);
    }
  `,

  // Glow animation
  glow: keyframes`
    0%, 100% {
      box-shadow: 0 0 5px rgba(33, 150, 243, 0.5);
    }
    50% {
      box-shadow: 0 0 20px rgba(33, 150, 243, 0.8);
    }
  `,
};

// Animation durations and easings
export const animationConfig = {
  duration: {
    shortest: '150ms',
    short: '200ms',
    standard: '300ms',
    long: '400ms',
    longest: '500ms',
  },
  easing: {
    // Material Design easings
    standard: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
    decelerate: 'cubic-bezier(0.0, 0.0, 0.2, 1)',
    accelerate: 'cubic-bezier(0.4, 0.0, 1, 1)',
    sharp: 'cubic-bezier(0.4, 0.0, 0.6, 1)',
    
    // Additional easings
    bouncy: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    smooth: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
  },
};

// Component animation presets
export const animationPresets = {
  // Button animations
  buttonHover: (theme: Theme): SxProps<Theme> => ({
    transition: `all ${animationConfig.duration.short} ${animationConfig.easing.standard}`,
    '&:hover': {
      transform: 'translateY(-2px)',
      boxShadow: theme.shadows[4],
    },
    '&:active': {
      transform: 'translateY(0)',
      boxShadow: theme.shadows[2],
    },
  }),

  buttonPress: (theme: Theme): SxProps<Theme> => ({
    transition: `transform ${animationConfig.duration.shortest} ${animationConfig.easing.sharp}`,
    '&:active': {
      transform: 'scale(0.98)',
    },
  }),

  // Card animations
  cardHover: (theme: Theme): SxProps<Theme> => ({
    transition: `all ${animationConfig.duration.standard} ${animationConfig.easing.standard}`,
    '&:hover': {
      transform: 'translateY(-4px)',
      boxShadow: theme.shadows[8],
    },
  }),

  cardPress: (): SxProps<Theme> => ({
    transition: `transform ${animationConfig.duration.shortest} ${animationConfig.easing.sharp}`,
    '&:active': {
      transform: 'scale(0.99)',
    },
  }),

  // Fab animations
  fabHover: (theme: Theme): SxProps<Theme> => ({
    transition: `all ${animationConfig.duration.standard} ${animationConfig.easing.bouncy}`,
    '&:hover': {
      transform: 'scale(1.1)',
      boxShadow: theme.shadows[12],
    },
  }),

  fabPress: (): SxProps<Theme> => ({
    transition: `transform ${animationConfig.duration.shortest} ${animationConfig.easing.sharp}`,
    '&:active': {
      transform: 'scale(1.05)',
    },
  }),

  // Icon button animations
  iconButtonHover: (): SxProps<Theme> => ({
    transition: `all ${animationConfig.duration.short} ${animationConfig.easing.standard}`,
    '&:hover': {
      transform: 'scale(1.1)',
      backgroundColor: (theme) => alpha(theme.palette.action.hover, 0.08),
    },
  }),

  // Input animations
  inputFocus: (theme: Theme): SxProps<Theme> => ({
    transition: `all ${animationConfig.duration.short} ${animationConfig.easing.standard}`,
    '&:focus-within': {
      boxShadow: `0 0 0 2px ${alpha(theme.palette.primary.main, 0.25)}`,
    },
  }),

  // List item animations
  listItemHover: (theme: Theme): SxProps<Theme> => ({
    transition: `all ${animationConfig.duration.short} ${animationConfig.easing.standard}`,
    '&:hover': {
      backgroundColor: alpha(theme.palette.action.hover, 0.04),
      paddingLeft: theme.spacing(3),
    },
  }),

  // Entry animations
  entryAppear: (): SxProps<Theme> => ({
    animation: `${animations.fadeInUp} ${animationConfig.duration.standard} ${animationConfig.easing.decelerate}`,
  }),

  entryExit: (): SxProps<Theme> => ({
    animation: `${animations.fadeOut} ${animationConfig.duration.short} ${animationConfig.easing.accelerate}`,
  }),

  // Modal animations
  modalEnter: (): SxProps<Theme> => ({
    animation: `${animations.scaleIn} ${animationConfig.duration.standard} ${animationConfig.easing.decelerate}`,
  }),

  modalExit: (): SxProps<Theme> => ({
    animation: `${animations.scaleOut} ${animationConfig.duration.short} ${animationConfig.easing.accelerate}`,
  }),

  // Drawer animations
  drawerSlideIn: (): SxProps<Theme> => ({
    animation: `${animations.slideInLeft} ${animationConfig.duration.standard} ${animationConfig.easing.decelerate}`,
  }),

  // Loading animations
  loadingPulse: (): SxProps<Theme> => ({
    animation: `${animations.pulse} ${animationConfig.duration.long} ${animationConfig.easing.smooth} infinite`,
  }),

  // Error animations
  errorShake: (): SxProps<Theme> => ({
    animation: `${animations.shake} ${animationConfig.duration.long} ${animationConfig.easing.standard}`,
  }),

  // Focus glow
  focusGlow: (theme: Theme): SxProps<Theme> => ({
    '&:focus-visible': {
      outline: 'none',
      animation: `${animations.glow} ${animationConfig.duration.long} ${animationConfig.easing.smooth} infinite`,
      borderRadius: theme.spacing(0.5),
    },
  }),
};

// Stagger animation for lists
export const getStaggerDelay = (index: number, baseDelay = 50): string => {
  return `${index * baseDelay}ms`;
};

// Animation utilities for React components
export const animationUtils = {
  // Create entrance animation
  createEntranceAnimation: (
    animationType: keyof typeof animations = 'fadeInUp',
    duration = animationConfig.duration.standard,
    delay = '0ms',
    easing = animationConfig.easing.decelerate
  ): SxProps<Theme> => ({
    animation: `${animations[animationType]} ${duration} ${easing} ${delay}`,
  }),

  // Create exit animation
  createExitAnimation: (
    animationType: keyof typeof animations = 'fadeOut',
    duration = animationConfig.duration.short,
    easing = animationConfig.easing.accelerate
  ): SxProps<Theme> => ({
    animation: `${animations[animationType]} ${duration} ${easing}`,
  }),

  // Create hover animation
  createHoverAnimation: (
    transform = 'translateY(-2px)',
    duration = animationConfig.duration.short,
    easing = animationConfig.easing.standard
  ): SxProps<Theme> => ({
    transition: `transform ${duration} ${easing}`,
    '&:hover': {
      transform,
    },
  }),

  // Combine multiple animations
  combineAnimations: (...animations: SxProps<Theme>[]): SxProps<Theme> => {
    return animations.reduce((combined, animation) => ({
      ...combined,
      ...animation,
    }), {});
  },

  // Conditional animation
  conditionalAnimation: (
    condition: boolean,
    animationTrue: SxProps<Theme>,
    animationFalse?: SxProps<Theme>
  ): SxProps<Theme> => {
    return condition ? animationTrue : (animationFalse || {});
  },

  // Reduced motion check
  respectsReducedMotion: (animation: SxProps<Theme>): SxProps<Theme> => ({
    '@media (prefers-reduced-motion: reduce)': {
      animation: 'none',
      transition: 'none',
    },
    ...animation,
  }),
};

// Export everything
export default {
  animations,
  animationConfig,
  animationPresets,
  animationUtils,
  getStaggerDelay,
};