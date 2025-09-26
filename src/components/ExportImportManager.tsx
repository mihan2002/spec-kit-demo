import React, { useState, useCallback, useRef } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Alert,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  GetApp as DownloadIcon,
  Publish as UploadIcon,
  Description as JsonIcon,
  TableChart as CsvIcon,
  ArticleOutlined as MarkdownIcon,
  CloudDownload as ExportIcon,
  CloudUpload as ImportIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Close as CloseIcon,
} from '@mui/icons-material';

// Types and utilities
import type { DiaryEntry } from '../types/DiaryEntry';
import { ValidationService } from '../services/ValidationService';
import { dateUtils } from '../utils/dateUtils';
import { visualHierarchy, designTokens, componentPatterns } from '../utils/designSystem';
import { animationPresets } from '../utils/animationUtils';

// Export/Import types
export type ExportFormat = 'json' | 'csv' | 'markdown';

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata: boolean;
  includeTags: boolean;
  dateRange?: {
    start?: Date;
    end?: Date;
  };
  selectedEntries?: string[];
}

export interface ImportResult {
  success: boolean;
  importedCount: number;
  skippedCount: number;
  errors: string[];
  warnings: string[];
  duplicateHandling: 'skip' | 'overwrite' | 'keep-both';
}

export interface ExportImportProps {
  entries: DiaryEntry[];
  onImport: (entries: DiaryEntry[], options?: { merge?: boolean }) => Promise<ImportResult>;
  onExport?: (entries: DiaryEntry[], format: ExportFormat) => void;
  disabled?: boolean;
  maxFileSize?: number; // in MB
}

// Export functions
const exportToJSON = (entries: DiaryEntry[], options: ExportOptions): string => {
  const exportData = {
    metadata: options.includeMetadata ? {
      exportDate: new Date().toISOString(),
      version: '1.0',
      totalEntries: entries.length,
      application: 'Personal Diary',
    } : undefined,
    entries: entries.map(entry => ({
      id: entry.id,
      title: entry.title,
      content: entry.content,
      date: entry.date,
      lastModified: entry.lastModified,
      tags: options.includeTags ? entry.tags : undefined,
      mood: entry.mood,
      weather: entry.weather,
      location: entry.location,
    })),
  };

  return JSON.stringify(exportData, null, 2);
};

const exportToCSV = (entries: DiaryEntry[], options: ExportOptions): string => {
  const headers = [
    'Date',
    'Title',
    'Content',
    'Last Modified',
    ...(options.includeTags ? ['Tags'] : []),
    'Mood',
    'Weather',
    'Location',
  ];

  const rows = entries.map(entry => [
    dateUtils.format(new Date(entry.date), 'iso'),
    `"${(entry.title || '').replace(/"/g, '""')}"`,
    `"${entry.content.replace(/"/g, '""')}"`,
    entry.lastModified ? dateUtils.format(new Date(entry.lastModified), 'iso') : '',
    ...(options.includeTags ? [`"${(entry.tags || []).join(', ')}"`] : []),
    entry.mood || '',
    entry.weather || '',
    entry.location || '',
  ]);

  return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
};

const exportToMarkdown = (entries: DiaryEntry[], options: ExportOptions): string => {
  let markdown = '';

  if (options.includeMetadata) {
    markdown += `# Diary Export\n\n`;
    markdown += `- **Export Date:** ${dateUtils.format(new Date(), 'long')}\n`;
    markdown += `- **Total Entries:** ${entries.length}\n\n`;
    markdown += `---\n\n`;
  }

  entries.forEach((entry, index) => {
    markdown += `## ${entry.title || 'Untitled Entry'}\n\n`;
    markdown += `**Date:** ${dateUtils.format(new Date(entry.date), 'long')}\n\n`;
    
    if (options.includeTags && entry.tags && entry.tags.length > 0) {
      markdown += `**Tags:** ${entry.tags.map(tag => `#${tag}`).join(' ')}\n\n`;
    }
    
    if (entry.mood) {
      markdown += `**Mood:** ${entry.mood}\n\n`;
    }
    
    if (entry.weather) {
      markdown += `**Weather:** ${entry.weather}\n\n`;
    }
    
    if (entry.location) {
      markdown += `**Location:** ${entry.location}\n\n`;
    }

    markdown += `${entry.content}\n\n`;
    
    if (index < entries.length - 1) {
      markdown += `---\n\n`;
    }
  });

  return markdown;
};

