import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { DiaryEntry } from '../types/DiaryEntry';
import AnalyticsService from '../services/AnalyticsService';

export interface EntryEditorProps {
  /** The diary entry to edit, null for new entry */
  entry: DiaryEntry | null;

  /** Callback when entry is saved */
  onSave: (entry: DiaryEntry) => void;

  /** Callback when editing is cancelled */
  onCancel: () => void;

  /** Optional callback when entry is deleted */
  onDelete?: (entryId: string) => void;

  /** Whether save operation is in progress */
  isLoading?: boolean;

  /** Whether component is in editing mode */
  isEditing?: boolean;

  /** Whether to enable auto-save */
  autoSave?: boolean;

  /** Whether the editor is read-only */
  readOnly?: boolean;

  /** Whether to show entry metadata */
  showMetadata?: boolean;

  /** Optional CSS class name */
  className?: string;
}

interface EditorState {
  title: string;
  content: string;
  date: Date;
  tags: string[];
  isFullscreen: boolean;
  isFocusMode: boolean;
  showToolbar: boolean;
  showStats: boolean;
}

interface RichTextFormatting {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  link: string | null;
}

export const EntryEditor: React.FC<EntryEditorProps> = ({
  entry,
  onSave,
  onCancel,
  onDelete,
  isLoading = false,
  isEditing = false,
  autoSave = true,
  readOnly = false,
  showMetadata = true,
  className,
}) => {
  // Editor state
  const [editorState, setEditorState] = useState<EditorState>({
    title: entry?.title || '',
    content: entry?.content || '',
    date: entry?.date || new Date(),
    tags: entry?.tags || [],
    isFullscreen: false,
    isFocusMode: false,
    showToolbar: true,
    showStats: false,
  });

  // Editor refs
  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  // UI state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportAnchor, setExportAnchor] = useState<null | HTMLElement>(null);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');
  const [formatting, setFormatting] = useState<RichTextFormatting>({
    bold: false,
    italic: false,
    underline: false,
    link: null,
  });

  // Validation
  const { values, errors, validate, isValid } = useFormValidation({
    title: editorState.title,
    content: editorState.content,
    date: editorState.date,
  });

  // Auto-save functionality
  const { lastSaved, saveStatus, forceSave } = useAutoSave(
    {
      ...editorState,
      id: entry?.id || '',
    },
    autoSave && isEditing,
    2000
  );

  // Computed values
  const wordCount = useMemo(
    () => textUtils.countWords(editorState.content),
    [editorState.content]
  );
  const characterCount = useMemo(
    () => editorState.content.length,
    [editorState.content]
  );
  const readingTime = useMemo(() => Math.ceil(wordCount / 200), [wordCount]);

  const entryStats = useMemo(
    () => ({
      wordCount,
      characterCount,
      readingTime,
      createdAt: entry?.createdAt,
      updatedAt: entry?.updatedAt || new Date(),
    }),
    [wordCount, characterCount, readingTime, entry]
  );

  // Keyboard shortcuts
  useKeyboardShortcuts(
    {
      'Ctrl+S': handleSave,
      'Ctrl+B': () => handleFormatting('bold'),
      'Ctrl+I': () => handleFormatting('italic'),
      'Ctrl+U': () => handleFormatting('underline'),
      'Ctrl+K': handleInsertLink,
      'Ctrl+Z': handleUndo,
      'Ctrl+Y': handleRedo,
      Escape: handleCancel,
      F11: () =>
        setEditorState((prev) => ({
          ...prev,
          isFullscreen: !prev.isFullscreen,
        })),
    },
    isEditing
  );

  // Effect to update state when entry changes
  useEffect(() => {
    if (entry) {
      setEditorState((prev) => ({
        ...prev,
        title: entry.title,
        content: entry.content,
        date: entry.date,
        tags: entry.tags,
      }));
    }
  }, [entry]);

  // Handlers
  function handleSave() {
    if (!isValid || isLoading) return;

    const savedEntry: DiaryEntry = {
      id: entry?.id || `entry-${Date.now()}`,
      title: editorState.title,
      content: editorState.content,
      date: editorState.date,
      tags: editorState.tags,
      createdAt: entry?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    onSave(savedEntry);
    setSnackbarMessage('Entry saved successfully');
  }

  function handleCancel() {
    if (entry) {
      setEditorState((prev) => ({
        ...prev,
        title: entry.title,
        content: entry.content,
        date: entry.date,
        tags: entry.tags,
      }));
    }
    onCancel();
  }

  function handleDelete() {
    if (entry?.id && onDelete) {
      onDelete(entry.id);
      setShowDeleteDialog(false);
      setSnackbarMessage('Entry deleted');
    }
  }

  function handleFormatting(format: keyof Omit<RichTextFormatting, 'link'>) {
    if (!contentRef.current) return;

    const textarea = contentRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = editorState.content.substring(start, end);

    let formattedText = '';
    switch (format) {
      case 'bold':
        formattedText = `**${selectedText}**`;
        break;
      case 'italic':
        formattedText = `*${selectedText}*`;
        break;
      case 'underline':
        formattedText = `<u>${selectedText}</u>`;
        break;
    }

    const newContent =
      editorState.content.substring(0, start) +
      formattedText +
      editorState.content.substring(end);

    setEditorState((prev) => ({ ...prev, content: newContent }));

    // Update selection
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + formattedText.length);
    }, 0);
  }

  function handleInsertLink() {
    const url = prompt('Enter URL:');
    if (url && contentRef.current) {
      const textarea = contentRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText =
        editorState.content.substring(start, end) || 'link text';

      const linkText = `[${selectedText}](${url})`;
      const newContent =
        editorState.content.substring(0, start) +
        linkText +
        editorState.content.substring(end);

      setEditorState((prev) => ({ ...prev, content: newContent }));
    }
  }

  function handleUndo() {
    // Implement undo functionality
    document.execCommand('undo');
  }

  function handleRedo() {
    // Implement redo functionality
    document.execCommand('redo');
  }

  function handleAddTag() {
    if (newTag.trim() && !editorState.tags.includes(newTag.trim())) {
      setEditorState((prev) => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag('');
    }
  }

  function handleRemoveTag(tagToRemove: string) {
    setEditorState((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  }

  function handleExport(format: 'markdown' | 'pdf' | 'txt' | 'copy') {
    let exportContent = '';

    switch (format) {
      case 'markdown':
        exportContent = `# ${editorState.title}\n\n${editorState.content}\n\nTags: ${editorState.tags.join(', ')}`;
        break;
      case 'txt':
        exportContent = `${editorState.title}\n\n${editorState.content}\n\nTags: ${editorState.tags.join(', ')}`;
        break;
      case 'copy':
        navigator.clipboard.writeText(
          `${editorState.title}\n\n${editorState.content}`
        );
        setSnackbarMessage('Entry copied to clipboard');
        return;
    }

    if (format !== 'copy') {
      const blob = new Blob([exportContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${editorState.title || 'diary-entry'}.${format === 'markdown' ? 'md' : 'txt'}`;
      a.click();
      URL.revokeObjectURL(url);
      setSnackbarMessage(`Entry exported as ${format.toUpperCase()}`);
    }

    setShowExportMenu(false);
  }

  // Render methods
  const renderToolbar = () => (
    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
      <Tooltip title="Bold (Ctrl+B)">
        <IconButton
          onClick={() => handleFormatting('bold')}
          color={formatting.bold ? 'primary' : 'default'}
          size="small"
        >
          <BoldIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title="Italic (Ctrl+I)">
        <IconButton
          onClick={() => handleFormatting('italic')}
          color={formatting.italic ? 'primary' : 'default'}
          size="small"
        >
          <ItalicIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title="Underline (Ctrl+U)">
        <IconButton
          onClick={() => handleFormatting('underline')}
          color={formatting.underline ? 'primary' : 'default'}
          size="small"
        >
          <UnderlineIcon />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem />

      <Tooltip title="Insert Link (Ctrl+K)">
        <IconButton onClick={handleInsertLink} size="small">
          <LinkIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title="Insert Image">
        <IconButton size="small">
          <ImageIcon />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem />

      <Tooltip title="Undo (Ctrl+Z)">
        <IconButton onClick={handleUndo} size="small">
          <UndoIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title="Redo (Ctrl+Y)">
        <IconButton onClick={handleRedo} size="small">
          <RedoIcon />
        </IconButton>
      </Tooltip>

      <Box sx={{ flexGrow: 1 }} />

      <Tooltip title="Focus Mode">
        <IconButton
          onClick={() =>
            setEditorState((prev) => ({
              ...prev,
              isFocusMode: !prev.isFocusMode,
            }))
          }
          color={editorState.isFocusMode ? 'primary' : 'default'}
          size="small"
        >
          {editorState.isFocusMode ? <VisibilityOff /> : <ViewIcon />}
        </IconButton>
      </Tooltip>

      <Tooltip title="Fullscreen (F11)">
        <IconButton
          onClick={() =>
            setEditorState((prev) => ({
              ...prev,
              isFullscreen: !prev.isFullscreen,
            }))
          }
          size="small"
        >
          {editorState.isFullscreen ? (
            <FullscreenExitIcon />
          ) : (
            <FullscreenIcon />
          )}
        </IconButton>
      </Tooltip>
    </Box>
  );

  const renderMetadata = () => {
    if (!showMetadata) return null;

    return (
      <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
        <Typography variant="subtitle2" gutterBottom>
          Entry Statistics
        </Typography>
        <Stack direction="row" spacing={3} sx={{ fontSize: '0.875rem' }}>
          <Typography variant="body2">
            Words: <strong>{wordCount}</strong>
          </Typography>
          <Typography variant="body2">
            Characters: <strong>{characterCount}</strong>
          </Typography>
          <Typography variant="body2">
            Reading time: <strong>{readingTime} min</strong>
          </Typography>
        </Stack>

        {entry && (
          <Stack
            direction="row"
            spacing={3}
            sx={{ fontSize: '0.875rem', mt: 1 }}
          >
            <Typography variant="body2">
              Created:{' '}
              <strong>{dateUtils.formatDateTime(entry.createdAt)}</strong>
            </Typography>
            <Typography variant="body2">
              Modified:{' '}
              <strong>{dateUtils.formatDateTime(entry.updatedAt)}</strong>
            </Typography>
          </Stack>
        )}

        {autoSave && isEditing && (
          <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'saved'
                ? `Last saved: ${dateUtils.formatTime(lastSaved)}`
                : saveStatus === 'error'
                  ? 'Save failed - please save manually'
                  : ''}
          </Typography>
        )}
      </Box>
    );
  };

  const renderReadMode = () => (
    <Box>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
        }}
      >
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            {entry?.title || 'Untitled Entry'}
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            {dateUtils.formatDate(entry?.date || new Date())}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            startIcon={<EditIcon />}
            onClick={() => setEditorState((prev) => ({ ...prev }))}
            disabled={readOnly}
          >
            Edit
          </Button>

          <IconButton
            onClick={(e) => {
              setExportAnchor(e.currentTarget);
              setShowExportMenu(true);
            }}
          >
            <ShareIcon />
          </IconButton>

          {onDelete && (
            <IconButton onClick={() => setShowDeleteDialog(true)} color="error">
              <DeleteIcon />
            </IconButton>
          )}
        </Stack>
      </Box>

      {/* Tags */}
      {entry?.tags && entry.tags.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {entry.tags.map((tag) => (
              <Chip key={tag} label={tag} size="small" />
            ))}
          </Stack>
        </Box>
      )}

      {/* Content */}
      <Typography
        variant="body1"
        component="div"
        sx={{
          whiteSpace: 'pre-wrap',
          lineHeight: 1.7,
          fontSize: '1.1rem',
        }}
      >
        {entry?.content}
      </Typography>

      {renderMetadata()}
    </Box>
  );

  const renderEditMode = () => (
    <Box>
      {editorState.showToolbar && renderToolbar()}

      {/* Title */}
      <TextField
        fullWidth
        label="Entry Title"
        value={editorState.title}
        onChange={(e) =>
          setEditorState((prev) => ({ ...prev, title: e.target.value }))
        }
        error={!!errors.title}
        helperText={errors.title}
        sx={{ mb: 2 }}
        inputRef={titleRef}
        disabled={readOnly}
      />

      {/* Date */}
      <TextField
        type="date"
        label="Entry Date"
        value={editorState.date.toISOString().split('T')[0]}
        onChange={(e) =>
          setEditorState((prev) => ({
            ...prev,
            date: new Date(e.target.value),
          }))
        }
        sx={{ mb: 2, minWidth: 200 }}
        disabled={readOnly}
      />

      {/* Content */}
      <TextField
        fullWidth
        multiline
        minRows={editorState.isFocusMode ? 20 : 10}
        maxRows={editorState.isFocusMode ? 50 : 25}
        label="Entry Content"
        value={editorState.content}
        onChange={(e) =>
          setEditorState((prev) => ({ ...prev, content: e.target.value }))
        }
        error={!!errors.content}
        helperText={errors.content}
        sx={{ mb: 2 }}
        inputRef={contentRef}
        disabled={readOnly}
        placeholder="Start writing your diary entry..."
      />

      {/* Tags */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Tags
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
          {editorState.tags.map((tag) => (
            <Chip
              key={tag}
              label={tag}
              onDelete={() => handleRemoveTag(tag)}
              size="small"
              disabled={readOnly}
            />
          ))}
        </Box>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            size="small"
            label="Add tag"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            inputRef={tagInputRef}
            disabled={readOnly}
          />
          <Button onClick={handleAddTag} disabled={!newTag.trim() || readOnly}>
            Add
          </Button>
        </Box>
      </Box>

      {/* Action Buttons */}
      <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={!isValid || isLoading || readOnly}
        >
          {isLoading ? 'Saving...' : 'Save'}
        </Button>

        <Button
          variant="outlined"
          startIcon={<CancelIcon />}
          onClick={handleCancel}
        >
          Cancel
        </Button>

        {entry && onDelete && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setShowDeleteDialog(true)}
            disabled={readOnly}
          >
            Delete
          </Button>
        )}
      </Stack>

      {renderMetadata()}
    </Box>
  );

  return (
    <Box className={className}>
      <Paper
        elevation={0}
        sx={{
          p: 3,
          minHeight: editorState.isFullscreen ? '100vh' : 'auto',
          position: editorState.isFullscreen ? 'fixed' : 'relative',
          top: editorState.isFullscreen ? 0 : 'auto',
          left: editorState.isFullscreen ? 0 : 'auto',
          right: editorState.isFullscreen ? 0 : 'auto',
          bottom: editorState.isFullscreen ? 0 : 'auto',
          zIndex: editorState.isFullscreen ? 1300 : 'auto',
          bgcolor: editorState.isFocusMode
            ? 'background.paper'
            : 'background.default',
        }}
      >
        {isEditing ? renderEditMode() : renderReadMode()}
      </Paper>

      {/* Export Menu */}
      <Menu
        anchorEl={exportAnchor}
        open={showExportMenu}
        onClose={() => setShowExportMenu(false)}
      >
        <MenuItem onClick={() => handleExport('markdown')}>
          <ListItemIcon>
            <DownloadIcon />
          </ListItemIcon>
          <ListItemText>Export as Markdown</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleExport('txt')}>
          <ListItemIcon>
            <DownloadIcon />
          </ListItemIcon>
          <ListItemText>Export as Text</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleExport('copy')}>
          <ListItemIcon>
            <CopyIcon />
          </ListItemIcon>
          <ListItemText>Copy to Clipboard</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => window.print()}>
          <ListItemIcon>
            <PrintIcon />
          </ListItemIcon>
          <ListItemText>Print</ListItemText>
        </MenuItem>
      </Menu>

      {/* Delete Confirmation Dialog */}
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
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={!!snackbarMessage}
        autoHideDuration={3000}
        onClose={() => setSnackbarMessage(null)}
        message={snackbarMessage}
      />
    </Box>
  );
};
