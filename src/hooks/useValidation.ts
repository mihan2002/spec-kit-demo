/**
 * useValidation Hook
 *
 * A custom React hook that provides comprehensive form validation
 * with real-time feedback, custom rules, and accessibility support.
 *
 * Features:
 * - Real-time validation as user types
 * - Custom validation rules and messages
 * - Field-level and form-level validation
 * - Accessibility features (ARIA attributes)
 * - Debounced validation to reduce performance impact
 * - Async validation support
 * - Validation state tracking
 * - Integration with ValidationService
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { ValidationService } from '../services/ValidationService';
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Validation rule definition
export interface ValidationRule<T = any> {
  name: string;
  validator: (
    value: T,
    formData?: Record<string, any>
  ) => boolean | Promise<boolean>;
  message: string | ((value: T, formData?: Record<string, any>) => string);
  debounceMs?: number;
}

// Field validation state
export interface FieldValidationState {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  isValidating: boolean;
  hasBeenTouched: boolean;
  hasBeenFocused: boolean;
}

// Form validation state
export interface FormValidationState {
  isValid: boolean;
  isValidating: boolean;
  hasErrors: boolean;
  hasWarnings: boolean;
  touchedFields: string[];
  errors: Record<string, string[]>;
  warnings: Record<string, string[]>;
}

// Hook options
export interface UseValidationOptions<T extends Record<string, any>> {
  initialValues?: Partial<T>;
  validationRules?: Partial<Record<keyof T, ValidationRule[]>>;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  validateOnMount?: boolean;
  debounceMs?: number;
  enableWarnings?: boolean;
  customMessages?: Partial<Record<keyof T, Record<string, string>>>;
  onValidationComplete?: (
    isValid: boolean,
    errors: Record<string, string[]>
  ) => void;
}

// Hook return type
export interface UseValidationReturn<T extends Record<string, any>> {
  // Values
  values: T;
  setValues: (values: Partial<T>) => void;
  setValue: (field: keyof T, value: any) => void;
  resetValues: () => void;

  // Validation state
  formState: FormValidationState;
  fieldStates: Record<keyof T, FieldValidationState>;

  // Validation functions
  validateField: (field: keyof T) => Promise<boolean>;
  validateForm: () => Promise<boolean>;
  clearValidation: (field?: keyof T) => void;

  // Field interaction handlers
  handleChange: (
    field: keyof T
  ) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
  handleBlur: (field: keyof T) => (event: React.FocusEvent) => void;
  handleFocus: (field: keyof T) => (event: React.FocusEvent) => void;

  // Utility functions
  getFieldProps: (field: keyof T) => {
    value: any;
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => void;
    onBlur: (event: React.FocusEvent) => void;
    onFocus: (event: React.FocusEvent) => void;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  };
  getErrorId: (field: keyof T) => string;
  getWarningId: (field: keyof T) => string;
}

/**
 * Custom hook for comprehensive form validation
 *
 * @param options Configuration options
 * @returns Validation state and helper functions
 */
