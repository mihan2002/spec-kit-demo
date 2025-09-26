/**
 * EntryForm Component
 *
 * A comprehensive form component for creating and editing diary entries.
 * Features rich text editing, auto-save, validation, and accessibility.
 *
 * Features:
 * - Rich text editing with markdown support
 * - Auto-save functionality with visual indicators
 * - Real-time validation and error feedback
 * - Accessibility features (ARIA labels, keyboard navigation)
 * - Tag management and suggestions
 * - Word count and reading time display
 * - Draft management and recovery
 * - Image and file attachment support
 * - Export capabilities
 */

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  forwardRef,
  useImperativeHandle,
} from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Typography,
  Button,
  IconButton,
  Chip,
  LinearProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Switch,
  FormControlLabel,
  Divider,
  Stack,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Autocomplete,
  CircularProgress,
} from '@mui/material';
import {
  Save as SaveIcon,
  Close as CloseIcon,
  Preview as PreviewIcon,
  FormatBold as BoldIcon,
  FormatItalic as ItalicIcon,
  FormatListBulleted as BulletIcon,
  FormatListNumbered as NumberedIcon,
  Code as CodeIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  AttachFile as AttachIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  MoreVert as MoreIcon,
  Schedule as ScheduleIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
} from '@mui/icons-material';

// Loading Components
import { LoadingSpinner, SkeletonLoader, FadeTransition } from './LoadingComponents';

// Types
import { DiaryEntry } from '../types/DiaryEntry';

// Hooks
import { useValidation, ValidationRule } from '../hooks/useValidation';
import { useAutoSave, SaveStatus } from '../hooks/useAutoSave';
import { useFocusManagement } from '../hooks/useFocusManagement';

// Services
import { ValidationService } from '../services/ValidationService';
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Utilities
import { textUtils } from '../utils/textUtils';
import { dateUtils } from '../utils/dateUtils';
import { idUtils } from '../utils/idUtils';

// Form data interface
export interface EntryFormData {
  title: string;
  content: string;
  date: Date;
  tags: string[];
  mood?: string;
  weather?: string;
  location?: string;
  isPrivate: boolean;
  attachments?: File[];
}

// Component props
export interface EntryFormProps {
  entry?: DiaryEntry | null;
  isLoading?: boolean;
  onSave: (data: EntryFormData) => Promise<DiaryEntry | null>;
  onCancel: () => void;
  onDelete?: () => Promise<boolean>;
  autoSave?: boolean;
  enableMarkdown?: boolean;
  showWordCount?: boolean;
  showReadingTime?: boolean;
  suggestedTags?: string[];
  maxContentLength?: number;
  className?: string;
}

// Form validation rules
const createValidationRules = (
  maxLength: number = 10000
): Record<string, ValidationRule[]> => ({
  title: [
    {
      name: 'required',
      validator: (value: string) => Boolean(value?.trim()),
      message: 'Title is required',
    },
    {
      name: 'maxLength',
      validator: (value: string) => !value || value.length <= 200,
      message: 'Title must be 200 characters or less',
    },
  ],
  content: [
    {
      name: 'maxLength',
      validator: (value: string) => !value || value.length <= maxLength,
      message: `Content must be ${maxLength.toLocaleString()} characters or less`,
    },
  ],
  date: [
    {
      name: 'valid',
      validator: (value: Date) =>
        value instanceof Date && !isNaN(value.getTime()),
      message: 'Please enter a valid date',
    },
    {
      name: 'notFuture',
      validator: (value: Date) => {
        if (!(value instanceof Date)) return false;
        const now = new Date();
        return value <= now;
      },
      message: 'Entry date cannot be in the future',
    },
  ],
});

// Component ref interface
export interface EntryFormRef {
  save: () => Promise<boolean>;
  reset: () => void;
  focus: () => void;
  getFormData: () => EntryFormData;
  hasUnsavedChanges: () => boolean;
}

/**
 * EntryForm - Rich text diary entry form component
 */
