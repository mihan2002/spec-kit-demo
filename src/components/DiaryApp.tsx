/**
 * DiaryApp Component
 *
 * Main application component that serves as the root of the diary application.
 * Provides overall layout, state management, routing, and integration of all
 * child components and services.
 *
 * Features:
 * - Application layout and navigation structure
 * - Global state management for entries and settings
 * - Theme management and responsive design
 * - Error boundaries and loading states
 * - Integration with all custom hooks and services
 * - Keyboard navigation and accessibility features
 * - Data persistence and synchronization
 */

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  Box,
  Container,
  CssBaseline,
  ThemeProvider,
  createTheme,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Alert,
  Snackbar,
  Fab,
  useMediaQuery,
  CircularProgress,
  Backdrop,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Add as AddIcon,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';

// Types
import { DiaryEntry, DiarySettings } from '../types/DiaryEntry';
import { DiaryCollection } from '../types/DiaryCollection';

// Hooks
import { useDiaryEntries } from '../hooks/useDiaryEntries';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAutoSave } from '../hooks/useAutoSave';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

// Services
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Utilities
import { dateUtils } from '../utils/dateUtils';

// Mobile Optimization Utilities
import {
  useMobileDetection,
  useResponsiveSpacing,
  getMobileProps,
  useViewportHeight,
} from '../utils/mobileUtils';

// Animation Utilities
import { animationPresets, animationUtils } from '../utils/animationUtils';

// Design System
import { visualHierarchy, designTokens, componentPatterns } from '../utils/designSystem';

// Error Boundary
import { ErrorBoundary } from './ErrorBoundary';

// Enhanced Tooltip System
import { EnhancedTooltip, ActionTooltip } from './TooltipSystem';

// Onboarding System
import { Onboarding, useOnboarding, defaultOnboardingFlows } from './Onboarding';

// Advanced Search System
import AdvancedSearch from './AdvancedSearch';
import type { SearchState } from './AdvancedSearch';

// Export/Import System  
import ExportImportManager from './ExportImportManager';
import type { ImportResult } from './ExportImportManager';

// Component prop interfaces
export interface DiaryAppProps {
  initialEntries?: DiaryEntry[];
  settings?: Partial<DiarySettings>;
  onError?: (error: Error) => void;
  theme?: 'light' | 'dark' | 'system';
  className?: string;
  testMode?: boolean; // For testing purposes
}

// Application views
export type AppView = 'list' | 'detail' | 'edit' | 'create' | 'settings';

// Application state interface
interface AppState {
  currentView: AppView;
  selectedEntryId: string | null;
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  searchResults: DiaryEntry[];
  filterTags: string[];
  drawerOpen: boolean;
  settingsOpen: boolean;
}

// Default settings
const DEFAULT_SETTINGS: DiarySettings = {
  theme: 'system',
  highContrast: false,
  dateFormat: 'MM/DD/YYYY',
  autoSave: true,
  confirmDelete: true,
  defaultSort: 'newest',
  language: 'en',
  fontSize: 'medium',
  lineHeight: 'normal',
  maxEntries: 1000,
  backupEnabled: true,
  backupFrequency: 'weekly',
  exportFormat: 'json',
  showWordCount: true,
  showReadingTime: true,
  enableMarkdown: true,
  enableSpellCheck: true,
  enableAutoComplete: true,
  compactMode: false,
};

/**
 * DiaryApp - Main application component
 */
