/**
 * Date Utilities
 *
 * Comprehensive date utility functions for the diary application.
 * Provides formatting, parsing, timezone handling, relative dates,
 * and calendar operations with TypeScript safety.
 *
 * Features:
 * - Multiple date formatting options with internationalization
 * - Robust date parsing with validation
 * - Timezone-aware operations
 * - Relative date calculations (e.g., "2 days ago")
 * - Calendar utilities (week boundaries, month operations)
 * - Date validation and manipulation
 * - Performance optimized with caching
 */

import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Date format types
export type DateFormat =
  | 'short' // 12/31/2024
  | 'medium' // Dec 31, 2024
  | 'long' // December 31, 2024
  | 'full' // Tuesday, December 31, 2024
  | 'iso' // 2024-12-31
  | 'timestamp' // 2024-12-31T23:59:59.999Z
  | 'time' // 11:59 PM
  | 'datetime' // Dec 31, 2024 at 11:59 PM
  | 'relative'; // 2 days ago

// Relative time units
export type RelativeTimeUnit =
  | 'second'
  | 'seconds'
  | 'minute'
  | 'minutes'
  | 'hour'
  | 'hours'
  | 'day'
  | 'days'
  | 'week'
  | 'weeks'
  | 'month'
  | 'months'
  | 'year'
  | 'years';

// Date range interface
export interface DateRange {
  start: Date;
  end: Date;
}

// Calendar configuration
export interface CalendarOptions {
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
  locale?: string;
  timezone?: string;
}

// Parsing options
export interface ParseOptions {
  locale?: string;
  timezone?: string;
  strict?: boolean;
}

// Format options
export interface FormatOptions {
  locale?: string;
  timezone?: string;
  includeTime?: boolean;
  includeSeconds?: boolean;
  use24Hour?: boolean;
}

/**
 * DateUtils class providing comprehensive date operations
 */
