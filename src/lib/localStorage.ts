/**
 * LocalStorageService
 * 
 * Centralized service for localStorage operations with error handling,
 * type safety, and automatic JSON serialization/deserialization.
 */

// In-memory fallback storage when localStorage is not available
let memoryStorage: Record<string, string> = {};

/**
 * Check if localStorage is available in the current environment
 */
const isLocalStorageAvailable = (): boolean => {
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    console.warn('localStorage is not available, using in-memory fallback');
    return false;
  }
};

/**
 * Custom JSON reviver to handle Date deserialization
 */
const dateReviver = (key: string, value: any): any => {
  if (value && typeof value === 'object' && value.__type === 'Date') {
    return new Date(value.value);
  }
  return value;
};

/**
 * Custom JSON replacer to handle Date serialization
 */
const dateReplacer = (key: string, value: any): any => {
  if (value instanceof Date) {
    return { __type: 'Date', value: value.toISOString() };
  }
  return value;
};

export class LocalStorageService {
  private static readonly DEFAULT_LIMIT_MB = 5;

  private static getSerializedSize(key: string, serialized: string): number {
    return key.length + serialized.length;
  }

  private static getSizeWithoutKeys(keys: string[]): number {
    const keysToReplace = new Set(keys);
    try {
      let total = 0;
      if (isLocalStorageAvailable()) {
        for (let key in localStorage) {
          if (Object.prototype.hasOwnProperty.call(localStorage, key) && !keysToReplace.has(key)) {
            total += localStorage[key].length + key.length;
          }
        }
      } else {
        for (let key in memoryStorage) {
          if (!keysToReplace.has(key)) {
            total += memoryStorage[key].length + key.length;
          }
        }
      }
      return total;
    } catch (error) {
      console.error('Error calculating localStorage size:', error);
      return 0;
    }
  }

  private static ensureQuota(entries: Array<[string, string]>, limitMB = LocalStorageService.DEFAULT_LIMIT_MB): void {
    const projectedSize =
      this.getSizeWithoutKeys(entries.map(([key]) => key)) +
      entries.reduce((total, [key, serialized]) => total + this.getSerializedSize(key, serialized), 0);
    const limitBytes = limitMB * 1024 * 1024;

    if (projectedSize > limitBytes) {
      throw new Error('Espacio de almacenamiento lleno. Exporta un respaldo y limpia datos antiguos antes de guardar.');
    }
  }

  /**
   * Get a value from localStorage with type safety
   * @param key - The storage key
   * @param defaultValue - Default value if key doesn't exist
   * @returns The stored value or default value
   */
  static get<T>(key: string, defaultValue: T): T {
    try {
      const item = isLocalStorageAvailable()
        ? localStorage.getItem(key)
        : memoryStorage[key] || null;

      if (item === null) {
        return defaultValue;
      }

      return JSON.parse(item, dateReviver) as T;
    } catch (error) {
      console.error(`Error reading from localStorage (key: ${key}):`, error);
      return defaultValue;
    }
  }

  /**
   * Set a value in localStorage with automatic JSON serialization
   * @param key - The storage key
   * @param value - The value to store
   */
  static set<T>(key: string, value: T): void {
    try {
      const serialized = JSON.stringify(value, dateReplacer);
      this.ensureQuota([[key, serialized]]);

      if (isLocalStorageAvailable()) {
        localStorage.setItem(key, serialized);
      } else {
        memoryStorage[key] = serialized;
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        console.error('localStorage quota exceeded. Consider cleaning up old data.');
        throw new Error('Espacio de almacenamiento lleno. Por favor, limpia datos antiguos.');
      } else {
        console.error(`Error writing to localStorage (key: ${key}):`, error);
        throw new Error('Error al guardar datos');
      }
    }
  }

  static setMany(entries: Array<[string, unknown]>): void {
    try {
      const serializedEntries = entries.map(([key, value]) => [
        key,
        JSON.stringify(value, dateReplacer),
      ] as [string, string]);

      this.ensureQuota(serializedEntries);

      if (isLocalStorageAvailable()) {
        serializedEntries.forEach(([key, serialized]) => localStorage.setItem(key, serialized));
      } else {
        serializedEntries.forEach(([key, serialized]) => {
          memoryStorage[key] = serialized;
        });
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error writing multiple values to localStorage:', error);
        throw error;
      }

      console.error('Error writing multiple values to localStorage:', error);
      throw new Error('Error al guardar datos');
    }
  }

  /**
   * Remove a value from localStorage
   * @param key - The storage key to remove
   */
  static remove(key: string): void {
    try {
      if (isLocalStorageAvailable()) {
        localStorage.removeItem(key);
      } else {
        delete memoryStorage[key];
      }
    } catch (error) {
      console.error(`Error removing from localStorage (key: ${key}):`, error);
    }
  }

  /**
   * Clear all values from localStorage
   * WARNING: This will remove ALL data from localStorage
   */
  static clear(): void {
    try {
      if (isLocalStorageAvailable()) {
        localStorage.clear();
      } else {
        memoryStorage = {};
      }
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  }

  /**
   * Check if a key exists in localStorage
   * @param key - The storage key to check
   * @returns true if the key exists, false otherwise
   */
  static has(key: string): boolean {
    try {
      if (isLocalStorageAvailable()) {
        return localStorage.getItem(key) !== null;
      } else {
        return key in memoryStorage;
      }
    } catch (error) {
      console.error(`Error checking localStorage (key: ${key}):`, error);
      return false;
    }
  }

  /**
   * Get the total size of localStorage in bytes
   * @returns Size in bytes
   */
  static getSize(): number {
    try {
      let total = 0;
      if (isLocalStorageAvailable()) {
        for (let key in localStorage) {
          if (localStorage.hasOwnProperty(key)) {
            total += localStorage[key].length + key.length;
          }
        }
      } else {
        for (let key in memoryStorage) {
          total += memoryStorage[key].length + key.length;
        }
      }
      return total;
    } catch (error) {
      console.error('Error calculating localStorage size:', error);
      return 0;
    }
  }

  /**
   * Check storage usage and warn if approaching limit
   * @param limitMB - Storage limit in MB (default: 5MB)
   * @returns Usage percentage
   */
  static checkQuota(limitMB: number = 5): number {
    const size = this.getSize();
    const usagePercent = (size / (limitMB * 1024 * 1024)) * 100;

    if (usagePercent > 80) {
      console.warn(`localStorage usage: ${usagePercent.toFixed(1)}%`);
    }

    return usagePercent;
  }
}
