/**
 * DiaryEntryService implementation for managing diary entries
 * Combines storage and validation for complete entry management
 */

import {
  IDiaryEntryService,
  DiaryEntryResult,
  DiaryEntryFilter,
  DiaryEntrySearchOptions,
} from '../types/ServiceInterfaces';
import {
  DiaryEntry,
  CreateDiaryEntryInput,
  UpdateDiaryEntryInput,
  DiaryEntryTags,
} from '../types/DiaryEntry';
import { storageService } from './StorageService';
import { validationService } from './ValidationService';

export class DiaryEntryService implements IDiaryEntryService {
  private static instance: DiaryEntryService | null = null;
  private readonly STORAGE_KEY = 'diary_entries';

  private constructor() {}

  /**
   * Get singleton instance of DiaryEntryService
   */
  public static getInstance(): DiaryEntryService {
    if (!DiaryEntryService.instance) {
      DiaryEntryService.instance = new DiaryEntryService();
    }
    return DiaryEntryService.instance;
  }

  /**
   * Generate a new UUID for diary entries
   */
  private generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
      /[xy]/g,
      function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c == 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      }
    );
  }

  /**
   * Get current ISO timestamp
   */
  private getCurrentTimestamp(): string {
    return new Date().toISOString();
  }

  /**
   * Load all entries from storage
   */
  private async loadEntries(): Promise<DiaryEntry[]> {
    try {
      const entries = await storageService.getItem<DiaryEntry[]>(
        this.STORAGE_KEY
      );
      return entries || [];
    } catch (error) {
      console.error('Error loading entries:', error);
      return [];
    }
  }

  /**
   * Save entries to storage
   */
  private async saveEntries(entries: DiaryEntry[]): Promise<void> {
    try {
      await storageService.setItem(this.STORAGE_KEY, entries);
    } catch (error) {
      console.error('Error saving entries:', error);
      throw new Error('Failed to save entries to storage');
    }
  }

  /**
   * Create a new diary entry
   */
  public async createEntry(
    input: CreateDiaryEntryInput
  ): Promise<DiaryEntryResult> {
    try {
      // Validate input
      const validation = await validationService.validateCreateEntry(input);
      if (!validation.isValid) {
        return {
          success: false,
          errors: validation.errors,
        };
      }

      // Generate entry
      const entry: DiaryEntry = {
        id: this.generateId(),
        title: input.title.trim(),
        content: input.content.trim(),
        date: input.date,
        tags: input.tags || [],
        mood: input.mood,
        createdAt: this.getCurrentTimestamp(),
        updatedAt: this.getCurrentTimestamp(),
      };

      // Load existing entries
      const entries = await this.loadEntries();

      // Check for duplicate entries (same title and date)
      const duplicate = entries.find(
        (e) =>
          e.title.toLowerCase() === entry.title.toLowerCase() &&
          e.date === entry.date
      );

      if (duplicate) {
        return {
          success: false,
          errors: [
            {
              field: 'title',
              message: 'An entry with this title already exists for this date',
              code: 'DUPLICATE_ENTRY',
            },
          ],
        };
      }

      // Add new entry
      entries.push(entry);

      // Sort entries by date (newest first)
      entries.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      // Save to storage
      await this.saveEntries(entries);

      return {
        success: true,
        data: entry,
      };
    } catch (error) {
      console.error('Error creating entry:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to create entry',
            code: 'CREATE_ENTRY_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Get all diary entries
   */
  public async getAllEntries(): Promise<DiaryEntryResult<DiaryEntry[]>> {
    try {
      const entries = await this.loadEntries();
      return {
        success: true,
        data: entries,
      };
    } catch (error) {
      console.error('Error getting entries:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to load entries',
            code: 'LOAD_ENTRIES_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Get entry by ID
   */
  public async getEntryById(id: string): Promise<DiaryEntryResult> {
    try {
      // Validate ID format
      const idValidation = await validationService.validateId(id);
      if (!idValidation.isValid) {
        return {
          success: false,
          errors: idValidation.errors,
        };
      }

      const entries = await this.loadEntries();
      const entry = entries.find((e) => e.id === id);

      if (!entry) {
        return {
          success: false,
          errors: [
            {
              field: 'id',
              message: 'Entry not found',
              code: 'ENTRY_NOT_FOUND',
            },
          ],
        };
      }

      return {
        success: true,
        data: entry,
      };
    } catch (error) {
      console.error('Error getting entry by ID:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to load entry',
            code: 'LOAD_ENTRY_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Update an existing diary entry
   */
  public async updateEntry(
    id: string,
    input: UpdateDiaryEntryInput
  ): Promise<DiaryEntryResult> {
    try {
      // Validate ID
      const idValidation = await validationService.validateId(id);
      if (!idValidation.isValid) {
        return {
          success: false,
          errors: idValidation.errors,
        };
      }

      // Validate update input
      const validation = await validationService.validateUpdateEntry(input);
      if (!validation.isValid) {
        return {
          success: false,
          errors: validation.errors,
        };
      }

      // Load entries
      const entries = await this.loadEntries();
      const entryIndex = entries.findIndex((e) => e.id === id);

      if (entryIndex === -1) {
        return {
          success: false,
          errors: [
            {
              field: 'id',
              message: 'Entry not found',
              code: 'ENTRY_NOT_FOUND',
            },
          ],
        };
      }

      // Update entry
      const existingEntry = entries[entryIndex];
      const updatedEntry: DiaryEntry = {
        ...existingEntry,
        ...Object.fromEntries(
          Object.entries(input).filter(([, value]) => value !== undefined)
        ),
        updatedAt: this.getCurrentTimestamp(),
      };

      // Trim string fields
      if (updatedEntry.title) {
        updatedEntry.title = updatedEntry.title.trim();
      }
      if (updatedEntry.content) {
        updatedEntry.content = updatedEntry.content.trim();
      }

      // Check for duplicate title/date combination (excluding current entry)
      if (input.title || input.date) {
        const duplicate = entries.find(
          (e, index) =>
            index !== entryIndex &&
            e.title.toLowerCase() === updatedEntry.title.toLowerCase() &&
            e.date === updatedEntry.date
        );

        if (duplicate) {
          return {
            success: false,
            errors: [
              {
                field: 'title',
                message:
                  'An entry with this title already exists for this date',
                code: 'DUPLICATE_ENTRY',
              },
            ],
          };
        }
      }

      // Replace entry in array
      entries[entryIndex] = updatedEntry;

      // Re-sort if date was changed
      if (input.date) {
        entries.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      }

      // Save to storage
      await this.saveEntries(entries);

      return {
        success: true,
        data: updatedEntry,
      };
    } catch (error) {
      console.error('Error updating entry:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to update entry',
            code: 'UPDATE_ENTRY_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Delete an entry by ID
   */
  public async deleteEntry(id: string): Promise<DiaryEntryResult<boolean>> {
    try {
      // Validate ID
      const idValidation = await validationService.validateId(id);
      if (!idValidation.isValid) {
        return {
          success: false,
          errors: idValidation.errors,
        };
      }

      // Load entries
      const entries = await this.loadEntries();
      const entryIndex = entries.findIndex((e) => e.id === id);

      if (entryIndex === -1) {
        return {
          success: false,
          errors: [
            {
              field: 'id',
              message: 'Entry not found',
              code: 'ENTRY_NOT_FOUND',
            },
          ],
        };
      }

      // Remove entry
      entries.splice(entryIndex, 1);

      // Save to storage
      await this.saveEntries(entries);

      return {
        success: true,
        data: true,
      };
    } catch (error) {
      console.error('Error deleting entry:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to delete entry',
            code: 'DELETE_ENTRY_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Get entries by date range
   */
  public async getEntriesByDateRange(
    startDate: string,
    endDate: string
  ): Promise<DiaryEntryResult<DiaryEntry[]>> {
    try {
      // Validate dates
      const startValidation = await validationService.validateDate(startDate);
      const endValidation = await validationService.validateDate(endDate);

      const errors = [];
      if (!startValidation.isValid) {
        errors.push(
          ...startValidation.errors.map((e) => ({ ...e, field: 'startDate' }))
        );
      }
      if (!endValidation.isValid) {
        errors.push(
          ...endValidation.errors.map((e) => ({ ...e, field: 'endDate' }))
        );
      }

      if (errors.length > 0) {
        return {
          success: false,
          errors,
        };
      }

      // Validate date range
      if (new Date(startDate) > new Date(endDate)) {
        return {
          success: false,
          errors: [
            {
              field: 'dateRange',
              message: 'Start date must be before or equal to end date',
              code: 'INVALID_DATE_RANGE',
            },
          ],
        };
      }

      const entries = await this.loadEntries();
      const filteredEntries = entries.filter((entry) => {
        const entryDate = new Date(entry.date);
        return (
          entryDate >= new Date(startDate) && entryDate <= new Date(endDate)
        );
      });

      return {
        success: true,
        data: filteredEntries,
      };
    } catch (error) {
      console.error('Error getting entries by date range:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to load entries by date range',
            code: 'LOAD_ENTRIES_BY_RANGE_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Search entries by text content
   */
  public async searchEntries(
    query: string,
    options?: DiaryEntrySearchOptions
  ): Promise<DiaryEntryResult<DiaryEntry[]>> {
    try {
      if (!query || query.trim() === '') {
        return {
          success: false,
          errors: [
            {
              field: 'query',
              message: 'Search query cannot be empty',
              code: 'EMPTY_SEARCH_QUERY',
            },
          ],
        };
      }

      const entries = await this.loadEntries();
      const searchTerm = query.toLowerCase().trim();

      let filteredEntries = entries.filter((entry) => {
        const titleMatch = entry.title.toLowerCase().includes(searchTerm);
        const contentMatch = entry.content.toLowerCase().includes(searchTerm);
        const tagMatch = entry.tags.some((tag) =>
          tag.toLowerCase().includes(searchTerm)
        );

        return titleMatch || contentMatch || tagMatch;
      });

      // Apply additional filters if provided
      if (options) {
        if (options.tags && options.tags.length > 0) {
          filteredEntries = filteredEntries.filter((entry) =>
            options.tags!.some((tag) => entry.tags.includes(tag))
          );
        }

        if (options.mood) {
          filteredEntries = filteredEntries.filter(
            (entry) => entry.mood === options.mood
          );
        }

        if (options.startDate || options.endDate) {
          filteredEntries = filteredEntries.filter((entry) => {
            const entryDate = new Date(entry.date);
            const start = options.startDate
              ? new Date(options.startDate)
              : null;
            const end = options.endDate ? new Date(options.endDate) : null;

            return (!start || entryDate >= start) && (!end || entryDate <= end);
          });
        }
      }

      return {
        success: true,
        data: filteredEntries,
      };
    } catch (error) {
      console.error('Error searching entries:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to search entries',
            code: 'SEARCH_ENTRIES_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Get entries filtered by criteria
   */
  public async getEntriesFiltered(
    filter: DiaryEntryFilter
  ): Promise<DiaryEntryResult<DiaryEntry[]>> {
    try {
      const entries = await this.loadEntries();
      let filteredEntries = [...entries];

      // Apply filters
      if (filter.tags && filter.tags.length > 0) {
        filteredEntries = filteredEntries.filter((entry) =>
          filter.tags!.some((tag) => entry.tags.includes(tag))
        );
      }

      if (filter.mood) {
        filteredEntries = filteredEntries.filter(
          (entry) => entry.mood === filter.mood
        );
      }

      if (filter.startDate) {
        const startDate = new Date(filter.startDate);
        filteredEntries = filteredEntries.filter(
          (entry) => new Date(entry.date) >= startDate
        );
      }

      if (filter.endDate) {
        const endDate = new Date(filter.endDate);
        filteredEntries = filteredEntries.filter(
          (entry) => new Date(entry.date) <= endDate
        );
      }

      if (filter.hasContent !== undefined) {
        filteredEntries = filteredEntries.filter((entry) => {
          const hasContent = entry.content.trim().length > 0;
          return filter.hasContent ? hasContent : !hasContent;
        });
      }

      // Apply sorting
      if (filter.sortBy) {
        switch (filter.sortBy) {
          case 'date':
            filteredEntries.sort((a, b) => {
              const dateA = new Date(a.date).getTime();
              const dateB = new Date(b.date).getTime();
              return filter.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
            });
            break;
          case 'title':
            filteredEntries.sort((a, b) => {
              const comparison = a.title.localeCompare(b.title);
              return filter.sortOrder === 'asc' ? comparison : -comparison;
            });
            break;
          case 'created':
            filteredEntries.sort((a, b) => {
              const dateA = new Date(a.createdAt).getTime();
              const dateB = new Date(b.createdAt).getTime();
              return filter.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
            });
            break;
          case 'updated':
            filteredEntries.sort((a, b) => {
              const dateA = new Date(a.updatedAt).getTime();
              const dateB = new Date(b.updatedAt).getTime();
              return filter.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
            });
            break;
        }
      }

      // Apply pagination
      if (filter.limit) {
        const start = filter.offset || 0;
        filteredEntries = filteredEntries.slice(start, start + filter.limit);
      }

      return {
        success: true,
        data: filteredEntries,
      };
    } catch (error) {
      console.error('Error getting filtered entries:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to load filtered entries',
            code: 'LOAD_FILTERED_ENTRIES_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Get entry statistics
   */
  public async getEntryStats(): Promise<{
    totalEntries: number;
    entriesThisMonth: number;
    entriesThisYear: number;
    totalWords: number;
    averageWordsPerEntry: number;
    allTags: string[];
    mostUsedTags: Array<{ tag: string; count: number }>;
    moodDistribution: Record<string, number>;
  }> {
    try {
      const entries = await this.loadEntries();
      const now = new Date();
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const thisYear = new Date(now.getFullYear(), 0, 1);

      // Basic counts
      const totalEntries = entries.length;
      const entriesThisMonth = entries.filter(
        (entry) => new Date(entry.date) >= thisMonth
      ).length;
      const entriesThisYear = entries.filter(
        (entry) => new Date(entry.date) >= thisYear
      ).length;

      // Word counts
      const totalWords = entries.reduce((sum, entry) => {
        const wordCount = entry.content
          .split(/\s+/)
          .filter((word) => word.length > 0).length;
        return sum + wordCount;
      }, 0);
      const averageWordsPerEntry =
        totalEntries > 0 ? totalWords / totalEntries : 0;

      // Tag analysis
      const tagCounts: Record<string, number> = {};
      const allTags: string[] = [];

      entries.forEach((entry) => {
        entry.tags.forEach((tag) => {
          if (!allTags.includes(tag)) {
            allTags.push(tag);
          }
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });

      const mostUsedTags = Object.entries(tagCounts)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Mood distribution
      const moodDistribution: Record<string, number> = {};
      entries.forEach((entry) => {
        if (entry.mood) {
          moodDistribution[entry.mood] =
            (moodDistribution[entry.mood] || 0) + 1;
        }
      });

      return {
        totalEntries,
        entriesThisMonth,
        entriesThisYear,
        totalWords,
        averageWordsPerEntry: Math.round(averageWordsPerEntry * 100) / 100,
        allTags: allTags.sort(),
        mostUsedTags,
        moodDistribution,
      };
    } catch (error) {
      console.error('Error getting entry stats:', error);
      return {
        totalEntries: 0,
        entriesThisMonth: 0,
        entriesThisYear: 0,
        totalWords: 0,
        averageWordsPerEntry: 0,
        allTags: [],
        mostUsedTags: [],
        moodDistribution: {},
      };
    }
  }

  /**
   * Export all entries as JSON
   */
  public async exportEntries(): Promise<string> {
    try {
      const entries = await this.loadEntries();
      return JSON.stringify(entries, null, 2);
    } catch (error) {
      console.error('Error exporting entries:', error);
      throw new Error('Failed to export entries');
    }
  }

  /**
   * Import entries from JSON
   */
  public async importEntries(
    jsonData: string,
    mergeMode: 'replace' | 'merge' = 'merge'
  ): Promise<DiaryEntryResult<DiaryEntry[]>> {
    try {
      // Parse JSON
      let importedEntries: DiaryEntry[];
      try {
        importedEntries = JSON.parse(jsonData);
      } catch (error) {
        return {
          success: false,
          errors: [
            {
              field: 'jsonData',
              message: 'Invalid JSON format',
              code: 'INVALID_JSON',
            },
          ],
        };
      }

      // Validate imported entries
      if (!Array.isArray(importedEntries)) {
        return {
          success: false,
          errors: [
            {
              field: 'jsonData',
              message: 'JSON must contain an array of entries',
              code: 'INVALID_JSON_STRUCTURE',
            },
          ],
        };
      }

      const validatedEntries: DiaryEntry[] = [];
      const validationErrors = [];

      for (let i = 0; i < importedEntries.length; i++) {
        const entry = importedEntries[i];
        const validation = await validationService.validateEntry(entry);

        if (validation.isValid) {
          validatedEntries.push(entry);
        } else {
          validationErrors.push({
            field: `entry[${i}]`,
            message: `Invalid entry at index ${i}: ${validation.errors.map((e) => e.message).join(', ')}`,
            code: 'INVALID_ENTRY_DATA',
          });
        }
      }

      if (validationErrors.length > 0) {
        return {
          success: false,
          errors: validationErrors,
        };
      }

      // Handle merge mode
      let finalEntries: DiaryEntry[];

      if (mergeMode === 'replace') {
        finalEntries = validatedEntries;
      } else {
        // Merge mode: combine with existing entries, avoiding duplicates
        const existingEntries = await this.loadEntries();
        const existingIds = new Set(existingEntries.map((e) => e.id));

        const newEntries = validatedEntries.filter(
          (e) => !existingIds.has(e.id)
        );
        finalEntries = [...existingEntries, ...newEntries];

        // Sort by date
        finalEntries.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      }

      // Save to storage
      await this.saveEntries(finalEntries);

      return {
        success: true,
        data: finalEntries,
      };
    } catch (error) {
      console.error('Error importing entries:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to import entries',
            code: 'IMPORT_ENTRIES_FAILED',
          },
        ],
      };
    }
  }

  /**
   * Clear all entries (with confirmation)
   */
  public async clearAllEntries(): Promise<DiaryEntryResult<boolean>> {
    try {
      await this.saveEntries([]);
      return {
        success: true,
        data: true,
      };
    } catch (error) {
      console.error('Error clearing entries:', error);
      return {
        success: false,
        errors: [
          {
            field: 'general',
            message: 'Failed to clear entries',
            code: 'CLEAR_ENTRIES_FAILED',
          },
        ],
      };
    }
  }
}

// Export singleton instance
export const diaryEntryService = DiaryEntryService.getInstance();
