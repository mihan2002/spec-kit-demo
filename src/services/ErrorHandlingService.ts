/**
 * ErrorHandlingService - Centralized error handling and logging system
 *
 * Features:
 * - Centralized error logging with different severity levels
 * - Error categorization and tracking
 * - User-friendly error messages
 * - Error reporting and analytics
 * - Error recovery suggestions
 * - Development vs production error handling
 */

import { StorageService } from './StorageService';

// Error severity levels
export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

// Error categories for better organization
export enum ErrorCategory {
  VALIDATION = 'validation',
  STORAGE = 'storage',
  NETWORK = 'network',
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  BUSINESS_LOGIC = 'business_logic',
  UI = 'ui',
  SYSTEM = 'system',
  UNKNOWN = 'unknown',
}

// Structured error log entry
export interface ErrorLogEntry {
  id: string;
  timestamp: Date;
  message: string;
  originalError?: Error;
  severity: ErrorSeverity;
  category: ErrorCategory;
  context?: Record<string, any>;
  stackTrace?: string;
  userAgent?: string;
  url?: string;
  userId?: string;
  sessionId?: string;
  resolved?: boolean;
  resolvedAt?: Date;
  resolvedBy?: string;
  recoveryAction?: string;
}

// Error handling configuration
export interface ErrorHandlingConfig {
  maxLogEntries: number;
  enableConsoleLogging: boolean;
  enableRemoteLogging: boolean;
  logLevel: ErrorSeverity;
  enableStackTrace: boolean;
  enableUserContext: boolean;
  enableRetry: boolean;
  retryAttempts: number;
  retryDelay: number;
}

// User-friendly error messages mapping
const ERROR_MESSAGES: Record<string, string> = {
  // Storage errors
  STORAGE_QUOTA_EXCEEDED:
    'Storage space is full. Please free up space or contact support.',
  STORAGE_ACCESS_DENIED:
    'Unable to access local storage. Please check your browser settings.',
  STORAGE_CORRUPTED:
    'Local data appears to be corrupted. Data recovery may be needed.',

  // Validation errors
  VALIDATION_REQUIRED_FIELD: 'Please fill in all required fields.',
  VALIDATION_INVALID_FORMAT: 'Please enter data in the correct format.',
  VALIDATION_LENGTH_EXCEEDED: 'Text is too long. Please shorten your entry.',
  VALIDATION_INVALID_DATE: 'Please enter a valid date.',

  // Network errors
  NETWORK_CONNECTION_FAILED:
    'Unable to connect to server. Please check your internet connection.',
  NETWORK_TIMEOUT: 'Request timed out. Please try again.',
  NETWORK_SERVER_ERROR: 'Server error occurred. Please try again later.',

  // Authentication errors
  AUTH_TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
  AUTH_INVALID_CREDENTIALS: 'Invalid username or password.',
  AUTH_ACCESS_DENIED: 'You do not have permission to access this resource.',

  // Business logic errors
  ENTRY_NOT_FOUND: 'Diary entry not found.',
  ENTRY_ALREADY_EXISTS: 'An entry for this date already exists.',
  SETTINGS_INVALID: 'Invalid settings configuration.',

  // Generic errors
  UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.',
  SYSTEM_ERROR:
    'System error occurred. Please contact support if the problem persists.',
};

/**
 * Centralized Error Handling Service
 * Provides comprehensive error handling, logging, and recovery mechanisms
 */
export class ErrorHandlingService {
  private static instance: ErrorHandlingService | null = null;
  private storageService: StorageService;
  private config: ErrorHandlingConfig;
  private sessionId: string;

