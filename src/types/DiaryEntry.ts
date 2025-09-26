/**
 * Core DiaryEntry interface and related types
 * Defines the structure and validation rules for diary entries
 */

export interface DiaryEntry {
  /** Unique identifier for the diary entry */
  id: string;

  /** Title of the diary entry */
  title: string;

  /** Main content/body of the diary entry */
  content: string;

  /** Date the entry is associated with (user-selected date) */
  date: Date;

  /** Timestamp when the entry was created */
  createdAt: Date;

  /** Timestamp when the entry was last updated */
  updatedAt: Date;

  /** Array of tags associated with the entry */
  tags: string[];
}

/**
 * Input type for creating a new diary entry
 * Omits auto-generated fields (id, createdAt, updatedAt)
 */
export type CreateDiaryEntryInput = Omit<
  DiaryEntry,
  'id' | 'createdAt' | 'updatedAt'
>;

/**
 * Input type for updating an existing diary entry
 * All fields are optional except id
 */
export type UpdateDiaryEntryInput = {
  id: string;
} & Partial<Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>>;

/**
 * Validation rules for diary entry fields
 */
export interface DiaryEntryValidation {
  title: {
    required: boolean;
    minLength: number;
    maxLength: number;
  };
  content: {
    required: boolean;
    minLength: number;
    maxLength: number;
  };
  date: {
    required: boolean;
    futureDate: boolean;
  };
  tags: {
    maxCount: number;
    maxTagLength: number;
  };
}

/**
 * Default validation rules for diary entries
 */
export const DEFAULT_DIARY_ENTRY_VALIDATION: DiaryEntryValidation = {
  title: {
    required: true,
    minLength: 1,
    maxLength: 100,
  },
  content: {
    required: true,
    minLength: 1,
    maxLength: 10000,
  },
  date: {
    required: true,
    futureDate: false,
  },
  tags: {
    maxCount: 10,
    maxTagLength: 20,
  },
};

/**
 * Sort fields for diary entries
 */
export type DiaryEntrySortField = 'date' | 'title' | 'createdAt' | 'updatedAt';

/**
 * Sort order options
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Search filters for diary entries
 */
export interface DiaryEntrySearchFilters {
  /** Text to search in title and content */
  searchQuery?: string;

  /** Tags to filter by */
  tags?: string[];

  /** Date range filter */
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };

  /** Sort configuration */
  sortBy?: DiaryEntrySortField;
  sortOrder?: SortOrder;
}

/**
 * Result of diary entry search/filter operation
 */
export interface DiaryEntrySearchResult {
  /** Filtered and sorted entries */
  entries: DiaryEntry[];

  /** Total count before pagination */
  totalCount: number;

  /** Search metadata */
  metadata: {
    searchQuery?: string;
    appliedFilters: DiaryEntrySearchFilters;
    executionTime: number;
  };
}

/**
 * Diary entry statistics
 */
export interface DiaryEntryStats {
  /** Total number of entries */
  totalEntries: number;

  /** Total word count across all entries */
  totalWords: number;

  /** Average words per entry */
  averageWordsPerEntry: number;

  /** Most used tags */
  mostUsedTags: Array<{ tag: string; count: number }>;

  /** Entries per month */
  entriesPerMonth: Array<{ month: string; count: number }>;

  /** Longest writing streak */
  longestStreak: number;

  /** Current writing streak */
  currentStreak: number;
}

/**
 * Export format options for diary entries
 */
export type DiaryEntryExportFormat = 'json' | 'csv' | 'markdown' | 'txt';

/**
 * Export configuration
 */
export interface DiaryEntryExportConfig {
  format: DiaryEntryExportFormat;
  includeMetadata: boolean;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  tags?: string[];
}

/**
 * Application settings interface
 */
export interface DiarySettings {
  theme: 'light' | 'dark' | 'system';
  highContrast?: boolean;
  dateFormat: string;
  autoSave: boolean;
  confirmDelete: boolean;
  defaultSort: string;
  language: string;
  fontSize: 'small' | 'medium' | 'large';
  lineHeight: 'compact' | 'normal' | 'relaxed';
  maxEntries: number;
  backupEnabled: boolean;
  backupFrequency: string;
  exportFormat: string;
  showWordCount: boolean;
  showReadingTime: boolean;
  enableMarkdown: boolean;
  enableSpellCheck: boolean;
  enableAutoComplete: boolean;
  compactMode: boolean;
}
