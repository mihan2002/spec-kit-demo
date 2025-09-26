/**
 * Service interface definitions
 * Defines contracts for all service layer implementations
 */

import {
  DiaryEntry,
  CreateDiaryEntryInput,
  UpdateDiaryEntryInput,
  DiaryEntrySearchFilters,
  DiaryEntrySearchResult,
  DiaryEntryStats,
  DiaryEntryExportConfig,
} from './DiaryEntry';
import { DiarySettings, UpdateDiarySettingsInput } from './DiarySettings';
import {
  DiaryCollection,
  CreateDiaryCollectionInput,
  UpdateDiaryCollectionInput,
  DiaryCollectionStats,
} from './DiaryCollection';

/**
 * Storage service interface for localStorage abstraction
 */
export interface IStorageService {
  /** Get item from storage */
  getItem<T>(key: string): Promise<T | null>;

  /** Set item in storage */
  setItem<T>(key: string, value: T): Promise<void>;

  /** Remove item from storage */
  removeItem(key: string): Promise<void>;

  /** Clear all items from storage */
  clear(): Promise<void>;

  /** Get all keys in storage */
  getAllKeys(): Promise<string[]>;

  /** Get storage usage information */
  getStorageUsage(): Promise<{
    used: number;
    available: number;
    total: number;
    percentage: number;
  }>;

  /** Check if storage is available */
  isAvailable(): boolean;

  /** Watch for storage changes */
  onStorageChange(
    callback: (key: string, newValue: any, oldValue: any) => void
  ): () => void;
}

/**
 * Validation service interface for data validation
 */
export interface IValidationService {
  /** Validate diary entry data */
  validateEntry(entry: Partial<DiaryEntry>): ValidationResult;

  /** Validate settings data */
  validateSettings(settings: Partial<DiarySettings>): ValidationResult;

  /** Validate collection data */
  validateCollection(collection: Partial<DiaryCollection>): ValidationResult;

  /** Validate email address */
  validateEmail(email: string): boolean;

  /** Validate URL */
  validateUrl(url: string): boolean;

  /** Validate date range */
  validateDateRange(startDate: Date, endDate: Date): boolean;

  /** Validate file size */
  validateFileSize(size: number, maxSize: number): boolean;

  /** Validate image file */
  validateImageFile(file: File): ValidationResult;

  /** Sanitize HTML content */
  sanitizeHtml(html: string): string;

  /** Validate and sanitize tag name */
  validateTag(tag: string): ValidationResult;
}

/**
 * Diary entry service interface
 */
export interface IDiaryEntryService {
  /** Create a new diary entry */
  createEntry(entry: CreateDiaryEntryInput): Promise<DiaryEntry>;

  /** Update an existing diary entry */
  updateEntry(entry: UpdateDiaryEntryInput): Promise<DiaryEntry>;

  /** Delete a diary entry */
  deleteEntry(id: string): Promise<void>;

  /** Get a diary entry by ID */
  getEntry(id: string): Promise<DiaryEntry | null>;

  /** Get all diary entries */
  getAllEntries(): Promise<DiaryEntry[]>;

  /** Search and filter entries */
  searchEntries(
    filters: DiaryEntrySearchFilters
  ): Promise<DiaryEntrySearchResult>;

  /** Get entries by date range */
  getEntriesByDateRange(startDate: Date, endDate: Date): Promise<DiaryEntry[]>;

  /** Get entries by tags */
  getEntriesByTags(tags: string[]): Promise<DiaryEntry[]>;

  /** Get entry statistics */
  getStats(): Promise<DiaryEntryStats>;

  /** Export entries */
  exportEntries(config: DiaryEntryExportConfig): Promise<Blob>;

  /** Import entries from file */
  importEntries(file: File): Promise<DiaryEntry[]>;

  /** Duplicate an entry */
  duplicateEntry(id: string): Promise<DiaryEntry>;

  /** Archive/unarchive entries */
  archiveEntry(id: string, archived: boolean): Promise<void>;

  /** Get all unique tags */
  getAllTags(): Promise<string[]>;

  /** Get tag usage statistics */
  getTagStats(): Promise<Array<{ tag: string; count: number; lastUsed: Date }>>;
}

/**
 * Error handling service interface
 */
export interface IErrorHandlingService {
  /** Log an error */
  logError(error: Error, context?: any): void;

  /** Handle and format error for user display */
  handleError(error: Error): UserFriendlyError;

  /** Report error to external service */
  reportError(error: Error, userInfo?: any): Promise<void>;

  /** Get error recovery suggestions */
  getRecoverySuggestions(error: Error): string[];

  /** Check if error should be retried */
  shouldRetry(error: Error): boolean;

  /** Get retry delay for error */
  getRetryDelay(error: Error, attempt: number): number;

  /** Track error metrics */
  trackErrorMetrics(error: Error): void;

  /** Get error history */
  getErrorHistory(): Promise<ErrorLogEntry[]>;

