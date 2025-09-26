/**
 * DiarySettings interface and related types
 * Manages application settings and user preferences
 */

export interface DiarySettings {
  /** General application settings */
  general: {
    /** Application theme */
    theme: 'light' | 'dark' | 'auto';

    /** Primary color for the theme */
    primaryColor: string;

    /** Language/locale setting */
    locale: string;

    /** Timezone for date handling */
    timezone: string;

    /** Date format preference */
    dateFormat: 'MM/dd/yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';

    /** Time format preference */
    timeFormat: '12h' | '24h';
  };

  /** Editor settings */
  editor: {
    /** Default font family for editor */
    fontFamily: string;

    /** Font size in pixels */
    fontSize: number;

    /** Line height multiplier */
    lineHeight: number;

    /** Auto-save enabled */
    autoSaveEnabled: boolean;

    /** Auto-save interval in seconds */
    autoSaveInterval: number;

    /** Spell check enabled */
    spellCheckEnabled: boolean;

    /** Word wrap enabled */
    wordWrapEnabled: boolean;

    /** Show word count */
    showWordCount: boolean;

    /** Show reading time */
    showReadingTime: boolean;
  };

  /** Entry settings */
  entries: {
    /** Default tags for new entries */
    defaultTags: string[];

    /** Require title for entries */
    requireTitle: boolean;

    /** Default entry template */
    defaultTemplate?: string;

    /** Sort order for entry list */
    defaultSortBy: 'date' | 'title' | 'createdAt' | 'updatedAt';
    defaultSortOrder: 'asc' | 'desc';

    /** Items per page in entry list */
    entriesPerPage: number;

    /** Show entry previews */
    showPreviews: boolean;

    /** Preview length in characters */
    previewLength: number;
  };

  /** Privacy and security settings */
  privacy: {
    /** Enable local data encryption */
    encryptionEnabled: boolean;

    /** Auto-lock after inactivity */
    autoLockEnabled: boolean;

    /** Auto-lock timeout in minutes */
    autoLockTimeout: number;

    /** Require password to unlock */
    passwordProtected: boolean;

    /** Clear data on multiple failed attempts */
    clearDataOnFailedAttempts: boolean;

    /** Number of allowed failed attempts */
    maxFailedAttempts: number;
  };

  /** Backup and sync settings */
  backup: {
    /** Auto-backup enabled */
    autoBackupEnabled: boolean;

    /** Backup frequency */
    backupFrequency: 'daily' | 'weekly' | 'monthly';

    /** Maximum number of backups to keep */
    maxBackupCount: number;

    /** Include media in backups */
    includeMediaInBackups: boolean;

    /** Compress backups */
    compressBackups: boolean;
  };

  /** Notification settings */
  notifications: {
    /** Writing reminders enabled */
    writingRemindersEnabled: boolean;

    /** Reminder time */
    reminderTime: string; // HH:MM format

    /** Reminder frequency */
    reminderFrequency: 'daily' | 'weekly' | 'custom';

    /** Custom reminder days (0 = Sunday) */
    customReminderDays: number[];

    /** Achievement notifications */
    achievementNotificationsEnabled: boolean;

    /** Backup completion notifications */
    backupNotificationsEnabled: boolean;
  };

  /** Accessibility settings */
  accessibility: {
    /** High contrast mode */
    highContrastMode: boolean;

    /** Reduced motion */
    reducedMotion: boolean;

    /** Screen reader optimizations */
    screenReaderOptimized: boolean;

    /** Keyboard navigation enhanced */
    enhancedKeyboardNavigation: boolean;

    /** Focus indicators enhanced */
    enhancedFocusIndicators: boolean;

    /** Alternative text for images */
    requireAltText: boolean;
  };

  /** Performance settings */
  performance: {
    /** Enable virtual scrolling */
    virtualScrollingEnabled: boolean;

    /** Lazy load images */
    lazyLoadImages: boolean;

    /** Cache size limit in MB */
    cacheSizeLimit: number;

    /** Preload adjacent entries */
    preloadAdjacentEntries: boolean;

    /** Animation duration multiplier */
    animationSpeed: number;
  };

  /** Export settings */
  export: {
    /** Default export format */
    defaultFormat: 'json' | 'csv' | 'markdown' | 'txt';

    /** Include metadata in exports */
    includeMetadata: boolean;

    /** Include tags in exports */
    includeTags: boolean;

    /** Date format for exports */
    exportDateFormat: string;

    /** File naming pattern */
    fileNamePattern: string;
  };
}

/**
 * Default settings configuration
 */
export const DEFAULT_DIARY_SETTINGS: DiarySettings = {
  general: {
    theme: 'auto',
    primaryColor: '#1976d2',
    locale: 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    dateFormat: 'MM/dd/yyyy',
    timeFormat: '12h',
  },
  editor: {
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: 16,
    lineHeight: 1.6,
    autoSaveEnabled: true,
    autoSaveInterval: 30,
    spellCheckEnabled: true,
    wordWrapEnabled: true,
    showWordCount: true,
    showReadingTime: true,
  },
  entries: {
    defaultTags: [],
    requireTitle: true,
    defaultSortBy: 'date',
    defaultSortOrder: 'desc',
    entriesPerPage: 20,
    showPreviews: true,
    previewLength: 150,
  },
  privacy: {
    encryptionEnabled: false,
    autoLockEnabled: false,
    autoLockTimeout: 30,
    passwordProtected: false,
    clearDataOnFailedAttempts: false,
    maxFailedAttempts: 5,
  },
  backup: {
    autoBackupEnabled: true,
    backupFrequency: 'weekly',
    maxBackupCount: 10,
    includeMediaInBackups: true,
    compressBackups: true,
  },
  notifications: {
    writingRemindersEnabled: false,
    reminderTime: '20:00',
    reminderFrequency: 'daily',
    customReminderDays: [1, 2, 3, 4, 5], // Monday to Friday
    achievementNotificationsEnabled: true,
    backupNotificationsEnabled: true,
  },
  accessibility: {
    highContrastMode: false,
    reducedMotion: false,
    screenReaderOptimized: false,
    enhancedKeyboardNavigation: false,
    enhancedFocusIndicators: false,
    requireAltText: false,
  },
  performance: {
    virtualScrollingEnabled: true,
    lazyLoadImages: true,
    cacheSizeLimit: 50,
    preloadAdjacentEntries: true,
    animationSpeed: 1.0,
  },
  export: {
    defaultFormat: 'json',
    includeMetadata: true,
    includeTags: true,
    exportDateFormat: 'yyyy-MM-dd',
    fileNamePattern: 'diary-export-{date}',
  },
};

/**
 * Settings validation rules
 */
export interface DiarySettingsValidation {
  general: {
    primaryColor: {
      pattern: string;
    };
    locale: {
      allowedValues: string[];
    };
    dateFormat: {
      allowedValues: string[];
    };
  };
  editor: {
    fontSize: {
      min: number;
      max: number;
    };
    lineHeight: {
      min: number;
      max: number;
    };
    autoSaveInterval: {
      min: number;
      max: number;
    };
  };
  privacy: {
    autoLockTimeout: {
      min: number;
      max: number;
    };
    maxFailedAttempts: {
      min: number;
      max: number;
    };
  };
  performance: {
    cacheSizeLimit: {
      min: number;
      max: number;
    };
    animationSpeed: {
      min: number;
      max: number;
    };
  };
}

/**
 * Settings update input type
 */
export type UpdateDiarySettingsInput = Partial<DiarySettings>;

/**
 * Settings section type for granular updates
 */
export type DiarySettingsSection = keyof DiarySettings;