export const DiaryApp: React.FC<DiaryAppProps> = ({
  initialEntries = [],
  settings: propSettings = {},
  onError,
  theme: propTheme = 'system',
  className = '',
  testMode = false,
}) => {
  // Services
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // Settings management
  const [settings, setSettings] = useLocalStorage('diary-settings', {
    ...DEFAULT_SETTINGS,
    ...propSettings,
  });

  // Application state
  const [appState, setAppState] = useState<AppState>({
    currentView: 'list',
    selectedEntryId: null,
    isLoading: true,
    error: null,
    searchQuery: '',
    searchResults: [],
    filterTags: [],
    drawerOpen: false,
    settingsOpen: false,
  });

  // Keyboard shortcuts dialog
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Keyboard shortcuts configuration
  const keyboardShortcuts = useMemo(
    () => ({
      // Navigation shortcuts
      'ctrl+shift+n': {
        key: 'ctrl+shift+n',
        callback: () => {
          if (appState.currentView !== 'create') {
            setAppState((prev) => ({ ...prev, currentView: 'create' }));
          }
        },
        description: 'Create new entry',
      },
      'ctrl+shift+s': {
        key: 'ctrl+shift+s',
        callback: () => {
          // Focus search - this would focus the search input if it exists
          const searchInput = document.querySelector('[aria-label="Search diary entries"]');
          if (searchInput) {
            (searchInput as HTMLElement).focus();
          }
        },
        description: 'Focus search',
      },
      'ctrl+shift+l': {
        key: 'ctrl+shift+l',
        callback: () => {
          setAppState((prev) => ({ ...prev, currentView: 'list' }));
        },
        description: 'Go to entry list',
      },
      'ctrl+shift+t': {
        key: 'ctrl+shift+t',
        callback: () => {
          // Open tag manager by focusing drawer and using settings
          setAppState((prev) => ({ ...prev, settingsOpen: true }));
        },
        description: 'Open settings',
      },
      'ctrl+shift+d': {
        key: 'ctrl+shift+d',
        callback: () => {
          setAppState((prev) => ({ ...prev, drawerOpen: !prev.drawerOpen }));
        },
        description: 'Toggle sidebar',
      },
      // Theme toggle
      'ctrl+shift+m': {
        key: 'ctrl+shift+m',
        callback: () => {
          setSettings((prev) => ({
            ...prev,
            theme: prev.theme === 'light' ? 'dark' : 'light',
          }));
        },
        description: 'Toggle theme',
      },
      // Help
      f1: {
        key: 'f1',
        callback: () => {
          setShowShortcuts(true);
        },
        description: 'Show keyboard shortcuts',
      },
      // Escape to close dialogs/return to list
      escape: {
        key: 'escape',
        callback: () => {
          if (showShortcuts) {
            setShowShortcuts(false);
          } else if (appState.settingsOpen) {
            setAppState((prev) => ({ ...prev, settingsOpen: false }));
          } else if (appState.drawerOpen) {
            setAppState((prev) => ({ ...prev, drawerOpen: false }));
          } else if (appState.currentView !== 'list') {
            setAppState((prev) => ({ ...prev, currentView: 'list' }));
          }
        },
        description: 'Close dialogs or return to list',
      },
    }),
    [appState, showShortcuts, setSettings]
  );

  // Initialize keyboard shortcuts
  useKeyboardShortcuts(keyboardShortcuts, true);

  // Diary entries management
  const {
    entries,
    filteredEntries,
    isLoading: entriesLoading,
    error: entriesError,
    currentPage,
    totalPages,
    hasUnsavedChanges,
    // Entry operations
    createEntry,
    updateEntry,
    deleteEntry,
    // Filtering and search
    setSearchQuery,
    setFilters,
    setSortBy,
    setCurrentPage,
    // Bulk operations
    exportEntries,
    importEntries,
    clearAllEntries,
  } = useDiaryEntries({
    initialEntries,
    sortBy: settings.defaultSort,
    enableAutoSave: settings.autoSave,
    storageKey: 'diary-entries',
  });

  // Auto-save functionality
  const { saveStatus, lastSaved, pauseSaving, resumeSaving, forceSave } =
    useAutoSave({
      data: entries,
      onSave: async (data) => {
        // Auto-save is handled by useDiaryEntries hook
        // This is just for status reporting
        return true;
      },
      debounceMs: 2000,
      enabled: settings.autoSave && !testMode,
    });

  // Theme management with high contrast support
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');
  const prefersHighContrast = useMediaQuery('(prefers-contrast: high)');
  const isMobile = useMediaQuery('(max-width: 768px)');

  // Mobile optimization hooks
  const mobileDetection = useMobileDetection();
  const responsiveSpacing = useResponsiveSpacing();
  const viewportHeight = useViewportHeight();

  // Onboarding system
  const {
    currentFlow,
    isOpen: onboardingOpen,
    completedFlows,
    startOnboarding,
    completeFlow,
    skipFlow,
    closeOnboarding,
    shouldShowOnboarding,
  } = useOnboarding(defaultOnboardingFlows);

  // Auto-start onboarding for new users
  useEffect(() => {
    // Check if this is a new user (no entries and no completed onboarding)
    if (entries.length === 0 && shouldShowOnboarding() && !onboardingOpen) {
      // Delay to ensure the UI is ready
      const timer = setTimeout(() => {
        startOnboarding('welcome');
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [entries.length, shouldShowOnboarding, onboardingOpen, startOnboarding]);

  const resolvedTheme = useMemo(() => {
    const themeMode = propTheme !== 'system' ? propTheme : settings.theme;

    if (themeMode === 'system') {
      return prefersDarkMode ? 'dark' : 'light';
    }
    return themeMode;
  }, [propTheme, settings.theme, prefersDarkMode]);

  // High contrast color palette that meets WCAG 2.1 AA standards
  const getHighContrastColors = (mode: 'light' | 'dark') => {
    if (mode === 'dark') {
      return {
        primary: { main: '#ffffff', contrastText: '#000000' },
        secondary: { main: '#ffff00', contrastText: '#000000' },
        background: { default: '#000000', paper: '#121212' },
        text: { primary: '#ffffff', secondary: '#ffffff' },
        error: { main: '#ff6b6b', contrastText: '#000000' },
        warning: { main: '#ffd93d', contrastText: '#000000' },
        success: { main: '#6bcf7f', contrastText: '#000000' },
        info: { main: '#74c0fc', contrastText: '#000000' },
      };
    } else {
      return {
        primary: { main: '#0000ff', contrastText: '#ffffff' },
        secondary: { main: '#800080', contrastText: '#ffffff' },
        background: { default: '#ffffff', paper: '#ffffff' },
        text: { primary: '#000000', secondary: '#000000' },
        error: { main: '#d32f2f', contrastText: '#ffffff' },
        warning: { main: '#f57c00', contrastText: '#ffffff' },
        success: { main: '#2e7d32', contrastText: '#ffffff' },
        info: { main: '#1976d2', contrastText: '#ffffff' },
      };
    }
  };

  // Standard WCAG 2.1 AA compliant colors
  const getStandardColors = (mode: 'light' | 'dark') => {
    if (mode === 'dark') {
      return {
        primary: { main: '#90caf9', contrastText: '#1e1e1e' },
        secondary: { main: '#f48fb1', contrastText: '#1e1e1e' },
        background: { default: '#121212', paper: '#1e1e1e' },
        text: { primary: '#ffffff', secondary: 'rgba(255, 255, 255, 0.7)' },
        error: { main: '#f44336', contrastText: '#ffffff' },
        warning: { main: '#ff9800', contrastText: '#000000' },
        success: { main: '#4caf50', contrastText: '#000000' },
        info: { main: '#2196f3', contrastText: '#ffffff' },
      };
    } else {
      return {
        primary: { main: '#1976d2', contrastText: '#ffffff' },
        secondary: { main: '#dc004e', contrastText: '#ffffff' },
        background: { default: '#fafafa', paper: '#ffffff' },
        text: { primary: 'rgba(0, 0, 0, 0.87)', secondary: 'rgba(0, 0, 0, 0.6)' },
        error: { main: '#d32f2f', contrastText: '#ffffff' },
        warning: { main: '#f57c00', contrastText: '#ffffff' },
        success: { main: '#2e7d32', contrastText: '#ffffff' },
        info: { main: '#1976d2', contrastText: '#ffffff' },
      };
    }
  };

  const muiTheme = useMemo(() => {
    const isHighContrast = prefersHighContrast || settings.highContrast;
    const colorPalette = isHighContrast 
      ? getHighContrastColors(resolvedTheme)
      : getStandardColors(resolvedTheme);

    return createTheme({
      palette: {
        mode: resolvedTheme,
        ...colorPalette,
        divider: isHighContrast
          ? (resolvedTheme === 'dark' ? '#ffffff' : '#000000')
          : (resolvedTheme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'),
      },
      typography: {
        fontSize:
          settings.fontSize === 'small'
            ? 12
            : settings.fontSize === 'large'
              ? 16
              : 14,
        body1: {
          lineHeight:
            settings.lineHeight === 'compact'
              ? 1.4
              : settings.lineHeight === 'relaxed'
                ? 1.8
                : 1.6,
        },
      },
      components: {
        MuiContainer: {
          styleOverrides: {
            root: {
              padding: isMobile ? '8px' : '16px',
            },
          },
        },
      },
    });
  }, [resolvedTheme, settings.fontSize, settings.lineHeight, isMobile]);

  // Error handling
  const handleError = useCallback(
    (error: Error, context?: Record<string, any>) => {
      const errorMessage = error.message || 'An unexpected error occurred';

      errorService.handleError(error, ErrorSeverity.MEDIUM, ErrorCategory.UI, {
        component: 'DiaryApp',
        ...context,
      });

      setAppState((prev) => ({ ...prev, error: errorMessage }));

      if (onError) {
        onError(error);
      }
    },
    [errorService, onError]
  );

  // View management
  const navigateToView = useCallback(
    (view: AppView, entryId?: string) => {
      setAppState((prev) => ({
        ...prev,
        currentView: view,
        selectedEntryId: entryId || null,
        drawerOpen: isMobile ? false : prev.drawerOpen, // Close drawer on mobile navigation
      }));
      
      // Close onboarding if user creates entry
      if (view === 'create' && onboardingOpen) {
        completeFlow(currentFlow || 'welcome');
      }
    },
    [isMobile, onboardingOpen, currentFlow, completeFlow]
  );

  // Entry operations with error handling
  const handleCreateEntry = useCallback(
    async (entryData: Partial<DiaryEntry>) => {
      try {
        setAppState((prev) => ({ ...prev, isLoading: true }));
        const newEntry = await createEntry(entryData);
        navigateToView('detail', newEntry.id);
        return newEntry;
      } catch (error) {
        handleError(
          error instanceof Error ? error : new Error('Failed to create entry'),
          {
            operation: 'createEntry',
            entryData,
          }
        );
        return null;
      } finally {
        setAppState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [createEntry, navigateToView, handleError]
  );

  const handleUpdateEntry = useCallback(
    async (id: string, entryData: Partial<DiaryEntry>) => {
      try {
        setAppState((prev) => ({ ...prev, isLoading: true }));
        const updatedEntry = await updateEntry(id, entryData);
        return updatedEntry;
      } catch (error) {
        handleError(
          error instanceof Error ? error : new Error('Failed to update entry'),
          {
            operation: 'updateEntry',
            entryId: id,
            entryData,
          }
        );
        return null;
      } finally {
        setAppState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [updateEntry, handleError]
  );

  const handleDeleteEntry = useCallback(
    async (id: string) => {
      try {
        if (settings.confirmDelete) {
          const confirmed = window.confirm(
            'Are you sure you want to delete this entry?'
          );
          if (!confirmed) return false;
        }

        setAppState((prev) => ({ ...prev, isLoading: true }));
        await deleteEntry(id);

        // Navigate away from deleted entry
        if (appState.selectedEntryId === id) {
          navigateToView('list');
        }

        return true;
      } catch (error) {
        handleError(
          error instanceof Error ? error : new Error('Failed to delete entry'),
          {
            operation: 'deleteEntry',
            entryId: id,
          }
        );
        return false;
      } finally {
        setAppState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [
      deleteEntry,
      settings.confirmDelete,
      appState.selectedEntryId,
      navigateToView,
      handleError,
    ]
  );

  // Handle import results from ExportImportManager
  const handleImport = useCallback(
    async (importedEntries: DiaryEntry[], options?: { merge?: boolean }): Promise<ImportResult> => {
      try {
        setAppState((prev) => ({ ...prev, isLoading: true }));
        
        let importedCount = 0;
        let skippedCount = 0;
        const errors: string[] = [];
        const warnings: string[] = [];
        
        const existingIds = new Set(entries.map(entry => entry.id));
        const entriesToAdd: DiaryEntry[] = [];
        
        for (const importedEntry of importedEntries) {
          if (existingIds.has(importedEntry.id)) {
            // Handle duplicates
            skippedCount++;
            warnings.push(`Skipped duplicate entry: ${importedEntry.title || 'Untitled'}`);
          } else {
            try {
              // Validate entry
              const validationResult = ValidationService.validateEntry(importedEntry);
              if (validationResult.isValid) {
                entriesToAdd.push(validationResult.fixedEntry || importedEntry);
                importedCount++;
              } else {
                errors.push(`Invalid entry "${importedEntry.title || 'Untitled'}": ${validationResult.errors.join(', ')}`);
              }
            } catch (error) {
              errors.push(`Failed to process entry "${importedEntry.title || 'Untitled'}": ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
          }
        }
        
        // Add valid entries to storage and state
        if (entriesToAdd.length > 0) {
          for (const entry of entriesToAdd) {
            await StorageService.saveEntry(entry);
          }
          
          const newEntries = [...entriesToAdd, ...entries];
          setEntries(newEntries);
          
          // Update search results if no active search
          if (!appState.searchQuery.trim()) {
            setAppState(prev => ({ ...prev, searchResults: newEntries }));
          }
        }
        
        return {
          success: importedCount > 0,
          importedCount,
          skippedCount,
          errors,
          warnings,
          duplicateHandling: 'skip',
        };
        
      } catch (error) {
        handleError(
          error instanceof Error ? error : new Error('Failed to import entries'),
          { operation: 'importEntries' }
        );
        
        return {
          success: false,
          importedCount: 0,
          skippedCount: 0,
          errors: [error instanceof Error ? error.message : 'Unknown import error'],
          warnings: [],
          duplicateHandling: 'skip',
        };
      } finally {
        setAppState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [entries, appState.searchQuery, handleError]
  );

  // Handle search results from AdvancedSearch
  const handleSearchResults = useCallback(
    (results: DiaryEntry[], searchState: SearchState) => {
      setAppState((prev) => ({
        ...prev,
        searchResults: results,
        searchQuery: searchState.query,
      }));
    },
    []
  );

  // Search and filter handling
  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query);
      setAppState((prev) => ({ ...prev, searchQuery: query }));
    },
    [setSearchQuery]
  );

  const handleFilterChange = useCallback(
    (tags: string[]) => {
      setFilters({ tags });
      setAppState((prev) => ({ ...prev, filterTags: tags }));
    },
    [setFilters]
  );

  // Settings management
  const handleSettingsChange = useCallback(
    (newSettings: Partial<DiarySettings>) => {
      setSettings((prev) => ({ ...prev, ...newSettings }));

      // Apply settings that affect other hooks
      if (newSettings.defaultSort) {
        setSortBy(newSettings.defaultSort);
      }
    },
    [setSettings, setSortBy]
  );

  const toggleTheme = useCallback(() => {
    const newTheme = resolvedTheme === 'light' ? 'dark' : 'light';
    handleSettingsChange({ theme: newTheme });
  }, [resolvedTheme, handleSettingsChange]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't handle shortcuts if user is typing in an input
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const { ctrlKey, metaKey, key } = event;
      const modifierPressed = ctrlKey || metaKey;

      switch (key) {
        case 'n':
          if (modifierPressed) {
            event.preventDefault();
            navigateToView('create');
          }
          break;
        case 's':
          if (modifierPressed && hasUnsavedChanges) {
            event.preventDefault();
            forceSave();
          }
          break;
        case '/':
          if (!modifierPressed) {
            event.preventDefault();
            // Focus search input
            const searchInput = document.querySelector(
              '[data-testid="search-input"]'
            ) as HTMLInputElement;
            searchInput?.focus();
          }
          break;
        case 'Escape':
          setAppState((prev) => ({
            ...prev,
            drawerOpen: false,
            settingsOpen: false,
          }));
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [navigateToView, hasUnsavedChanges, forceSave]);

  // Initialize application
  useEffect(() => {
    const initializeApp = async () => {
      try {
        setAppState((prev) => ({ ...prev, isLoading: true, error: null }));

        // Wait a bit to show loading state
        if (!testMode) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }

        setAppState((prev) => ({ ...prev, isLoading: false }));
      } catch (error) {
        handleError(
          error instanceof Error
            ? error
            : new Error('Failed to initialize application')
        );
        setAppState((prev) => ({ ...prev, isLoading: false }));
      }
    };

    initializeApp();
  }, [handleError, testMode]);

  // Handle entries error
  useEffect(() => {
    if (entriesError) {
      handleError(new Error(entriesError), { source: 'useDiaryEntries' });
    }
  }, [entriesError, handleError]);

  // Clear error after timeout
  useEffect(() => {
    if (appState.error) {
      const timer = setTimeout(() => {
        setAppState((prev) => ({ ...prev, error: null }));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [appState.error]);

  // Drawer toggle
  const toggleDrawer = useCallback(() => {
    setAppState((prev) => ({ ...prev, drawerOpen: !prev.drawerOpen }));
  }, []);

  // Calculate derived state
  const selectedEntry = useMemo(() => {
    return appState.selectedEntryId
      ? entries.find((entry) => entry.id === appState.selectedEntryId)
      : null;
  }, [appState.selectedEntryId, entries]);

  const appBarTitle = useMemo(() => {
    switch (appState.currentView) {
      case 'create':
        return 'New Entry';
      case 'edit':
        return selectedEntry
          ? `Edit: ${selectedEntry.title || 'Untitled'}`
          : 'Edit Entry';
      case 'detail':
        return selectedEntry
          ? selectedEntry.title || 'Untitled Entry'
          : 'Entry Details';
      case 'settings':
        return 'Settings';
      case 'list':
      default:
        return 'My Diary';
    }
  }, [appState.currentView, selectedEntry]);

  // Status message
  const statusMessage = useMemo(() => {
    if (saveStatus === 'saving') return 'Saving...';
    if (saveStatus === 'saved' && lastSaved) {
      return `Last saved ${dateUtils.formatRelative(lastSaved)}`;
    }
    if (saveStatus === 'error') return 'Save failed';
    return null;
  }, [saveStatus, lastSaved]);

  // Render loading backdrop
  if (
    appState.isLoading &&
    appState.currentView === 'list' &&
    entries.length === 0
  ) {
    return (
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <Backdrop
          open={true}
          sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}
        >
          <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            gap={2}
          >
            <CircularProgress color="inherit" />
            <Typography variant="h6">Loading your diary...</Typography>
          </Box>
        </Backdrop>
      </ThemeProvider>
    );
  }

  // Configure mobile props for components
  const mobileHeaderProps = getMobileProps('header', { touchTarget: TOUCH_TARGET_SIZES.medium });
  const mobileCardProps = getMobileProps('card', { touchTarget: TOUCH_TARGET_SIZES.medium });
  const mobileButtonProps = getMobileProps('button', { touchTarget: TOUCH_TARGET_SIZES.medium });
  const mobileFabProps = getMobileProps('fab', { touchTarget: TOUCH_TARGET_SIZES.large });

  const mobileStyles = {
    container: {
      padding: responsiveSpacing.containerPadding,
      minHeight: viewportHeight,
    },
    appBar: {
      ...(mobileDetection.isMobile && {
        position: 'sticky' as const,
        top: 0,
        zIndex: 1100,
      }),
    },
    fab: {
      ...(mobileDetection.isMobile && {
        position: 'fixed' as const,
        bottom: 16,
        right: 16,
        zIndex: 1000,
      }),
    },
  };

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />
      <Box 
        className={className} 
        sx={{ 
          display: 'flex', 
          minHeight: '100vh',
          ...mobileStyles.container
        }}
      >
        {/* Main App Bar */}
        <AppBar
          position="fixed"
          sx={{ 
            zIndex: (theme) => theme.zIndex.drawer + 1,
            ...mobileStyles.appBar,
            ...componentPatterns.header(muiTheme),
          }}
          elevation={0}
          {...mobileHeaderProps}
          role="banner"
          aria-label="Main navigation"
        >
          <Toolbar 
            role="navigation" 
            aria-label="Primary navigation"
            sx={{ 
              minHeight: { xs: 56, sm: 64 },
              px: { xs: designTokens.spacing.md / 8, sm: designTokens.spacing.lg / 8 },
            }}
          >
            <ActionTooltip
              action="Open Navigation"
              shortcut="Ctrl+["
              description="Open the navigation drawer to browse entries and access features"
            >
              <IconButton
                color="inherit"
                aria-label="open drawer"
                onClick={toggleDrawer}
                edge="start"
                sx={{ 
                  mr: 2,
                  ...animationPresets.iconButtonHover(),
                  ...animationPresets.buttonPress(muiTheme),
                }}
                {...mobileButtonProps}
              >
                <MenuIcon />
              </IconButton>
            </ActionTooltip>

            <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
              {appBarTitle}
            </Typography>

            {statusMessage && (
              <Typography variant="body2" sx={{ mr: 2, opacity: 0.8 }}>
                {statusMessage}
              </Typography>
            )}

            <ActionTooltip
              action="Switch Theme"
              shortcut="Ctrl+Shift+T"
              description={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            >
              <IconButton
                color="inherit"
                onClick={toggleTheme}
                aria-label="toggle theme"
                sx={{
                  ...animationPresets.iconButtonHover(),
                  ...animationPresets.buttonPress(muiTheme),
                }}
                {...mobileButtonProps}
              >
                {resolvedTheme === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
              </IconButton>
            </ActionTooltip>

            <ActionTooltip
              action="Settings"
              description="Open application settings and preferences"
            >
              <IconButton
                color="inherit"
                onClick={() =>
                  setAppState((prev) => ({ ...prev, settingsOpen: true }))
                }
                aria-label="open settings"
                sx={{
                  ...animationPresets.iconButtonHover(),
                  ...animationPresets.buttonPress(muiTheme),
                }}
                {...mobileButtonProps}
              >
                <SettingsIcon />
              </IconButton>
            </ActionTooltip>
          </Toolbar>
        </AppBar>

        {/* Navigation Drawer */}
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={appState.drawerOpen}
          onClose={toggleDrawer}
          aria-label="Navigation menu"
          role="navigation"
          sx={{
            width: mobileDetection.isMobile ? '85vw' : 240,
            maxWidth: 320,
            flexShrink: 0,
            '& .MuiDrawer-paper': {
              width: mobileDetection.isMobile ? '85vw' : 240,
              maxWidth: 320,
              boxSizing: 'border-box',
              top: isMobile ? 0 : 64,
              height: isMobile ? '100%' : 'calc(100% - 64px)',
              padding: responsiveSpacing.containerPadding,
              ...animationUtils.respectsReducedMotion(
                animationPresets.drawerSlideIn()
              ),
            },
          }}
        >
          <Box sx={{ p: 2 }}>
            {/* Navigation options */}
            <List>
              <ListItem
                component="button"
                onClick={() => navigateToView('list')}
                sx={{
                  borderRadius: 1,
                  mb: 1,
                  bgcolor: appState.currentView === 'list' ? 'primary.main' : 'transparent',
                  color: appState.currentView === 'list' ? 'primary.contrastText' : 'text.primary',
                  '&:hover': {
                    bgcolor: appState.currentView === 'list' ? 'primary.main' : 'action.hover',
                  },
                }}
              >
                <ListItemText primary="Home" />
              </ListItem>
              <ListItem
                component="button"
                onClick={() => navigateToView('settings')}
                sx={{
                  borderRadius: 1,
                  mb: 1,
                  bgcolor: appState.currentView === 'settings' ? 'primary.main' : 'transparent',
                  color: appState.currentView === 'settings' ? 'primary.contrastText' : 'text.primary',
                  '&:hover': {
                    bgcolor: appState.currentView === 'settings' ? 'primary.main' : 'action.hover',
                  },
                }}
              >
                <ListItemText primary="Settings & Data" />
              </ListItem>
            </List>

            {/* Basic stats */}
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2">
                {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
              </Typography>
              {appState.searchQuery.trim() && (
                <Typography variant="body2" color="text.secondary">
                  {appState.searchResults.length} found
                </Typography>
              )}
            </Box>
          </Box>
        </Drawer>

        {/* Main Content Area */}
        <Box
          component="main"
          role="main"
          aria-label="Main content"
          sx={{
            flexGrow: 1,
            p: 0,
            mt: 8, // Account for AppBar
            ml: isMobile ? 0 : appState.drawerOpen ? '240px' : 0,
            transition: 'margin-left 0.3s ease',
            minHeight: 'calc(100vh - 64px)',
            ...animationUtils.respectsReducedMotion(
              animationUtils.createEntranceAnimation('fadeInUp', '500ms', '100ms')
            ),
          }}
        >
          <Container 
            maxWidth="lg" 
            sx={{ 
              ...visualHierarchy.containers.page(muiTheme),
              py: designTokens.spacing.lg / 8,
              height: '100%',
            }}
          >
            {/* Content will be rendered by child components based on currentView */}
            <ErrorBoundary
              variant="inline"
              componentName="Main Content"
              onError={(error, errorInfo) => {
                handleError(error, {
                  component: 'DiaryApp-MainContent',
                  view: appState.currentView,
                  errorInfo: errorInfo.componentStack,
                });
              }}
            >
              <Box sx={{ height: '100%' }}>
                {appState.currentView === 'list' && (
                  <ErrorBoundary
                    variant="inline"
                    componentName="Entry List View"
                  >
                    <Box
                      sx={{
                        ...animationUtils.respectsReducedMotion(
                          animationUtils.createEntranceAnimation('fadeInUp', '400ms', '50ms')
                        ),
                      }}
                    >
                      <Typography 
                        variant="h3" 
                        sx={{
                          ...visualHierarchy.typography.pageTitle(muiTheme),
                          textAlign: 'center',
                          mb: designTokens.spacing.md / 8,
                        }}
                      >
                        Welcome to Your Personal Diary
                      </Typography>
                      <Typography 
                        variant="subtitle1" 
                        sx={{
                          ...visualHierarchy.typography.subtitle(muiTheme),
                          textAlign: 'center',
                          maxWidth: 600,
                          mx: 'auto',
                          mb: designTokens.spacing.xl / 8,
                        }}
                      >
                        Capture your thoughts, memories, and experiences in a beautiful, secure digital diary.
                      </Typography>

                      {/* Advanced Search */}
                      <AdvancedSearch
                        entries={entries}
                        onSearch={handleSearchResults}
                        onQueryChange={(query) => setAppState(prev => ({ ...prev, searchQuery: query }))}
                        placeholder="Search your diary..."
                        showFilters={true}
                        showSorting={true}
                        showSuggestions={true}
                        compact={isMobile}
                      />

                      {/* Search Results Summary */}
                      {appState.searchQuery.trim() && (
                        <Box 
                          sx={{
                            ...componentPatterns.entryCard(muiTheme),
                            textAlign: 'center',
                            mb: designTokens.spacing.lg / 8,
                            p: designTokens.spacing.md / 8,
                          }}
                        >
                          <Typography variant="h6" sx={visualHierarchy.typography.cardTitle(muiTheme)}>
                            {appState.searchResults.length} {appState.searchResults.length === 1 ? 'Entry' : 'Entries'} Found
                          </Typography>
                          <Typography variant="body2" sx={visualHierarchy.typography.caption(muiTheme)}>
                            Search: "{appState.searchQuery}"
                          </Typography>
                        </Box>
                      )}

                      {/* Entry statistics with enhanced design */}
                      {entries.length > 0 ? (
                        <Box 
                          sx={{
                            ...componentPatterns.entryCard(muiTheme),
                            textAlign: 'center',
                            mt: designTokens.spacing.xl / 8,
                            p: designTokens.spacing.lg / 8,
                            ...animationUtils.respectsReducedMotion(
                              animationUtils.createEntranceAnimation('fadeIn', '500ms', '300ms')
                            ),
                          }}
                        >
                          <Typography 
                            variant="h4" 
                            sx={{
                              ...visualHierarchy.typography.emphasis(muiTheme),
                              fontSize: '2.5rem',
                              mb: designTokens.spacing.xs / 8,
                            }}
                          >
                            {entries.length}
                          </Typography>
                          <Typography 
                            variant="h6"
                            sx={visualHierarchy.typography.cardTitle(muiTheme)}
                          >
                            {entries.length === 1 ? 'Entry' : 'Entries'} Written
                          </Typography>
                          <Typography 
                            variant="body2"
                            sx={{
                              ...visualHierarchy.typography.caption(muiTheme),
                              mt: designTokens.spacing.xs / 8,
                            }}
                          >
                            Keep up the great work! Your thoughts are being preserved.
                          </Typography>
                        </Box>
                      ) : (
                        <Box 
                          sx={{
                            ...visualHierarchy.containers.well(muiTheme),
                            textAlign: 'center',
                            mt: designTokens.spacing.xl / 8,
                            ...animationUtils.respectsReducedMotion(
                              animationUtils.createEntranceAnimation('fadeIn', '500ms', '300ms')
                            ),
                          }}
                        >
                          <Typography 
                            variant="h6"
                            sx={{
                              ...visualHierarchy.typography.cardTitle(muiTheme),
                              mb: designTokens.spacing.sm / 8,
                            }}
                          >
                            Start Your Journey
                          </Typography>
                          <Typography 
                            variant="body1"
                            sx={{
                              ...visualHierarchy.typography.body(muiTheme),
                              mb: designTokens.spacing.md / 8,
                            }}
                          >
                            Click the + button below to create your first entry and begin documenting your story.
                          </Typography>
                          
                          <Button
                            variant="outlined"
                            onClick={() => startOnboarding('welcome')}
                            sx={{
                              ...visualHierarchy.interactive.button.secondary(muiTheme),
                              mt: designTokens.spacing.sm / 8,
                            }}
                          >
                            Take the Tour
                          </Button>
                        </Box>
                      )}
                    </Box>
                  </ErrorBoundary>
                )}

                {appState.currentView === 'create' && (
                  <ErrorBoundary
                    variant="inline"
                    componentName="Create Entry View"
                  >
                    <Box
                      sx={{
                        ...animationUtils.respectsReducedMotion(
                          animationUtils.createEntranceAnimation('fadeInUp', '400ms', '100ms')
                        ),
                      }}
                    >
                      <Typography 
                        variant="h4" 
                        sx={{
                          ...visualHierarchy.typography.pageTitle(muiTheme),
                          mb: designTokens.spacing.lg / 8,
                        }}
                      >
                        Create New Entry
                      </Typography>
                      <Box sx={visualHierarchy.containers.well(muiTheme)}>
                        <Typography 
                          variant="body1" 
                          sx={{
                            ...visualHierarchy.typography.body(muiTheme),
                            mb: 0,
                          }}
                        >
                          The entry form component will be available soon. This is where you'll be able to write your thoughts, add tags, and save your memories.
                        </Typography>
                      </Box>
                    </Box>
                  </ErrorBoundary>
                )}

                {appState.currentView === 'settings' && (
                  <ErrorBoundary
                    variant="inline"
                    componentName="Settings View"
                  >
                    <Box
                      sx={{
                        ...animationUtils.respectsReducedMotion(
                          animationUtils.createEntranceAnimation('fadeInUp', '400ms', '100ms')
                        ),
                      }}
                    >
                      <Typography 
                        variant="h4" 
                        sx={{
                          ...visualHierarchy.typography.pageTitle(muiTheme),
                          mb: designTokens.spacing.lg / 8,
                        }}
                      >
                        Settings & Data Management
                      </Typography>
                      
                      {/* Export/Import Manager */}
                      <ExportImportManager
                        entries={entries}
                        onImport={handleImport}
                        onExport={(exportedEntries, format) => {
                          console.log(`Exported ${exportedEntries.length} entries as ${format}`);
                        }}
                        disabled={appState.isLoading}
                        maxFileSize={10}
                      />
                    </Box>
                  </ErrorBoundary>
                )}

                {appState.currentView === 'detail' && selectedEntry && (
                  <ErrorBoundary
                    variant="inline"
                    componentName="Entry Detail View"
                  >
                    <Box
                      sx={{
                        ...animationUtils.respectsReducedMotion(
                          animationUtils.createEntranceAnimation('fadeInUp', '400ms', '150ms')
                        ),
                      }}
                    >
                      <Box sx={componentPatterns.entryCard(muiTheme)}>
                        <Typography 
                          variant="h4" 
                          sx={{
                            ...visualHierarchy.typography.pageTitle(muiTheme),
                            mb: designTokens.spacing.sm / 8,
                          }}
                        >
                          {selectedEntry.title || 'Untitled Entry'}
                        </Typography>
                        <Typography
                          variant="subtitle2"
                          sx={{
                            ...visualHierarchy.typography.caption(muiTheme),
                            mb: designTokens.spacing.lg / 8,
                            display: 'flex',
                            alignItems: 'center',
                            '&:before': {
                              content: '"📅"',
                              mr: 1,
                            },
                          }}
                        >
                          {dateUtils.format(selectedEntry.date, 'medium')}
                        </Typography>
                        <Typography 
                          variant="body1" 
                          sx={{
                            ...visualHierarchy.typography.body(muiTheme),
                            mb: 0,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {selectedEntry.content}
                        </Typography>
                      </Box>
                    </Box>
                  </ErrorBoundary>
                )}
              </Box>
            </ErrorBoundary>
          </Container>
        </Box>

        {/* Floating Action Button */}
        <ActionTooltip
          action="Create New Entry"
          shortcut="Ctrl+N"
          description="Start writing a new diary entry"
        >
          <Fab
            color="primary"
            aria-label="create new entry"
            onClick={() => navigateToView('create')}
            sx={{
              position: 'fixed',
              bottom: 16,
              right: 16,
              zIndex: 1000,
              ...mobileStyles.fab,
              ...animationPresets.fabHover(muiTheme),
              ...animationPresets.fabPress(),
              ...animationUtils.respectsReducedMotion(
                animationUtils.createEntranceAnimation('bounceIn', '600ms', '200ms')
              ),
            }}
            {...mobileFabProps}
          >
            <AddIcon />
          </Fab>
        </ActionTooltip>

        {/* Error Snackbar */}
        <Snackbar
          open={!!appState.error}
          autoHideDuration={5000}
          onClose={() => setAppState((prev) => ({ ...prev, error: null }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        >
          <Alert
            severity="error"
            onClose={() => setAppState((prev) => ({ ...prev, error: null }))}
            variant="filled"
          >
            {appState.error}
          </Alert>
        </Snackbar>

        {/* Loading Backdrop for operations */}
        <Backdrop
          open={appState.isLoading}
          sx={{ zIndex: (theme) => theme.zIndex.snackbar + 1 }}
        >
          <CircularProgress color="inherit" />
        </Backdrop>
        
        {/* Onboarding System */}
        <Onboarding
          flows={defaultOnboardingFlows}
          currentFlow={currentFlow}
          open={onboardingOpen}
          onComplete={completeFlow}
          onSkip={skipFlow}
          onClose={closeOnboarding}
          showProgress={true}
        />
      </Box>
    </ThemeProvider>
  );
};

export default DiaryApp;