export function useValidation<T extends Record<string, any>>(
  options: UseValidationOptions<T> = {}
): UseValidationReturn<T> {
  const {
    initialValues = {} as T,
    validationRules = {},
    validateOnChange = true,
    validateOnBlur = true,
    validateOnMount = false,
    debounceMs = 300,
    enableWarnings = true,
    customMessages = {},
    onValidationComplete,
  } = options;

  // Services
  const validationService = useRef(ValidationService.getInstance()).current;
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // State
  const [values, setValuesState] = useState<T>(initialValues as T);
  const [fieldStates, setFieldStates] = useState<
    Record<keyof T, FieldValidationState>
  >({} as Record<keyof T, FieldValidationState>);
  const [formState, setFormState] = useState<FormValidationState>({
    isValid: true,
    isValidating: false,
    hasErrors: false,
    hasWarnings: false,
    touchedFields: [],
    errors: {},
    warnings: {},
  });

  // Refs
  const debounceTimeouts = useRef<Record<string, NodeJS.Timeout>>({});
  const mountedRef = useRef(true);
  const formIdRef = useRef(`form-${Math.random().toString(36).substr(2, 9)}`);

  // Initialize field states
  useEffect(() => {
    const initialFieldStates: Record<keyof T, FieldValidationState> =
      {} as Record<keyof T, FieldValidationState>;

    Object.keys(initialValues).forEach((key) => {
      const fieldKey = key as keyof T;
      initialFieldStates[fieldKey] = {
        isValid: true,
        errors: [],
        warnings: [],
        isValidating: false,
        hasBeenTouched: false,
        hasBeenFocused: false,
      };
    });

    setFieldStates(initialFieldStates);
  }, [initialValues]);

  // Error handling helper
  const handleValidationError = useCallback(
    (error: Error, field: keyof T, context: Record<string, any> = {}) => {
      errorService.handleError(
        error,
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { field: String(field), ...context }
      );
    },
    [errorService]
  );

  // Update form state based on field states
  const updateFormState = useCallback(() => {
    const fieldStateValues = Object.values(fieldStates);
    const errorEntries = Object.entries(fieldStates);
    const warningEntries = Object.entries(fieldStates);

    const isValidating = fieldStateValues.some((state) => state.isValidating);
    const hasErrors = fieldStateValues.some((state) => state.errors.length > 0);
    const hasWarnings = fieldStateValues.some(
      (state) => state.warnings.length > 0
    );
    const isValid = fieldStateValues.every((state) => state.isValid);
    const touchedFields = errorEntries
      .filter(([, state]) => state.hasBeenTouched)
      .map(([field]) => field);

    const errors: Record<string, string[]> = {};
    const warnings: Record<string, string[]> = {};

    errorEntries.forEach(([field, state]) => {
      if (state.errors.length > 0) {
        errors[field] = state.errors;
      }
    });

    warningEntries.forEach(([field, state]) => {
      if (state.warnings.length > 0) {
        warnings[field] = state.warnings;
      }
    });

    const newFormState: FormValidationState = {
      isValid,
      isValidating,
      hasErrors,
      hasWarnings,
      touchedFields,
      errors,
      warnings,
    };

    setFormState(newFormState);

    if (onValidationComplete && !isValidating) {
      onValidationComplete(isValid, errors);
    }
  }, [fieldStates, onValidationComplete]);

  // Update form state when field states change
  useEffect(() => {
    updateFormState();
  }, [fieldStates, updateFormState]);

  // Validate a single field
  const validateField = useCallback(
    async (field: keyof T): Promise<boolean> => {
      const rules = validationRules[field] || [];
      if (rules.length === 0) return true;

      const value = values[field];

      // Set validating state
      setFieldStates((prev) => ({
        ...prev,
        [field]: {
          ...prev[field],
          isValidating: true,
        },
      }));

      const errors: string[] = [];
      const warnings: string[] = [];

      try {
        for (const rule of rules) {
          try {
            const isValid = await rule.validator(value, values);

            if (!isValid) {
              const message =
                typeof rule.message === 'function'
                  ? rule.message(value, values)
                  : rule.message;

              // Use custom message if available
              const customMessage = customMessages[field]?.[rule.name];
              const finalMessage = customMessage || message;

              // Determine if it's a warning or error based on rule name or severity
              if (
                rule.name.startsWith('warning_') ||
                rule.name.includes('warning')
              ) {
                if (enableWarnings) {
                  warnings.push(finalMessage);
                }
              } else {
                errors.push(finalMessage);
              }
            }
          } catch (ruleError) {
            handleValidationError(
              ruleError instanceof Error
                ? ruleError
                : new Error(String(ruleError)),
              field,
              { rule: rule.name, value }
            );

            errors.push(`Validation error: ${rule.name}`);
          }
        }

        // Additional validation using ValidationService for common patterns
        try {
          if (field === 'email' && typeof value === 'string' && value) {
            const emailValidation = validationService.validateEmail(value);
            if (!emailValidation.isValid) {
              errors.push(...emailValidation.errors);
            }
          }

          if (field === 'password' && typeof value === 'string' && value) {
            const passwordValidation =
              validationService.validatePassword(value);
            if (!passwordValidation.isValid) {
              errors.push(...passwordValidation.errors);
            }
          }

          if (
            (field === 'title' || field === 'content') &&
            typeof value === 'string'
          ) {
            const textValidation = validationService.validateText(value, {
              minLength: field === 'title' ? 1 : 0,
              maxLength: field === 'title' ? 200 : 10000,
            });
            if (!textValidation.isValid) {
              errors.push(...textValidation.errors);
            }
          }
        } catch (serviceError) {
          handleValidationError(
            serviceError instanceof Error
              ? serviceError
              : new Error(String(serviceError)),
            field,
            { operation: 'validationService' }
          );
        }
      } catch (validationError) {
        handleValidationError(
          validationError instanceof Error
            ? validationError
            : new Error(String(validationError)),
          field,
          { operation: 'validateField' }
        );
        errors.push('Validation failed');
      }

      const isValid = errors.length === 0;

      if (mountedRef.current) {
        setFieldStates((prev) => ({
          ...prev,
          [field]: {
            ...prev[field],
            isValid,
            errors,
            warnings,
            isValidating: false,
          },
        }));
      }

      return isValid;
    },
    [
      values,
      validationRules,
      customMessages,
      enableWarnings,
      validationService,
      handleValidationError,
    ]
  );

  // Validate entire form
  const validateForm = useCallback(async (): Promise<boolean> => {
    const fields = Object.keys(validationRules) as (keyof T)[];
    const validationPromises = fields.map((field) => validateField(field));

    const results = await Promise.all(validationPromises);
    return results.every((result) => result);
  }, [validationRules, validateField]);

  // Clear validation for field or entire form
  const clearValidation = useCallback(
    (field?: keyof T) => {
      if (field) {
        setFieldStates((prev) => ({
          ...prev,
          [field]: {
            ...prev[field],
            isValid: true,
            errors: [],
            warnings: [],
            isValidating: false,
          },
        }));
      } else {
        const clearedStates: Record<keyof T, FieldValidationState> =
          {} as Record<keyof T, FieldValidationState>;

        Object.keys(fieldStates).forEach((key) => {
          const fieldKey = key as keyof T;
          clearedStates[fieldKey] = {
            ...fieldStates[fieldKey],
            isValid: true,
            errors: [],
            warnings: [],
            isValidating: false,
          };
        });

        setFieldStates(clearedStates);
      }
    },
    [fieldStates]
  );

  // Set all values
  const setValues = useCallback((newValues: Partial<T>) => {
    setValuesState((prev) => ({ ...prev, ...newValues }));
  }, []);

  // Set single value
  const setValue = useCallback(
    (field: keyof T, value: any) => {
      setValuesState((prev) => ({ ...prev, [field]: value }));

      // Validate on change if enabled
      if (validateOnChange) {
        const rule = validationRules[field]?.[0];
        const debounceTime = rule?.debounceMs || debounceMs;

        // Clear existing timeout
        if (debounceTimeouts.current[String(field)]) {
          clearTimeout(debounceTimeouts.current[String(field)]);
        }

        // Set new timeout
        debounceTimeouts.current[String(field)] = setTimeout(() => {
          validateField(field);
        }, debounceTime);
      }
    },
    [validateOnChange, validationRules, debounceMs, validateField]
  );

  // Reset values
  const resetValues = useCallback(() => {
    setValuesState(initialValues as T);
    clearValidation();
  }, [initialValues, clearValidation]);

  // Event handlers
  const handleChange = useCallback(
    (field: keyof T) => {
      return (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
      ) => {
        const value = event.target.value;
        setValue(field, value);

        // Mark as touched
        setFieldStates((prev) => ({
          ...prev,
          [field]: {
            ...prev[field],
            hasBeenTouched: true,
          },
        }));
      };
    },
    [setValue]
  );

  const handleBlur = useCallback(
    (field: keyof T) => {
      return (event: React.FocusEvent) => {
        // Mark as touched
        setFieldStates((prev) => ({
          ...prev,
          [field]: {
            ...prev[field],
            hasBeenTouched: true,
          },
        }));

        // Validate on blur if enabled
        if (validateOnBlur) {
          validateField(field);
        }
      };
    },
    [validateOnBlur, validateField]
  );

  const handleFocus = useCallback((field: keyof T) => {
    return (event: React.FocusEvent) => {
      // Mark as focused
      setFieldStates((prev) => ({
        ...prev,
        [field]: {
          ...prev[field],
          hasBeenFocused: true,
        },
      }));
    };
  }, []);

  // Utility functions
  const getFieldProps = useCallback(
    (field: keyof T) => {
      const fieldState = fieldStates[field];
      const hasErrors = fieldState?.errors.length > 0;

      return {
        value: values[field] || '',
        onChange: handleChange(field),
        onBlur: handleBlur(field),
        onFocus: handleFocus(field),
        'aria-invalid': hasErrors,
        'aria-describedby': hasErrors ? getErrorId(field) : undefined,
      };
    },
    [values, fieldStates, handleChange, handleBlur, handleFocus]
  );

  const getErrorId = useCallback((field: keyof T): string => {
    return `${formIdRef.current}-${String(field)}-error`;
  }, []);

  const getWarningId = useCallback((field: keyof T): string => {
    return `${formIdRef.current}-${String(field)}-warning`;
  }, []);

  // Validate on mount if enabled
  useEffect(() => {
    if (validateOnMount) {
      validateForm();
    }
  }, [validateOnMount, validateForm]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      Object.values(debounceTimeouts.current).forEach((timeout) => {
        clearTimeout(timeout);
      });
    };
  }, []);

  return {
    // Values
    values,
    setValues,
    setValue,
    resetValues,

    // Validation state
    formState,
    fieldStates,

    // Validation functions
    validateField,
    validateForm,
    clearValidation,

    // Event handlers
    handleChange,
    handleBlur,
    handleFocus,

    // Utility functions
    getFieldProps,
    getErrorId,
    getWarningId,
  };
}

// Convenience hook for simple validation
export function useFormValidation<T extends Record<string, any>>(
  initialValues: T,
  rules: Partial<Record<keyof T, ValidationRule[]>>
) {
  return useValidation({
    initialValues,
    validationRules: rules,
    validateOnChange: true,
    validateOnBlur: true,
  });
}

// Export types for external use
export type {
  UseValidationOptions,
  UseValidationReturn,
  ValidationRule,
  FieldValidationState,
  FormValidationState,
};