export class DateUtils {
  private static instance: DateUtils;
  private errorService = ErrorHandlingService.getInstance();
  private formatCache = new Map<string, Intl.DateTimeFormat>();
  private readonly DEFAULT_LOCALE = 'en-US';
  private readonly DEFAULT_TIMEZONE =
    Intl.DateTimeFormat().resolvedOptions().timeZone;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): DateUtils {
    if (!DateUtils.instance) {
      DateUtils.instance = new DateUtils();
    }
    return DateUtils.instance;
  }

  /**
   * Format a date according to the specified format
   *
   * @param date Date to format
   * @param format Format type or custom format string
   * @param options Formatting options
   * @returns Formatted date string
   */
  format(
    date: Date | string | number,
    format: DateFormat | string = 'medium',
    options: FormatOptions = {}
  ): string {
    try {
      const dateObj = this.parseDate(date);
      if (!dateObj) {
        throw new Error('Invalid date provided');
      }

      const {
        locale = this.DEFAULT_LOCALE,
        timezone = this.DEFAULT_TIMEZONE,
        includeTime = false,
        includeSeconds = false,
        use24Hour = false,
      } = options;

      // Handle relative format separately
      if (format === 'relative') {
        return this.formatRelative(dateObj, locale);
      }

      // Get cached formatter or create new one
      const cacheKey = `${format}-${locale}-${timezone}-${includeTime}-${includeSeconds}-${use24Hour}`;
      let formatter = this.formatCache.get(cacheKey);

      if (!formatter) {
        const formatOptions = this.getFormatOptions(format, {
          locale,
          timezone,
          includeTime,
          includeSeconds,
          use24Hour,
        });

        formatter = new Intl.DateTimeFormat(locale, formatOptions);

        // Cache with size limit
        if (this.formatCache.size > 50) {
          const firstKey = this.formatCache.keys().next().value;
          this.formatCache.delete(firstKey);
        }
        this.formatCache.set(cacheKey, formatter);
      }

      return formatter.format(dateObj);
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { date: String(date), format, options }
      );
      return 'Invalid Date';
    }
  }

  /**
   * Parse a date from various input formats
   *
   * @param input Date input (Date, string, number)
   * @param options Parsing options
   * @returns Parsed Date object or null if invalid
   */
  parseDate(
    input: Date | string | number,
    options: ParseOptions = {}
  ): Date | null {
    try {
      if (input instanceof Date) {
        return isNaN(input.getTime()) ? null : input;
      }

      if (typeof input === 'number') {
        // Handle Unix timestamps (seconds) vs milliseconds
        const timestamp = input < 10000000000 ? input * 1000 : input;
        const date = new Date(timestamp);
        return isNaN(date.getTime()) ? null : date;
      }

      if (typeof input === 'string') {
        if (!input.trim()) return null;

        // Try ISO format first
        if (/^\d{4}-\d{2}-\d{2}/.test(input)) {
          const date = new Date(input);
          if (!isNaN(date.getTime())) return date;
        }

        // Try common formats
        const commonFormats = [
          /^\d{1,2}\/\d{1,2}\/\d{4}$/, // MM/DD/YYYY or M/D/YYYY
          /^\d{1,2}-\d{1,2}-\d{4}$/, // MM-DD-YYYY or M-D-YYYY
          /^\d{4}\/\d{1,2}\/\d{1,2}$/, // YYYY/MM/DD or YYYY/M/D
          /^\d{4}-\d{1,2}-\d{1,2}$/, // YYYY-MM-DD or YYYY-M-D
        ];

        for (const format of commonFormats) {
          if (format.test(input)) {
            const date = new Date(input);
            if (!isNaN(date.getTime())) return date;
          }
        }

        // Try parsing with Date constructor as fallback
        if (!options.strict) {
          const date = new Date(input);
          if (!isNaN(date.getTime())) return date;
        }
      }

      return null;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { input: String(input), options }
      );
      return null;
    }
  }

  /**
   * Get relative time description (e.g., "2 hours ago", "in 3 days")
   *
   * @param date Date to compare
   * @param baseDate Base date to compare against (default: now)
   * @param locale Locale for formatting
   * @returns Relative time string
   */
  formatRelative(
    date: Date,
    locale: string = this.DEFAULT_LOCALE,
    baseDate: Date = new Date()
  ): string {
    try {
      const diffMs = date.getTime() - baseDate.getTime();
      const diffSeconds = Math.round(diffMs / 1000);
      const diffMinutes = Math.round(diffMs / (1000 * 60));
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      const diffWeeks = Math.round(diffDays / 7);
      const diffMonths = Math.round(diffDays / 30);
      const diffYears = Math.round(diffDays / 365);

      // Use Intl.RelativeTimeFormat if available
      if (typeof Intl !== 'undefined' && Intl.RelativeTimeFormat) {
        const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

        if (Math.abs(diffSeconds) < 60) {
          return rtf.format(diffSeconds, 'second');
        }
        if (Math.abs(diffMinutes) < 60) {
          return rtf.format(diffMinutes, 'minute');
        }
        if (Math.abs(diffHours) < 24) {
          return rtf.format(diffHours, 'hour');
        }
        if (Math.abs(diffDays) < 7) {
          return rtf.format(diffDays, 'day');
        }
        if (Math.abs(diffWeeks) < 4) {
          return rtf.format(diffWeeks, 'week');
        }
        if (Math.abs(diffMonths) < 12) {
          return rtf.format(diffMonths, 'month');
        }
        return rtf.format(diffYears, 'year');
      }

      // Fallback for environments without Intl.RelativeTimeFormat
      return this.formatRelativeFallback(
        diffSeconds,
        diffMinutes,
        diffHours,
        diffDays,
        diffWeeks,
        diffMonths,
        diffYears
      );
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { date, baseDate, locale }
      );
      return 'Unknown time';
    }
  }

  /**
   * Check if a date is valid
   *
   * @param date Date to validate
   * @returns True if valid
   */
  isValid(date: Date | string | number): boolean {
    return this.parseDate(date) !== null;
  }

  /**
   * Check if two dates are the same day
   *
   * @param date1 First date
   * @param date2 Second date
   * @returns True if same day
   */
  isSameDay(date1: Date, date2: Date): boolean {
    try {
      return (
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate()
      );
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if a date is today
   *
   * @param date Date to check
   * @returns True if today
   */
  isToday(date: Date): boolean {
    return this.isSameDay(date, new Date());
  }

  /**
   * Check if a date is yesterday
   *
   * @param date Date to check
   * @returns True if yesterday
   */
  isYesterday(date: Date): boolean {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return this.isSameDay(date, yesterday);
  }

  /**
   * Check if a date is tomorrow
   *
   * @param date Date to check
   * @returns True if tomorrow
   */
  isTomorrow(date: Date): boolean {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return this.isSameDay(date, tomorrow);
  }

  /**
   * Get the start of day (00:00:00)
   *
   * @param date Input date
   * @returns Date set to start of day
   */
  startOfDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  /**
   * Get the end of day (23:59:59.999)
   *
   * @param date Input date
   * @returns Date set to end of day
   */
  endOfDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(23, 59, 59, 999);
    return result;
  }

  /**
   * Get the start of week
   *
   * @param date Input date
   * @param options Calendar options
   * @returns Date set to start of week
   */
  startOfWeek(date: Date, options: CalendarOptions = {}): Date {
    const { firstDayOfWeek = 0 } = options;
    const result = new Date(date);
    const day = result.getDay();
    const diff = (day < firstDayOfWeek ? 7 : 0) + day - firstDayOfWeek;

    result.setDate(result.getDate() - diff);
    return this.startOfDay(result);
  }

  /**
   * Get the end of week
   *
   * @param date Input date
   * @param options Calendar options
   * @returns Date set to end of week
   */
  endOfWeek(date: Date, options: CalendarOptions = {}): Date {
    const startWeek = this.startOfWeek(date, options);
    const result = new Date(startWeek);
    result.setDate(result.getDate() + 6);
    return this.endOfDay(result);
  }

  /**
   * Get the start of month
   *
   * @param date Input date
   * @returns Date set to start of month
   */
  startOfMonth(date: Date): Date {
    const result = new Date(date);
    result.setDate(1);
    return this.startOfDay(result);
  }

  /**
   * Get the end of month
   *
   * @param date Input date
   * @returns Date set to end of month
   */
  endOfMonth(date: Date): Date {
    const result = new Date(date);
    result.setMonth(result.getMonth() + 1, 0);
    return this.endOfDay(result);
  }

  /**
   * Add time to a date
   *
   * @param date Input date
   * @param amount Amount to add
   * @param unit Time unit
   * @returns New date with added time
   */
  add(date: Date, amount: number, unit: RelativeTimeUnit): Date {
    const result = new Date(date);

    switch (unit) {
      case 'second':
      case 'seconds':
        result.setSeconds(result.getSeconds() + amount);
        break;
      case 'minute':
      case 'minutes':
        result.setMinutes(result.getMinutes() + amount);
        break;
      case 'hour':
      case 'hours':
        result.setHours(result.getHours() + amount);
        break;
      case 'day':
      case 'days':
        result.setDate(result.getDate() + amount);
        break;
      case 'week':
      case 'weeks':
        result.setDate(result.getDate() + amount * 7);
        break;
      case 'month':
      case 'months':
        result.setMonth(result.getMonth() + amount);
        break;
      case 'year':
      case 'years':
        result.setFullYear(result.getFullYear() + amount);
        break;
    }

    return result;
  }

  /**
   * Subtract time from a date
   *
   * @param date Input date
   * @param amount Amount to subtract
   * @param unit Time unit
   * @returns New date with subtracted time
   */
  subtract(date: Date, amount: number, unit: RelativeTimeUnit): Date {
    return this.add(date, -amount, unit);
  }

  /**
   * Get difference between two dates
   *
   * @param date1 First date
   * @param date2 Second date
   * @param unit Unit to return difference in
   * @returns Difference in specified unit
   */
  diff(date1: Date, date2: Date, unit: RelativeTimeUnit): number {
    const diffMs = date1.getTime() - date2.getTime();

    switch (unit) {
      case 'second':
      case 'seconds':
        return Math.floor(diffMs / 1000);
      case 'minute':
      case 'minutes':
        return Math.floor(diffMs / (1000 * 60));
      case 'hour':
      case 'hours':
        return Math.floor(diffMs / (1000 * 60 * 60));
      case 'day':
      case 'days':
        return Math.floor(diffMs / (1000 * 60 * 60 * 24));
      case 'week':
      case 'weeks':
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 7));
      case 'month':
      case 'months':
        // Approximate month calculation
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30.44));
      case 'year':
      case 'years':
        return Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
      default:
        return diffMs;
    }
  }

  /**
   * Create a date range
   *
   * @param start Start date
   * @param end End date
   * @returns Date range object
   */
  createRange(start: Date, end: Date): DateRange {
    return {
      start: new Date(start),
      end: new Date(end),
    };
  }

  /**
   * Check if a date is within a range
   *
   * @param date Date to check
   * @param range Date range
   * @returns True if date is within range
   */
  isWithinRange(date: Date, range: DateRange): boolean {
    return date >= range.start && date <= range.end;
  }

  /**
   * Get all dates in a range
   *
   * @param range Date range
   * @returns Array of dates
   */
  getDatesInRange(range: DateRange): Date[] {
    const dates: Date[] = [];
    const current = new Date(range.start);

    while (current <= range.end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }

  /**
   * Get timezone offset in minutes
   *
   * @param date Date to get offset for
   * @returns Offset in minutes
   */
  getTimezoneOffset(date: Date = new Date()): number {
    return date.getTimezoneOffset();
  }

  /**
   * Convert date to UTC
   *
   * @param date Input date
   * @returns UTC date
   */
  toUTC(date: Date): Date {
    return new Date(date.getTime() + date.getTimezoneOffset() * 60000);
  }

  /**
   * Convert UTC date to local time
   *
   * @param date UTC date
   * @returns Local date
   */
  fromUTC(date: Date): Date {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  }

  // Private helper methods

  private getFormatOptions(
    format: DateFormat | string,
    options: FormatOptions
  ): Intl.DateTimeFormatOptions {
    const { timezone, includeTime, includeSeconds, use24Hour } = options;

    const baseOptions: Intl.DateTimeFormatOptions = {
      timeZone: timezone,
    };

    switch (format) {
      case 'short':
        return { ...baseOptions, dateStyle: 'short' };
      case 'medium':
        return { ...baseOptions, dateStyle: 'medium' };
      case 'long':
        return { ...baseOptions, dateStyle: 'long' };
      case 'full':
        return { ...baseOptions, dateStyle: 'full' };
      case 'iso':
        return {
          ...baseOptions,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        };
      case 'time':
        return {
          ...baseOptions,
          hour: '2-digit',
          minute: '2-digit',
          ...(includeSeconds && { second: '2-digit' }),
          hour12: !use24Hour,
        };
      case 'datetime':
        return {
          ...baseOptions,
          dateStyle: 'medium',
          timeStyle: 'short',
          hour12: !use24Hour,
        };
      default:
        // Custom format string or fallback
        return {
          ...baseOptions,
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          ...(includeTime && {
            hour: '2-digit',
            minute: '2-digit',
            ...(includeSeconds && { second: '2-digit' }),
            hour12: !use24Hour,
          }),
        };
    }
  }

  private formatRelativeFallback(
    diffSeconds: number,
    diffMinutes: number,
    diffHours: number,
    diffDays: number,
    diffWeeks: number,
    diffMonths: number,
    diffYears: number
  ): string {
    const abs = Math.abs;
    const isPast = diffSeconds < 0;

    if (abs(diffSeconds) < 60) {
      return isPast ? 'just now' : 'in a moment';
    }
    if (abs(diffMinutes) < 60) {
      const unit = abs(diffMinutes) === 1 ? 'minute' : 'minutes';
      return isPast
        ? `${abs(diffMinutes)} ${unit} ago`
        : `in ${abs(diffMinutes)} ${unit}`;
    }
    if (abs(diffHours) < 24) {
      const unit = abs(diffHours) === 1 ? 'hour' : 'hours';
      return isPast
        ? `${abs(diffHours)} ${unit} ago`
        : `in ${abs(diffHours)} ${unit}`;
    }
    if (abs(diffDays) < 7) {
      const unit = abs(diffDays) === 1 ? 'day' : 'days';
      return isPast
        ? `${abs(diffDays)} ${unit} ago`
        : `in ${abs(diffDays)} ${unit}`;
    }
    if (abs(diffWeeks) < 4) {
      const unit = abs(diffWeeks) === 1 ? 'week' : 'weeks';
      return isPast
        ? `${abs(diffWeeks)} ${unit} ago`
        : `in ${abs(diffWeeks)} ${unit}`;
    }
    if (abs(diffMonths) < 12) {
      const unit = abs(diffMonths) === 1 ? 'month' : 'months';
      return isPast
        ? `${abs(diffMonths)} ${unit} ago`
        : `in ${abs(diffMonths)} ${unit}`;
    }
    const unit = abs(diffYears) === 1 ? 'year' : 'years';
    return isPast
      ? `${abs(diffYears)} ${unit} ago`
      : `in ${abs(diffYears)} ${unit}`;
  }
}

