/**
 * UUID and ID Generation Utilities
 *
 * Comprehensive identifier generation utilities for the diary application.
 * Provides UUID generation, short IDs, custom formats, and collision detection
 * with TypeScript safety and performance optimization.
 *
 * Features:
 * - RFC 4122 compliant UUID v4 generation
 * - Short ID generation for user-friendly identifiers
 * - Custom ID formats with prefixes and patterns
 * - Collision detection and retry mechanisms
 * - Timestamp-based IDs for ordered sequences
 * - Base62 encoding for compact representations
 * - Validation and parsing of various ID formats
 */

import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// ID format types
export type IdFormat =
  | 'uuid' // Standard UUID v4
  | 'short' // Short alphanumeric ID
  | 'timestamp' // Timestamp-based ID
  | 'prefixed' // ID with custom prefix
  | 'sequential' // Sequential numeric ID
  | 'custom'; // Custom pattern-based ID

// ID generation options
export interface IdOptions {
  format?: IdFormat;
  length?: number;
  prefix?: string;
  separator?: string;
  includeTimestamp?: boolean;
  customPattern?: string;
  charset?: string;
  caseSensitive?: boolean;
}

// Short ID configuration
export interface ShortIdConfig {
  length: number;
  alphabet: string;
  excludeAmbiguous: boolean;
  includeNumbers: boolean;
  includeUppercase: boolean;
  includeLowercase: boolean;
}

// ID validation result
export interface IdValidationResult {
  isValid: boolean;
  format?: IdFormat;
  errors: string[];
  metadata?: {
    timestamp?: number;
    prefix?: string;
    checksum?: string;
  };
}

// Sequential ID state
interface SequentialState {
  counter: number;
  prefix: string;
  lastReset: number;
}

/**
 * IdUtils class providing comprehensive ID generation and management
 */
export class IdUtils {
  private static instance: IdUtils;
  private errorService = ErrorHandlingService.getInstance();
  private generatedIds = new Set<string>();
  private sequentialStates = new Map<string, SequentialState>();

  // Character sets for different ID formats
  private readonly CHARSET_ALPHANUMERIC =
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  private readonly CHARSET_ALPHA_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  private readonly CHARSET_ALPHA_LOWER = 'abcdefghijklmnopqrstuvwxyz';
  private readonly CHARSET_NUMERIC = '0123456789';
  private readonly CHARSET_BASE62 =
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  private readonly CHARSET_URL_SAFE =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  // Exclude ambiguous characters by default
  private readonly CHARSET_UNAMBIGUOUS =
    '23456789ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';

