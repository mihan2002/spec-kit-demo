/**
 * StorageService implementation for localStorage abstraction
 * Provides a clean interface for browser localStorage with error handling and type safety
 */

import { IStorageService } from '../types/ServiceInterfaces';

export class StorageService implements IStorageService {
  private static instance: StorageService | null = null;
  private storageChangeCallbacks: Array<
    (key: string, newValue: any, oldValue: any) => void
  > = [];

  private constructor() {
    // Listen for storage events from other tabs
    window.addEventListener('storage', this.handleStorageEvent.bind(this));
  }

  /**
   * Get singleton instance of StorageService
   */
  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  /**
   * Get item from localStorage with type safety
   */
  public async getItem<T>(key: string): Promise<T | null> {
    try {
      if (!this.isAvailable()) {
        throw new Error('localStorage is not available');
      }

      const item = localStorage.getItem(key);
      if (item === null) {
        return null;
      }

      // Try to parse as JSON, fall back to string if it fails
      try {
        return JSON.parse(item) as T;
      } catch {
        return item as unknown as T;
      }
    } catch (error) {
      console.error('Error getting item from localStorage:', error);
      return null;
    }
  }

  /**
   * Set item in localStorage with JSON serialization
   */
  public async setItem<T>(key: string, value: T): Promise<void> {
    try {
      if (!this.isAvailable()) {
        throw new Error('localStorage is not available');
      }

      const oldValue = await this.getItem(key);

      let serializedValue: string;
      if (typeof value === 'string') {
        serializedValue = value;
      } else {
        serializedValue = JSON.stringify(value);
      }

      localStorage.setItem(key, serializedValue);

      // Notify callbacks of change
      this.notifyStorageChange(key, value, oldValue);
    } catch (error) {
      if (
        error instanceof DOMException &&
        (error.code === 22 || // QUOTA_EXCEEDED_ERR
          error.code === 1014 || // NS_ERROR_DOM_QUOTA_REACHED
          error.name === 'QuotaExceededError' ||
          error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
      ) {
        throw new Error(`Storage quota exceeded when setting key: ${key}`);
      }
      console.error('Error setting item in localStorage:', error);
      throw error;
    }
  }

  /**
   * Remove item from localStorage
   */
  public async removeItem(key: string): Promise<void> {
    try {
      if (!this.isAvailable()) {
        throw new Error('localStorage is not available');
      }

      const oldValue = await this.getItem(key);
      localStorage.removeItem(key);

      // Notify callbacks of change
      this.notifyStorageChange(key, null, oldValue);
    } catch (error) {
      console.error('Error removing item from localStorage:', error);
      throw error;
    }
  }

  /**
   * Clear all items from localStorage
   */
  public async clear(): Promise<void> {
    try {
      if (!this.isAvailable()) {
        throw new Error('localStorage is not available');
      }

      const keys = await this.getAllKeys();
      localStorage.clear();

      // Notify callbacks for all cleared keys
      keys.forEach((key) => {
        this.notifyStorageChange(key, null, undefined);
      });
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      throw error;
    }
  }

  /**
   * Get all keys from localStorage
   */
  public async getAllKeys(): Promise<string[]> {
    try {
      if (!this.isAvailable()) {
        return [];
      }

      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          keys.push(key);
        }
      }
      return keys;
    } catch (error) {
      console.error('Error getting keys from localStorage:', error);
      return [];
    }
  }

  /**
   * Get storage usage information
   */
  public async getStorageUsage(): Promise<{
    used: number;
    available: number;
    total: number;
    percentage: number;
  }> {
    try {
      if (!this.isAvailable()) {
        return { used: 0, available: 0, total: 0, percentage: 0 };
      }

      // Calculate used storage by serializing all data
      let used = 0;
      const keys = await this.getAllKeys();
      for (const key of keys) {
        const value = localStorage.getItem(key);
        if (value) {
          used += new Blob([key + value]).size;
        }
      }

      // Most browsers have a 5-10MB limit for localStorage
      // We'll estimate 5MB as the conservative limit
      const total = 5 * 1024 * 1024; // 5MB in bytes
      const available = Math.max(0, total - used);
      const percentage = (used / total) * 100;

      return {
        used,
        available,
        total,
        percentage: Math.min(percentage, 100),
      };
    } catch (error) {
      console.error('Error getting storage usage:', error);
      return { used: 0, available: 0, total: 0, percentage: 0 };
    }
  }

  /**
   * Check if localStorage is available
   */
  public isAvailable(): boolean {
    try {
      if (typeof localStorage === 'undefined') {
        return false;
      }

      // Test if we can actually use localStorage
      const testKey = '__localStorage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Watch for storage changes
   */
  public onStorageChange(
    callback: (key: string, newValue: any, oldValue: any) => void
  ): () => void {
    this.storageChangeCallbacks.push(callback);

    // Return unsubscribe function
    return () => {
      const index = this.storageChangeCallbacks.indexOf(callback);
      if (index > -1) {
        this.storageChangeCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Handle storage events from other tabs
   */
  private handleStorageEvent(event: StorageEvent): void {
    if (event.key) {
      let newValue = event.newValue;
      let oldValue = event.oldValue;

      // Try to parse JSON values
      try {
        if (newValue) newValue = JSON.parse(newValue);
      } catch {
        // Keep as string
      }

      try {
        if (oldValue) oldValue = JSON.parse(oldValue);
      } catch {
        // Keep as string
      }

      this.notifyStorageChange(event.key, newValue, oldValue);
    }
  }

  /**
   * Notify all callbacks of storage change
   */
  private notifyStorageChange(key: string, newValue: any, oldValue: any): void {
    this.storageChangeCallbacks.forEach((callback) => {
      try {
        callback(key, newValue, oldValue);
      } catch (error) {
        console.error('Error in storage change callback:', error);
      }
    });
  }

  /**
   * Get storage statistics
   */
  public async getStats(): Promise<{
    totalKeys: number;
    totalSize: number;
    largestKey: { key: string; size: number } | null;
    averageSize: number;
  }> {
    try {
      const keys = await this.getAllKeys();
      let totalSize = 0;
      let largestKey: { key: string; size: number } | null = null;

      for (const key of keys) {
        const value = localStorage.getItem(key);
        if (value) {
          const size = new Blob([key + value]).size;
          totalSize += size;

          if (!largestKey || size > largestKey.size) {
            largestKey = { key, size };
          }
        }
      }

      return {
        totalKeys: keys.length,
        totalSize,
        largestKey,
        averageSize: keys.length > 0 ? totalSize / keys.length : 0,
      };
    } catch (error) {
      console.error('Error getting storage stats:', error);
      return {
        totalKeys: 0,
        totalSize: 0,
        largestKey: null,
        averageSize: 0,
      };
    }
  }

  /**
   * Compress data before storage (simple implementation)
   */
  public async setCompressedItem<T>(key: string, value: T): Promise<void> {
    try {
      const serialized = JSON.stringify(value);

      // Simple compression: remove whitespace and common patterns
      const compressed = serialized
        .replace(/\s+/g, ' ')
        .replace(/: /g, ':')
        .replace(/, /g, ',');

      await this.setItem(key, compressed);
    } catch (error) {
      console.error('Error setting compressed item:', error);
      throw error;
    }
  }

  /**
   * Get and decompress data from storage
   */
  public async getCompressedItem<T>(key: string): Promise<T | null> {
    try {
      const compressed = await this.getItem<string>(key);
      if (!compressed) {
        return null;
      }

      return JSON.parse(compressed) as T;
    } catch (error) {
      console.error('Error getting compressed item:', error);
      return null;
    }
  }

  /**
   * Create a namespaced storage interface
   */
  public createNamespace(namespace: string): IStorageService {
    return {
      getItem: async <T>(key: string) => this.getItem<T>(`${namespace}:${key}`),
      setItem: async <T>(key: string, value: T) =>
        this.setItem(`${namespace}:${key}`, value),
      removeItem: async (key: string) => this.removeItem(`${namespace}:${key}`),
      clear: async () => {
        const keys = await this.getAllKeys();
        const namespacedKeys = keys.filter((key) =>
          key.startsWith(`${namespace}:`)
        );
        for (const key of namespacedKeys) {
          await this.removeItem(key);
        }
      },
      getAllKeys: async () => {
        const allKeys = await this.getAllKeys();
        return allKeys
          .filter((key) => key.startsWith(`${namespace}:`))
          .map((key) => key.substring(namespace.length + 1));
      },
      getStorageUsage: () => this.getStorageUsage(),
      isAvailable: () => this.isAvailable(),
      onStorageChange: (callback) =>
        this.onStorageChange((key, newValue, oldValue) => {
          if (key.startsWith(`${namespace}:`)) {
            const namespacedKey = key.substring(namespace.length + 1);
            callback(namespacedKey, newValue, oldValue);
          }
        }),
    };
  }
}

// Export singleton instance
export const storageService = StorageService.getInstance();