// Export singleton instance
export const dateUtils = DateUtils.getInstance();

// Convenience functions for common operations
export const formatDate = (
  date: Date | string | number,
  format?: DateFormat,
  options?: FormatOptions
) => dateUtils.format(date, format, options);

export const parseDate = (
  input: Date | string | number,
  options?: ParseOptions
) => dateUtils.parseDate(input, options);

export const formatRelative = (date: Date, locale?: string, baseDate?: Date) =>
  dateUtils.formatRelative(date, locale, baseDate);

export const isValid = (date: Date | string | number) =>
  dateUtils.isValid(date);

export const isSameDay = (date1: Date, date2: Date) =>
  dateUtils.isSameDay(date1, date2);

export const isToday = (date: Date) => dateUtils.isToday(date);

export const isYesterday = (date: Date) => dateUtils.isYesterday(date);

export const addDays = (date: Date, days: number) =>
  dateUtils.add(date, days, 'days');

export const addWeeks = (date: Date, weeks: number) =>
  dateUtils.add(date, weeks, 'weeks');

export const addMonths = (date: Date, months: number) =>
  dateUtils.add(date, months, 'months');

export const startOfDay = (date: Date) => dateUtils.startOfDay(date);

export const endOfDay = (date: Date) => dateUtils.endOfDay(date);

export const startOfWeek = (date: Date, options?: CalendarOptions) =>
  dateUtils.startOfWeek(date, options);

export const endOfWeek = (date: Date, options?: CalendarOptions) =>
  dateUtils.endOfWeek(date, options);

export const startOfMonth = (date: Date) => dateUtils.startOfMonth(date);

export const endOfMonth = (date: Date) => dateUtils.endOfMonth(date);

// Export types for external use
export type {
  DateFormat,
  RelativeTimeUnit,
  DateRange,
  CalendarOptions,
  ParseOptions,
  FormatOptions,
};
