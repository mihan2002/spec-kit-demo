/**
 * ValidationService implementation for diary entry and settings validation
 * Provides comprehensive validation with detailed error reporting
 */

import {
  IValidationService,
  ValidationResult,
  ValidationRule,
  ValidationError,
} from '../types/ServiceInterfaces';
import {
  DiaryEntry,
  CreateDiaryEntryInput,
  UpdateDiaryEntryInput,
  DiaryEntryTags,
  DiaryEntryMood,
} from '../types/DiaryEntry';
import { DiarySettings } from '../types/DiarySettings';

export class ValidationService implements IValidationService {
  private static instance: ValidationService | null = null;

  private constructor() {}

  /**
   * Get singleton instance of ValidationService
   */
  public static getInstance(): ValidationService {
    if (!ValidationService.instance) {
      ValidationService.instance = new ValidationService();
    }
    return ValidationService.instance;
  }

  /**
   * Validate complete diary entry
   */
  public async validateEntry(
    entry: Partial<DiaryEntry>
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    // Validate required fields
    if (!entry.title || entry.title.trim() === '') {
      errors.push({
        field: 'title',
        message: 'Title is required',
        code: 'REQUIRED_FIELD_MISSING',
      });
    }

    if (!entry.content || entry.content.trim() === '') {
      errors.push({
        field: 'content',
        message: 'Content is required',
        code: 'REQUIRED_FIELD_MISSING',
      });
    }

    if (!entry.date) {
      errors.push({
        field: 'date',
        message: 'Date is required',
        code: 'REQUIRED_FIELD_MISSING',
      });
    }

    // Validate individual fields
    if (entry.title) {
      const titleValidation = await this.validateTitle(entry.title);
      if (!titleValidation.isValid) {
        errors.push(...titleValidation.errors);
      }
    }

    if (entry.content) {
      const contentValidation = await this.validateContent(entry.content);
      if (!contentValidation.isValid) {
        errors.push(...contentValidation.errors);
      }
    }

    if (entry.date) {
      const dateValidation = await this.validateDate(entry.date);
      if (!dateValidation.isValid) {
        errors.push(...dateValidation.errors);
      }
    }

    if (entry.tags) {
      const tagsValidation = await this.validateTags(entry.tags);
      if (!tagsValidation.isValid) {
        errors.push(...tagsValidation.errors);
      }
    }

    if (entry.mood) {
      const moodValidation = await this.validateMood(entry.mood);
      if (!moodValidation.isValid) {
        errors.push(...moodValidation.errors);
      }
    }

    if (entry.id) {
      const idValidation = await this.validateId(entry.id);
      if (!idValidation.isValid) {
        errors.push(...idValidation.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate diary entry creation input
   */
  public async validateCreateEntry(
    input: CreateDiaryEntryInput
  ): Promise<ValidationResult> {
    // Convert to partial entry format for validation
    const entry: Partial<DiaryEntry> = {
      title: input.title,
      content: input.content,
      date: input.date,
      tags: input.tags,
      mood: input.mood,
    };

    return this.validateEntry(entry);
  }

  /**
   * Validate diary entry update input
   */
  public async validateUpdateEntry(
    input: UpdateDiaryEntryInput
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    // Validate that at least one field is provided for update
    const hasUpdates = Object.keys(input).some(
      (key) =>
        key !== 'id' && input[key as keyof UpdateDiaryEntryInput] !== undefined
    );

    if (!hasUpdates) {
      errors.push({
        field: 'general',
        message: 'At least one field must be provided for update',
        code: 'NO_UPDATE_FIELDS',
      });
    }

    // Validate individual fields that are present
    if (input.title !== undefined) {
      const titleValidation = await this.validateTitle(input.title);
      if (!titleValidation.isValid) {
        errors.push(...titleValidation.errors);
      }
    }

    if (input.content !== undefined) {
      const contentValidation = await this.validateContent(input.content);
      if (!contentValidation.isValid) {
        errors.push(...contentValidation.errors);
      }
    }

    if (input.date !== undefined) {
      const dateValidation = await this.validateDate(input.date);
      if (!dateValidation.isValid) {
        errors.push(...dateValidation.errors);
      }
    }

    if (input.tags !== undefined) {
      const tagsValidation = await this.validateTags(input.tags);
      if (!tagsValidation.isValid) {
        errors.push(...tagsValidation.errors);
      }
    }

    if (input.mood !== undefined) {
      const moodValidation = await this.validateMood(input.mood);
      if (!moodValidation.isValid) {
        errors.push(...moodValidation.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate diary settings
   */
  public async validateSettings(
    settings: Partial<DiarySettings>
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    // Validate theme
    if (settings.theme) {
      const validThemes = ['light', 'dark', 'auto'];
      if (!validThemes.includes(settings.theme)) {
        errors.push({
          field: 'theme',
          message: `Theme must be one of: ${validThemes.join(', ')}`,
          code: 'INVALID_ENUM_VALUE',
        });
      }
    }

    // Validate dateFormat
    if (settings.dateFormat) {
      const validFormats = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'];
      if (!validFormats.includes(settings.dateFormat)) {
        errors.push({
          field: 'dateFormat',
          message: `Date format must be one of: ${validFormats.join(', ')}`,
          code: 'INVALID_ENUM_VALUE',
        });
      }
    }

    // Validate defaultSort
    if (settings.defaultSort) {
      const validSorts = ['newest', 'oldest', 'alphabetical'];
      if (!validSorts.includes(settings.defaultSort)) {
        errors.push({
          field: 'defaultSort',
          message: `Default sort must be one of: ${validSorts.join(', ')}`,
          code: 'INVALID_ENUM_VALUE',
        });
      }
    }

    // Validate boolean fields
    const booleanFields = [
      'autoSave',
      'confirmDelete',
      'showWordCount',
      'enableSpellCheck',
    ];
    for (const field of booleanFields) {
      const value = settings[field as keyof DiarySettings];
      if (value !== undefined && typeof value !== 'boolean') {
        errors.push({
          field,
          message: `${field} must be a boolean value`,
          code: 'INVALID_TYPE',
        });
      }
    }

    // Validate numeric fields
    if (settings.autoSaveInterval !== undefined) {
      if (
        typeof settings.autoSaveInterval !== 'number' ||
        settings.autoSaveInterval < 1000 ||
        settings.autoSaveInterval > 300000
      ) {
        errors.push({
          field: 'autoSaveInterval',
          message:
            'Auto save interval must be between 1000ms and 300000ms (5 minutes)',
          code: 'INVALID_RANGE',
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate entry title
   */
  public async validateTitle(title: string): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    if (!title || title.trim() === '') {
      errors.push({
        field: 'title',
        message: 'Title cannot be empty',
        code: 'REQUIRED_FIELD_MISSING',
      });
    } else {
      if (title.length > 200) {
        errors.push({
          field: 'title',
          message: 'Title cannot exceed 200 characters',
          code: 'MAX_LENGTH_EXCEEDED',
        });
      }

      if (title.trim().length < 3) {
        errors.push({
          field: 'title',
          message: 'Title must be at least 3 characters long',
          code: 'MIN_LENGTH_NOT_MET',
        });
      }

      // Check for invalid characters
      const invalidChars = /[<>\"'&]/;
      if (invalidChars.test(title)) {
        errors.push({
          field: 'title',
          message: 'Title contains invalid characters (<, >, ", \', &)',
          code: 'INVALID_CHARACTERS',
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate entry content
   */
  public async validateContent(content: string): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    if (!content || content.trim() === '') {
      errors.push({
        field: 'content',
        message: 'Content cannot be empty',
        code: 'REQUIRED_FIELD_MISSING',
      });
    } else {
      if (content.length > 50000) {
        errors.push({
          field: 'content',
          message: 'Content cannot exceed 50,000 characters',
          code: 'MAX_LENGTH_EXCEEDED',
        });
      }

      if (content.trim().length < 10) {
        errors.push({
          field: 'content',
          message: 'Content must be at least 10 characters long',
          code: 'MIN_LENGTH_NOT_MET',
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate entry date
   */
  public async validateDate(date: string): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    if (!date) {
      errors.push({
        field: 'date',
        message: 'Date is required',
        code: 'REQUIRED_FIELD_MISSING',
      });
      return { isValid: false, errors };
    }

    // Validate ISO date format
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!isoDateRegex.test(date)) {
      errors.push({
        field: 'date',
        message: 'Date must be in ISO format (YYYY-MM-DD)',
        code: 'INVALID_DATE_FORMAT',
      });
      return { isValid: false, errors };
    }

    // Validate that it's a valid date
    const dateObj = new Date(date + 'T00:00:00.000Z');
    if (isNaN(dateObj.getTime())) {
      errors.push({
        field: 'date',
        message: 'Invalid date value',
        code: 'INVALID_DATE_VALUE',
      });
    }

    // Validate date is not in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const entryDate = new Date(date + 'T00:00:00.000Z');

    if (entryDate > today) {
      errors.push({
        field: 'date',
        message: 'Date cannot be in the future',
        code: 'FUTURE_DATE_NOT_ALLOWED',
      });
    }

    // Validate date is not too old (more than 10 years ago)
    const tenYearsAgo = new Date();
    tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10);
    tenYearsAgo.setHours(0, 0, 0, 0);

    if (entryDate < tenYearsAgo) {
      errors.push({
        field: 'date',
        message: 'Date cannot be more than 10 years in the past',
        code: 'DATE_TOO_OLD',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate entry tags
   */
  public async validateTags(tags: DiaryEntryTags): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    if (!Array.isArray(tags)) {
      errors.push({
        field: 'tags',
        message: 'Tags must be an array',
        code: 'INVALID_TYPE',
      });
      return { isValid: false, errors };
    }

    if (tags.length > 10) {
      errors.push({
        field: 'tags',
        message: 'Cannot have more than 10 tags',
        code: 'MAX_ITEMS_EXCEEDED',
      });
    }

    // Validate each tag
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];

      if (typeof tag !== 'string') {
        errors.push({
          field: `tags[${i}]`,
          message: 'Each tag must be a string',
          code: 'INVALID_TYPE',
        });
        continue;
      }

      if (tag.trim() === '') {
        errors.push({
          field: `tags[${i}]`,
          message: 'Tag cannot be empty',
          code: 'EMPTY_TAG',
        });
        continue;
      }

      if (tag.length > 30) {
        errors.push({
          field: `tags[${i}]`,
          message: 'Tag cannot exceed 30 characters',
          code: 'MAX_LENGTH_EXCEEDED',
        });
      }

      if (tag.length < 2) {
        errors.push({
          field: `tags[${i}]`,
          message: 'Tag must be at least 2 characters long',
          code: 'MIN_LENGTH_NOT_MET',
        });
      }

      // Check for invalid characters in tags
      const invalidChars = /[<>\"'&\s]/;
      if (invalidChars.test(tag)) {
        errors.push({
          field: `tags[${i}]`,
          message:
            'Tag contains invalid characters (spaces and <, >, ", \', & not allowed)',
          code: 'INVALID_CHARACTERS',
        });
      }
    }

    // Check for duplicate tags
    const uniqueTags = new Set(tags.map((tag) => tag.toLowerCase()));
    if (uniqueTags.size !== tags.length) {
      errors.push({
        field: 'tags',
        message: 'Duplicate tags are not allowed',
        code: 'DUPLICATE_VALUES',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate entry mood
   */
  public async validateMood(mood: DiaryEntryMood): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    const validMoods: DiaryEntryMood[] = [
      'very-happy',
      'happy',
      'neutral',
      'sad',
      'very-sad',
      'excited',
      'calm',
      'anxious',
      'angry',
      'peaceful',
    ];

    if (!validMoods.includes(mood)) {
      errors.push({
        field: 'mood',
        message: `Mood must be one of: ${validMoods.join(', ')}`,
        code: 'INVALID_ENUM_VALUE',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate entry ID
   */
  public async validateId(id: string): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    if (!id || id.trim() === '') {
      errors.push({
        field: 'id',
        message: 'ID cannot be empty',
        code: 'REQUIRED_FIELD_MISSING',
      });
      return { isValid: false, errors };
    }

    // Validate UUID format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      errors.push({
        field: 'id',
        message: 'ID must be a valid UUID',
        code: 'INVALID_UUID_FORMAT',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate with custom rules
   */
  public async validateWithRules<T>(
    data: T,
    rules: ValidationRule<T>[]
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      try {
        const isValid = await rule.validator(data);
        if (!isValid) {
          errors.push({
            field: rule.field,
            message: rule.message,
            code: rule.code || 'CUSTOM_VALIDATION_FAILED',
          });
        }
      } catch (error) {
        errors.push({
          field: rule.field,
          message: `Validation rule failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          code: 'VALIDATION_RULE_ERROR',
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check if text contains profanity or inappropriate content
   */
  public async validateContent_SafetyCheck(
    content: string
  ): Promise<ValidationResult> {
    const errors: ValidationError[] = [];

    // Basic profanity filter (expand as needed)
    const profanityPatterns = [
      /\b(damn|hell|crap)\b/gi, // Mild profanity
      // Add more patterns as needed, but be careful not to over-filter
    ];

    let hasProfanity = false;
    for (const pattern of profanityPatterns) {
      if (pattern.test(content)) {
        hasProfanity = true;
        break;
      }
    }

    if (hasProfanity) {
      errors.push({
        field: 'content',
        message: 'Content contains inappropriate language',
        code: 'INAPPROPRIATE_CONTENT',
      });
    }

    // Check for potential spam patterns
    const spamPatterns = [
      /(.)\1{20,}/, // Repeated characters
      /http[s]?:\/\//gi, // URLs (might be spam)
      /\b\d{10,}\b/g, // Long numbers (phone numbers, etc.)
    ];

    for (const pattern of spamPatterns) {
      if (pattern.test(content)) {
        errors.push({
          field: 'content',
          message: 'Content appears to contain spam-like patterns',
          code: 'POTENTIAL_SPAM',
        });
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get validation summary for an entry
   */
  public async getValidationSummary(entry: Partial<DiaryEntry>): Promise<{
    isValid: boolean;
    fieldCount: number;
    validFieldCount: number;
    errorCount: number;
    warningCount: number;
    errors: ValidationError[];
  }> {
    const validation = await this.validateEntry(entry);
    const fields = ['title', 'content', 'date', 'tags', 'mood', 'id'].filter(
      (field) => entry[field as keyof DiaryEntry] !== undefined
    );

    const validFields = fields.filter(async (field) => {
      const value = entry[field as keyof DiaryEntry];
      if (!value) return false;

      switch (field) {
        case 'title':
          return (await this.validateTitle(value as string)).isValid;
        case 'content':
          return (await this.validateContent(value as string)).isValid;
        case 'date':
          return (await this.validateDate(value as string)).isValid;
        case 'tags':
          return (await this.validateTags(value as DiaryEntryTags)).isValid;
        case 'mood':
          return (await this.validateMood(value as DiaryEntryMood)).isValid;
        case 'id':
          return (await this.validateId(value as string)).isValid;
        default:
          return true;
      }
    });

    // Separate errors from warnings (warnings could be for non-critical issues)
    const errors = validation.errors.filter(
      (error) =>
        !['POTENTIAL_SPAM', 'INAPPROPRIATE_CONTENT'].includes(error.code)
    );
    const warnings = validation.errors.filter((error) =>
      ['POTENTIAL_SPAM', 'INAPPROPRIATE_CONTENT'].includes(error.code)
    );

    return {
      isValid: validation.isValid,
      fieldCount: fields.length,
      validFieldCount: await Promise.all(validFields).then(
        (results) => results.filter(Boolean).length
      ),
      errorCount: errors.length,
      warningCount: warnings.length,
      errors: validation.errors,
    };
  }
}

// Export singleton instance
export const validationService = ValidationService.getInstance();