  /** Clear error history */
  clearErrorHistory(): Promise<void>;
}

/**
 * Migration service interface for schema updates
 */
export interface IMigrationService {
  /** Get current data version */
  getCurrentVersion(): Promise<string>;

  /** Check if migration is needed */
  needsMigration(): Promise<boolean>;

  /** Run migrations to latest version */
  migrate(): Promise<MigrationResult>;

  /** Run specific migration */
  runMigration(version: string): Promise<void>;

  /** Rollback to previous version */
  rollback(): Promise<void>;

  /** Get migration history */
  getMigrationHistory(): Promise<MigrationLogEntry[]>;

  /** Backup data before migration */
  backupData(): Promise<string>;

  /** Restore data from backup */
  restoreData(backupId: string): Promise<void>;

  /** Validate data integrity */
  validateDataIntegrity(): Promise<DataIntegrityResult>;

  /** Get available migrations */
  getAvailableMigrations(): Migration[];
}

/**
 * Search service interface
 */
export interface ISearchService {
  /** Index entries for search */
  indexEntry(entry: DiaryEntry): Promise<void>;

  /** Remove entry from search index */
  removeFromIndex(entryId: string): Promise<void>;

  /** Search entries with full-text search */
  searchEntries(
    query: string,
    filters?: DiaryEntrySearchFilters
  ): Promise<DiaryEntrySearchResult>;

  /** Get search suggestions */
  getSuggestions(query: string): Promise<string[]>;

  /** Get popular search terms */
  getPopularSearches(): Promise<Array<{ term: string; count: number }>>;

  /** Clear search history */
  clearSearchHistory(): Promise<void>;

  /** Update search index */
  updateIndex(): Promise<void>;

  /** Get index statistics */
  getIndexStats(): Promise<SearchIndexStats>;

  /** Rebuild search index */
  rebuildIndex(): Promise<void>;
}

/**
 * Export service interface
 */
export interface IExportService {
  /** Export entries to JSON */
  exportToJson(entries: DiaryEntry[], config?: ExportConfig): Promise<Blob>;

  /** Export entries to CSV */
  exportToCsv(entries: DiaryEntry[], config?: ExportConfig): Promise<Blob>;

  /** Export entries to Markdown */
  exportToMarkdown(entries: DiaryEntry[], config?: ExportConfig): Promise<Blob>;

  /** Export entries to PDF */
  exportToPdf(entries: DiaryEntry[], config?: ExportConfig): Promise<Blob>;

  /** Export entries to HTML */
  exportToHtml(entries: DiaryEntry[], config?: ExportConfig): Promise<Blob>;

  /** Get export progress */
  getExportProgress(jobId: string): Promise<ExportProgress>;

  /** Cancel export job */
  cancelExport(jobId: string): Promise<void>;

  /** Get export history */
  getExportHistory(): Promise<ExportLogEntry[]>;
}

/**
 * Backup service interface
 */
export interface IBackupService {
  /** Create a backup */
  createBackup(): Promise<BackupResult>;

  /** Restore from backup */
  restoreBackup(backupId: string): Promise<void>;

  /** Get available backups */
  getBackups(): Promise<BackupEntry[]>;

  /** Delete a backup */
  deleteBackup(backupId: string): Promise<void>;

  /** Schedule automatic backups */
  scheduleBackup(schedule: BackupSchedule): Promise<void>;

  /** Get backup settings */
  getBackupSettings(): Promise<BackupSettings>;

  /** Update backup settings */
  updateBackupSettings(settings: BackupSettings): Promise<void>;

  /** Verify backup integrity */
  verifyBackup(backupId: string): Promise<BackupVerificationResult>;

  /** Get backup statistics */
  getBackupStats(): Promise<BackupStats>;
}

/**
 * Notification service interface
 */
export interface INotificationService {
  /** Show a notification */
  show(notification: NotificationRequest): Promise<string>;

  /** Hide a notification */
  hide(id: string): Promise<void>;

  /** Clear all notifications */
  clearAll(): Promise<void>;

  /** Schedule a notification */
  schedule(notification: ScheduledNotification): Promise<string>;

  /** Cancel a scheduled notification */
  cancelScheduled(id: string): Promise<void>;

  /** Request notification permission */
  requestPermission(): Promise<boolean>;

  /** Check notification permission */
  hasPermission(): Promise<boolean>;

  /** Get notification history */
  getHistory(): Promise<NotificationLogEntry[]>;

  /** Update notification settings */
  updateSettings(settings: NotificationSettings): Promise<void>;

  /** Test notification functionality */
  testNotification(): Promise<void>;
}

/**
 * Analytics service interface
 */
export interface IAnalyticsService {
  /** Track an event */
  trackEvent(event: AnalyticsEvent): Promise<void>;

  /** Track page view */
  trackPageView(page: string, metadata?: Record<string, any>): Promise<void>;

  /** Set user properties */
  setUserProperties(properties: Record<string, any>): Promise<void>;

