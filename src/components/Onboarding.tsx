import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Card,
  CardContent,
  IconButton,
  Fab,
  Chip,
  LinearProgress,
  Fade,
  Slide,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Close as CloseIcon,
  NavigateNext as NextIcon,
  NavigateBefore as BackIcon,
  PlayArrow as StartIcon,
  Check as CompleteIcon,
  Lightbulb as TipIcon,
  Create as WriteIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  Bookmark as BookmarkIcon,
} from '@mui/icons-material';

// Design system
import { visualHierarchy, designTokens, componentPatterns } from '../utils/designSystem';
import { animationUtils, animationPresets } from '../utils/animationUtils';

// Types
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  content: React.ReactNode;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  target?: string; // CSS selector for highlighting elements
  position?: 'center' | 'top' | 'bottom' | 'left' | 'right';
}

export interface OnboardingFlow {
  id: string;
  title: string;
  description: string;
  steps: OnboardingStep[];
  skippable?: boolean;
  autoStart?: boolean;
}

export interface OnboardingProps {
  flows: OnboardingFlow[];
  currentFlow?: string;
  onComplete?: (flowId: string) => void;
  onSkip?: (flowId: string) => void;
  onClose?: () => void;
  open?: boolean;
  showProgress?: boolean;
}

// Default onboarding flows
export const defaultOnboardingFlows: OnboardingFlow[] = [
  {
    id: 'welcome',
    title: 'Welcome to Your Personal Diary',
    description: 'Let us show you around and help you get started',
    skippable: true,
    autoStart: true,
    steps: [
      {
        id: 'welcome-intro',
        title: 'Welcome! 👋',
        description: 'Your personal space for thoughts and memories',
        content: (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <Typography variant="h4" gutterBottom>
              Welcome to Your Diary
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              This is your private space to capture thoughts, memories, and experiences. 
              Let's take a quick tour to help you get started.
            </Typography>
            <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center', gap: 2 }}>
              <Chip icon={<WriteIcon />} label="Write Entries" variant="outlined" />
              <Chip icon={<SearchIcon />} label="Search & Find" variant="outlined" />
              <Chip icon={<BookmarkIcon />} label="Organize" variant="outlined" />
            </Box>
          </Box>
        ),
        icon: <WriteIcon />,
      },
      {
        id: 'navigation',
        title: 'Navigation',
        description: 'Learn how to navigate your diary',
        content: (
          <Box>
            <Typography variant="body1" paragraph>
              Use the menu button (☰) to access:
            </Typography>
            <Box component="ul" sx={{ pl: 3 }}>
              <Typography component="li" variant="body2" gutterBottom>
                <strong>All Entries</strong> - View and manage your diary entries
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                <strong>Search</strong> - Find specific entries quickly
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                <strong>Tags</strong> - Organize entries by topics
              </Typography>
              <Typography component="li" variant="body2">
                <strong>Settings</strong> - Customize your diary experience
              </Typography>
            </Box>
          </Box>
        ),
        icon: <SearchIcon />,
        target: '[aria-label="open drawer"]',
        position: 'right',
      },
      {
        id: 'creating-entries',
        title: 'Creating Entries',
        description: 'Start writing your first entry',
        content: (
          <Box>
            <Typography variant="body1" paragraph>
              Click the blue + button to create a new entry. You can:
            </Typography>
            <Box component="ul" sx={{ pl: 3 }}>
              <Typography component="li" variant="body2" gutterBottom>
                Add a title and write your thoughts
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                Tag entries for easy organization
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                Set the mood or add metadata
              </Typography>
              <Typography component="li" variant="body2">
                Your entries are automatically saved
              </Typography>
            </Box>
          </Box>
        ),
        icon: <WriteIcon />,
        target: '[aria-label="create new entry"]',
        position: 'left',
      },
      {
        id: 'features',
        title: 'Key Features',
        description: 'Discover what makes this diary special',
        content: (
          <Box>
            <Typography variant="h6" gutterBottom>
              Your diary includes:
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%', 
                  bgcolor: 'primary.light', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  🔒
                </Box>
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold">
                    Private & Secure
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Your entries are stored locally and privately
                  </Typography>
                </Box>
              </Box>
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%', 
                  bgcolor: 'success.light', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  💾
                </Box>
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold">
                    Auto-Save
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Never lose your thoughts - everything saves automatically
                  </Typography>
                </Box>
              </Box>
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: '50%', 
                  bgcolor: 'warning.light', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  🎨
                </Box>
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold">
                    Customizable
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Dark/light themes and accessibility options
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        ),
        icon: <TipIcon />,
      },
      {
        id: 'get-started',
        title: 'Ready to Begin!',
        description: 'Start your diary journey',
        content: (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <Typography variant="h5" gutterBottom>
              You're All Set! 🎉
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              You now know the basics of using your diary. Ready to write your first entry?
            </Typography>
            <Box sx={{ mt: 3 }}>
              <Button
                variant="contained"
                startIcon={<WriteIcon />}
                size="large"
                onClick={() => {
                  // This will be handled by the parent component
                  console.log('Navigate to create entry');
                }}
                sx={{
                  borderRadius: 3,
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                }}
              >
                Write My First Entry
              </Button>
            </Box>
          </Box>
        ),
        icon: <CompleteIcon />,
        action: {
          label: 'Create Entry',
          onClick: () => console.log('Navigate to create'),
        },
      },
    ],
  },
  {
    id: 'advanced-features',
    title: 'Advanced Features',
    description: 'Explore powerful diary features',
    skippable: true,
    steps: [
      {
        id: 'search-tips',
        title: 'Search & Filter',
        description: 'Find entries quickly',
        content: (
          <Box>
            <Typography variant="body1" paragraph>
              Use the search bar to find entries by:
            </Typography>
            <Box component="ul" sx={{ pl: 3 }}>
              <Typography component="li" variant="body2" gutterBottom>
                Keywords in title or content
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                Tags (use #tagname)
              </Typography>
              <Typography component="li" variant="body2" gutterBottom>
                Date ranges
              </Typography>
              <Typography component="li" variant="body2">
                Mood or custom metadata
              </Typography>
            </Box>
          </Box>
        ),
        icon: <SearchIcon />,
      },
      {
        id: 'keyboard-shortcuts',
        title: 'Keyboard Shortcuts',
        description: 'Work faster with shortcuts',
        content: (
          <Box>
            <Typography variant="body1" paragraph>
              Speed up your diary writing:
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              <Typography variant="body2"><strong>Ctrl+N</strong></Typography>
              <Typography variant="body2">New Entry</Typography>
              <Typography variant="body2"><strong>Ctrl+S</strong></Typography>
              <Typography variant="body2">Save Entry</Typography>
              <Typography variant="body2"><strong>Ctrl+F</strong></Typography>
              <Typography variant="body2">Search</Typography>
              <Typography variant="body2"><strong>Ctrl+[</strong></Typography>
              <Typography variant="body2">Open Menu</Typography>
            </Box>
          </Box>
        ),
        icon: <SettingsIcon />,
      },
    ],
  },
];

// Onboarding component
export const Onboarding: React.FC<OnboardingProps> = ({
  flows = defaultOnboardingFlows,
  currentFlow,
  onComplete,
  onSkip,
  onClose,
  open = false,
  showProgress = true,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [activeFlowId, setActiveFlowId] = useState<string>(currentFlow || '');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const activeFlow = flows.find(flow => flow.id === activeFlowId);
  const currentStep = activeFlow?.steps[currentStepIndex];
  const isLastStep = currentStepIndex === (activeFlow?.steps.length || 0) - 1;
  const isFirstStep = currentStepIndex === 0;

  // Auto-start first flow if needed
  useEffect(() => {
    if (open && !activeFlowId && flows.length > 0) {
      const autoStartFlow = flows.find(flow => flow.autoStart);
      if (autoStartFlow) {
        setActiveFlowId(autoStartFlow.id);
      }
    }
  }, [open, activeFlowId, flows]);

  const handleNext = useCallback(() => {
    if (activeFlow && currentStepIndex < activeFlow.steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else if (activeFlow) {
      // Flow completed
      setCompleted(prev => new Set(prev).add(activeFlow.id));
      onComplete?.(activeFlow.id);
    }
  }, [activeFlow, currentStepIndex, onComplete]);

  const handleBack = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  }, [currentStepIndex]);

  const handleSkip = useCallback(() => {
    if (activeFlow) {
      onSkip?.(activeFlow.id);
    }
  }, [activeFlow, onSkip]);

  const handleClose = useCallback(() => {
    setActiveFlowId('');
    setCurrentStepIndex(0);
    onClose?.();
  }, [onClose]);

  if (!open || !activeFlow) {
    return null;
  }

  const progress = ((currentStepIndex + 1) / activeFlow.steps.length) * 100;

  return (
    <Dialog
      open={open}
      maxWidth="md"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : designTokens.borderRadius.lg,
          ...componentPatterns.header(theme),
          ...animationUtils.respectsReducedMotion(
            animationPresets.modalEnter()
          ),
        },
      }}
      BackdropProps={{
        sx: {
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(4px)',
        },
      }}
    >
      {/* Header */}
      <DialogTitle
        sx={{
          ...visualHierarchy.layout.spaceBetween(),
          ...visualHierarchy.containers.section(theme),
          pb: 1,
        }}
      >
        <Box>
          <Typography
            variant="h5"
            sx={visualHierarchy.typography.sectionTitle(theme)}
          >
            {activeFlow.title}
          </Typography>
          <Typography
            variant="body2"
            sx={visualHierarchy.typography.caption(theme)}
          >
            Step {currentStepIndex + 1} of {activeFlow.steps.length}
          </Typography>
        </Box>
        
        <IconButton
          onClick={handleClose}
          size="small"
          sx={{
            ...animationPresets.iconButtonHover(),
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Progress bar */}
      {showProgress && (
        <Box sx={{ px: 3, pb: 2 }}>
          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{
              height: 6,
              borderRadius: 3,
              backgroundColor: theme.palette.action.hover,
              '& .MuiLinearProgress-bar': {
                borderRadius: 3,
                backgroundColor: theme.palette.primary.main,
                transition: 'transform 0.4s ease',
              },
            }}
          />
        </Box>
      )}

      {/* Content */}
      <DialogContent
        sx={{
          ...visualHierarchy.containers.section(theme),
          minHeight: 400,
        }}
      >
        <Fade in={true} timeout={300}>
          <Box>
            {/* Step header */}
            <Box
              sx={{
                ...visualHierarchy.layout.row('sm')(theme),
                mb: designTokens.spacing.lg / 8,
              }}
            >
              {currentStep?.icon && (
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    backgroundColor: theme.palette.primary.light,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: theme.palette.primary.contrastText,
                    flexShrink: 0,
                  }}
                >
                  {currentStep.icon}
                </Box>
              )}
              
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="h6"
                  sx={visualHierarchy.typography.cardTitle(theme)}
                >
                  {currentStep?.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={visualHierarchy.typography.subtitle(theme)}
                >
                  {currentStep?.description}
                </Typography>
              </Box>
            </Box>

            {/* Step content */}
            <Card
              sx={{
                ...componentPatterns.entryCard(theme),
                mb: designTokens.spacing.lg / 8,
              }}
            >
              <CardContent>
                {currentStep?.content}
              </CardContent>
            </Card>
          </Box>
        </Fade>
      </DialogContent>

      {/* Actions */}
      <DialogActions
        sx={{
          ...visualHierarchy.layout.spaceBetween(),
          px: 3,
          pb: 3,
        }}
      >
        <Box>
          {activeFlow.skippable && (
            <Button
              onClick={handleSkip}
              color="inherit"
              sx={visualHierarchy.interactive.button.text(theme)}
            >
              Skip Tour
            </Button>
          )}
        </Box>

        <Box sx={visualHierarchy.layout.row('sm')(theme)}>
          <Button
            onClick={handleBack}
            disabled={isFirstStep}
            startIcon={<BackIcon />}
            sx={visualHierarchy.interactive.button.secondary(theme)}
          >
            Back
          </Button>
          
          <Button
            onClick={handleNext}
            variant="contained"
            endIcon={isLastStep ? <CompleteIcon /> : <NextIcon />}
            sx={visualHierarchy.interactive.button.primary(theme)}
          >
            {isLastStep ? 'Complete' : 'Next'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

// Hook for managing onboarding state
export const useOnboarding = (flows: OnboardingFlow[] = defaultOnboardingFlows) => {
  const [currentFlow, setCurrentFlow] = useState<string>('');
  const [completedFlows, setCompletedFlows] = useState<Set<string>>(
    new Set(JSON.parse(localStorage.getItem('diary-onboarding-completed') || '[]'))
  );
  const [isOpen, setIsOpen] = useState(false);

  const startOnboarding = useCallback((flowId?: string) => {
    const targetFlow = flowId || flows.find(f => f.autoStart)?.id || flows[0]?.id;
    if (targetFlow) {
      setCurrentFlow(targetFlow);
      setIsOpen(true);
    }
  }, [flows]);

  const completeFlow = useCallback((flowId: string) => {
    const newCompleted = new Set(completedFlows).add(flowId);
    setCompletedFlows(newCompleted);
    localStorage.setItem(
      'diary-onboarding-completed',
      JSON.stringify(Array.from(newCompleted))
    );
    setIsOpen(false);
    setCurrentFlow('');
  }, [completedFlows]);

  const skipFlow = useCallback((flowId: string) => {
    completeFlow(flowId); // Treat skip as complete
  }, [completeFlow]);

  const closeOnboarding = useCallback(() => {
    setIsOpen(false);
    setCurrentFlow('');
  }, []);

  const resetOnboarding = useCallback(() => {
    setCompletedFlows(new Set());
    localStorage.removeItem('diary-onboarding-completed');
  }, []);

  const isFlowCompleted = useCallback((flowId: string) => {
    return completedFlows.has(flowId);
  }, [completedFlows]);

  const shouldShowOnboarding = useCallback(() => {
    return !isFlowCompleted('welcome');
  }, [isFlowCompleted]);

  return {
    currentFlow,
    isOpen,
    completedFlows: Array.from(completedFlows),
    startOnboarding,
    completeFlow,
    skipFlow,
    closeOnboarding,
    resetOnboarding,
    isFlowCompleted,
    shouldShowOnboarding,
  };
};

export default Onboarding;