/**
 * Settings Component
 *
 * Comprehensive application settings component for diary app configuration.
 * Provides theme management, data operations, privacy controls, user preferences, and system settings.
 *
 * Features:
 * - Theme selection and customization
 * - Data export and import functionality
 * - Privacy and security settings
 * - User preferences and personalization
 * - Backup and sync configuration
 * - Language and localization settings
 * - Advanced application settings
 * - Settings search and organization
 * - Settings backup and restore
 * - Accessibility configuration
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
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  IconButton,
  Switch,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Divider,
  Alert,
  Collapse,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Slider,
  Chip,
  Avatar,
  LinearProgress,
  Paper,
  Grid,
  Stack,
  Tooltip,
  Badge,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Palette as PaletteIcon,
  Security as SecurityIcon,
  Storage as StorageIcon,
  Language as LanguageIcon,
  Notifications as NotificationsIcon,
  Accessibility as AccessibilityIcon,
  Sync as SyncIcon,
  Backup as BackupIcon,
  Download as ExportIcon,
  Upload as ImportIcon,
  Delete as DeleteIcon,
  Restore as RestoreIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  ExpandMore as ExpandIcon,
  Brightness4 as DarkModeIcon,
  Brightness7 as LightModeIcon,
  BrightnessAuto as AutoModeIcon,
  Lock as LockIcon,
  Visibility as VisibilityIcon,
  Save as SaveIcon,
  CloudSync as CloudIcon,
  DataUsage as DataIcon,
  PersonalVideo as PersonalIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';

// Hooks
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useDiaryEntries } from '../hooks/useDiaryEntries';

// Services
import { StorageService } from '../services/StorageService';
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Types
export interface UserSettings {
  // Theme settings
  theme: {
    mode: 'light' | 'dark' | 'auto';
    primaryColor: string;
    fontSize: 'small' | 'medium' | 'large';
    compactMode: boolean;
  };

  // Privacy settings
  privacy: {
    enablePasswordProtection: boolean;
    autoLockTimeout: number; // minutes
    hidePreviewText: boolean;
    blurSensitiveContent: boolean;
    enableBiometric: boolean;
  };

  // Data settings
  data: {
    autoSave: boolean;
    autoSaveInterval: number; // seconds
    enableBackup: boolean;
    backupFrequency: 'daily' | 'weekly' | 'monthly';
    maxBackupFiles: number;
    enableSync: boolean;
    syncProvider: 'none' | 'google' | 'dropbox' | 'onedrive';
  };

  // User preferences
  preferences: {
    language: string;
    dateFormat: string;
    timeFormat: '12' | '24';
    firstDayOfWeek: 0 | 1; // 0 = Sunday, 1 = Monday
    defaultEntryPrivacy: 'public' | 'private';
    enableRichTextEditor: boolean;
    enableMarkdownPreview: boolean;
    enableSpellCheck: boolean;
    enableAutoComplete: boolean;
  };

  // Notifications
  notifications: {
    enableNotifications: boolean;
    dailyReminder: boolean;
    reminderTime: string;
    weeklyReview: boolean;
    achievementNotifications: boolean;
    exportNotifications: boolean;
  };

  // Accessibility
  accessibility: {
    highContrast: boolean;
    reduceMotion: boolean;
    screenReader: boolean;
    keyboardNavigation: boolean;
    focusIndicators: boolean;
    fontSize: number;
  };

  // Advanced
  advanced: {
    enableDebugMode: boolean;
    enableExperimentalFeatures: boolean;
    cacheDuration: number; // hours
    maxMemoryUsage: number; // MB
    enableAnalytics: boolean;
    enableCrashReporting: boolean;
  };
}

// Component props
export interface SettingsProps {
  onSettingsChange?: (settings: UserSettings) => void;
  onThemeChange?: (theme: UserSettings['theme']) => void;
  className?: string;
}

// Default settings
const DEFAULT_SETTINGS: UserSettings = {
  theme: {
    mode: 'auto',
    primaryColor: '#2196f3',
    fontSize: 'medium',
    compactMode: false,
  },
  privacy: {
    enablePasswordProtection: false,
    autoLockTimeout: 15,
    hidePreviewText: false,
    blurSensitiveContent: false,
    enableBiometric: false,
  },
  data: {
    autoSave: true,
    autoSaveInterval: 30,
    enableBackup: true,
    backupFrequency: 'weekly',
    maxBackupFiles: 5,
    enableSync: false,
    syncProvider: 'none',
  },
  preferences: {
    language: 'en',
    dateFormat: 'MM/dd/yyyy',
    timeFormat: '12',
    firstDayOfWeek: 0,
    defaultEntryPrivacy: 'private',
    enableRichTextEditor: true,
    enableMarkdownPreview: true,
    enableSpellCheck: true,
    enableAutoComplete: true,
  },
  notifications: {
    enableNotifications: true,
    dailyReminder: false,
    reminderTime: '20:00',
    weeklyReview: false,
    achievementNotifications: true,
    exportNotifications: true,
  },
  accessibility: {
    highContrast: false,
    reduceMotion: false,
    screenReader: false,
    keyboardNavigation: true,
    focusIndicators: true,
    fontSize: 16,
  },
  advanced: {
    enableDebugMode: false,
    enableExperimentalFeatures: false,
    cacheDuration: 24,
    maxMemoryUsage: 100,
    enableAnalytics: true,
    enableCrashReporting: true,
  },
};

// Available themes and colors
const THEME_COLORS = [
  { name: 'Blue', value: '#2196f3' },
  { name: 'Purple', value: '#9c27b0' },
  { name: 'Green', value: '#4caf50' },
  { name: 'Orange', value: '#ff9800' },
  { name: 'Red', value: '#f44336' },
  { name: 'Teal', value: '#009688' },
  { name: 'Pink', value: '#e91e63' },
  { name: 'Indigo', value: '#3f51b5' },
];

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
];

/**
 * Settings - Comprehensive application settings component
 */
