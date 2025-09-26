/**
 * Error Boundary Component
 *
 * Comprehensive error boundary implementation for graceful error handling
 * and user feedback when components fail unexpectedly.
 *
 * Features:
 * - React Error Boundary with fallback UI
 * - Error logging and reporting
 * - Retry mechanisms
 * - Different fallback styles (inline, full-page, minimal)
 * - Development vs production error display
 * - Error recovery suggestions
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  AlertTitle,
  Stack,
  Divider,
  IconButton,
  Collapse,
  Paper,
} from '@mui/material';
import {
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  Home as HomeIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  BugReport as BugIcon,
} from '@mui/icons-material';

import { ErrorHandlingService, ErrorSeverity, ErrorCategory } from '../services/ErrorHandlingService';

// Types for error boundary props and state
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetOnPropsChange?: boolean;
  resetKeys?: Array<string | number>;
  isolate?: boolean;
  showErrorDetails?: boolean;
  variant?: 'inline' | 'fullPage' | 'minimal';
  title?: string;
  componentName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string | null;
  retryCount: number;
  showDetails: boolean;
}

/**
 * Main Error Boundary Component
 * Catches JavaScript errors anywhere in the child component tree
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private resetTimeoutId: number | null = null;
  private errorService: ErrorHandlingService;

  constructor(props: ErrorBoundaryProps) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: 0,
      showDetails: false,
    };

    this.errorService = ErrorHandlingService.getInstance();
  }

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const errorId = this.errorService.handleError(
      error,
      ErrorSeverity.HIGH,
      ErrorCategory.COMPONENT,
      {
        component: this.props.componentName || 'ErrorBoundary',
        errorInfo: errorInfo.componentStack,
        retryCount: this.state.retryCount,
      }
    );

    this.setState({
      errorInfo,
      errorId,
    });

    // Call custom error handler if provided
    this.props.onError?.(error, errorInfo);

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🔥 Error Boundary Caught Error');
      console.error('Error:', error);
      console.error('Error Info:', errorInfo);
      console.error('Component Stack:', errorInfo.componentStack);
      console.groupEnd();
    }
  }

  public componentDidUpdate(prevProps: ErrorBoundaryProps) {
    const { resetOnPropsChange, resetKeys } = this.props;
    const { hasError } = this.state;

    // Reset error boundary when resetKeys change
    if (hasError && resetOnPropsChange && resetKeys) {
      const hasResetKeyChanged = resetKeys.some(
        (resetKey, idx) => prevProps.resetKeys?.[idx] !== resetKey
      );

      if (hasResetKeyChanged) {
        this.resetErrorBoundary();
      }
    }
  }

  public componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }
  }

  private resetErrorBoundary = () => {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }

    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: this.state.retryCount + 1,
      showDetails: false,
    });
  };

  private handleRetry = () => {
    if (this.state.retryCount >= 3) {
      // After 3 retries, suggest page refresh
      window.location.reload();
      return;
    }

    this.resetErrorBoundary();
  };

  private handleToggleDetails = () => {
    this.setState((prevState) => ({
      showDetails: !prevState.showDetails,
    }));
  };

  private renderErrorFallback() {
    const { variant = 'fullPage', title, componentName } = this.props;
    const { error, errorInfo, retryCount, showDetails } = this.state;

    const errorTitle = title || `Something went wrong${componentName ? ` in ${componentName}` : ''}`;

    const errorActions = (
      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
        <Button
          variant="contained"
          startIcon={<RefreshIcon />}
          onClick={this.handleRetry}
          size="small"
        >
          {retryCount >= 3 ? 'Reload Page' : 'Try Again'}
        </Button>
        <Button
          variant="outlined"
          startIcon={<HomeIcon />}
          onClick={() => window.location.href = '/'}
          size="small"
        >
          Go Home
        </Button>
        {process.env.NODE_ENV === 'development' && (
          <IconButton
            onClick={this.handleToggleDetails}
            size="small"
            aria-label="Toggle error details"
          >
            {showDetails ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        )}
      </Stack>
    );

    const errorDetails = process.env.NODE_ENV === 'development' && (
      <Collapse in={showDetails}>
        <Box sx={{ mt: 2 }}>
          <Divider sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Error Details:
          </Typography>
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              bgcolor: 'grey.50',
              maxHeight: 300,
              overflow: 'auto',
              fontSize: '0.875rem',
              fontFamily: 'monospace',
            }}
          >
            <Typography component="pre" variant="body2">
              {error?.message}
              {'\n\n'}
              {error?.stack}
              {errorInfo?.componentStack && (
                <>
                  {'\n\nComponent Stack:'}
                  {errorInfo.componentStack}
                </>
              )}
            </Typography>
          </Paper>
        </Box>
      </Collapse>
    );

    // Minimal variant - small inline error
    if (variant === 'minimal') {
      return (
        <Alert
          severity="error"
          action={
            <Button size="small" onClick={this.handleRetry}>
              Retry
            </Button>
          }
          sx={{ m: 1 }}
        >
          {componentName ? `${componentName} failed to load` : 'Component error'}
        </Alert>
      );
    }

    // Inline variant
    if (variant === 'inline') {
      return (
        <Card sx={{ m: 2 }}>
          <CardContent>
            <Alert
              severity="error"
              icon={<BugIcon />}
              sx={{ mb: 2 }}
            >
              <AlertTitle>{errorTitle}</AlertTitle>
              <Typography variant="body2">
                We encountered an unexpected error. Please try refreshing or contact support if the problem persists.
                {retryCount > 0 && ` (Retry ${retryCount}/3)`}
              </Typography>
            </Alert>
            {errorActions}
            {errorDetails}
          </CardContent>
        </Card>
      );
    }

    // Default full page variant
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          p: 3,
          textAlign: 'center',
          bgcolor: 'background.default',
        }}
      >
        <ErrorIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Oops! Something went wrong
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          We're sorry, but something unexpected happened. 
          {retryCount > 0 && ` (Attempt ${retryCount + 1})`}
        </Typography>
        {errorActions}
        {errorDetails}
      </Box>
    );
  }

  public render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return this.renderErrorFallback();
    }

    return this.props.children;
  }
}

/**
 * Higher-order component that wraps a component with an error boundary
 */
export function withErrorBoundary<T extends object>(
  WrappedComponent: React.ComponentType<T>,
  errorBoundaryConfig?: Omit<ErrorBoundaryProps, 'children'>
) {
  const ComponentWithErrorBoundary = (props: T) => {
    return (
      <ErrorBoundary {...errorBoundaryConfig}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };

  ComponentWithErrorBoundary.displayName = 
    `withErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name})`;

  return ComponentWithErrorBoundary;
}

/**
 * Hook to manually trigger error boundary
 * Useful for handling async errors or other non-render errors
 */
export function useErrorBoundary() {
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  const captureError = React.useCallback((error: Error | string) => {
    const errorObject = typeof error === 'string' ? new Error(error) : error;
    setError(errorObject);
  }, []);

  return { captureError };
}

/**
 * Async Error Boundary for handling promise rejections
 */
export function AsyncErrorBoundary({ children, ...props }: ErrorBoundaryProps) {
  React.useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      // You could trigger the error boundary here if needed
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  return <ErrorBoundary {...props}>{children}</ErrorBoundary>;
}

export default ErrorBoundary;