  // UUID validation regex
  private readonly UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): IdUtils {
    if (!IdUtils.instance) {
      IdUtils.instance = new IdUtils();
    }
    return IdUtils.instance;
  }

  /**
   * Generate a new ID based on the specified format and options
   *
   * @param options ID generation options
   * @returns Generated ID
   */
  generateId(options: IdOptions = {}): string {
    try {
      const {
        format = 'uuid',
        length = 12,
        prefix = '',
        separator = '-',
        includeTimestamp = false,
        customPattern = '',
        charset = this.CHARSET_UNAMBIGUOUS,
        caseSensitive = true,
      } = options;

      let id: string;
      let attempts = 0;
      const maxAttempts = 10;

      do {
        switch (format) {
          case 'uuid':
            id = this.generateUuidV4();
            break;
          case 'short':
            id = this.generateShortId(length, charset);
            break;
          case 'timestamp':
            id = this.generateTimestampId(options);
            break;
          case 'prefixed':
            id = this.generatePrefixedId(prefix, length, separator, charset);
            break;
          case 'sequential':
            id = this.generateSequentialId(prefix, separator);
            break;
          case 'custom':
            id = this.generateCustomId(customPattern, charset);
            break;
          default:
            id = this.generateUuidV4();
        }

        attempts++;

        // Check for collisions if tracking is enabled
        if (this.generatedIds.size < 10000) {
          // Prevent memory issues
          if (!this.generatedIds.has(caseSensitive ? id : id.toLowerCase())) {
            this.generatedIds.add(caseSensitive ? id : id.toLowerCase());
            break;
          }
        } else {
          // Clear old IDs periodically
          this.generatedIds.clear();
          break;
        }
      } while (attempts < maxAttempts);

      if (attempts >= maxAttempts) {
        throw new Error('Failed to generate unique ID after maximum attempts');
      }

      return id;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.MEDIUM,
        ErrorCategory.GENERATION,
        { options }
      );

      // Fallback to timestamp-based ID
      return `fallback-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    }
  }

  /**
   * Generate a standard UUID v4
   *
   * @returns UUID v4 string
   */
  generateUuidV4(): string {
    try {
      // Use crypto.randomUUID if available (modern browsers)
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
      }

      // Fallback implementation
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.GENERATION,
        { operation: 'generateUuidV4' }
      );

      // Final fallback
      return `${Date.now()}-${Math.random().toString(16).substr(2)}`;
    }
  }

  /**
   * Generate a short alphanumeric ID
   *
   * @param length Length of the ID
   * @param charset Character set to use
   * @returns Short ID string
   */
  generateShortId(
    length: number = 8,
    charset: string = this.CHARSET_UNAMBIGUOUS
  ): string {
    try {
      if (length <= 0) {
        throw new Error('ID length must be positive');
      }

      let result = '';

      // Use crypto.getRandomValues if available for better randomness
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const array = new Uint8Array(length);
        crypto.getRandomValues(array);

        for (let i = 0; i < length; i++) {
          result += charset.charAt(array[i] % charset.length);
        }
      } else {
        // Fallback to Math.random
        for (let i = 0; i < length; i++) {
          result += charset.charAt(Math.floor(Math.random() * charset.length));
        }
      }

      return result;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.GENERATION,
        { length, charset: charset.substring(0, 20) }
      );

      // Fallback
      return Math.random().toString(36).substr(2, length);
    }
  }

  /**
   * Generate a timestamp-based ID
   *
   * @param options ID generation options
   * @returns Timestamp-based ID
   */
  generateTimestampId(options: IdOptions = {}): string {
    try {
      const {
        length = 6,
        prefix = '',
        separator = '-',
        charset = this.CHARSET_BASE62,
      } = options;

      const timestamp = Date.now();
      const timestampBase62 = this.encodeBase62(timestamp);
      const randomSuffix = this.generateShortId(length, charset);

      let id = timestampBase62;

      if (randomSuffix) {
        id += separator + randomSuffix;
      }

      if (prefix) {
        id = prefix + separator + id;
      }

      return id;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.GENERATION,
        { options }
      );

      return `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    }
  }

  /**
   * Generate a prefixed ID
   *
   * @param prefix ID prefix
   * @param length Length of random part
   * @param separator Separator between prefix and random part
   * @param charset Character set for random part
   * @returns Prefixed ID
   */
  generatePrefixedId(
    prefix: string,
    length: number = 8,
    separator: string = '-',
    charset: string = this.CHARSET_UNAMBIGUOUS
  ): string {
    const randomPart = this.generateShortId(length, charset);
    return prefix ? `${prefix}${separator}${randomPart}` : randomPart;
  }

  /**
   * Generate a sequential ID with optional prefix
   *
   * @param prefix Optional prefix
   * @param separator Separator between prefix and number
   * @returns Sequential ID
   */
  generateSequentialId(prefix: string = '', separator: string = '-'): string {
    const key = prefix || 'default';

    if (!this.sequentialStates.has(key)) {
      this.sequentialStates.set(key, {
        counter: 1,
        prefix,
        lastReset: Date.now(),
      });
    }

    const state = this.sequentialStates.get(key)!;
    const currentId = state.counter++;

    // Reset counter daily to prevent overflow
    const oneDayMs = 24 * 60 * 60 * 1000;
    if (Date.now() - state.lastReset > oneDayMs) {
      state.counter = 1;
      state.lastReset = Date.now();
    }

    return prefix
      ? `${prefix}${separator}${currentId.toString().padStart(6, '0')}`
      : currentId.toString().padStart(6, '0');
  }

  /**
   * Generate ID based on custom pattern
   *
   * @param pattern Pattern string (e.g., "XXXX-NNNN-XXXX")
   * @param charset Character set for replacements
   * @returns Custom formatted ID
   */
  generateCustomId(
    pattern: string,
    charset: string = this.CHARSET_ALPHANUMERIC
  ): string {
    try {
      if (!pattern) {
        return this.generateShortId();
      }

      return pattern.replace(/[XxNnAa]/g, (char) => {
        switch (char) {
          case 'X': // Random alphanumeric (uppercase)
            return this.CHARSET_ALPHA_UPPER.charAt(
              Math.floor(Math.random() * this.CHARSET_ALPHA_UPPER.length)
            );
          case 'x': // Random alphanumeric (lowercase)
            return this.CHARSET_ALPHA_LOWER.charAt(
              Math.floor(Math.random() * this.CHARSET_ALPHA_LOWER.length)
            );
          case 'N': // Random number
          case 'n':
            return this.CHARSET_NUMERIC.charAt(
              Math.floor(Math.random() * this.CHARSET_NUMERIC.length)
            );
          case 'A': // Random from charset (uppercase bias)
          case 'a': // Random from charset (lowercase bias)
            return charset.charAt(Math.floor(Math.random() * charset.length));
          default:
            return char;
        }
      });
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.GENERATION,
        { pattern, charset: charset.substring(0, 20) }
      );

      return this.generateShortId();
    }
  }

  /**
   * Validate an ID and determine its format
   *
   * @param id ID to validate
   * @returns Validation result
   */
  validateId(id: string): IdValidationResult {
    try {
      if (!id || typeof id !== 'string') {
        return {
          isValid: false,
          errors: ['ID must be a non-empty string'],
        };
      }

      const errors: string[] = [];
      let format: IdFormat | undefined;
      const metadata: any = {};

      // Check UUID format
      if (this.UUID_REGEX.test(id)) {
        format = 'uuid';
        return { isValid: true, format, errors: [], metadata };
      }

      // Check for common patterns
      const parts = id.split('-');

      if (parts.length > 1) {
        // Potentially prefixed or timestamp ID
        const firstPart = parts[0];

        // Check if first part looks like a timestamp in base62
        if (this.isBase62Timestamp(firstPart)) {
          format = 'timestamp';
          metadata.timestamp = this.decodeBase62(firstPart);
        } else if (/^[a-zA-Z]+$/.test(firstPart)) {
          // Looks like a prefix
          format = 'prefixed';
          metadata.prefix = firstPart;
        } else if (/^\d+$/.test(parts[parts.length - 1])) {
          // Ends with numbers, might be sequential
          format = 'sequential';
          metadata.prefix = parts.slice(0, -1).join('-');
        }
      }

      // If no specific format detected, assume short ID
      if (!format) {
        if (/^[a-zA-Z0-9]+$/.test(id) && id.length >= 4 && id.length <= 32) {
          format = 'short';
        } else {
          format = 'custom';
        }
      }

      // Basic validation checks
      if (id.length < 4) {
        errors.push('ID too short (minimum 4 characters)');
      }

      if (id.length > 100) {
        errors.push('ID too long (maximum 100 characters)');
      }

      // Check for potentially problematic characters
      if (/[<>\"'&]/.test(id)) {
        errors.push('ID contains potentially unsafe characters');
      }

      return {
        isValid: errors.length === 0,
        format,
        errors,
        metadata,
      };
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { id }
      );

      return {
        isValid: false,
        errors: ['Validation failed due to error'],
      };
    }
  }

  /**
   * Parse components from a composite ID
   *
   * @param id Composite ID to parse
   * @param separator Separator character
   * @returns Parsed components
   */
  parseId(
    id: string,
    separator: string = '-'
  ): {
    prefix?: string;
    timestamp?: number;
    randomPart?: string;
    sequential?: number;
  } {
    try {
      const parts = id.split(separator);
      const result: any = {};

      if (parts.length === 1) {
        // Single part - could be timestamp, UUID, or short ID
        if (this.UUID_REGEX.test(id)) {
          return result; // UUID has no parseable components
        }

        if (this.isBase62Timestamp(id)) {
          result.timestamp = this.decodeBase62(id);
        } else {
          result.randomPart = id;
        }
      } else {
        // Multiple parts
        const [first, ...rest] = parts;

        // Check if first part is alphabetic (likely prefix)
        if (/^[a-zA-Z]+$/.test(first)) {
          result.prefix = first;

          // Check if last part is numeric (sequential)
          const lastPart = rest[rest.length - 1];
          if (/^\d+$/.test(lastPart)) {
            result.sequential = parseInt(lastPart, 10);
          }

          // Check middle parts for timestamp
          if (rest.length > 1) {
            const middlePart = rest[0];
            if (this.isBase62Timestamp(middlePart)) {
              result.timestamp = this.decodeBase62(middlePart);
            } else {
              result.randomPart = rest.slice(0, -1).join(separator);
            }
          } else if (!result.sequential) {
            result.randomPart = rest[0];
          }
        } else if (this.isBase62Timestamp(first)) {
          // Timestamp-based ID
          result.timestamp = this.decodeBase62(first);
          result.randomPart = rest.join(separator);
        } else {
          // Treat as random parts
          result.randomPart = id;
        }
      }

      return result;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.PARSING,
        { id, separator }
      );

      return { randomPart: id };
    }
  }

  /**
   * Generate batch of unique IDs
   *
   * @param count Number of IDs to generate
   * @param options ID generation options
   * @returns Array of unique IDs
   */
  generateBatch(count: number, options: IdOptions = {}): string[] {
    try {
      if (count <= 0 || count > 10000) {
        throw new Error('Batch count must be between 1 and 10000');
      }

      const ids: string[] = [];
      const uniqueIds = new Set<string>();

      for (let i = 0; i < count; i++) {
        let attempts = 0;
        let id: string;

        do {
          id = this.generateId(options);
          attempts++;
        } while (uniqueIds.has(id) && attempts < 10);

        if (attempts >= 10) {
          throw new Error('Failed to generate unique IDs in batch');
        }

        uniqueIds.add(id);
        ids.push(id);
      }

      return ids;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.MEDIUM,
        ErrorCategory.GENERATION,
        { count, options }
      );

      // Fallback: generate simple timestamp-based IDs
      return Array.from(
        { length: count },
        (_, i) => `fallback-${Date.now()}-${i}`
      );
    }
  }

  /**
   * Check if an ID is likely to be unique
   *
   * @param id ID to check
   * @param sampleSize Size of comparison sample
   * @returns Uniqueness probability (0-1)
   */
  estimateUniqueness(id: string, sampleSize: number = 1000000): number {
    try {
      const validation = this.validateId(id);
      if (!validation.isValid) return 0;

      // Calculate based on character set size and length
      let charsetSize = 0;
      let effectiveLength = id.length;

      if (validation.format === 'uuid') {
        // UUID has 122 bits of randomness
        return 1 - sampleSize / Math.pow(2, 122);
      }

      // Estimate charset size
      const hasNumbers = /\d/.test(id);
      const hasLower = /[a-z]/.test(id);
      const hasUpper = /[A-Z]/.test(id);
      const hasSpecial = /[^a-zA-Z0-9]/.test(id);

      charsetSize =
        (hasNumbers ? 10 : 0) +
        (hasLower ? 26 : 0) +
        (hasUpper ? 26 : 0) +
        (hasSpecial ? 20 : 0); // Approximate special chars

      if (charsetSize === 0) charsetSize = 36; // Fallback

      // Reduce effective length for separators and prefixes
      const separators = (id.match(/[-_]/g) || []).length;
      effectiveLength -= separators;

      // Calculate collision probability
      const totalPossibilities = Math.pow(charsetSize, effectiveLength);
      const collisionProbability = sampleSize / totalPossibilities;

      return Math.max(0, 1 - collisionProbability);
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { id, sampleSize }
      );

      return 0.5; // Conservative estimate
    }
  }

  /**
   * Clear generated ID history (for testing/memory management)
   */
  clearHistory(): void {
    this.generatedIds.clear();
    this.sequentialStates.clear();
  }

  // Private helper methods

  private encodeBase62(num: number): string {
    if (num === 0) return '0';

    let result = '';
    const alphabet = this.CHARSET_BASE62;

    while (num > 0) {
      result = alphabet[num % 62] + result;
      num = Math.floor(num / 62);
    }

    return result;
  }

  private decodeBase62(str: string): number {
    let result = 0;
    const alphabet = this.CHARSET_BASE62;

    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      const value = alphabet.indexOf(char);
      if (value === -1) return -1; // Invalid character

      result = result * 62 + value;
    }

    return result;
  }

  private isBase62Timestamp(str: string): boolean {
    // Check if string could be a base62 encoded timestamp
    if (str.length < 6 || str.length > 12) return false;

    const decoded = this.decodeBase62(str);
    if (decoded === -1) return false;

    // Check if decoded value is a reasonable timestamp
    const now = Date.now();
    const oneYearAgo = now - 365 * 24 * 60 * 60 * 1000;
    const oneYearFromNow = now + 365 * 24 * 60 * 60 * 1000;

    return decoded >= oneYearAgo && decoded <= oneYearFromNow;
  }
}

// Export singleton instance
export const idUtils = IdUtils.getInstance();

// Convenience functions for common operations
export const generateId = (options?: IdOptions) => idUtils.generateId(options);

export const generateUuid = () => idUtils.generateUuidV4();

export const generateShortId = (length?: number, charset?: string) =>
  idUtils.generateShortId(length, charset);

export const generateTimestampId = (options?: IdOptions) =>
  idUtils.generateTimestampId(options);

export const generatePrefixedId = (
  prefix: string,
  length?: number,
  separator?: string,
  charset?: string
) => idUtils.generatePrefixedId(prefix, length, separator, charset);

export const generateSequentialId = (prefix?: string, separator?: string) =>
  idUtils.generateSequentialId(prefix, separator);

export const validateId = (id: string) => idUtils.validateId(id);

export const parseId = (id: string, separator?: string) =>
  idUtils.parseId(id, separator);

export const generateBatch = (count: number, options?: IdOptions) =>
  idUtils.generateBatch(count, options);

// Export types for external use
export type { IdFormat, IdOptions, ShortIdConfig, IdValidationResult };
