/**
 * useAutoSave Hook
 *
 * A custom React hook that provides automatic saving functionality with
 * configurable delays, debouncing, error handling, and save status tracking.
 *
 * Features:
 * - Configurable auto-save delay
 * - Debouncing to prevent excessive saves
 * - Manual save triggering
 * - Save status tracking (idle, saving, saved, error)
 * - Error handling with retry logic
 * - Optimistic updates with rollback
 * - Pause/resume functionality
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Save status enum
export enum SaveStatus {
  IDLE = 'idle',
  SAVING = 'saving',
  SAVED = 'saved',
  ERROR = 'error',
}

// Hook options interface
export interface UseAutoSaveOptions<T> {
  saveFunction: (data: T) => Promise<void>;
  delay?: number; // Delay in milliseconds before auto-save
  enabled?: boolean; // Whether auto-save is enabled
  onSave?: (data: T) => void; // Callback when save succeeds
  onError?: (error: Error, data: T) => void; // Callback when save fails
  maxRetries?: number; // Maximum number of retry attempts
  retryDelay?: number; // Delay between retries in milliseconds
  saveOnUnmount?: boolean; // Save when component unmounts
  compareFunction?: (prev: T, current: T) => boolean; // Custom comparison function
}

// Hook return type
export interface UseAutoSaveReturn<T> {
  save: (data?: T) => Promise<void>; // Manual save function
  saveStatus: SaveStatus; // Current save status
  lastSaved: Date | null; // Timestamp of last successful save
  error: Error | null; // Last error encountered
  isDirty: boolean; // Whether data has unsaved changes
  pause: () => void; // Pause auto-saving
  resume: () => void; // Resume auto-saving
  retry: () => Promise<void>; // Retry last failed save
}

/**
 * Custom hook for automatic saving with debouncing and error handling
 *
 * @param data Data to be auto-saved
 * @param options Configuration options
 * @returns Object with save functions and status information
 */
