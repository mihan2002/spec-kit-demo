/**
 * MigrationService - Data migration and versioning system
 *
 * Features:
 * - Automatic data schema migrations
 * - Version management and compatibility checking
 * - Backup and recovery mechanisms
 * - Progressive data transformation
 * - Rollback capabilities
 * - Migration validation and testing
 */

import { StorageService } from './StorageService';
import { ValidationService } from './ValidationService';
import {
  ErrorHandlingService,
  ErrorSeverity,
  ErrorCategory,
} from './ErrorHandlingService';
import { DiaryEntry, DiarySettings } from '../types';

// Migration version information
export interface MigrationVersion {
  major: number;
  minor: number;
  patch: number;
  label?: string; // e.g., 'alpha', 'beta', 'rc'
}

// Migration step definition
export interface MigrationStep {
  id: string;
  version: MigrationVersion;
  description: string;
  up: (data: any) => Promise<any>;
  down?: (data: any) => Promise<any>; // Rollback function
  validate?: (data: any) => boolean;
  skipOnError?: boolean;
}

// Migration execution result
export interface MigrationResult {
  success: boolean;
  version: MigrationVersion;
  steps: {
    id: string;
    success: boolean;
    error?: string;
    duration: number;
  }[];
  totalDuration: number;
  rollbackSteps?: string[];
}

// Data backup information
export interface DataBackup {
  id: string;
  version: MigrationVersion;
  timestamp: Date;
  dataSize: number;
  compressed?: boolean;
  checksum: string;
  metadata: Record<string, any>;
}

// Migration configuration
export interface MigrationConfig {
  enableBackup: boolean;
  backupRetentionDays: number;
  maxBackups: number;
  enableValidation: boolean;
  enableRollback: boolean;
  timeoutMs: number;
  retryAttempts: number;
  enableCompression: boolean;
}

/**
 * Data Migration Service
 * Handles data schema migrations, versioning, and backwards compatibility
 */
export class MigrationService {
  private static instance: MigrationService | null = null;
  private storageService: StorageService;
  private validationService: ValidationService;
  private errorService: ErrorHandlingService;
  private config: MigrationConfig;
  private migrations: Map<string, MigrationStep> = new Map();

  // Current application version
  private readonly currentVersion: MigrationVersion = {
    major: 1,
    minor: 0,
    patch: 0,
    label: 'beta',
  };

  private constructor() {
    this.storageService = StorageService.getInstance();
    this.validationService = ValidationService.getInstance();
    this.errorService = ErrorHandlingService.getInstance();

    // Default configuration
    this.config = {
      enableBackup: true,
      backupRetentionDays: 30,
      maxBackups: 10,
      enableValidation: true,
      enableRollback: true,
      timeoutMs: 30000,
      retryAttempts: 3,
      enableCompression: false, // Keep simple for now
    };

    // Load configuration and register default migrations
    this.loadConfiguration();
    this.registerDefaultMigrations();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): MigrationService {
    if (!MigrationService.instance) {
      MigrationService.instance = new MigrationService();
    }
    return MigrationService.instance;
  }

  /**
   * Configure migration settings
   */
  public configure(config: Partial<MigrationConfig>): void {
    this.config = { ...this.config, ...config };
    this.storageService.setItem('migration.config', this.config);
  }

  /**
   * Register a new migration step
   */
  public registerMigration(migration: MigrationStep): void {
    this.migrations.set(migration.id, migration);
    this.storageService.setItem(
      'migration.registered',
      Array.from(this.migrations.keys())
    );
  }

  /**
   * Get current application version
   */
  public getCurrentVersion(): MigrationVersion {
    return { ...this.currentVersion };
  }

  /**
   * Get stored data version
   */
  public getDataVersion(): MigrationVersion {
    const stored =
      this.storageService.getItem<MigrationVersion>('migration.version');
    return stored || { major: 0, minor: 0, patch: 0 };
  }

  /**
   * Check if migration is needed
   */
  public needsMigration(): boolean {
    const dataVersion = this.getDataVersion();
    const currentVersion = this.getCurrentVersion();

    return this.compareVersions(dataVersion, currentVersion) < 0;
  }

