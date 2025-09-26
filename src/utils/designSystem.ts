import type { Theme, SxProps } from '@mui/material/styles';
import { alpha } from '@mui/material/styles';

// Design tokens and visual hierarchy system
export const designTokens = {
  // Spacing scale (8px base unit)
  spacing: {
    xxs: 2,   // 2px
    xs: 4,    // 4px
    sm: 8,    // 8px
    md: 16,   // 16px
    lg: 24,   // 24px
    xl: 32,   // 32px
    xxl: 48,  // 48px
    xxxl: 64, // 64px
  },

  // Typography scale
  typography: {
    fontWeights: {
      light: 300,
      regular: 400,
      medium: 500,
      semiBold: 600,
      bold: 700,
    },
    lineHeights: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.7,
    },
    letterSpacing: {
      tight: '-0.025em',
      normal: '0',
      wide: '0.025em',
    },
  },

  // Border radius scale
  borderRadius: {
    none: 0,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
  },

  // Shadow elevations
  shadows: {
    subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    soft: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
    medium: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    large: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },

  // Z-index scale
  zIndex: {
    base: 0,
    raised: 10,
    dropdown: 1000,
    sticky: 1100,
    modal: 1200,
    popover: 1300,
    tooltip: 1400,
  },
};

// Visual hierarchy utilities
export const visualHierarchy = {
  // Container styles
  containers: {
    page: (theme: Theme): SxProps<Theme> => ({
      padding: theme.spacing(designTokens.spacing.lg / 8, designTokens.spacing.md / 8),
      maxWidth: '1200px',
      margin: '0 auto',
      minHeight: '100vh',
    }),

    section: (theme: Theme): SxProps<Theme> => ({
      marginBottom: theme.spacing(designTokens.spacing.xxl / 8),
      '&:last-child': {
        marginBottom: 0,
      },
    }),

    card: (theme: Theme): SxProps<Theme> => ({
      padding: theme.spacing(designTokens.spacing.lg / 8),
      borderRadius: theme.spacing(designTokens.borderRadius.md / 8),
      backgroundColor: theme.palette.background.paper,
      border: `1px solid ${alpha(theme.palette.divider, 0.12)}`,
      boxShadow: designTokens.shadows.soft,
    }),

    well: (theme: Theme): SxProps<Theme> => ({
      padding: theme.spacing(designTokens.spacing.md / 8),
      borderRadius: theme.spacing(designTokens.borderRadius.sm / 8),
      backgroundColor: alpha(theme.palette.background.default, 0.5),
      border: `1px solid ${alpha(theme.palette.divider, 0.08)}`,
    }),
  },

  // Typography styles
  typography: {
    pageTitle: (theme: Theme): SxProps<Theme> => ({
      fontSize: theme.typography.h3.fontSize,
      fontWeight: designTokens.typography.fontWeights.bold,
      lineHeight: designTokens.typography.lineHeights.tight,
      letterSpacing: designTokens.typography.letterSpacing.tight,
      marginBottom: theme.spacing(designTokens.spacing.md / 8),
      color: theme.palette.text.primary,
    }),

    sectionTitle: (theme: Theme): SxProps<Theme> => ({
      fontSize: theme.typography.h4.fontSize,
      fontWeight: designTokens.typography.fontWeights.semiBold,
      lineHeight: designTokens.typography.lineHeights.tight,
      marginBottom: theme.spacing(designTokens.spacing.sm / 8),
      color: theme.palette.text.primary,
    }),

    cardTitle: (theme: Theme): SxProps<Theme> => ({
      fontSize: theme.typography.h5.fontSize,
      fontWeight: designTokens.typography.fontWeights.medium,
      lineHeight: designTokens.typography.lineHeights.normal,
      marginBottom: theme.spacing(designTokens.spacing.xs / 8),
      color: theme.palette.text.primary,
    }),

    subtitle: (theme: Theme): SxProps<Theme> => ({
      fontSize: theme.typography.subtitle1.fontSize,
      fontWeight: designTokens.typography.fontWeights.regular,
      lineHeight: designTokens.typography.lineHeights.normal,
      color: theme.palette.text.secondary,
      marginBottom: theme.spacing(designTokens.spacing.sm / 8),
    }),

    body: (theme: Theme): SxProps<Theme> => ({
      fontSize: theme.typography.body1.fontSize,
      fontWeight: designTokens.typography.fontWeights.regular,
      lineHeight: designTokens.typography.lineHeights.relaxed,
      color: theme.palette.text.primary,
      marginBottom: theme.spacing(designTokens.spacing.md / 8),
    }),

    caption: (theme: Theme): SxProps<Theme> => ({
      fontSize: theme.typography.caption.fontSize,
      fontWeight: designTokens.typography.fontWeights.regular,
      lineHeight: designTokens.typography.lineHeights.normal,
      color: theme.palette.text.secondary,
    }),

    emphasis: (theme: Theme): SxProps<Theme> => ({
      fontWeight: designTokens.typography.fontWeights.semiBold,
      color: theme.palette.primary.main,
    }),
  },

  // Interactive element styles
  interactive: {
    button: {
      primary: (theme: Theme): SxProps<Theme> => ({
        borderRadius: theme.spacing(designTokens.borderRadius.md / 8),
        padding: theme.spacing(
          designTokens.spacing.sm / 8,
          designTokens.spacing.lg / 8
        ),
        fontWeight: designTokens.typography.fontWeights.medium,
        textTransform: 'none',
        boxShadow: designTokens.shadows.soft,
        '&:hover': {
          boxShadow: designTokens.shadows.medium,
        },
      }),

      secondary: (theme: Theme): SxProps<Theme> => ({
        borderRadius: theme.spacing(designTokens.borderRadius.md / 8),
        padding: theme.spacing(
          designTokens.spacing.sm / 8,
          designTokens.spacing.lg / 8
        ),
        fontWeight: designTokens.typography.fontWeights.medium,
        textTransform: 'none',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.5)}`,
      }),

      text: (theme: Theme): SxProps<Theme> => ({
        borderRadius: theme.spacing(designTokens.borderRadius.sm / 8),
        padding: theme.spacing(
          designTokens.spacing.xs / 8,
          designTokens.spacing.sm / 8
        ),
        fontWeight: designTokens.typography.fontWeights.medium,
        textTransform: 'none',
      }),
    },

    input: (theme: Theme): SxProps<Theme> => ({
      '& .MuiOutlinedInput-root': {
        borderRadius: theme.spacing(designTokens.borderRadius.md / 8),
        backgroundColor: theme.palette.background.paper,
        '& fieldset': {
          borderColor: alpha(theme.palette.divider, 0.23),
        },
        '&:hover fieldset': {
          borderColor: alpha(theme.palette.text.primary, 0.23),
        },
        '&.Mui-focused fieldset': {
          borderColor: theme.palette.primary.main,
          borderWidth: 2,
        },
      },
    }),

    card: (theme: Theme): SxProps<Theme> => ({
      borderRadius: theme.spacing(designTokens.borderRadius.lg / 8),
      padding: theme.spacing(designTokens.spacing.lg / 8),
      backgroundColor: theme.palette.background.paper,
      border: `1px solid ${alpha(theme.palette.divider, 0.12)}`,
      boxShadow: designTokens.shadows.soft,
      transition: 'all 0.2s ease-in-out',
      '&:hover': {
        boxShadow: designTokens.shadows.medium,
        transform: 'translateY(-2px)',
      },
    }),
  },

  // Layout utilities
  layout: {
    stack: (spacing: keyof typeof designTokens.spacing = 'md') => (theme: Theme): SxProps<Theme> => ({
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing(designTokens.spacing[spacing] / 8),
    }),

    row: (spacing: keyof typeof designTokens.spacing = 'md') => (theme: Theme): SxProps<Theme> => ({
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing(designTokens.spacing[spacing] / 8),
    }),

    grid: (columns: number = 12, spacing: keyof typeof designTokens.spacing = 'md') => (theme: Theme): SxProps<Theme> => ({
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, 1fr)`,
      gap: theme.spacing(designTokens.spacing[spacing] / 8),
    }),

    center: (): SxProps<Theme> => ({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }),

    spaceBetween: (): SxProps<Theme> => ({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }),

    flexWrap: (): SxProps<Theme> => ({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
    }),
  },

  // State styles
  states: {
    loading: (theme: Theme): SxProps<Theme> => ({
      opacity: 0.7,
      pointerEvents: 'none',
      position: 'relative',
      '&::after': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: alpha(theme.palette.background.paper, 0.8),
        zIndex: 1,
      },
    }),

    error: (theme: Theme): SxProps<Theme> => ({
      borderColor: theme.palette.error.main,
      backgroundColor: alpha(theme.palette.error.main, 0.04),
      '& .MuiFormHelperText-root': {
        color: theme.palette.error.main,
      },
    }),

    success: (theme: Theme): SxProps<Theme> => ({
      borderColor: theme.palette.success.main,
      backgroundColor: alpha(theme.palette.success.main, 0.04),
    }),

    disabled: (theme: Theme): SxProps<Theme> => ({
      opacity: 0.6,
      pointerEvents: 'none',
      color: theme.palette.text.disabled,
    }),
  },
};

