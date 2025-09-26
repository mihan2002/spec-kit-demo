/**
 * Enhanced Tooltip System
 * 
 * Comprehensive tooltip and contextual help components for providing
 * user guidance throughout the application interface.
 *
 * Features:
 * - Smart tooltip positioning and overflow handling
 * - Contextual help with rich content support
 * - Interactive tooltips with actions
 * - Keyboard accessible tooltips
 * - Tour/onboarding integration
 * - Customizable themes and animations
 * - Mobile-friendly touch interactions
 */

import React, { useState, useRef, useEffect, ReactNode } from 'react';
import {
  Tooltip as MuiTooltip,
  TooltipProps,
  Box,
  Typography,
  IconButton,
  Button,
  Card,
  CardContent,
  Fade,
  Popper,
  ClickAwayListener,
  Paper,
  Divider,
  Stack,
  Chip,
} from '@mui/material';
import {
  Help as HelpIcon,
  Info as InfoIcon,
  Close as CloseIcon,
  KeyboardArrowRight as NextIcon,
  KeyboardArrowLeft as PrevIcon,
  Lightbulb as TipIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  CheckCircle as SuccessIcon,
} from '@mui/icons-material';

// Enhanced tooltip variant types
export type TooltipVariant = 'default' | 'info' | 'warning' | 'error' | 'success' | 'tip';

// Tooltip with rich content support
export interface EnhancedTooltipProps extends Omit<TooltipProps, 'title'> {
  title?: ReactNode;
  content?: ReactNode;
  variant?: TooltipVariant;
  showIcon?: boolean;
  maxWidth?: number | string;
  interactive?: boolean;
  showArrow?: boolean;
  delay?: number;
  keyboardShortcut?: string;
  actions?: Array<{
    label: string;
    onClick: () => void;
    variant?: 'text' | 'outlined' | 'contained';
  }>;
}

/**
 * Enhanced Tooltip with rich content and variants
 */
export const EnhancedTooltip: React.FC<EnhancedTooltipProps> = ({
  children,
  title,
  content,
  variant = 'default',
  showIcon = false,
  maxWidth = 300,
  interactive = false,
  showArrow = true,
  delay = 0,
  keyboardShortcut,
  actions,
  ...props
}) => {
  const getVariantIcon = () => {
    switch (variant) {
      case 'info': return <InfoIcon fontSize="small" />;
      case 'warning': return <WarningIcon fontSize="small" />;
      case 'error': return <ErrorIcon fontSize="small" />;
      case 'success': return <SuccessIcon fontSize="small" />;
      case 'tip': return <TipIcon fontSize="small" />;
      default: return null;
    }
  };

  const getVariantColor = () => {
    switch (variant) {
      case 'info': return 'info.main';
      case 'warning': return 'warning.main';
      case 'error': return 'error.main';
      case 'success': return 'success.main';
      case 'tip': return 'secondary.main';
      default: return 'text.primary';
    }
  };

  const tooltipContent = (
    <Box sx={{ maxWidth, p: content || actions ? 1 : 0 }}>
      {title && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: content ? 1 : 0 }}>
          {showIcon && (
            <Box sx={{ color: getVariantColor() }}>
              {getVariantIcon()}
            </Box>
          )}
          <Typography variant="subtitle2" component="div">
            {title}
          </Typography>
          {keyboardShortcut && (
            <Chip
              label={keyboardShortcut}
              size="small"
              variant="outlined"
              sx={{
                ml: 'auto',
                fontSize: '0.75rem',
                height: 20,
              }}
            />
          )}
        </Box>
      )}
      
      {content && (
        <Typography variant="body2" color="text.secondary">
          {content}
        </Typography>
      )}
      
      {actions && actions.length > 0 && (
        <Box sx={{ mt: 1, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          {actions.map((action, index) => (
            <Button
              key={index}
              size="small"
              variant={action.variant || 'text'}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </Box>
      )}
    </Box>
  );

  return (
    <MuiTooltip
      title={tooltipContent}
      arrow={showArrow}
      interactive={interactive}
      enterDelay={delay}
      componentsProps={{
        tooltip: {
          sx: {
            bgcolor: 'background.paper',
            color: 'text.primary',
            border: 1,
            borderColor: 'divider',
            boxShadow: 2,
            '& .MuiTooltip-arrow': {
              color: 'background.paper',
              '&::before': {
                border: 1,
                borderColor: 'divider',
              },
            },
          },
        },
      }}
      {...props}
    >
      {children}
    </MuiTooltip>
  );
};

// Help button with contextual information
export interface HelpButtonProps {
  title?: string;
  content: ReactNode;
  variant?: TooltipVariant;
  size?: 'small' | 'medium' | 'large';
  placement?: TooltipProps['placement'];
}

export const HelpButton: React.FC<HelpButtonProps> = ({
  title = 'Help',
  content,
  variant = 'info',
  size = 'small',
  placement = 'top',
}) => {
  return (
    <EnhancedTooltip
      title={title}
      content={content}
      variant={variant}
      showIcon
      placement={placement}
      interactive
    >
      <IconButton size={size} sx={{ opacity: 0.7, '&:hover': { opacity: 1 } }}>
        <HelpIcon fontSize={size} />
      </IconButton>
    </EnhancedTooltip>
  );
};

// Interactive popover for complex help content
export interface HelpPopoverProps {
  children: ReactNode;
  title?: string;
  content: ReactNode;
  actions?: Array<{
    label: string;
    onClick: () => void;
    variant?: 'text' | 'outlined' | 'contained';
    color?: 'primary' | 'secondary';
  }>;
  maxWidth?: number;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export const HelpPopover: React.FC<HelpPopoverProps> = ({
  children,
  title,
  content,
  actions,
  maxWidth = 400,
  placement = 'bottom',
}) => {
  const [open, setOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
    setOpen(!open);
  };

  const handleClose = () => {
    setOpen(false);
    setAnchorEl(null);
  };

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        handleClose();
      }
    };

    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [open]);

  return (
    <>
      <Box onClick={handleClick} sx={{ cursor: 'pointer', display: 'inline-block' }}>
        {children}
      </Box>
      
      <Popper
        open={open}
        anchorEl={anchorEl}
        placement={placement}
        transition
        modifiers={[
          {
            name: 'preventOverflow',
            options: {
              boundary: 'viewport',
            },
          },
        ]}
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={200}>
            <Paper
              ref={popoverRef}
              elevation={3}
              sx={{
                maxWidth,
                border: 1,
                borderColor: 'divider',
                mt: 1,
              }}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <Card>
                  <CardContent sx={{ p: 2 }}>
                    {title && (
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="subtitle1" component="h3">
                          {title}
                        </Typography>
                        <IconButton size="small" onClick={handleClose}>
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    )}
                    
                    {content && (
                      <Typography variant="body2" color="text.secondary" paragraph>
                        {content}
                      </Typography>
                    )}
                    
                    {actions && actions.length > 0 && (
                      <>
                        <Divider sx={{ my: 1 }} />
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          {actions.map((action, index) => (
                            <Button
                              key={index}
                              size="small"
                              variant={action.variant || 'text'}
                              color={action.color}
                              onClick={() => {
                                action.onClick();
                                handleClose();
                              }}
                            >
                              {action.label}
                            </Button>
                          ))}
                        </Stack>
                      </>
                    )}
                  </CardContent>
                </Card>
              </ClickAwayListener>
            </Paper>
          </Fade>
        )}
      </Popper>
    </>
  );
};