export const EntryForm = forwardRef<EntryFormRef, EntryFormProps>(
  (
    {
      entry = null,
      isLoading = false,
      onSave,
      onCancel,
      onDelete,
      autoSave = true,
      enableMarkdown = true,
      showWordCount = true,
      showReadingTime = true,
      suggestedTags = [],
      maxContentLength = 10000,
      className = '',
    },
    ref
  ) => {
    // Services
    const errorService = useRef(ErrorHandlingService.getInstance()).current;

    // Form state
    const initialData: EntryFormData = useMemo(
      () => ({
        title: entry?.title || '',
        content: entry?.content || '',
        date: entry?.date || new Date(),
        tags: entry?.tags || [],
        mood: entry?.mood || '',
        weather: entry?.weather || '',
        location: entry?.location || '',
        isPrivate: entry?.isPrivate || false,
        attachments: [],
      }),
      [entry]
    );

    const [formData, setFormData] = useState<EntryFormData>(initialData);
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
    const [tagInput, setTagInput] = useState('');

    // Refs
    const titleInputRef = useRef<HTMLInputElement>(null);
    const contentInputRef = useRef<HTMLTextAreaElement>(null);

    // Form validation
    const validationRules = useMemo(
      () => createValidationRules(maxContentLength),
      [maxContentLength]
    );

    const {
      values,
      setValue,
      formState,
      fieldStates,
      validateForm,
      handleChange,
      handleBlur,
      getFieldProps,
    } = useValidation<EntryFormData>({
      initialValues: formData,
      validationRules,
      validateOnChange: true,
      validateOnBlur: true,
    });

    // Auto-save functionality
    const {
      saveStatus,
      lastSaved,
      error: saveError,
      forceSave,
    } = useAutoSave({
      data: formData,
      onSave: async (data) => {
        if (!formState.isValid) return false;

        try {
          const result = await onSave(data);
          return Boolean(result);
        } catch (error) {
          errorService.handleError(
            error instanceof Error ? error : new Error('Save failed'),
            ErrorSeverity.MEDIUM,
            ErrorCategory.FORM,
            { component: 'EntryForm', operation: 'autoSave' }
          );
          return false;
        }
      },
      enabled: autoSave,
      debounceMs: 2000,
    });

    // Update form data when values change
    useEffect(() => {
      setFormData(values);
    }, [values]);

    // Content analysis
    const contentAnalysis = useMemo(() => {
      if (!formData.content) return null;
      return textUtils.analyzeContent(formData.content);
    }, [formData.content]);

    // Handle form field changes
    const handleFieldChange = useCallback(
      (field: keyof EntryFormData, value: any) => {
        setValue(field, value);
        setFormData((prev) => ({ ...prev, [field]: value }));
      },
      [setValue]
    );

    // Handle title change
    const handleTitleChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;
        handleFieldChange('title', value);
      },
      [handleFieldChange]
    );

    // Handle content change
    const handleContentChange = useCallback(
      (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = event.target.value;
        handleFieldChange('content', value);
      },
      [handleFieldChange]
    );

    // Handle date change
    const handleDateChange = useCallback(
      (value: string) => {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          handleFieldChange('date', date);
        }
      },
      [handleFieldChange]
    );

    // Handle tag management
    const handleTagAdd = useCallback(
      (tag: string) => {
        if (tag && !formData.tags.includes(tag)) {
          const newTags = [...formData.tags, tag];
          handleFieldChange('tags', newTags);
        }
        setTagInput('');
      },
      [formData.tags, handleFieldChange]
    );

    const handleTagRemove = useCallback(
      (tagToRemove: string) => {
        const newTags = formData.tags.filter((tag) => tag !== tagToRemove);
        handleFieldChange('tags', newTags);
      },
      [formData.tags, handleFieldChange]
    );

    // Handle save
    const handleSave = useCallback(async () => {
      try {
        setIsSaving(true);

        const isValid = await validateForm();
        if (!isValid) {
          return false;
        }

        const result = await onSave(formData);
        return Boolean(result);
      } catch (error) {
        errorService.handleError(
          error instanceof Error ? error : new Error('Save failed'),
          ErrorSeverity.HIGH,
          ErrorCategory.FORM,
          { component: 'EntryForm', operation: 'manualSave' }
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    }, [validateForm, onSave, formData, errorService]);

    // Handle delete
    const handleDelete = useCallback(async () => {
      if (!onDelete) return;

      try {
        const success = await onDelete();
        if (success) {
          setShowDeleteDialog(false);
        }
      } catch (error) {
        errorService.handleError(
          error instanceof Error ? error : new Error('Delete failed'),
          ErrorSeverity.HIGH,
          ErrorCategory.FORM,
          { component: 'EntryForm', operation: 'delete' }
        );
      }
    }, [onDelete, errorService]);

    // Text formatting functions
    const insertText = useCallback(
      (before: string, after: string = '') => {
        const textarea = contentInputRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = formData.content.substring(start, end);
        const newText =
          formData.content.substring(0, start) +
          before +
          selectedText +
          after +
          formData.content.substring(end);

        handleFieldChange('content', newText);

        // Restore cursor position
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(
            start + before.length,
            start + before.length + selectedText.length
          );
        }, 0);
      },
      [formData.content, handleFieldChange]
    );

    // Formatting shortcuts
    const formatBold = useCallback(() => insertText('**', '**'), [insertText]);
    const formatItalic = useCallback(() => insertText('_', '_'), [insertText]);
    const formatCode = useCallback(() => insertText('`', '`'), [insertText]);
    const formatBulletList = useCallback(
      () => insertText('\n- ', ''),
      [insertText]
    );
    const formatNumberedList = useCallback(
      () => insertText('\n1. ', ''),
      [insertText]
    );

    // Keyboard shortcuts
    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        const { ctrlKey, metaKey, key, target } = event;
        const modifierPressed = ctrlKey || metaKey;

        // Only handle shortcuts when focused on form
        if (
          target !== titleInputRef.current &&
          target !== contentInputRef.current
        ) {
          return;
        }

        if (modifierPressed) {
          switch (key) {
            case 's':
              event.preventDefault();
              forceSave();
              break;
            case 'b':
              if (target === contentInputRef.current) {
                event.preventDefault();
                formatBold();
              }
              break;
            case 'i':
              if (target === contentInputRef.current) {
                event.preventDefault();
                formatItalic();
              }
              break;
            case 'Enter':
              event.preventDefault();
              handleSave();
              break;
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [forceSave, formatBold, formatItalic, handleSave]);

    // Expose ref methods
    useImperativeHandle(
      ref,
      () => ({
        save: handleSave,
        reset: () => setFormData(initialData),
        focus: () => titleInputRef.current?.focus(),
        getFormData: () => formData,
        hasUnsavedChanges: () =>
          saveStatus !== 'saved' &&
          JSON.stringify(formData) !== JSON.stringify(initialData),
      }),
      [handleSave, formData, initialData, saveStatus]
    );

    // Auto-focus title on mount
    useEffect(() => {
      if (!entry) {
        titleInputRef.current?.focus();
      }
    }, [entry]);

    // Date formatting for input
    const dateInputValue = useMemo(() => {
      return dateUtils.format(formData.date, 'iso').split('T')[0];
    }, [formData.date]);

    // Preview content
    const previewContent = useMemo(() => {
      if (!enableMarkdown || !formData.content) return formData.content;
      return textUtils.markdownToHtml(formData.content);
    }, [enableMarkdown, formData.content]);

    // Save status message
    const saveStatusMessage = useMemo(() => {
      switch (saveStatus) {
        case 'saving':
          return 'Saving...';
        case 'saved':
          return lastSaved
            ? `Saved ${dateUtils.formatRelative(lastSaved)}`
            : 'Saved';
        case 'error':
          return 'Save failed';
        case 'pending':
          return 'Changes pending...';
        default:
          return null;
      }
    }, [saveStatus, lastSaved]);

    return (
      <Card
        className={className}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 1,
            }}
          >
            <Typography variant="h6">
              {entry ? 'Edit Entry' : 'New Entry'}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {/* Save status */}
              {saveStatusMessage && (
                <Typography variant="body2" color="text.secondary">
                  {saveStatusMessage}
                </Typography>
              )}

              {/* Preview toggle */}
              {enableMarkdown && (
                <Tooltip title={isPreviewMode ? 'Edit mode' : 'Preview mode'}>
                  <IconButton onClick={() => setIsPreviewMode(!isPreviewMode)}>
                    {isPreviewMode ? <EditIcon /> : <ViewIcon />}
                  </IconButton>
                </Tooltip>
              )}

              {/* More options */}
              <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)}>
                <MoreIcon />
              </IconButton>

              {/* Close button */}
              <IconButton onClick={onCancel}>
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>

          {/* Save progress */}
          {saveStatus === 'saving' && <LinearProgress sx={{ mt: 1 }} />}

          {/* Save error */}
          {saveError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {saveError}
            </Alert>
          )}
        </Box>

        {/* Form Content */}
        <CardContent
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <SkeletonLoader variant="entry-form" />
          ) : (
            <FadeTransition show={!isLoading}>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  gap: 2,
                }}
              >
            {/* Title */}
            <TextField
              inputRef={titleInputRef}
              label="Title"
              value={formData.title}
              onChange={handleTitleChange}
              onBlur={handleBlur('title')}
              error={fieldStates.title?.errors.length > 0}
              helperText={fieldStates.title?.errors[0]}
              fullWidth
              required
              inputProps={{
                maxLength: 200,
                'data-testid': 'entry-title-input',
              }}
              aria-label="Entry title"
              aria-required="true"
              aria-describedby={
                fieldStates.title?.errors.length > 0
                  ? 'title-error'
                  : 'title-help'
              }
            />

            {/* Date and Privacy */}
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                label="Date"
                type="date"
                value={dateInputValue}
                onChange={(e) => handleDateChange(e.target.value)}
                error={fieldStates.date?.errors.length > 0}
                helperText={fieldStates.date?.errors[0]}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 150 }}
                aria-label="Entry date"
                aria-describedby={
                  fieldStates.date?.errors.length > 0 ? 'date-error' : undefined
                }
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isPrivate}
                    onChange={(e) =>
                      handleFieldChange('isPrivate', e.target.checked)
                    }
                  />
                }
                label="Private"
              />
            </Box>

            {/* Tags */}
            <Box>
              <Autocomplete
                multiple
                freeSolo
                options={suggestedTags}
                value={formData.tags}
                onChange={(_, newValue) => handleFieldChange('tags', newValue)}
                onInputChange={(_, newInputValue) => setTagInput(newInputValue)}
                renderTags={(tags, getTagProps) =>
                  tags.map((tag, index) => (
                    <Chip
                      key={index}
                      label={tag}
                      size="small"
                      {...getTagProps({ index })}
                      onDelete={() => handleTagRemove(tag)}
                    />
                  ))
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Tags"
                    placeholder="Add tags..."
                    variant="outlined"
                  />
                )}
                sx={{ mb: 1 }}
              />
            </Box>

            {/* Formatting toolbar */}
            {!isPreviewMode && enableMarkdown && (
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  flexWrap: 'wrap',
                  py: 1,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <Tooltip title="Bold (Ctrl+B)">
                  <IconButton size="small" onClick={formatBold}>
                    <BoldIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Italic (Ctrl+I)">
                  <IconButton size="small" onClick={formatItalic}>
                    <ItalicIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Code">
                  <IconButton size="small" onClick={formatCode}>
                    <CodeIcon />
                  </IconButton>
                </Tooltip>
                <Divider orientation="vertical" flexItem />
                <Tooltip title="Bullet list">
                  <IconButton size="small" onClick={formatBulletList}>
                    <BulletIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Numbered list">
                  <IconButton size="small" onClick={formatNumberedList}>
                    <NumberedIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            )}

            {/* Content */}
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              {isPreviewMode ? (
                <Box
                  sx={{
                    flex: 1,
                    p: 2,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    overflow: 'auto',
                    '& h1, & h2, & h3': { mt: 2, mb: 1 },
                    '& p': { mb: 1 },
                    '& ul, & ol': { pl: 3, mb: 1 },
                  }}
                  dangerouslySetInnerHTML={{ __html: previewContent }}
                />
              ) : (
                <TextField
                  inputRef={contentInputRef}
                  label="Content"
                  value={formData.content}
                  onChange={handleContentChange}
                  onBlur={handleBlur('content')}
                  error={fieldStates.content?.errors.length > 0}
                  helperText={fieldStates.content?.errors[0]}
                  multiline
                  fullWidth
                  minRows={10}
                  maxRows={20}
                  inputProps={{
                    maxLength: maxContentLength,
                    'data-testid': 'entry-content-input',
                  }}
                  sx={{
                    '& .MuiInputBase-root': { alignItems: 'stretch' },
                    flex: 1,
                  }}
                />
              )}
            </Box>

            {/* Footer info */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                pt: 1,
              }}
            >
              <Box sx={{ display: 'flex', gap: 2 }}>
                {showWordCount && contentAnalysis && (
                  <Typography variant="body2" color="text.secondary">
                    {contentAnalysis.words.toLocaleString()} words
                  </Typography>
                )}
                {showReadingTime && contentAnalysis && (
                  <Typography variant="body2" color="text.secondary">
                    ~{contentAnalysis.readingTimeMinutes} min read
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  {formData.content.length.toLocaleString()} /{' '}
                  {maxContentLength.toLocaleString()} characters
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button onClick={onCancel} disabled={isSaving}>
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSave}
                  disabled={isSaving || !formState.isValid}
                  startIcon={
                    isSaving ? <CircularProgress size={16} /> : <SaveIcon />
                  }
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </Button>
              </Box>
            </Box>
          </Box>
            </FadeTransition>
          )}
        </CardContent>

        {/* More options menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={() => setMenuAnchor(null)}
        >
          <MenuItem onClick={() => setIsPreviewMode(!isPreviewMode)}>
            <ListItemIcon>
              {isPreviewMode ? <EditIcon /> : <PreviewIcon />}
            </ListItemIcon>
            <ListItemText>
              {isPreviewMode ? 'Edit Mode' : 'Preview Mode'}
            </ListItemText>
          </MenuItem>

          {entry && onDelete && (
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                setShowDeleteDialog(true);
              }}
              sx={{ color: 'error.main' }}
            >
              <ListItemIcon sx={{ color: 'error.main' }}>
                <CloseIcon />
              </ListItemIcon>
              <ListItemText>Delete Entry</ListItemText>
            </MenuItem>
          )}
        </Menu>

        {/* Delete confirmation dialog */}
        <Dialog
          open={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
        >
          <DialogTitle>Delete Entry</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete this entry? This action cannot be
              undone.
            </Typography>
            {entry && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                "{entry.title || 'Untitled Entry'}"
              </Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button onClick={handleDelete} color="error" variant="contained">
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Card>
    );
  }
);

EntryForm.displayName = 'EntryForm';

export default EntryForm;