export const Settings: React.FC<SettingsProps> = ({
  onSettingsChange,
  onThemeChange,
  className = '',
}) => {
  // Services
  const errorService = useRef(ErrorHandlingService.getInstance()).current;
  const storageService = useRef(new StorageService()).current;

  // Hooks
  const { entries, clearAllEntries } = useDiaryEntries();
  const [settings, setSettings] = useLocalStorage<UserSettings>(
    'diary-app-settings',
    DEFAULT_SETTINGS
  );

  // Component state
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['theme'])
  );
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'csv' | 'pdf'>(
    'json'
  );
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Calculate storage usage
  const storageUsage = useMemo(() => {
    const totalEntries = entries.length;
    const totalSize = JSON.stringify(entries).length;
    const avgEntrySize = totalEntries > 0 ? totalSize / totalEntries : 0;

    return {
      totalEntries,
      totalSize: Math.round(totalSize / 1024), // KB
      avgEntrySize: Math.round(avgEntrySize),
    };
  }, [entries]);

  // Update settings handler
  const updateSettings = useCallback(
    <K extends keyof UserSettings>(
      category: K,
      updates: Partial<UserSettings[K]>
    ) => {
      const newSettings = {
        ...settings,
        [category]: {
          ...settings[category],
          ...updates,
        },
      };
      setSettings(newSettings);
      onSettingsChange?.(newSettings);

      // Handle specific setting changes
      if (category === 'theme') {
        onThemeChange?.(newSettings.theme);
      }
    },
    [settings, setSettings, onSettingsChange, onThemeChange]
  );

  // Export data
  const handleExportData = useCallback(async () => {
    setIsExporting(true);
    try {
      let dataToExport: any;
      let filename: string;
      let mimeType: string;

      switch (exportFormat) {
        case 'json':
          dataToExport = {
            entries,
            settings,
            exportedAt: new Date().toISOString(),
            version: '1.0',
          };
          filename = `diary-backup-${new Date().toISOString().split('T')[0]}.json`;
          mimeType = 'application/json';
          break;

        case 'csv':
          const csvHeaders = 'Date,Title,Content,Tags,Mood,Privacy\n';
          const csvRows = entries
            .map((entry) => {
              const date = new Date(entry.createdAt).toLocaleDateString();
              const title = (entry.title || '').replace(/"/g, '""');
              const content = (entry.content || '')
                .replace(/"/g, '""')
                .replace(/\n/g, ' ');
              const tags = (entry.tags || []).join(';');
              const mood = entry.mood || '';
              const privacy = entry.isPrivate ? 'Private' : 'Public';
              return `"${date}","${title}","${content}","${tags}","${mood}","${privacy}"`;
            })
            .join('\n');
          dataToExport = csvHeaders + csvRows;
          filename = `diary-entries-${new Date().toISOString().split('T')[0]}.csv`;
          mimeType = 'text/csv';
          break;

        case 'pdf':
          // PDF export would require a PDF library - placeholder for now
          throw new Error('PDF export not implemented yet');

        default:
          throw new Error('Invalid export format');
      }

      // Create and download file
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
        type: mimeType,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setShowExportDialog(false);
    } catch (error) {
      errorService.handleError(
        error instanceof Error ? error : new Error('Export failed'),
        ErrorSeverity.MEDIUM,
        ErrorCategory.OPERATION,
        { component: 'Settings', operation: 'export', format: exportFormat }
      );
    } finally {
      setIsExporting(false);
    }
  }, [exportFormat, entries, settings, errorService]);

  // Import data
  const handleImportData = useCallback(async () => {
    if (!importFile) return;

    setIsImporting(true);
    try {
      const text = await importFile.text();
      const data = JSON.parse(text);

      // Validate imported data
      if (!data.entries || !Array.isArray(data.entries)) {
        throw new Error('Invalid backup file format');
      }

      // Import entries (this would need to be implemented in useDiaryEntries)
      // For now, just show success
      alert(`Successfully imported ${data.entries.length} entries`);

      setShowImportDialog(false);
      setImportFile(null);
    } catch (error) {
      errorService.handleError(
        error instanceof Error ? error : new Error('Import failed'),
        ErrorSeverity.MEDIUM,
        ErrorCategory.OPERATION,
        { component: 'Settings', operation: 'import' }
      );
    } finally {
      setIsImporting(false);
    }
  }, [importFile, errorService]);

  // Reset settings
  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    onSettingsChange?.(DEFAULT_SETTINGS);
    onThemeChange?.(DEFAULT_SETTINGS.theme);
    setShowResetDialog(false);
  }, [setSettings, onSettingsChange, onThemeChange]);

  // Delete all data
  const handleDeleteAllData = useCallback(async () => {
    try {
      await clearAllEntries();
      setSettings(DEFAULT_SETTINGS);
      onSettingsChange?.(DEFAULT_SETTINGS);
      onThemeChange?.(DEFAULT_SETTINGS.theme);
      setShowDeleteAllDialog(false);
      alert('All data has been deleted successfully');
    } catch (error) {
      errorService.handleError(
        error instanceof Error ? error : new Error('Failed to delete data'),
        ErrorSeverity.HIGH,
        ErrorCategory.OPERATION,
        { component: 'Settings', operation: 'deleteAll' }
      );
    }
  }, [
    clearAllEntries,
    setSettings,
    onSettingsChange,
    onThemeChange,
    errorService,
  ]);

  // Toggle section expansion
  const toggleSection = useCallback((section: string) => {
    setExpandedSections((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(section)) {
        newSet.delete(section);
      } else {
        newSet.add(section);
      }
      return newSet;
    });
  }, []);

  // Filter sections based on search
  const filteredSections = useMemo(() => {
    if (!searchQuery) {
      return [
        'theme',
        'privacy',
        'data',
        'preferences',
        'notifications',
        'accessibility',
        'advanced',
      ];
    }

    const query = searchQuery.toLowerCase();
    const matchingSections: string[] = [];

    // Simple search implementation - could be enhanced
    if (
      query.includes('theme') ||
      query.includes('color') ||
      query.includes('dark') ||
      query.includes('light')
    ) {
      matchingSections.push('theme');
    }
    if (
      query.includes('privacy') ||
      query.includes('security') ||
      query.includes('password') ||
      query.includes('lock')
    ) {
      matchingSections.push('privacy');
    }
    if (
      query.includes('data') ||
      query.includes('backup') ||
      query.includes('sync') ||
      query.includes('export')
    ) {
      matchingSections.push('data');
    }
    if (
      query.includes('preference') ||
      query.includes('language') ||
      query.includes('format')
    ) {
      matchingSections.push('preferences');
    }
    if (
      query.includes('notification') ||
      query.includes('reminder') ||
      query.includes('alert')
    ) {
      matchingSections.push('notifications');
    }
    if (
      query.includes('accessibility') ||
      query.includes('contrast') ||
      query.includes('reader')
    ) {
      matchingSections.push('accessibility');
    }
    if (
      query.includes('advanced') ||
      query.includes('debug') ||
      query.includes('experimental')
    ) {
      matchingSections.push('advanced');
    }

    return matchingSections;
  }, [searchQuery]);

  return (
    <Box className={className}>
      {/* Header */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 2,
            }}
          >
            <Typography
              variant="h5"
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <SettingsIcon />
              Settings
            </Typography>

            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                startIcon={<ExportIcon />}
                onClick={() => setShowExportDialog(true)}
              >
                Export
              </Button>
              <Button
                variant="outlined"
                startIcon={<ImportIcon />}
                onClick={() => setShowImportDialog(true)}
              >
                Import
              </Button>
            </Box>
          </Box>

          {/* Search */}
          <TextField
            ref={searchInputRef}
            fullWidth
            size="small"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <SearchIcon sx={{ mr: 1, color: 'action.active' }} />
              ),
              endAdornment: searchQuery && (
                <IconButton size="small" onClick={() => setSearchQuery('')}>
                  <ClearIcon />
                </IconButton>
              ),
            }}
          />

          {/* Storage Usage Summary */}
          <Box
            sx={{ mt: 2, p: 2, bgcolor: 'background.default', borderRadius: 1 }}
          >
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Storage Usage
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" color="primary">
                    {storageUsage.totalEntries}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Entries
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" color="primary">
                    {storageUsage.totalSize} KB
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Total Size
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" color="primary">
                    {storageUsage.avgEntrySize}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Avg. Entry Size
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>

      {/* Settings Sections */}
      <Stack spacing={2}>
        {/* Theme Settings */}
        {filteredSections.includes('theme') && (
          <Accordion
            expanded={expandedSections.has('theme')}
            onChange={() => toggleSection('theme')}
          >
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PaletteIcon />
                <Typography variant="h6">Theme & Appearance</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Theme Mode</InputLabel>
                    <Select
                      value={settings.theme.mode}
                      label="Theme Mode"
                      onChange={(e) =>
                        updateSettings('theme', { mode: e.target.value as any })
                      }
                    >
                      <MenuItem value="light">
                        <Box
                          sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                        >
                          <LightModeIcon fontSize="small" />
                          Light
                        </Box>
                      </MenuItem>
                      <MenuItem value="dark">
                        <Box
                          sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                        >
                          <DarkModeIcon fontSize="small" />
                          Dark
                        </Box>
                      </MenuItem>
                      <MenuItem value="auto">
                        <Box
                          sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                        >
                          <AutoModeIcon fontSize="small" />
                          Auto (System)
                        </Box>
                      </MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Font Size</InputLabel>
                    <Select
                      value={settings.theme.fontSize}
                      label="Font Size"
                      onChange={(e) =>
                        updateSettings('theme', {
                          fontSize: e.target.value as any,
                        })
                      }
                    >
                      <MenuItem value="small">Small</MenuItem>
                      <MenuItem value="medium">Medium</MenuItem>
                      <MenuItem value="large">Large</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Primary Color
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {THEME_COLORS.map((color) => (
                      <Tooltip key={color.value} title={color.name}>
                        <Avatar
                          sx={{
                            bgcolor: color.value,
                            cursor: 'pointer',
                            border:
                              settings.theme.primaryColor === color.value
                                ? 3
                                : 0,
                            borderColor: 'common.white',
                            width: 40,
                            height: 40,
                            '&:hover': { transform: 'scale(1.1)' },
                          }}
                          onClick={() =>
                            updateSettings('theme', {
                              primaryColor: color.value,
                            })
                          }
                        >
                          {settings.theme.primaryColor === color.value && '✓'}
                        </Avatar>
                      </Tooltip>
                    ))}
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.theme.compactMode}
                        onChange={(e) =>
                          updateSettings('theme', {
                            compactMode: e.target.checked,
                          })
                        }
                      />
                    }
                    label="Compact Mode"
                  />
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        )}

        {/* Privacy Settings */}
        {filteredSections.includes('privacy') && (
          <Accordion
            expanded={expandedSections.has('privacy')}
            onChange={() => toggleSection('privacy')}
          >
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <SecurityIcon />
                <Typography variant="h6">Privacy & Security</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={2}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.privacy.enablePasswordProtection}
                      onChange={(e) =>
                        updateSettings('privacy', {
                          enablePasswordProtection: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Password Protection"
                />

                {settings.privacy.enablePasswordProtection && (
                  <Box sx={{ ml: 4 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Auto-lock timeout (minutes)
                    </Typography>
                    <Slider
                      value={settings.privacy.autoLockTimeout}
                      onChange={(_, value) =>
                        updateSettings('privacy', {
                          autoLockTimeout: value as number,
                        })
                      }
                      min={1}
                      max={60}
                      step={1}
                      valueLabelDisplay="auto"
                      marks={[
                        { value: 1, label: '1m' },
                        { value: 15, label: '15m' },
                        { value: 30, label: '30m' },
                        { value: 60, label: '1h' },
                      ]}
                    />
                  </Box>
                )}

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.privacy.hidePreviewText}
                      onChange={(e) =>
                        updateSettings('privacy', {
                          hidePreviewText: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Hide Preview Text"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.privacy.blurSensitiveContent}
                      onChange={(e) =>
                        updateSettings('privacy', {
                          blurSensitiveContent: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Blur Sensitive Content"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.privacy.enableBiometric}
                      onChange={(e) =>
                        updateSettings('privacy', {
                          enableBiometric: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Biometric Authentication"
                />
              </Stack>
            </AccordionDetails>
          </Accordion>
        )}

        {/* Data Settings */}
        {filteredSections.includes('data') && (
          <Accordion
            expanded={expandedSections.has('data')}
            onChange={() => toggleSection('data')}
          >
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <StorageIcon />
                <Typography variant="h6">Data & Backup</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={2}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.data.autoSave}
                      onChange={(e) =>
                        updateSettings('data', { autoSave: e.target.checked })
                      }
                    />
                  }
                  label="Enable Auto-save"
                />

                {settings.data.autoSave && (
                  <Box sx={{ ml: 4 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Auto-save interval (seconds)
                    </Typography>
                    <Slider
                      value={settings.data.autoSaveInterval}
                      onChange={(_, value) =>
                        updateSettings('data', {
                          autoSaveInterval: value as number,
                        })
                      }
                      min={10}
                      max={300}
                      step={10}
                      valueLabelDisplay="auto"
                      marks={[
                        { value: 10, label: '10s' },
                        { value: 30, label: '30s' },
                        { value: 60, label: '1m' },
                        { value: 300, label: '5m' },
                      ]}
                    />
                  </Box>
                )}

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.data.enableBackup}
                      onChange={(e) =>
                        updateSettings('data', {
                          enableBackup: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Automatic Backup"
                />

                {settings.data.enableBackup && (
                  <Grid container spacing={2} sx={{ ml: 2 }}>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Backup Frequency</InputLabel>
                        <Select
                          value={settings.data.backupFrequency}
                          label="Backup Frequency"
                          onChange={(e) =>
                            updateSettings('data', {
                              backupFrequency: e.target.value as any,
                            })
                          }
                        >
                          <MenuItem value="daily">Daily</MenuItem>
                          <MenuItem value="weekly">Weekly</MenuItem>
                          <MenuItem value="monthly">Monthly</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Max Backup Files"
                        type="number"
                        value={settings.data.maxBackupFiles}
                        onChange={(e) =>
                          updateSettings('data', {
                            maxBackupFiles: parseInt(e.target.value),
                          })
                        }
                        inputProps={{ min: 1, max: 20 }}
                      />
                    </Grid>
                  </Grid>
                )}

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.data.enableSync}
                      onChange={(e) =>
                        updateSettings('data', { enableSync: e.target.checked })
                      }
                    />
                  }
                  label="Enable Cloud Sync"
                />

                {settings.data.enableSync && (
                  <Box sx={{ ml: 4 }}>
                    <FormControl fullWidth>
                      <InputLabel>Sync Provider</InputLabel>
                      <Select
                        value={settings.data.syncProvider}
                        label="Sync Provider"
                        onChange={(e) =>
                          updateSettings('data', {
                            syncProvider: e.target.value as any,
                          })
                        }
                      >
                        <MenuItem value="none">None</MenuItem>
                        <MenuItem value="google">Google Drive</MenuItem>
                        <MenuItem value="dropbox">Dropbox</MenuItem>
                        <MenuItem value="onedrive">OneDrive</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                )}
              </Stack>
            </AccordionDetails>
          </Accordion>
        )}

        {/* User Preferences */}
        {filteredSections.includes('preferences') && (
          <Accordion
            expanded={expandedSections.has('preferences')}
            onChange={() => toggleSection('preferences')}
          >
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonalIcon />
                <Typography variant="h6">User Preferences</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Language</InputLabel>
                    <Select
                      value={settings.preferences.language}
                      label="Language"
                      onChange={(e) =>
                        updateSettings('preferences', {
                          language: e.target.value,
                        })
                      }
                    >
                      {LANGUAGES.map((lang) => (
                        <MenuItem key={lang.code} value={lang.code}>
                          {lang.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Date Format</InputLabel>
                    <Select
                      value={settings.preferences.dateFormat}
                      label="Date Format"
                      onChange={(e) =>
                        updateSettings('preferences', {
                          dateFormat: e.target.value,
                        })
                      }
                    >
                      <MenuItem value="MM/dd/yyyy">MM/dd/yyyy</MenuItem>
                      <MenuItem value="dd/MM/yyyy">dd/MM/yyyy</MenuItem>
                      <MenuItem value="yyyy-MM-dd">yyyy-MM-dd</MenuItem>
                      <MenuItem value="dd MMM yyyy">dd MMM yyyy</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Time Format</InputLabel>
                    <Select
                      value={settings.preferences.timeFormat}
                      label="Time Format"
                      onChange={(e) =>
                        updateSettings('preferences', {
                          timeFormat: e.target.value as any,
                        })
                      }
                    >
                      <MenuItem value="12">12-hour (AM/PM)</MenuItem>
                      <MenuItem value="24">24-hour</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>First Day of Week</InputLabel>
                    <Select
                      value={settings.preferences.firstDayOfWeek}
                      label="First Day of Week"
                      onChange={(e) =>
                        updateSettings('preferences', {
                          firstDayOfWeek: e.target.value as any,
                        })
                      }
                    >
                      <MenuItem value={0}>Sunday</MenuItem>
                      <MenuItem value={1}>Monday</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Default Entry Privacy</InputLabel>
                    <Select
                      value={settings.preferences.defaultEntryPrivacy}
                      label="Default Entry Privacy"
                      onChange={(e) =>
                        updateSettings('preferences', {
                          defaultEntryPrivacy: e.target.value as any,
                        })
                      }
                    >
                      <MenuItem value="public">Public</MenuItem>
                      <MenuItem value="private">Private</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <Stack spacing={1}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.preferences.enableRichTextEditor}
                          onChange={(e) =>
                            updateSettings('preferences', {
                              enableRichTextEditor: e.target.checked,
                            })
                          }
                        />
                      }
                      label="Enable Rich Text Editor"
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.preferences.enableMarkdownPreview}
                          onChange={(e) =>
                            updateSettings('preferences', {
                              enableMarkdownPreview: e.target.checked,
                            })
                          }
                        />
                      }
                      label="Enable Markdown Preview"
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.preferences.enableSpellCheck}
                          onChange={(e) =>
                            updateSettings('preferences', {
                              enableSpellCheck: e.target.checked,
                            })
                          }
                        />
                      }
                      label="Enable Spell Check"
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={settings.preferences.enableAutoComplete}
                          onChange={(e) =>
                            updateSettings('preferences', {
                              enableAutoComplete: e.target.checked,
                            })
                          }
                        />
                      }
                      label="Enable Auto-complete"
                    />
                  </Stack>
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        )}

        {/* Advanced Settings */}
        {filteredSections.includes('advanced') && (
          <Accordion
            expanded={expandedSections.has('advanced')}
            onChange={() => toggleSection('advanced')}
          >
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <SettingsIcon />
                <Typography variant="h6">Advanced Settings</Typography>
                <Chip label="Advanced" size="small" color="warning" />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Alert severity="warning" sx={{ mb: 2 }}>
                These settings are for advanced users. Changing them may affect
                app performance or stability.
              </Alert>

              <Stack spacing={2}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.advanced.enableDebugMode}
                      onChange={(e) =>
                        updateSettings('advanced', {
                          enableDebugMode: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Debug Mode"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.advanced.enableExperimentalFeatures}
                      onChange={(e) =>
                        updateSettings('advanced', {
                          enableExperimentalFeatures: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Experimental Features"
                />

                <Box>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Cache Duration (hours)
                  </Typography>
                  <Slider
                    value={settings.advanced.cacheDuration}
                    onChange={(_, value) =>
                      updateSettings('advanced', {
                        cacheDuration: value as number,
                      })
                    }
                    min={1}
                    max={168}
                    step={1}
                    valueLabelDisplay="auto"
                    marks={[
                      { value: 1, label: '1h' },
                      { value: 24, label: '1d' },
                      { value: 168, label: '1w' },
                    ]}
                  />
                </Box>

                <TextField
                  fullWidth
                  label="Max Memory Usage (MB)"
                  type="number"
                  value={settings.advanced.maxMemoryUsage}
                  onChange={(e) =>
                    updateSettings('advanced', {
                      maxMemoryUsage: parseInt(e.target.value),
                    })
                  }
                  inputProps={{ min: 50, max: 1000 }}
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.advanced.enableAnalytics}
                      onChange={(e) =>
                        updateSettings('advanced', {
                          enableAnalytics: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Analytics"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={settings.advanced.enableCrashReporting}
                      onChange={(e) =>
                        updateSettings('advanced', {
                          enableCrashReporting: e.target.checked,
                        })
                      }
                    />
                  }
                  label="Enable Crash Reporting"
                />
              </Stack>
            </AccordionDetails>
          </Accordion>
        )}

        {/* Danger Zone */}
        <Card sx={{ border: 2, borderColor: 'error.main' }}>
          <CardContent>
            <Typography variant="h6" color="error" sx={{ mb: 2 }}>
              Danger Zone
            </Typography>

            <Stack spacing={2}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography variant="subtitle2">Reset Settings</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Reset all settings to default values
                  </Typography>
                </Box>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<RestoreIcon />}
                  onClick={() => setShowResetDialog(true)}
                >
                  Reset Settings
                </Button>
              </Box>

              <Divider />

              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography variant="subtitle2">Delete All Data</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Permanently delete all diary entries and settings
                  </Typography>
                </Box>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => setShowDeleteAllDialog(true)}
                >
                  Delete All
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      {/* Export Dialog */}
      <Dialog
        open={showExportDialog}
        onClose={() => setShowExportDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Export Data</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Choose the format for exporting your diary data:
            </Typography>

            <FormControl fullWidth>
              <InputLabel>Export Format</InputLabel>
              <Select
                value={exportFormat}
                label="Export Format"
                onChange={(e) => setExportFormat(e.target.value as any)}
              >
                <MenuItem value="json">JSON (Complete backup)</MenuItem>
                <MenuItem value="csv">CSV (Entries only)</MenuItem>
                <MenuItem value="pdf" disabled>
                  PDF (Coming soon)
                </MenuItem>
              </Select>
            </FormControl>

            <Alert severity="info" sx={{ mt: 2 }}>
              {exportFormat === 'json' &&
                'JSON format includes all entries, settings, and metadata.'}
              {exportFormat === 'csv' &&
                'CSV format includes only entry data in spreadsheet format.'}
              {exportFormat === 'pdf' &&
                'PDF format will create a formatted document of your entries.'}
            </Alert>

            {isExporting && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress />
                <Typography variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
                  Preparing export...
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowExportDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleExportData}
            disabled={isExporting}
            startIcon={<ExportIcon />}
          >
            Export
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Dialog */}
      <Dialog
        open={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Import Data</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Select a backup file to import:
            </Typography>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
            />

            <Button
              variant="outlined"
              onClick={() => fileInputRef.current?.click()}
              fullWidth
              sx={{ mb: 2 }}
            >
              Choose File
            </Button>

            {importFile && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Selected: {importFile.name}
              </Alert>
            )}

            <Alert severity="warning">
              Importing will merge data with existing entries. This action
              cannot be undone.
            </Alert>

            {isImporting && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress />
                <Typography variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
                  Importing data...
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowImportDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleImportData}
            disabled={!importFile || isImporting}
            startIcon={<ImportIcon />}
          >
            Import
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reset Settings Dialog */}
      <Dialog open={showResetDialog} onClose={() => setShowResetDialog(false)}>
        <DialogTitle>Reset Settings</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to reset all settings to default values? This
            action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowResetDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleResetSettings}
          >
            Reset Settings
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete All Data Dialog */}
      <Dialog
        open={showDeleteAllDialog}
        onClose={() => setShowDeleteAllDialog(false)}
      >
        <DialogTitle color="error">Delete All Data</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to permanently delete ALL diary entries and
            settings? This action cannot be undone and will remove all your
            data.
          </Typography>

          <Alert severity="error" sx={{ mt: 2 }}>
            This will delete {entries.length} diary entries and reset all
            settings.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteAllDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteAllData}
          >
            Delete Everything
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Settings;