// Import functions
const parseJSONImport = async (content: string): Promise<{ entries: DiaryEntry[], metadata?: any }> => {
  try {
    const data = JSON.parse(content);
    
    // Handle different JSON structures
    let entries: DiaryEntry[];
    let metadata: any;

    if (data.entries && Array.isArray(data.entries)) {
      // Structured export format
      entries = data.entries;
      metadata = data.metadata;
    } else if (Array.isArray(data)) {
      // Direct array format
      entries = data;
    } else {
      throw new Error('Invalid JSON structure');
    }

    // Validate and normalize entries
    const validatedEntries = entries.map((entry: any) => {
      const validationResult = ValidationService.validateEntry({
        id: entry.id || Date.now().toString() + Math.random(),
        title: entry.title || '',
        content: entry.content || '',
        date: entry.date || new Date().toISOString(),
        lastModified: entry.lastModified,
        tags: entry.tags,
        mood: entry.mood,
        weather: entry.weather,
        location: entry.location,
      });

      if (!validationResult.isValid) {
        throw new Error(`Invalid entry: ${validationResult.errors.join(', ')}`);
      }

      return validationResult.fixedEntry || entry;
    });

    return { entries: validatedEntries, metadata };
  } catch (error) {
    throw new Error(`Failed to parse JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const parseCSVImport = async (content: string): Promise<{ entries: DiaryEntry[] }> => {
  try {
    const lines = content.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      throw new Error('CSV must contain headers and at least one entry');
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const entries: DiaryEntry[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"'));
      const entry: Partial<DiaryEntry> = {};

      headers.forEach((header, index) => {
        const value = values[index] || '';
        
        switch (header.toLowerCase()) {
          case 'date':
            entry.date = value || new Date().toISOString();
            break;
          case 'title':
            entry.title = value;
            break;
          case 'content':
            entry.content = value || '';
            break;
          case 'last modified':
            entry.lastModified = value || undefined;
            break;
          case 'tags':
            entry.tags = value ? value.split(',').map(t => t.trim()) : undefined;
            break;
          case 'mood':
            entry.mood = value || undefined;
            break;
          case 'weather':
            entry.weather = value || undefined;
            break;
          case 'location':
            entry.location = value || undefined;
            break;
        }
      });

      const validationResult = ValidationService.validateEntry({
        id: Date.now().toString() + i + Math.random(),
        title: entry.title || '',
        content: entry.content || '',
        date: entry.date || new Date().toISOString(),
        lastModified: entry.lastModified,
        tags: entry.tags,
        mood: entry.mood,
        weather: entry.weather,
        location: entry.location,
      });

      if (validationResult.isValid) {
        entries.push(validationResult.fixedEntry || entry as DiaryEntry);
      }
    }

    if (entries.length === 0) {
      throw new Error('No valid entries found in CSV');
    }

    return { entries };
  } catch (error) {
    throw new Error(`Failed to parse CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

export const ExportImportManager: React.FC<ExportImportProps> = ({
  entries,
  onImport,
  onExport,
  disabled = false,
  maxFileSize = 10, // 10MB default
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // State
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'json',
    includeMetadata: true,
    includeTags: true,
  });
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importProgress, setImportProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Export handlers
  const handleExport = useCallback(async () => {
    if (entries.length === 0) {
      return;
    }

    setIsExporting(true);
    
    try {
      let content: string;
      let mimeType: string;
      let filename: string;

      const exportEntries = entries; // Could filter based on options.selectedEntries or dateRange
      
      switch (exportOptions.format) {
        case 'json':
          content = exportToJSON(exportEntries, exportOptions);
          mimeType = 'application/json';
          filename = `diary-export-${dateUtils.format(new Date(), 'yyyy-MM-dd')}.json`;
          break;
        case 'csv':
          content = exportToCSV(exportEntries, exportOptions);
          mimeType = 'text/csv';
          filename = `diary-export-${dateUtils.format(new Date(), 'yyyy-MM-dd')}.csv`;
          break;
        case 'markdown':
          content = exportToMarkdown(exportEntries, exportOptions);
          mimeType = 'text/markdown';
          filename = `diary-export-${dateUtils.format(new Date(), 'yyyy-MM-dd')}.md`;
          break;
        default:
          throw new Error('Unsupported export format');
      }

      // Create and download file
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Callback
      onExport?.(exportEntries, exportOptions.format);
      
      setExportDialogOpen(false);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  }, [entries, exportOptions, onExport]);

  // Import handlers
  const handleImportFile = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size
    if (file.size > maxFileSize * 1024 * 1024) {
      setImportResult({
        success: false,
        importedCount: 0,
        skippedCount: 0,
        errors: [`File too large. Maximum size is ${maxFileSize}MB`],
        warnings: [],
        duplicateHandling: 'skip',
      });
      return;
    }

    setIsImporting(true);
    setImportProgress(0);

    const reader = new FileReader();
    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        setImportProgress((e.loaded / e.total) * 100);
      }
    };

    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        let parsedData: { entries: DiaryEntry[], metadata?: any };

        // Determine format and parse
        if (file.name.endsWith('.json')) {
          parsedData = await parseJSONImport(content);
        } else if (file.name.endsWith('.csv')) {
          parsedData = await parseCSVImport(content);
        } else {
          // Try to auto-detect
          try {
            parsedData = await parseJSONImport(content);
          } catch {
            try {
              parsedData = await parseCSVImport(content);
            } catch {
              throw new Error('Unsupported file format. Please use JSON or CSV.');
            }
          }
        }

        // Import entries
        const result = await onImport(parsedData.entries, { merge: true });
        setImportResult(result);
        
      } catch (error) {
        setImportResult({
          success: false,
          importedCount: 0,
          skippedCount: 0,
          errors: [error instanceof Error ? error.message : 'Unknown import error'],
          warnings: [],
          duplicateHandling: 'skip',
        });
      } finally {
        setIsImporting(false);
        setImportProgress(100);
      }
    };

    reader.readAsText(file);
  }, [onImport, maxFileSize]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const getFormatIcon = (format: ExportFormat) => {
    switch (format) {
      case 'json': return <JsonIcon />;
      case 'csv': return <CsvIcon />;
      case 'markdown': return <MarkdownIcon />;
    }
  };

  const getFormatDescription = (format: ExportFormat) => {
    switch (format) {
      case 'json': return 'Complete structured data with all metadata';
      case 'csv': return 'Spreadsheet format, great for Excel or Google Sheets';
      case 'markdown': return 'Human-readable text format with formatting';
    }
  };

  return (
    <Box>
      {/* Main Controls */}
      <Card sx={componentPatterns.entryCard(theme)}>
        <CardContent>
          <Typography 
            variant="h6" 
            sx={{
              ...visualHierarchy.typography.cardTitle(theme),
              mb: designTokens.spacing.md / 8,
            }}
          >
            Data Management
          </Typography>
          
          <Typography 
            variant="body2" 
            sx={{
              ...visualHierarchy.typography.caption(theme),
              mb: designTokens.spacing.lg / 8,
            }}
          >
            Export your diary data for backup or import entries from other sources
          </Typography>

          <Box sx={{
            display: 'flex',
            gap: designTokens.spacing.md / 8,
            flexDirection: isMobile ? 'column' : 'row',
          }}>
            <Button
              variant="contained"
              startIcon={<ExportIcon />}
              onClick={() => setExportDialogOpen(true)}
              disabled={disabled || entries.length === 0}
              sx={{
                ...visualHierarchy.interactive.button.primary(theme),
                flex: 1,
                ...animationPresets.buttonPress(theme),
              }}
            >
              Export Data
            </Button>
            
            <Button
              variant="outlined"
              startIcon={<ImportIcon />}
              onClick={() => setImportDialogOpen(true)}
              disabled={disabled}
              sx={{
                ...visualHierarchy.interactive.button.secondary(theme),
                flex: 1,
                ...animationPresets.buttonPress(theme),
              }}
            >
              Import Data
            </Button>
          </Box>

          {entries.length > 0 && (
            <Box sx={{ mt: designTokens.spacing.md / 8 }}>
              <Typography variant="body2" color="text.secondary">
                {entries.length} {entries.length === 1 ? 'entry' : 'entries'} ready for export
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Export Dialog */}
      <Dialog
        open={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>
          <Box sx={visualHierarchy.layout.spaceBetween()}>
            Export Diary Data
            <IconButton onClick={() => setExportDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: designTokens.spacing.lg / 8 }}>
            {/* Format Selection */}
            <FormControl fullWidth>
              <InputLabel>Export Format</InputLabel>
              <Select
                value={exportOptions.format}
                onChange={(e) => setExportOptions(prev => ({ ...prev, format: e.target.value as ExportFormat }))}
                label="Export Format"
              >
                <MenuItem value="json">
                  <Box sx={visualHierarchy.layout.row('sm')(theme)}>
                    <JsonIcon />
                    <Box>
                      <Typography variant="body2">JSON</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Complete structured data
                      </Typography>
                    </Box>
                  </Box>
                </MenuItem>
                <MenuItem value="csv">
                  <Box sx={visualHierarchy.layout.row('sm')(theme)}>
                    <CsvIcon />
                    <Box>
                      <Typography variant="body2">CSV</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Spreadsheet format
                      </Typography>
                    </Box>
                  </Box>
                </MenuItem>
                <MenuItem value="markdown">
                  <Box sx={visualHierarchy.layout.row('sm')(theme)}>
                    <MarkdownIcon />
                    <Box>
                      <Typography variant="body2">Markdown</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Human-readable text
                      </Typography>
                    </Box>
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>

            {/* Export Options */}
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Export Options
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Chip
                  label="Include Metadata"
                  variant={exportOptions.includeMetadata ? 'filled' : 'outlined'}
                  onClick={() => setExportOptions(prev => ({ ...prev, includeMetadata: !prev.includeMetadata }))}
                  color={exportOptions.includeMetadata ? 'primary' : 'default'}
                  size="small"
                />
                <Chip
                  label="Include Tags"
                  variant={exportOptions.includeTags ? 'filled' : 'outlined'}
                  onClick={() => setExportOptions(prev => ({ ...prev, includeTags: !prev.includeTags }))}
                  color={exportOptions.includeTags ? 'primary' : 'default'}
                  size="small"
                />
              </Box>
            </Box>

            {/* Preview */}
            <Box sx={visualHierarchy.containers.well(theme)}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Export Preview
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {getFormatDescription(exportOptions.format)}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                <strong>{entries.length}</strong> {entries.length === 1 ? 'entry' : 'entries'} will be exported
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setExportDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleExport}
            disabled={isExporting || entries.length === 0}
            startIcon={isExporting ? <LinearProgress /> : <DownloadIcon />}
          >
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Dialog */}
      <Dialog
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>
          <Box sx={visualHierarchy.layout.spaceBetween()}>
            Import Diary Data
            <IconButton onClick={() => setImportDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".json,.csv,.md"
            style={{ display: 'none' }}
          />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: designTokens.spacing.lg / 8 }}>
            {!isImporting && !importResult && (
              <>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  Select a file to import diary entries from
                </Typography>
                
                <Button
                  variant="outlined"
                  onClick={handleImportClick}
                  startIcon={<UploadIcon />}
                  size="large"
                  sx={visualHierarchy.interactive.button.secondary(theme)}
                >
                  Choose File
                </Button>

                <Box sx={visualHierarchy.containers.well(theme)}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Supported Formats
                  </Typography>
                  <List dense>
                    <ListItem>
                      <ListItemIcon><JsonIcon fontSize="small" /></ListItemIcon>
                      <ListItemText 
                        primary="JSON (.json)"
                        secondary="Complete diary exports from this app"
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemIcon><CsvIcon fontSize="small" /></ListItemIcon>
                      <ListItemText 
                        primary="CSV (.csv)"
                        secondary="Spreadsheet data with headers"
                      />
                    </ListItem>
                  </List>
                </Box>
              </>
            )}

            {isImporting && (
              <Box>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  Importing your data...
                </Typography>
                <LinearProgress 
                  variant="determinate" 
                  value={importProgress}
                  sx={{ mb: 1 }}
                />
                <Typography variant="body2" color="text.secondary" align="center">
                  {Math.round(importProgress)}%
                </Typography>
              </Box>
            )}

            {importResult && (
              <Box>
                <Alert 
                  severity={importResult.success ? 'success' : 'error'}
                  sx={{ mb: 2 }}
                >
                  {importResult.success 
                    ? `Successfully imported ${importResult.importedCount} entries`
                    : 'Import failed'
                  }
                </Alert>

                {importResult.importedCount > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Chip
                      icon={<CheckIcon />}
                      label={`${importResult.importedCount} imported`}
                      color="success"
                      size="small"
                      sx={{ mr: 1, mb: 1 }}
                    />
                    {importResult.skippedCount > 0 && (
                      <Chip
                        icon={<WarningIcon />}
                        label={`${importResult.skippedCount} skipped`}
                        color="warning"
                        size="small"
                        sx={{ mr: 1, mb: 1 }}
                      />
                    )}
                  </Box>
                )}

                {importResult.errors.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="error" sx={{ mb: 1 }}>
                      Errors:
                    </Typography>
                    {importResult.errors.map((error, index) => (
                      <Alert key={index} severity="error" sx={{ mb: 1 }}>
                        {error}
                      </Alert>
                    ))}
                  </Box>
                )}

                {importResult.warnings.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" color="warning.main" sx={{ mb: 1 }}>
                      Warnings:
                    </Typography>
                    {importResult.warnings.map((warning, index) => (
                      <Alert key={index} severity="warning" sx={{ mb: 1 }}>
                        {warning}
                      </Alert>
                    ))}
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => {
            setImportDialogOpen(false);
            setImportResult(null);
            setImportProgress(0);
          }}>
            {importResult ? 'Close' : 'Cancel'}
          </Button>
          {importResult && importResult.success && (
            <Button
              variant="contained"
              onClick={() => {
                setImportDialogOpen(false);
                setImportResult(null);
                setImportProgress(0);
              }}
            >
              Done
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExportImportManager;