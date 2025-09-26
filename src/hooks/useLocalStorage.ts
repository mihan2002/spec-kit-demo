/**
 * useLocalStorage Hook
 *
 * A custom React hook that provides a localStorage abstraction with automatic
 * serialization/deserialization, error handling, and React state synchronization.
 *
 * Features:
 * - Automatic JSON serialization/deserialization
 * - Type-safe with TypeScript generics
 * - Error handling for storage failures
 * - State synchronization across components
 * - SSR-safe (handles server-side rendering)
 * - Storage event listening for cross-tab synchronization
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { StorageService } from '../services/StorageService';
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Hook options interface
export interface UseLocalStorageOptions<T> {
  serializer?: {
    stringify: (value: T) => string;
    parse: (value: string) => T;
  };
  syncAcrossTabs?: boolean;
  onError?: (error: Error) => void;
  validateOnLoad?: (value: unknown) => value is T;
}

// Hook return type
export interface UseLocalStorageReturn<T> {
  value: T;
  setValue: (value: T | ((prev: T) => T)) => void;
  removeValue: () => void;
  loading: boolean;
  error: Error | null;
  isSSR: boolean;
}

/**
 * Custom hook for localStorage management with React state synchronization
 *
 * @param key Storage key
 * @param defaultValue Default value if key doesn't exist
 * @param options Optional configuration
 * @returns Object with value, setter, remover, and metadata
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  options: UseLocalStorageOptions<T> = {}
): UseLocalStorageReturn<T> {
  const {
    serializer = {
      stringify: JSON.stringify,
      parse: JSON.parse,
    },
    syncAcrossTabs = true,
    onError,
    validateOnLoad,
  } = options;

  // Services
  const storageService = useRef(StorageService.getInstance()).current;
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // State
  const [value, setValue] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isSSR, setIsSSR] = useState(typeof window === 'undefined');

  // Track if component is mounted to prevent state updates after unmount
  const mountedRef = useRef(true);

  // Error handling helper
  const handleError = useCallback(
    (error: Error, context: Record<string, any> = {}) => {
      const errorEntry = errorService.handleError(
        error,
        ErrorSeverity.MEDIUM,
        ErrorCategory.STORAGE,
        { key, ...context }
      );

      setError(error);

      if (onError) {
        onError(error);
      }

      return errorEntry;
    },
    [key, onError, errorService]
  );

  // Read value from localStorage
  const readValue = useCallback((): T => {
    if (isSSR) {
      return defaultValue;
    }

    try {
      const item = storageService.getItem(key);

      if (item === null) {
        return defaultValue;
      }

      // If we have a string, try to parse it
      if (typeof item === 'string') {
        const parsed = serializer.parse(item);

        // Validate the loaded value if validator is provided
        if (validateOnLoad && !validateOnLoad(parsed)) {
          console.warn(
            `useLocalStorage: Validation failed for key "${key}", using default value`
          );
          return defaultValue;
        }

        return parsed;
      }

      // If item is already parsed (from StorageService), validate if needed
      if (validateOnLoad && !validateOnLoad(item)) {
        console.warn(
          `useLocalStorage: Validation failed for key "${key}", using default value`
        );
        return defaultValue;
      }

      return item;
    } catch (error) {
      handleError(error instanceof Error ? error : new Error(String(error)), {
        operation: 'readValue',
      });
      return defaultValue;
    }
  }, [
    key,
    defaultValue,
    serializer,
    validateOnLoad,
    storageService,
    isSSR,
    handleError,
  ]);

  // Write value to localStorage
  const writeValue = useCallback(
    (valueToStore: T) => {
      if (isSSR) {
        console.warn(
          'useLocalStorage: Cannot write to localStorage during SSR'
        );
        return;
      }

      try {
        storageService.setItem(key, valueToStore);

        // Clear any previous errors
        if (error) {
          setError(null);
        }
      } catch (error) {
        handleError(error instanceof Error ? error : new Error(String(error)), {
          operation: 'writeValue',
          value: valueToStore,
        });
      }
    },
    [key, storageService, isSSR, handleError, error]
  );

  // Remove value from localStorage
  const removeValue = useCallback(() => {
    if (isSSR) {
      console.warn(
        'useLocalStorage: Cannot remove from localStorage during SSR'
      );
      return;
    }

    try {
      storageService.removeItem(key);

      if (mountedRef.current) {
        setValue(defaultValue);
        if (error) {
          setError(null);
        }
      }
    } catch (error) {
      handleError(error instanceof Error ? error : new Error(String(error)), {
        operation: 'removeValue',
      });
    }
  }, [key, defaultValue, storageService, isSSR, handleError, error]);

  // Setter function (supports functional updates)
  const setStoredValue = useCallback(
    (valueOrFunction: T | ((prev: T) => T)) => {
      try {
        const valueToStore =
          valueOrFunction instanceof Function
            ? valueOrFunction(value)
            : valueOrFunction;

        writeValue(valueToStore);

        if (mountedRef.current) {
          setValue(valueToStore);
        }
      } catch (error) {
        handleError(error instanceof Error ? error : new Error(String(error)), {
          operation: 'setStoredValue',
          value: valueOrFunction,
        });
      }
    },
    [value, writeValue, handleError]
  );

  // Initialize value from localStorage on mount
  useEffect(() => {
    // Check if we're in the browser
    if (typeof window !== 'undefined') {
      setIsSSR(false);

      try {
        const initialValue = readValue();

        if (mountedRef.current) {
          setValue(initialValue);
          setLoading(false);
        }
      } catch (error) {
        handleError(error instanceof Error ? error : new Error(String(error)), {
          operation: 'initialization',
        });

        if (mountedRef.current) {
          setLoading(false);
        }
      }
    } else {
      // Server-side rendering
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [readValue, handleError]);

  // Listen for storage changes across tabs
  useEffect(() => {
    if (!syncAcrossTabs || isSSR) {
      return;
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && mountedRef.current) {
        try {
          if (e.newValue === null) {
            setValue(defaultValue);
          } else {
            const newValue = serializer.parse(e.newValue);

            // Validate the new value if validator is provided
            if (validateOnLoad && !validateOnLoad(newValue)) {
              console.warn(
                `useLocalStorage: Storage event validation failed for key "${key}"`
              );
              return;
            }

            setValue(newValue);
          }

          // Clear error if storage event was successful
          if (error) {
            setError(null);
          }
        } catch (error) {
          handleError(
            error instanceof Error ? error : new Error(String(error)),
            { operation: 'storageEventHandler', eventValue: e.newValue }
          );
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [
    key,
    defaultValue,
    serializer,
    validateOnLoad,
    syncAcrossTabs,
    isSSR,
    error,
    handleError,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    value,
    setValue: setStoredValue,
    removeValue,
    loading,
    error,
    isSSR,
  };
}

// Convenience hooks for common use cases

/**
 * Hook for storing simple strings
 */
export function useLocalStorageString(key: string, defaultValue: string = '') {
  return useLocalStorage(key, defaultValue, {
    serializer: {
      stringify: (value: string) => value,
      parse: (value: string) => value,
    },
  });
}

/**
 * Hook for storing numbers
 */
export function useLocalStorageNumber(key: string, defaultValue: number = 0) {
  return useLocalStorage(key, defaultValue, {
    validateOnLoad: (value): value is number =>
      typeof value === 'number' && !isNaN(value),
  });
}

/**
 * Hook for storing booleans
 */
export function useLocalStorageBoolean(
  key: string,
  defaultValue: boolean = false
) {
  return useLocalStorage(key, defaultValue, {
    validateOnLoad: (value): value is boolean => typeof value === 'boolean',
  });
}

/**
 * Hook for storing arrays with type safety
 */
export function useLocalStorageArray<T>(key: string, defaultValue: T[] = []) {
  return useLocalStorage(key, defaultValue, {
    validateOnLoad: (value): value is T[] => Array.isArray(value),
  });
}

// Export types for external use
export type { UseLocalStorageOptions, UseLocalStorageReturn };