  private constructor() {
    this.storageService = StorageService.getInstance();
    this.sessionId = this.generateSessionId();

    // Default configuration
    this.config = {
      maxLogEntries: 1000,
      enableConsoleLogging: true,
      enableRemoteLogging: false,
      logLevel: ErrorSeverity.LOW,
      enableStackTrace: true,
      enableUserContext: true,
      enableRetry: true,
      retryAttempts: 3,
      retryDelay: 1000,
    };

    // Load configuration from storage
    this.loadConfiguration();

    // Set up global error handlers
    this.setupGlobalErrorHandlers();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ErrorHandlingService {
    if (!ErrorHandlingService.instance) {
      ErrorHandlingService.instance = new ErrorHandlingService();
    }
    return ErrorHandlingService.instance;
  }

  /**
   * Configure error handling settings
   */
  public configure(config: Partial<ErrorHandlingConfig>): void {
    this.config = { ...this.config, ...config };
    this.storageService.setItem('errorHandling.config', this.config);
  }

  /**
   * Handle and log an error
   */
  public handleError(
    error: Error | string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    category: ErrorCategory = ErrorCategory.UNKNOWN,
    context?: Record<string, any>
  ): ErrorLogEntry {
    const errorEntry: ErrorLogEntry = {
      id: this.generateErrorId(),
      timestamp: new Date(),
      message: typeof error === 'string' ? error : error.message,
      originalError: typeof error === 'object' ? error : undefined,
      severity,
      category,
      context: context || {},
      stackTrace:
        this.config.enableStackTrace && typeof error === 'object'
          ? error.stack
          : undefined,
      userAgent:
        typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      sessionId: this.sessionId,
      resolved: false,
    };

    // Add user context if enabled
    if (this.config.enableUserContext) {
      errorEntry.context = {
        ...errorEntry.context,
        timestamp: Date.now(),
        viewport:
          typeof window !== 'undefined'
            ? {
                width: window.innerWidth,
                height: window.innerHeight,
              }
            : undefined,
      };
    }

    // Log to storage
    this.logError(errorEntry);

    // Console logging
    if (this.config.enableConsoleLogging && this.shouldLog(severity)) {
      this.consoleLog(errorEntry);
    }

    // Remote logging (if enabled)
    if (this.config.enableRemoteLogging) {
      this.remoteLog(errorEntry).catch((remoteError) => {
        console.warn('Failed to send error to remote logging:', remoteError);
      });
    }

    return errorEntry;
  }

  /**
   * Handle error with automatic retry mechanism
   */
  public async handleErrorWithRetry<T>(
    operation: () => Promise<T>,
    maxAttempts: number = this.config.retryAttempts,
    delay: number = this.config.retryDelay,
    context?: Record<string, any>
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (attempt === maxAttempts) {
          // Final attempt failed, log the error
          this.handleError(
            lastError,
            ErrorSeverity.HIGH,
            ErrorCategory.SYSTEM,
            { ...context, attempts: attempt, finalAttempt: true }
          );
          throw lastError;
        }

        // Log retry attempt
        this.handleError(lastError, ErrorSeverity.LOW, ErrorCategory.SYSTEM, {
          ...context,
          attempt,
          maxAttempts,
          retrying: true,
        });

        // Wait before retry
        await new Promise((resolve) => setTimeout(resolve, delay * attempt));
      }
    }