// Responsive design utilities
export const responsiveStyles = {
  // Breakpoint-aware spacing
  responsiveSpacing: (
    mobile: keyof typeof designTokens.spacing,
    tablet?: keyof typeof designTokens.spacing,
    desktop?: keyof typeof designTokens.spacing
  ) => (theme: Theme): SxProps<Theme> => ({
    padding: theme.spacing(designTokens.spacing[mobile] / 8),
    [theme.breakpoints.up('sm')]: {
      padding: theme.spacing(designTokens.spacing[tablet || mobile] / 8),
    },
    [theme.breakpoints.up('md')]: {
      padding: theme.spacing(designTokens.spacing[desktop || tablet || mobile] / 8),
    },
  }),

  // Responsive typography
  responsiveTypography: (
    mobileSize: string,
    tabletSize?: string,
    desktopSize?: string
  ) => (theme: Theme): SxProps<Theme> => ({
    fontSize: mobileSize,
    [theme.breakpoints.up('sm')]: {
      fontSize: tabletSize || mobileSize,
    },
    [theme.breakpoints.up('md')]: {
      fontSize: desktopSize || tabletSize || mobileSize,
    },
  }),

  // Responsive grid
  responsiveGrid: (
    mobileCols: number,
    tabletCols?: number,
    desktopCols?: number
  ) => (theme: Theme): SxProps<Theme> => ({
    display: 'grid',
    gridTemplateColumns: `repeat(${mobileCols}, 1fr)`,
    gap: theme.spacing(designTokens.spacing.md / 8),
    [theme.breakpoints.up('sm')]: {
      gridTemplateColumns: `repeat(${tabletCols || mobileCols}, 1fr)`,
    },
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: `repeat(${desktopCols || tabletCols || mobileCols}, 1fr)`,
    },
  }),
};

