import { useValidation, ValidationRule } from './useValidation';

export function useFormValidation<T extends Record<string, any>>(
  initialValues: T,
  rules?: Partial<Record<keyof T, ValidationRule[]>>
) {
  return useValidation({
    initialValues,
    validationRules: rules || {},
    validateOnChange: true,
    validateOnBlur: true,
  });
}