// Feature tour/onboarding tooltip
export interface TourStep {
  target?: string;
  title: string;
  content: ReactNode;
  placement?: TooltipProps['placement'];
  optional?: boolean;
}

export interface FeatureTourProps {
  steps: TourStep[];
  open: boolean;
  onClose: () => void;
  onComplete?: () => void;
  currentStep?: number;
  showProgress?: boolean;
}

export const FeatureTour: React.FC<FeatureTourProps> = ({
  steps,
  open,
  onClose,
  onComplete,
  currentStep: externalCurrentStep,
  showProgress = true,
}) => {
  const [currentStep, setCurrentStep] = useState(externalCurrentStep || 0);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const step = steps[currentStep];

  useEffect(() => {
    if (open && step?.target) {
      const targetElement = document.querySelector(step.target);
      setAnchorEl(targetElement as HTMLElement);
    }
  }, [open, currentStep, step]);

  useEffect(() => {
    if (externalCurrentStep !== undefined) {
      setCurrentStep(externalCurrentStep);
    }
  }, [externalCurrentStep]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete?.();
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    onClose();
  };

  if (!open || !step) return null;

  const tourContent = (
    <Box sx={{ maxWidth: 350, p: 2 }}>
      {showProgress && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Step {currentStep + 1} of {steps.length}
          </Typography>
          <Box
            sx={{
              width: '100%',
              height: 4,
              bgcolor: 'action.hover',
              borderRadius: 2,
              mt: 0.5,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                width: `${((currentStep + 1) / steps.length) * 100}%`,
                height: '100%',
                bgcolor: 'primary.main',
                borderRadius: 2,
                transition: 'width 0.3s ease',
              }}
            />
          </Box>
        </Box>
      )}

      <Typography variant="h6" gutterBottom>
        {step.title}
      </Typography>

      <Typography variant="body2" color="text.secondary" paragraph>
        {step.content}
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button size="small" onClick={handleSkip} sx={{ opacity: 0.7 }}>
          Skip Tour
        </Button>

        <Box sx={{ display: 'flex', gap: 1 }}>
          {currentStep > 0 && (
            <Button
              size="small"
              startIcon={<PrevIcon />}
              onClick={handlePrev}
            >
              Previous
            </Button>
          )}
          
          <Button
            size="small"
            variant="contained"
            endIcon={currentStep < steps.length - 1 ? <NextIcon /> : undefined}
            onClick={handleNext}
          >
            {currentStep < steps.length - 1 ? 'Next' : 'Finish'}
          </Button>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Popper
      open={open && !!anchorEl}
      anchorEl={anchorEl}
      placement={step.placement || 'bottom'}
      transition
      modifiers={[
        {
          name: 'preventOverflow',
          options: {
            boundary: 'viewport',
            padding: 8,
          },
        },
        {
          name: 'flip',
          options: {
            fallbackPlacements: ['top', 'right', 'left'],
          },
        },
      ]}
    >
      {({ TransitionProps }) => (
        <Fade {...TransitionProps} timeout={200}>
          <Paper
            elevation={8}
            sx={{
              border: 2,
              borderColor: 'primary.main',
              mt: 1,
            }}
          >
            {tourContent}
          </Paper>
        </Fade>
      )}
    </Popper>
  );
};

// Quick action tooltips for common operations
export const ActionTooltip: React.FC<{
  action: string;
  shortcut?: string;
  description?: string;
  children: ReactNode;
}> = ({ action, shortcut, description, children }) => {
  return (
    <EnhancedTooltip
      title={action}
      content={description}
      keyboardShortcut={shortcut}
      showIcon={false}
      delay={500}
    >
      {children}
    </EnhancedTooltip>
  );
};

export default EnhancedTooltip;