// Component-specific design patterns
export const componentPatterns = {
  // Entry card design
  entryCard: (theme: Theme): SxProps<Theme> => ({
    ...visualHierarchy.interactive.card(theme),
    position: 'relative',
    overflow: 'hidden',
    '&:before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
      backgroundColor: theme.palette.primary.main,
      opacity: 0,
      transition: 'opacity 0.2s ease',
    },
    '&:hover:before': {
      opacity: 1,
    },
  }),

  // Form field design
  formField: (theme: Theme): SxProps<Theme> => ({
    ...visualHierarchy.interactive.input(theme),
    marginBottom: theme.spacing(designTokens.spacing.lg / 8),
    '& .MuiFormLabel-root': {
      fontWeight: designTokens.typography.fontWeights.medium,
    },
  }),

  // Navigation item design
  navItem: (theme: Theme): SxProps<Theme> => ({
    borderRadius: theme.spacing(designTokens.borderRadius.sm / 8),
    marginBottom: theme.spacing(designTokens.spacing.xs / 8),
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: alpha(theme.palette.primary.main, 0.04),
    },
    '&.active': {
      backgroundColor: alpha(theme.palette.primary.main, 0.08),
      color: theme.palette.primary.main,
      fontWeight: designTokens.typography.fontWeights.medium,
    },
  }),

  // Header design
  header: (theme: Theme): SxProps<Theme> => ({
    backgroundColor: theme.palette.background.paper,
    borderBottom: `1px solid ${alpha(theme.palette.divider, 0.12)}`,
    backdropFilter: 'blur(8px)',
    boxShadow: designTokens.shadows.subtle,
  }),

  // Status badge design
  statusBadge: (theme: Theme): SxProps<Theme> => ({
    display: 'inline-flex',
    alignItems: 'center',
    padding: theme.spacing(
      designTokens.spacing.xxs / 8,
      designTokens.spacing.sm / 8
    ),
    borderRadius: theme.spacing(designTokens.borderRadius.full / 8),
    fontSize: theme.typography.caption.fontSize,
    fontWeight: designTokens.typography.fontWeights.medium,
    textTransform: 'uppercase',
    letterSpacing: designTokens.typography.letterSpacing.wide,
  }),
};

// Utility functions
export const designUtils = {
  // Create consistent elevation
  elevation: (level: 1 | 2 | 3 | 4 | 5) => {
    const shadows = [
      designTokens.shadows.subtle,
      designTokens.shadows.soft,
      designTokens.shadows.medium,
      designTokens.shadows.large,
      designTokens.shadows.xl,
    ];
    return {
      boxShadow: shadows[level - 1],
    };
  },

  // Create consistent spacing
  spacing: (size: keyof typeof designTokens.spacing) => (theme: Theme) => ({
    padding: theme.spacing(designTokens.spacing[size] / 8),
  }),

  // Create consistent border radius
  borderRadius: (size: keyof typeof designTokens.borderRadius) => (theme: Theme) => ({
    borderRadius: theme.spacing(designTokens.borderRadius[size] / 8),
  }),

  // Truncate text with ellipsis
  truncateText: (lines: number = 1): SxProps<Theme> => ({
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
  }),

  // Create glass morphism effect
  glassMorphism: (theme: Theme): SxProps<Theme> => ({
    backgroundColor: alpha(theme.palette.background.paper, 0.8),
    backdropFilter: 'blur(10px)',
    border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  }),
};

export default {
  designTokens,
  visualHierarchy,
  responsiveStyles,
  componentPatterns,
  designUtils,
};