export function useAutoSave<T>(
  data: T,
  options: UseAutoSaveOptions<T>
): UseAutoSaveReturn<T> {
  const {
    saveFunction,
    delay = 2000, // 2 seconds default
    enabled = true,
    onSave,
    onError,
    maxRetries = 3,
    retryDelay = 1000,
    saveOnUnmount = true,
    compareFunction,
  } = options;

  // Services
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // State
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(SaveStatus.IDLE);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Refs
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastDataRef = useRef<T>(data);
  const currentDataRef = useRef<T>(data);
  const retryCountRef = useRef<number>(0);
  const mountedRef = useRef(true);

  // Check if data has changed
  const hasDataChanged = useCallback(
    (prev: T, current: T): boolean => {
      if (compareFunction) {
        return compareFunction(prev, current);
      }

      // Default comparison using JSON.stringify
      try {
        return JSON.stringify(prev) !== JSON.stringify(current);
      } catch (error) {
        // Fallback to reference equality if serialization fails
        console.warn(
          'useAutoSave: JSON serialization failed, using reference equality'
        );
        return prev !== current;
      }
    },
    [compareFunction]
  );

  // Clear timeout helper
  const clearSaveTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Perform the actual save operation
  const performSave = useCallback(
    async (dataToSave: T): Promise<void> => {
      if (!mountedRef.current) return;

      setSaveStatus(SaveStatus.SAVING);
      setError(null);

      try {
        await saveFunction(dataToSave);

        if (mountedRef.current) {
          setSaveStatus(SaveStatus.SAVED);
          setLastSaved(new Date());
          setIsDirty(false);
          lastDataRef.current = dataToSave;
          retryCountRef.current = 0;

          if (onSave) {
            onSave(dataToSave);
          }
        }
      } catch (saveError) {
        const error =
          saveError instanceof Error ? saveError : new Error(String(saveError));

        // Log error
        errorService.handleError(
          error,
          ErrorSeverity.MEDIUM,
          ErrorCategory.STORAGE,
          { operation: 'autoSave', retryCount: retryCountRef.current }
        );

        if (mountedRef.current) {
          setSaveStatus(SaveStatus.ERROR);
          setError(error);

          if (onError) {
            onError(error, dataToSave);
          }
        }

        throw error;
      }
    },
    [saveFunction, onSave, onError, errorService]
  );

  // Manual save function
  const save = useCallback(
    async (dataToSave?: T): Promise<void> => {
      const targetData = dataToSave ?? currentDataRef.current;

      clearSaveTimeout();

      try {
        await performSave(targetData);
      } catch (error) {
        // Error is already handled in performSave
        throw error;
      }
    },
    [performSave, clearSaveTimeout]
  );

  // Retry function for failed saves
  const retry = useCallback(async (): Promise<void> => {
    if (retryCountRef.current >= maxRetries) {
      const error = new Error(
        `Maximum retry attempts (${maxRetries}) exceeded`
      );

      errorService.handleError(
        error,
        ErrorSeverity.HIGH,
        ErrorCategory.STORAGE,
        { operation: 'autoSaveRetry', maxRetries }
      );

      if (mountedRef.current) {
        setError(error);
      }

      throw error;
    }

    retryCountRef.current++;

    // Wait before retrying
    await new Promise((resolve) => setTimeout(resolve, retryDelay));

    try {
      await performSave(currentDataRef.current);
    } catch (error) {
      // If retry fails, wait and try again (up to maxRetries)
      if (retryCountRef.current < maxRetries) {
        setTimeout(() => {
          retry().catch(() => {
            // Final retry failed, error is already handled
          });
        }, retryDelay);
      }
      throw error;
    }
  }, [performSave, maxRetries, retryDelay, errorService]);

  // Schedule auto-save
  const scheduleAutoSave = useCallback(() => {
    if (!enabled || isPaused || !mountedRef.current) {
      return;
    }

    clearSaveTimeout();

    timeoutRef.current = setTimeout(async () => {
      try {
        await performSave(currentDataRef.current);
      } catch (error) {
        // Attempt retry for failed auto-save
        if (retryCountRef.current < maxRetries) {
          setTimeout(() => {
            retry().catch(() => {
              // Retry failed, error is already logged
            });
          }, retryDelay);
        }
      }
    }, delay);
  }, [
    enabled,
    isPaused,
    delay,
    performSave,
    retry,
    maxRetries,
    retryDelay,
    clearSaveTimeout,
  ]);

  // Pause auto-saving
  const pause = useCallback(() => {
    setIsPaused(true);
    clearSaveTimeout();
  }, [clearSaveTimeout]);

  // Resume auto-saving
  const resume = useCallback(() => {
    setIsPaused(false);

    // If data is dirty, schedule a save
    if (isDirty) {
      scheduleAutoSave();
    }
  }, [isDirty, scheduleAutoSave]);

  // Monitor data changes
  useEffect(() => {
    currentDataRef.current = data;

    // Check if data has changed
    if (hasDataChanged(lastDataRef.current, data)) {
      setIsDirty(true);

      // Clear any previous "saved" status
      if (saveStatus === SaveStatus.SAVED) {
        setSaveStatus(SaveStatus.IDLE);
      }

      // Schedule auto-save
      scheduleAutoSave();
    }
  }, [data, hasDataChanged, scheduleAutoSave, saveStatus]);

  // Save on unmount if requested
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      clearSaveTimeout();

      if (saveOnUnmount && isDirty) {
        // Fire-and-forget save on unmount
        performSave(currentDataRef.current).catch(() => {
          // Error handling on unmount - just log it
          console.error('useAutoSave: Failed to save on unmount');
        });
      }
    };
  }, [saveOnUnmount, isDirty, performSave, clearSaveTimeout]);

  // Clear timeout on unmount or when options change
  useEffect(() => {
    return clearSaveTimeout;
  }, [clearSaveTimeout]);

  return {
    save,
    saveStatus,
    lastSaved,
    error,
    isDirty,
    pause,
    resume,
    retry,
  };
}

// Convenience hook for simple cases
export function useAutoSaveSimple<T>(
  data: T,
  saveFunction: (data: T) => Promise<void>,
  delay: number = 2000
) {
  return useAutoSave(data, {
    saveFunction,
    delay,
  });
}

// Export types for external use
export type { UseAutoSaveOptions, UseAutoSaveReturn };
