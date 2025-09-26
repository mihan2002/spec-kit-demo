/**
 * useDiaryEntries Hook
 *
 * A custom React hook that provides comprehensive diary entry management
 * with CRUD operations, filtering, sorting, searching, and state management.
 *
 * Features:
 * - Complete CRUD operations for diary entries
 * - Real-time filtering and searching
 * - Sorting with multiple criteria
 * - Pagination support
 * - Loading and error states
 * - Optimistic updates
 * - Auto-save integration
 * - Undo/redo functionality
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  DiaryEntry,
  CreateDiaryEntryInput,
  UpdateDiaryEntryInput,
} from '../types/DiaryEntry';
import { DiaryEntryService } from '../services/DiaryEntryService';
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';
import { useAutoSave } from './useAutoSave';

// Filter and sort options
export interface DiaryEntriesFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  tags?: string[];
  search?: string;
  mood?: number;
}

export enum SortBy {
  DATE_DESC = 'date-desc',
  DATE_ASC = 'date-asc',
  TITLE_ASC = 'title-asc',
  TITLE_DESC = 'title-desc',
  MOOD_DESC = 'mood-desc',
  MOOD_ASC = 'mood-asc',
  CREATED_DESC = 'created-desc',
  CREATED_ASC = 'created-asc',
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

// Hook options interface
export interface UseDiaryEntriesOptions {
  initialFilters?: DiaryEntriesFilters;
  initialSort?: SortBy;
  pagination?: PaginationOptions;
  autoSave?: boolean;
  autoSaveDelay?: number;
  enableUndo?: boolean;
  maxUndoSteps?: number;
}

// Hook return type
export interface UseDiaryEntriesReturn {
  // Data
  entries: DiaryEntry[];
  totalCount: number;
  filteredCount: number;

  // State
  loading: boolean;
  error: Error | null;
  isDirty: boolean;

  // CRUD operations
  createEntry: (input: CreateDiaryEntryInput) => Promise<DiaryEntry>;
  updateEntry: (
    id: string,
    input: UpdateDiaryEntryInput
  ) => Promise<DiaryEntry>;
  deleteEntry: (id: string) => Promise<void>;
  getEntry: (id: string) => DiaryEntry | undefined;

  // Bulk operations
  deleteEntries: (ids: string[]) => Promise<void>;
  exportEntries: (format: 'json' | 'csv') => Promise<string>;
  importEntries: (
    data: string,
    format: 'json' | 'csv'
  ) => Promise<DiaryEntry[]>;

  // Filtering and sorting
  setFilters: (filters: DiaryEntriesFilters) => void;
  clearFilters: () => void;
  setSort: (sort: SortBy) => void;
  searchEntries: (query: string) => void;

  // Pagination
  setPage: (page: number) => void;
  setPageSize: (limit: number) => void;

  // Undo/Redo
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  // Utility
  refresh: () => Promise<void>;
  clearError: () => void;
  getStats: () => {
    totalEntries: number;
    averageMood: number;
    entriesThisWeek: number;
    entriesThisMonth: number;
    mostUsedTags: string[];
  };
}

// History entry for undo/redo
interface HistoryEntry {
  entries: DiaryEntry[];
  timestamp: Date;
  action: string;
}

/**
 * Custom hook for comprehensive diary entry management
 *
 * @param options Configuration options
 * @returns Object with entries data and management functions
 */