  /** Get usage statistics */
  getUsageStats(dateRange: { start: Date; end: Date }): Promise<UsageStats>;

  /** Get feature usage */
  getFeatureUsage(): Promise<FeatureUsageStats>;

  /** Get performance metrics */
  getPerformanceMetrics(): Promise<PerformanceMetrics>;

  /** Get error statistics */
  getErrorStats(): Promise<ErrorStats>;

  /** Export analytics data */
  exportAnalytics(format: 'json' | 'csv'): Promise<Blob>;

  /** Clear analytics data */
  clearAnalytics(): Promise<void>;
}

/**
 * Supporting interfaces and types
 */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

export interface UserFriendlyError {
  title: string;
  message: string;
  suggestions: string[];
  canRetry: boolean;
  canReport: boolean;
}

export interface ErrorLogEntry {
  id: string;
  error: Error;
  timestamp: Date;
  context: any;
  userAgent?: string;
  url?: string;
  userId?: string;
}

export interface MigrationResult {
  success: boolean;
  fromVersion: string;
  toVersion: string;
  migrationsRun: string[];
  errors: string[];
  backupId?: string;
}

export interface MigrationLogEntry {
  version: string;
  timestamp: Date;
  success: boolean;
  error?: string;
  backupId?: string;
}

export interface DataIntegrityResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  repaired: number;
}

export interface Migration {
  version: string;
  description: string;
  up: () => Promise<void>;
  down: () => Promise<void>;
  dependencies: string[];
}

export interface SearchIndexStats {
  totalEntries: number;
  indexSize: number;
  lastUpdated: Date;
  averageSearchTime: number;
}

export interface ExportConfig {
  includeMetadata: boolean;
  includeTags: boolean;
  dateFormat: string;
  filename?: string;
  compression?: boolean;
}

export interface ExportProgress {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  estimatedCompletion?: Date;
  error?: string;
}

export interface ExportLogEntry {
  id: string;
  format: string;
  entryCount: number;
  fileSize: number;
  timestamp: Date;
  status: 'success' | 'failed';
  error?: string;
}

export interface BackupResult {
  id: string;
  timestamp: Date;
  size: number;
  entryCount: number;
  success: boolean;
  error?: string;
}

export interface BackupEntry {
  id: string;
  timestamp: Date;
  size: number;
  entryCount: number;
  description?: string;
  automatic: boolean;
}

export interface BackupSchedule {
  frequency: 'daily' | 'weekly' | 'monthly';
  time: string; // HH:MM format
  maxBackups: number;
  enabled: boolean;
}

export interface BackupSettings {
  schedule: BackupSchedule;
  includeSettings: boolean;
  compression: boolean;
  encryption: boolean;
  cloudSync: boolean;
}

export interface BackupVerificationResult {
  isValid: boolean;
  errors: string[];
  dataIntegrityCheck: boolean;
  fileIntegrityCheck: boolean;
}

export interface BackupStats {
  totalBackups: number;
  totalSize: number;
  lastBackup?: Date;
  nextBackup?: Date;
  averageSize: number;
}

export interface NotificationRequest {
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  actions?: NotificationAction[];
  persistent?: boolean;
  timeout?: number;
}

export interface NotificationAction {
  label: string;
  action: string;
  primary?: boolean;
}

export interface ScheduledNotification extends NotificationRequest {
  scheduledTime: Date;
  repeat?: 'once' | 'daily' | 'weekly' | 'monthly';
}

export interface NotificationLogEntry {
  id: string;
  title: string;
  message: string;
  type: string;
  timestamp: Date;
  read: boolean;
  action?: string;
}

export interface NotificationSettings {
  enabled: boolean;
  types: {
    reminders: boolean;
    achievements: boolean;
    backups: boolean;
    errors: boolean;
  };
  schedule: {
    start: string;
    end: string;
    daysOfWeek: number[];
  };
  sound: boolean;
  vibrate: boolean;
}

export interface AnalyticsEvent {
  name: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  metadata?: Record<string, any>;
}

export interface UsageStats {
  pageViews: number;
  sessions: number;
  avgSessionDuration: number;
  bounceRate: number;
  topPages: Array<{ page: string; views: number }>;
  userFlow: Array<{ from: string; to: string; count: number }>;
}

export interface FeatureUsageStats {
  features: Array<{
    name: string;
    usage: number;
    lastUsed: Date;
    trend: 'up' | 'down' | 'stable';
  }>;
  adoptionRate: number;
  mostUsedFeatures: string[];
  leastUsedFeatures: string[];
}

export interface PerformanceMetrics {
  averageLoadTime: number;
  averageResponseTime: number;
  errorRate: number;
  uptime: number;
  memoryUsage: number;
  cacheHitRate: number;
}

export interface ErrorStats {
  totalErrors: number;
  errorRate: number;
  commonErrors: Array<{ error: string; count: number }>;
  errorsByType: Record<string, number>;
  resolution: {
    resolved: number;
    unresolved: number;
    inProgress: number;
  };
}