  /**
   * Perform automatic migration if needed
   */
  public async migrateIfNeeded(): Promise<MigrationResult | null> {
    if (!this.needsMigration()) {
      return null;
    }

    try {
      return await this.migrate();
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.CRITICAL,
        ErrorCategory.SYSTEM,
        { operation: 'migrateIfNeeded' }
      );
      throw error;
    }
  }

  /**
   * Perform full migration
   */
  public async migrate(
    targetVersion?: MigrationVersion
  ): Promise<MigrationResult> {
    const startTime = Date.now();
    const fromVersion = this.getDataVersion();
    const toVersion = targetVersion || this.getCurrentVersion();

    const result: MigrationResult = {
      success: false,
      version: toVersion,
      steps: [],
      totalDuration: 0,
      rollbackSteps: [],
    };

    try {
      // Create backup if enabled
      let backupId: string | undefined;
      if (this.config.enableBackup) {
        backupId = await this.createBackup();
      }

      // Get migration steps to execute
      const steps = this.getMigrationSteps(fromVersion, toVersion);

      if (steps.length === 0) {
        result.success = true;
        result.totalDuration = Date.now() - startTime;
        return result;
      }

      // Execute migration steps
      for (const step of steps) {
        const stepStartTime = Date.now();

        try {
          // Validate current data if required
          if (this.config.enableValidation && step.validate) {
            const currentData = this.getAllData();
            if (!step.validate(currentData)) {
              throw new Error(
                `Validation failed for migration step ${step.id}`
              );
            }
          }

          // Execute migration step
          const currentData = this.getAllData();
          const migratedData = await this.executeWithTimeout(
            () => step.up(currentData),
            this.config.timeoutMs
          );

          // Save migrated data
          await this.saveAllData(migratedData);

          // Record successful step
          result.steps.push({
            id: step.id,
            success: true,
            duration: Date.now() - stepStartTime,
          });

          // Update version after each successful step
          this.setDataVersion(step.version);
        } catch (stepError) {
          const error =
            stepError instanceof Error
              ? stepError
              : new Error(String(stepError));

          result.steps.push({
            id: step.id,
            success: false,
            error: error.message,
            duration: Date.now() - stepStartTime,
          });

          // Log the error
          this.errorService.handleError(
            error,
            ErrorSeverity.HIGH,
            ErrorCategory.SYSTEM,
            { migrationStep: step.id, version: step.version }
          );

          // Handle step failure
          if (!step.skipOnError) {
            // Attempt rollback if enabled
            if (this.config.enableRollback) {
              await this.rollback(
                result.steps.filter((s) => s.success).map((s) => s.id)
              );
            }
            throw error;
          }
        }
      }

      // Clean up old backups
      if (this.config.enableBackup) {
        await this.cleanupOldBackups();
      }

      result.success = true;
      result.totalDuration = Date.now() - startTime;

      return result;
    } catch (error) {
      result.success = false;
      result.totalDuration = Date.now() - startTime;

      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.CRITICAL,
        ErrorCategory.SYSTEM,
        {
          operation: 'migrate',
          fromVersion,
          toVersion,
          stepsCompleted: result.steps.length,
        }
      );

      throw error;
    }
  }

  /**
   * Rollback to previous version
   */
  public async rollback(completedSteps: string[]): Promise<void> {
    if (!this.config.enableRollback) {
      throw new Error('Rollback is disabled');
    }

    try {
      // Execute rollback steps in reverse order
      for (const stepId of completedSteps.reverse()) {
        const step = this.migrations.get(stepId);
        if (step && step.down) {
          const currentData = this.getAllData();
          const rolledBackData = await step.down(currentData);
          await this.saveAllData(rolledBackData);
        }
      }
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.CRITICAL,
        ErrorCategory.SYSTEM,
        { operation: 'rollback', completedSteps }
      );
      throw error;
    }
  }

  /**
   * Create backup of current data
   */
  public async createBackup(): Promise<string> {
    try {
      const backupId = `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const currentData = this.getAllData();
      const dataString = JSON.stringify(currentData);

      const backup: DataBackup = {
        id: backupId,
        version: this.getDataVersion(),
        timestamp: new Date(),
        dataSize: dataString.length,
        compressed: false,
        checksum: this.generateChecksum(dataString),
        metadata: {
          userAgent:
            typeof navigator !== 'undefined' ? navigator.userAgent : '',
          url: typeof window !== 'undefined' ? window.location.href : '',
        },
      };

      // Store backup data
      this.storageService.setItem(`backup.data.${backupId}`, currentData);

      // Store backup metadata
      const backups = this.storageService.getItem<DataBackup[]>(
        'migration.backups',
        []
      );
      backups.push(backup);

      // Keep only the most recent backups
      if (backups.length > this.config.maxBackups) {
        const oldBackups = backups.splice(
          0,
          backups.length - this.config.maxBackups
        );
        oldBackups.forEach((oldBackup) => {
          this.storageService.removeItem(`backup.data.${oldBackup.id}`);
        });
      }

      this.storageService.setItem('migration.backups', backups);

      return backupId;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.HIGH,
        ErrorCategory.STORAGE,
        { operation: 'createBackup' }
      );
      throw error;
    }
  }

  /**
   * Restore from backup
   */
  public async restoreFromBackup(backupId: string): Promise<void> {
    try {
      const backups = this.storageService.getItem<DataBackup[]>(
        'migration.backups',
        []
      );
      const backup = backups.find((b) => b.id === backupId);

      if (!backup) {
        throw new Error(`Backup ${backupId} not found`);
      }

      const backupData = this.storageService.getItem(`backup.data.${backupId}`);
      if (!backupData) {
        throw new Error(`Backup data for ${backupId} not found`);
      }

      // Verify backup integrity
      const dataString = JSON.stringify(backupData);
      const checksum = this.generateChecksum(dataString);

      if (checksum !== backup.checksum) {
        throw new Error(`Backup ${backupId} integrity check failed`);
      }

      // Restore data
      await this.saveAllData(backupData);
      this.setDataVersion(backup.version);
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.CRITICAL,
        ErrorCategory.STORAGE,
        { operation: 'restoreFromBackup', backupId }
      );
      throw error;
    }
  }

  /**
   * Get all available backups
   */
  public getAvailableBackups(): DataBackup[] {
    return this.storageService.getItem<DataBackup[]>('migration.backups', []);
  }

  /**
   * Get migration history
   */
  public getMigrationHistory(): MigrationResult[] {
    return this.storageService.getItem<MigrationResult[]>(
      'migration.history',
      []
    );
  }

  /**
   * Export migration data for debugging
   */
  public exportMigrationData(): {
    currentVersion: MigrationVersion;
    dataVersion: MigrationVersion;
    registeredMigrations: string[];
    migrationHistory: MigrationResult[];
    backups: DataBackup[];
    config: MigrationConfig;
  } {
    return {
      currentVersion: this.getCurrentVersion(),
      dataVersion: this.getDataVersion(),
      registeredMigrations: Array.from(this.migrations.keys()),
      migrationHistory: this.getMigrationHistory(),
      backups: this.getAvailableBackups(),
      config: this.config,
    };
  }

  // Private methods

  private loadConfiguration(): void {
    const savedConfig =
      this.storageService.getItem<Partial<MigrationConfig>>('migration.config');
    if (savedConfig) {
      this.config = { ...this.config, ...savedConfig };
    }
  }

  private registerDefaultMigrations(): void {
    // Migration from version 0.0.0 to 1.0.0
    this.registerMigration({
      id: 'initial_setup_1.0.0',
      version: { major: 1, minor: 0, patch: 0 },
      description: 'Initial data structure setup',
      up: async (data: any) => {
        // Ensure basic structure exists
        const migrated = {
          entries: data.entries || [],
          settings: data.settings || {
            theme: 'light',
            dateFormat: 'YYYY-MM-DD',
            autoSave: true,
            confirmDelete: true,
            defaultSort: 'date-desc',
          },
          metadata: data.metadata || {
            version: '1.0.0',
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
          },
        };

        return migrated;
      },
      validate: (data: any) => {
        return data && typeof data === 'object';
      },
    });

    // Future migration example (commented out)
    // this.registerMigration({
    //   id: 'add_tags_1.1.0',
    //   version: { major: 1, minor: 1, patch: 0 },
    //   description: 'Add tags support to diary entries',
    //   up: async (data: any) => {
    //     if (data.entries) {
    //       data.entries.forEach((entry: any) => {
    //         if (!entry.tags) {
    //           entry.tags = [];
    //         }
    //       });
    //     }
    //     return data;
    //   },
    //   down: async (data: any) => {
    //     if (data.entries) {
    //       data.entries.forEach((entry: any) => {
    //         delete entry.tags;
    //       });
    //     }
    //     return data;
    //   }
    // });
  }

  private compareVersions(v1: MigrationVersion, v2: MigrationVersion): number {
    if (v1.major !== v2.major) {
      return v1.major - v2.major;
    }
    if (v1.minor !== v2.minor) {
      return v1.minor - v2.minor;
    }
    return v1.patch - v2.patch;
  }

  private getMigrationSteps(
    fromVersion: MigrationVersion,
    toVersion: MigrationVersion
  ): MigrationStep[] {
    const steps: MigrationStep[] = [];

    for (const migration of this.migrations.values()) {
      const migrationVersion = migration.version;

      // Include migration if it's between fromVersion and toVersion
      if (
        this.compareVersions(migrationVersion, fromVersion) > 0 &&
        this.compareVersions(migrationVersion, toVersion) <= 0
      ) {
        steps.push(migration);
      }
    }

    // Sort by version
    steps.sort((a, b) => this.compareVersions(a.version, b.version));

    return steps;
  }

  private getAllData(): any {
    // Get all application data for migration
    const entries = this.storageService.getItem<DiaryEntry[]>(
      'diary.entries',
      []
    );
    const settings =
      this.storageService.getItem<DiarySettings>('diary.settings');
    const metadata = this.storageService.getItem('diary.metadata', {});

    return {
      entries,
      settings,
      metadata,
      version: this.getDataVersion(),
    };
  }

  private async saveAllData(data: any): Promise<void> {
    // Save migrated data back to storage
    if (data.entries) {
      this.storageService.setItem('diary.entries', data.entries);
    }

    if (data.settings) {
      this.storageService.setItem('diary.settings', data.settings);
    }

    if (data.metadata) {
      this.storageService.setItem('diary.metadata', data.metadata);
    }
  }

  private setDataVersion(version: MigrationVersion): void {
    this.storageService.setItem('migration.version', version);
  }

  private async executeWithTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Migration operation timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      operation()
        .then((result) => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch((error) => {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  private generateChecksum(data: string): string {
    // Simple hash function for checksum (in production, use a proper hash library)
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36);
  }

  private async cleanupOldBackups(): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(
        cutoffDate.getDate() - this.config.backupRetentionDays
      );

      const backups = this.getAvailableBackups();
      const oldBackups = backups.filter(
        (backup) => backup.timestamp < cutoffDate
      );

      for (const backup of oldBackups) {
        this.storageService.removeItem(`backup.data.${backup.id}`);
      }

      const remainingBackups = backups.filter(
        (backup) => backup.timestamp >= cutoffDate
      );
      this.storageService.setItem('migration.backups', remainingBackups);
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.MEDIUM,
        ErrorCategory.SYSTEM,
        { operation: 'cleanupOldBackups' }
      );
      // Don't throw - cleanup errors shouldn't break the main migration
    }
  }
}

// Export singleton instance
export const migrationService = MigrationService.getInstance();

// Export utility functions
export const versionToString = (version: MigrationVersion): string => {
  let versionString = `${version.major}.${version.minor}.${version.patch}`;
  if (version.label) {
    versionString += `-${version.label}`;
  }
  return versionString;
};

export const parseVersion = (versionString: string): MigrationVersion => {
  const parts = versionString.split('-');
  const versionParts = parts[0].split('.');

  return {
    major: parseInt(versionParts[0], 10) || 0,
    minor: parseInt(versionParts[1], 10) || 0,
    patch: parseInt(versionParts[2], 10) || 0,
    label: parts[1] || undefined,
  };
};