    throw lastError!;
  }

  /**
   * Get user-friendly error message
   */
  public getUserFriendlyMessage(
    error: Error | string,
    category?: ErrorCategory
  ): string {
    const errorMessage = typeof error === 'string' ? error : error.message;

    // Try to find a matching user-friendly message
    for (const [key, friendlyMessage] of Object.entries(ERROR_MESSAGES)) {
      if (
        errorMessage.includes(key) ||
        errorMessage.toLowerCase().includes(key.toLowerCase())
      ) {
        return friendlyMessage;
      }
    }

    // Category-based fallback messages
    if (category) {
      switch (category) {
        case ErrorCategory.VALIDATION:
          return 'Please check your input and try again.';
        case ErrorCategory.STORAGE:
          return 'There was a problem saving your data. Please try again.';
        case ErrorCategory.NETWORK:
          return 'Network error. Please check your connection and try again.';
        case ErrorCategory.AUTHENTICATION:
          return 'Authentication error. Please log in again.';
        default:
          return ERROR_MESSAGES.UNKNOWN_ERROR;
      }
    }

    return ERROR_MESSAGES.UNKNOWN_ERROR;
  }

  /**
   * Get all error logs
   */
  public getErrorLogs(filters?: {
    severity?: ErrorSeverity;
    category?: ErrorCategory;
    startDate?: Date;
    endDate?: Date;
    resolved?: boolean;
  }): ErrorLogEntry[] {
    const logs = this.storageService.getItem<ErrorLogEntry[]>(
      'errorHandling.logs',
      []
    );

    if (!filters) {
      return logs;
    }

    return logs.filter((log) => {
      if (filters.severity && log.severity !== filters.severity) {
        return false;
      }

      if (filters.category && log.category !== filters.category) {
        return false;
      }

      if (filters.startDate && log.timestamp < filters.startDate) {
        return false;
      }

      if (filters.endDate && log.timestamp > filters.endDate) {
        return false;
      }

      if (filters.resolved !== undefined && log.resolved !== filters.resolved) {
        return false;
      }

      return true;
    });
  }

  /**
   * Mark error as resolved
   */
  public resolveError(
    errorId: string,
    resolvedBy?: string,
    recoveryAction?: string
  ): boolean {
    const logs = this.storageService.getItem<ErrorLogEntry[]>(
      'errorHandling.logs',
      []
    );
    const errorIndex = logs.findIndex((log) => log.id === errorId);

    if (errorIndex === -1) {
      return false;
    }

    logs[errorIndex] = {
      ...logs[errorIndex],
      resolved: true,
      resolvedAt: new Date(),
      resolvedBy,
      recoveryAction,
    };

    this.storageService.setItem('errorHandling.logs', logs);
    return true;
  }

  /**
   * Get error statistics
   */
  public getErrorStatistics(): {
    totalErrors: number;
    errorsBySeverity: Record<ErrorSeverity, number>;
    errorsByCategory: Record<ErrorCategory, number>;
    recentErrors: number;
    resolvedErrors: number;
    unresolvedErrors: number;
  } {
    const logs = this.getErrorLogs();
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const stats = {
      totalErrors: logs.length,
      errorsBySeverity: {} as Record<ErrorSeverity, number>,
      errorsByCategory: {} as Record<ErrorCategory, number>,
      recentErrors: 0,
      resolvedErrors: 0,
      unresolvedErrors: 0,
    };

    // Initialize counters
    Object.values(ErrorSeverity).forEach((severity) => {
      stats.errorsBySeverity[severity] = 0;
    });

    Object.values(ErrorCategory).forEach((category) => {
      stats.errorsByCategory[category] = 0;
    });

    // Calculate statistics
    logs.forEach((log) => {
      stats.errorsBySeverity[log.severity]++;
      stats.errorsByCategory[log.category]++;

      if (log.timestamp > oneDayAgo) {
        stats.recentErrors++;
      }

      if (log.resolved) {
        stats.resolvedErrors++;
      } else {
        stats.unresolvedErrors++;
      }
    });

    return stats;
  }

  /**
   * Clear all error logs
   */
  public clearLogs(): void {
    this.storageService.removeItem('errorHandling.logs');
  }

  /**
   * Clear old error logs (keep only recent ones)
   */
  public clearOldLogs(daysToKeep: number = 30): number {
    const logs = this.getErrorLogs();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const recentLogs = logs.filter((log) => log.timestamp > cutoffDate);
    const removedCount = logs.length - recentLogs.length;

    this.storageService.setItem('errorHandling.logs', recentLogs);

    return removedCount;
  }

  /**
   * Export error logs for analysis
   */
  public exportLogs(): string {
    const logs = this.getErrorLogs();
    const statistics = this.getErrorStatistics();

    const exportData = {
      exportedAt: new Date().toISOString(),
      sessionId: this.sessionId,
      statistics,
      logs: logs.map((log) => ({
        ...log,
        timestamp: log.timestamp.toISOString(),
        resolvedAt: log.resolvedAt?.toISOString(),
      })),
    };

    return JSON.stringify(exportData, null, 2);
  }

  // Private methods

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private loadConfiguration(): void {
    const savedConfig = this.storageService.getItem<
      Partial<ErrorHandlingConfig>
    >('errorHandling.config');
    if (savedConfig) {
      this.config = { ...this.config, ...savedConfig };
    }
  }

  private setupGlobalErrorHandlers(): void {
    // Handle unhandled promise rejections
    if (typeof window !== 'undefined') {
      window.addEventListener('unhandledrejection', (event) => {
        this.handleError(
          event.reason instanceof Error
            ? event.reason
            : new Error(String(event.reason)),
          ErrorSeverity.HIGH,
          ErrorCategory.SYSTEM,
          { type: 'unhandledPromiseRejection' }
        );
      });

      // Handle global errors
      window.addEventListener('error', (event) => {
        this.handleError(
          event.error || new Error(event.message),
          ErrorSeverity.HIGH,
          ErrorCategory.SYSTEM,
          {
            type: 'globalError',
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
          }
        );
      });
    }
  }

  private shouldLog(severity: ErrorSeverity): boolean {
    const severityLevels = {
      [ErrorSeverity.LOW]: 0,
      [ErrorSeverity.MEDIUM]: 1,
      [ErrorSeverity.HIGH]: 2,
      [ErrorSeverity.CRITICAL]: 3,
    };

    return severityLevels[severity] >= severityLevels[this.config.logLevel];
  }

  private logError(errorEntry: ErrorLogEntry): void {
    try {
      const logs = this.storageService.getItem<ErrorLogEntry[]>(
        'errorHandling.logs',
        []
      );

      // Add new error
      logs.push(errorEntry);

      // Maintain max log entries
      if (logs.length > this.config.maxLogEntries) {
        logs.splice(0, logs.length - this.config.maxLogEntries);
      }

      this.storageService.setItem('errorHandling.logs', logs);
    } catch (storageError) {
      console.error('Failed to log error to storage:', storageError);
    }
  }

  private consoleLog(errorEntry: ErrorLogEntry): void {
    const logMethod = this.getConsoleMethod(errorEntry.severity);
    const prefix = `[${errorEntry.severity.toUpperCase()}][${errorEntry.category}]`;

    logMethod(`${prefix} ${errorEntry.message}`, {
      id: errorEntry.id,
      timestamp: errorEntry.timestamp,
      context: errorEntry.context,
      stackTrace: errorEntry.stackTrace,
    });
  }

  private getConsoleMethod(severity: ErrorSeverity): typeof console.log {
    switch (severity) {
      case ErrorSeverity.LOW:
        return console.debug;
      case ErrorSeverity.MEDIUM:
        return console.log;
      case ErrorSeverity.HIGH:
        return console.warn;
      case ErrorSeverity.CRITICAL:
        return console.error;
      default:
        return console.log;
    }
  }

  private async remoteLog(errorEntry: ErrorLogEntry): Promise<void> {
    // In a real application, this would send the error to a remote logging service
    // For now, we'll just simulate the API call
    const payload = {
      ...errorEntry,
      timestamp: errorEntry.timestamp.toISOString(),
      resolvedAt: errorEntry.resolvedAt?.toISOString(),
    };

    // Simulate API call
    await new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() > 0.1) {
          // 90% success rate simulation
          resolve(payload);
        } else {
          reject(new Error('Remote logging service unavailable'));
        }
      }, 100);
    });
  }
}

// Export singleton instance
export const errorHandler = ErrorHandlingService.getInstance();

// Export utility functions for common error scenarios
export const handleValidationError = (
  error: Error | string,
  context?: Record<string, any>
) =>
  errorHandler.handleError(
    error,
    ErrorSeverity.MEDIUM,
    ErrorCategory.VALIDATION,
    context
  );

export const handleStorageError = (
  error: Error | string,
  context?: Record<string, any>
) =>
  errorHandler.handleError(
    error,
    ErrorSeverity.HIGH,
    ErrorCategory.STORAGE,
    context
  );

export const handleNetworkError = (
  error: Error | string,
  context?: Record<string, any>
) =>
  errorHandler.handleError(
    error,
    ErrorSeverity.MEDIUM,
    ErrorCategory.NETWORK,
    context
  );

export const handleCriticalError = (
  error: Error | string,
  context?: Record<string, any>
) =>
  errorHandler.handleError(
    error,
    ErrorSeverity.CRITICAL,
    ErrorCategory.SYSTEM,
    context
  );