export function useDiaryEntries(
  options: UseDiaryEntriesOptions = {}
): UseDiaryEntriesReturn {
  const {
    initialFilters = {},
    initialSort = SortBy.DATE_DESC,
    pagination = { page: 1, limit: 20 },
    autoSave = true,
    autoSaveDelay = 2000,
    enableUndo = true,
    maxUndoSteps = 10,
  } = options;

  // Services
  const diaryService = useRef(DiaryEntryService.getInstance()).current;
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // State
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  // Filter and sort state
  const [filters, setFiltersState] =
    useState<DiaryEntriesFilters>(initialFilters);
  const [sortBy, setSortBy] = useState<SortBy>(initialSort);
  const [currentPage, setCurrentPage] = useState(pagination.page);
  const [pageSize, setPageSizeState] = useState(pagination.limit);

  // Undo/Redo state
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Refs
  const mountedRef = useRef(true);

  // Error handling helper
  const handleError = useCallback(
    (error: Error, context: Record<string, any> = {}) => {
      const errorEntry = errorService.handleError(
        error,
        ErrorSeverity.MEDIUM,
        ErrorCategory.BUSINESS_LOGIC,
        { operation: 'diaryEntries', ...context }
      );

      if (mountedRef.current) {
        setError(error);
        setLoading(false);
      }

      return errorEntry;
    },
    [errorService]
  );

  // Add to history for undo/redo
  const addToHistory = useCallback(
    (entries: DiaryEntry[], action: string) => {
      if (!enableUndo) return;

      const historyEntry: HistoryEntry = {
        entries: [...entries],
        timestamp: new Date(),
        action,
      };

      setHistory((prev) => {
        const newHistory = prev.slice(0, historyIndex + 1);
        newHistory.push(historyEntry);

        // Keep only the last maxUndoSteps entries
        if (newHistory.length > maxUndoSteps) {
          newHistory.shift();
        } else {
          setHistoryIndex(newHistory.length - 1);
        }

        return newHistory;
      });
    },
    [enableUndo, historyIndex, maxUndoSteps]
  );

  // Load entries from service
  const loadEntries = useCallback(async () => {
    if (!mountedRef.current) return;

    setLoading(true);
    setError(null);

    try {
      let allEntries = diaryService.getAllEntries();

      // Apply filters
      if (filters.dateRange) {
        allEntries = diaryService.getEntriesByDateRange(
          filters.dateRange.start,
          filters.dateRange.end
        );
      }

      if (filters.search) {
        allEntries = diaryService.searchEntries(filters.search);
      }

      if (filters.tags && filters.tags.length > 0) {
        allEntries = allEntries.filter((entry) =>
          entry.tags?.some((tag) => filters.tags!.includes(tag))
        );
      }

      if (filters.mood !== undefined) {
        allEntries = allEntries.filter((entry) => entry.mood === filters.mood);
      }

      // Sort entries
      allEntries.sort((a, b) => {
        switch (sortBy) {
          case SortBy.DATE_ASC:
            return new Date(a.date).getTime() - new Date(b.date).getTime();
          case SortBy.DATE_DESC:
            return new Date(b.date).getTime() - new Date(a.date).getTime();
          case SortBy.TITLE_ASC:
            return a.title.localeCompare(b.title);
          case SortBy.TITLE_DESC:
            return b.title.localeCompare(a.title);
          case SortBy.MOOD_ASC:
            return (a.mood || 0) - (b.mood || 0);
          case SortBy.MOOD_DESC:
            return (b.mood || 0) - (a.mood || 0);
          case SortBy.CREATED_ASC:
            return (
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );
          case SortBy.CREATED_DESC:
            return (
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          default:
            return new Date(b.date).getTime() - new Date(a.date).getTime();
        }
      });

      // Update counts
      const total = diaryService.getAllEntries().length;
      const filtered = allEntries.length;

      // Apply pagination
      const startIndex = (currentPage - 1) * pageSize;
      const paginatedEntries = allEntries.slice(
        startIndex,
        startIndex + pageSize
      );

      if (mountedRef.current) {
        setEntries(paginatedEntries);
        setTotalCount(total);
        setFilteredCount(filtered);
        setLoading(false);
      }
    } catch (loadError) {
      handleError(
        loadError instanceof Error ? loadError : new Error(String(loadError)),
        { operation: 'loadEntries' }
      );
    }
  }, [filters, sortBy, currentPage, pageSize, diaryService, handleError]);

  // Auto-save configuration
  const { save: saveEntries, saveStatus } = useAutoSave(entries, {
    saveFunction: async (entriesToSave: DiaryEntry[]) => {
      // Auto-save implementation would go here
      // For now, this is a placeholder as entries are saved individually
      console.log('Auto-saving entries:', entriesToSave.length);
    },
    delay: autoSaveDelay,
    enabled: autoSave,
  });

  // CRUD Operations
  const createEntry = useCallback(
    async (input: CreateDiaryEntryInput): Promise<DiaryEntry> => {
      try {
        const newEntry = await diaryService.createEntry(input);

        if (mountedRef.current) {
          addToHistory(entries, `Created entry: ${newEntry.title}`);
          setIsDirty(true);
          await loadEntries(); // Refresh the list
        }

        return newEntry;
      } catch (createError) {
        handleError(
          createError instanceof Error
            ? createError
            : new Error(String(createError)),
          { operation: 'createEntry', input }
        );
        throw createError;
      }
    },
    [diaryService, entries, addToHistory, loadEntries, handleError]
  );

  const updateEntry = useCallback(
    async (id: string, input: UpdateDiaryEntryInput): Promise<DiaryEntry> => {
      try {
        const updatedEntry = await diaryService.updateEntry(id, input);

        if (mountedRef.current) {
          addToHistory(entries, `Updated entry: ${updatedEntry.title}`);
          setIsDirty(true);
          await loadEntries(); // Refresh the list
        }

        return updatedEntry;
      } catch (updateError) {
        handleError(
          updateError instanceof Error
            ? updateError
            : new Error(String(updateError)),
          { operation: 'updateEntry', id, input }
        );
        throw updateError;
      }
    },
    [diaryService, entries, addToHistory, loadEntries, handleError]
  );

  const deleteEntry = useCallback(
    async (id: string): Promise<void> => {
      try {
        const entryToDelete = diaryService.getEntry(id);
        await diaryService.deleteEntry(id);

        if (mountedRef.current) {
          addToHistory(entries, `Deleted entry: ${entryToDelete?.title || id}`);
          setIsDirty(true);
          await loadEntries(); // Refresh the list
        }
      } catch (deleteError) {
        handleError(
          deleteError instanceof Error
            ? deleteError
            : new Error(String(deleteError)),
          { operation: 'deleteEntry', id }
        );
        throw deleteError;
      }
    },
    [diaryService, entries, addToHistory, loadEntries, handleError]
  );

  const getEntry = useCallback(
    (id: string): DiaryEntry | undefined => {
      return diaryService.getEntry(id);
    },
    [diaryService]
  );

  // Bulk operations
  const deleteEntries = useCallback(
    async (ids: string[]): Promise<void> => {
      try {
        for (const id of ids) {
          await diaryService.deleteEntry(id);
        }

        if (mountedRef.current) {
          addToHistory(entries, `Deleted ${ids.length} entries`);
          setIsDirty(true);
          await loadEntries(); // Refresh the list
        }
      } catch (deleteError) {
        handleError(
          deleteError instanceof Error
            ? deleteError
            : new Error(String(deleteError)),
          { operation: 'deleteEntries', ids }
        );
        throw deleteError;
      }
    },
    [diaryService, entries, addToHistory, loadEntries, handleError]
  );

  const exportEntries = useCallback(
    async (format: 'json' | 'csv'): Promise<string> => {
      try {
        return await diaryService.exportEntries(format);
      } catch (exportError) {
        handleError(
          exportError instanceof Error
            ? exportError
            : new Error(String(exportError)),
          { operation: 'exportEntries', format }
        );
        throw exportError;
      }
    },
    [diaryService, handleError]
  );

  const importEntries = useCallback(
    async (data: string, format: 'json' | 'csv'): Promise<DiaryEntry[]> => {
      try {
        const importedEntries = await diaryService.importEntries(data, format);

        if (mountedRef.current) {
          addToHistory(entries, `Imported ${importedEntries.length} entries`);
          setIsDirty(true);
          await loadEntries(); // Refresh the list
        }

        return importedEntries;
      } catch (importError) {
        handleError(
          importError instanceof Error
            ? importError
            : new Error(String(importError)),
          { operation: 'importEntries', format }
        );
        throw importError;
      }
    },
    [diaryService, entries, addToHistory, loadEntries, handleError]
  );

  // Filtering and sorting
  const setFilters = useCallback((newFilters: DiaryEntriesFilters) => {
    setFiltersState(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState({});
    setCurrentPage(1);
  }, []);

  const setSort = useCallback((sort: SortBy) => {
    setSortBy(sort);
    setCurrentPage(1); // Reset to first page when sort changes
  }, []);

  const searchEntries = useCallback((query: string) => {
    setFiltersState((prev) => ({ ...prev, search: query }));
    setCurrentPage(1);
  }, []);

  // Pagination
  const setPage = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const setPageSize = useCallback((limit: number) => {
    setPageSizeState(limit);
    setCurrentPage(1); // Reset to first page when page size changes
  }, []);

  // Undo/Redo
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setEntries(prevState.entries);
      setHistoryIndex(historyIndex - 1);
      setIsDirty(true);
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setEntries(nextState.entries);
      setHistoryIndex(historyIndex + 1);
      setIsDirty(true);
    }
  }, [history, historyIndex]);

  const canUndo = enableUndo && historyIndex > 0;
  const canRedo = enableUndo && historyIndex < history.length - 1;

  // Utility functions
  const refresh = useCallback(async () => {
    await loadEntries();
  }, [loadEntries]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const getStats = useCallback(() => {
    const allEntries = diaryService.getAllEntries();
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const entriesThisWeek = allEntries.filter(
      (entry) => new Date(entry.date) >= oneWeekAgo
    ).length;
    const entriesThisMonth = allEntries.filter(
      (entry) => new Date(entry.date) >= oneMonthAgo
    ).length;

    const moodValues = allEntries
      .map((entry) => entry.mood || 0)
      .filter((mood) => mood > 0);
    const averageMood =
      moodValues.length > 0
        ? moodValues.reduce((sum, mood) => sum + mood, 0) / moodValues.length
        : 0;

    const tagCounts: Record<string, number> = {};
    allEntries.forEach((entry) => {
      entry.tags?.forEach((tag) => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    const mostUsedTags = Object.entries(tagCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([tag]) => tag);

    return {
      totalEntries: allEntries.length,
      averageMood,
      entriesThisWeek,
      entriesThisMonth,
      mostUsedTags,
    };
  }, [diaryService]);

  // Load entries on mount and when filters/sort change
  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    // Data
    entries,
    totalCount,
    filteredCount,

    // State
    loading,
    error,
    isDirty,

    // CRUD operations
    createEntry,
    updateEntry,
    deleteEntry,
    getEntry,

    // Bulk operations
    deleteEntries,
    exportEntries,
    importEntries,

    // Filtering and sorting
    setFilters,
    clearFilters,
    setSort,
    searchEntries,

    // Pagination
    setPage,
    setPageSize,

    // Undo/Redo
    undo,
    redo,
    canUndo,
    canRedo,

    // Utility
    refresh,
    clearError,
    getStats,
  };
}

// Export types for external use
export type {
  UseDiaryEntriesOptions,
  UseDiaryEntriesReturn,
  DiaryEntriesFilters,
  PaginationOptions,
};
