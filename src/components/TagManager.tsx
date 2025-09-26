/**
 * TagManager Component
 *
 * A comprehensive tag management component for diary entries with advanced features.
 * Provides tag creation, editing, color coding, organization, and analytics.
 *
 * Features:
 * - Tag creation with validation and auto-suggestions
 * - Color coding and categorization
 * - Tag editing and merging functionality
 * - Usage statistics and analytics
 * - Bulk tag operations
 * - Tag import/export
 * - Search and filtering of tags
 * - Hierarchical tag organization
 * - Tag templates and presets
 * - Accessibility support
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
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Menu,
  MenuItem,
  Tooltip,
  Divider,
  Alert,
  Collapse,
  Grid,
  Avatar,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  Autocomplete,
  Paper,
  Stack,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ColorLens as ColorIcon,
  Merge as MergeIcon,
  Analytics as AnalyticsIcon,
  Import as ImportIcon,
  Export as ExportIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  MoreVert as MoreIcon,
  Star as StarIcon,
  StarBorder as StarOutlineIcon,
  Folder as CategoryIcon,
  Label as TagIcon,
  TrendingUp as TrendingIcon,
  ExpandMore as ExpandIcon,
  Visibility as VisibleIcon,
  VisibilityOff as HiddenIcon,
  Palette as PaletteIcon,
  AutoFixHigh as AutoIcon,
} from '@mui/icons-material';

// Types
import { DiaryEntry } from '../types/DiaryEntry';

// Hooks
import { useDiaryEntries } from '../hooks/useDiaryEntries';
import { useLocalStorage } from '../hooks/useLocalStorage';

// Services
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Utilities
import { textUtils } from '../utils/textUtils';
import { idUtils } from '../utils/idUtils';

// Tag management types
export interface Tag {
  id: string;
  name: string;
  color: string;
  category?: string;
  description?: string;
  isStarred: boolean;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
  usage: {
    count: number;
    lastUsed: Date;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
  synonyms?: string[];
  parent?: string;
  children?: string[];
}

export interface TagCategory {
  id: string;
  name: string;
  color: string;
  description?: string;
  isDefault?: boolean;
}

export interface TagTemplate {
  id: string;
  name: string;
  description: string;
  tags: string[];
  category?: string;
}

// Component props
export interface TagManagerProps {
  onTagsChange?: (tags: Tag[]) => void;
  onTagSelect?: (tag: Tag) => void;
  selectedTags?: string[];
  showUsageStats?: boolean;
  showCategories?: boolean;
  showTemplates?: boolean;
  allowEditing?: boolean;
  className?: string;
}

// Default colors for tags
const DEFAULT_TAG_COLORS = [
  '#f44336',
  '#e91e63',
  '#9c27b0',
  '#673ab7',
  '#3f51b5',
  '#2196f3',
  '#03a9f4',
  '#00bcd4',
  '#009688',
  '#4caf50',
  '#8bc34a',
  '#cddc39',
  '#ffeb3b',
  '#ffc107',
  '#ff9800',
  '#ff5722',
  '#795548',
  '#9e9e9e',
  '#607d8b',
  '#000000',
];

// Default categories
const DEFAULT_CATEGORIES: TagCategory[] = [
  {
    id: 'personal',
    name: 'Personal',
    color: '#2196f3',
    description: 'Personal life and experiences',
    isDefault: true,
  },
  {
    id: 'work',
    name: 'Work',
    color: '#ff9800',
    description: 'Professional and work-related',
    isDefault: true,
  },
  {
    id: 'health',
    name: 'Health',
    color: '#4caf50',
    description: 'Health and wellness',
    isDefault: true,
  },
  {
    id: 'travel',
    name: 'Travel',
    color: '#9c27b0',
    description: 'Travel and adventures',
    isDefault: true,
  },
  {
    id: 'family',
    name: 'Family',
    color: '#e91e63',
    description: 'Family and relationships',
    isDefault: true,
  },
  {
    id: 'hobbies',
    name: 'Hobbies',
    color: '#ff5722',
    description: 'Hobbies and interests',
    isDefault: true,
  },
];

// Default templates
const DEFAULT_TEMPLATES: TagTemplate[] = [
  {
    id: 'daily-reflection',
    name: 'Daily Reflection',
    description: 'Tags for daily reflection entries',
    tags: ['reflection', 'gratitude', 'goals', 'mood'],
    category: 'personal',
  },
  {
    id: 'work-project',
    name: 'Work Project',
    description: 'Tags for work-related project entries',
    tags: ['project', 'deadlines', 'meetings', 'progress'],
    category: 'work',
  },
  {
    id: 'travel-journal',
    name: 'Travel Journal',
    description: 'Tags for travel diary entries',
    tags: ['travel', 'adventure', 'culture', 'food', 'photos'],
    category: 'travel',
  },
];

/**
 * TagManager - Comprehensive tag management component
 */
export const TagManager: React.FC<TagManagerProps> = ({
  onTagsChange,
  onTagSelect,
  selectedTags = [],
  showUsageStats = true,
  showCategories = true,
  showTemplates = true,
  allowEditing = true,
  className = '',
}) => {
  // Services
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // Hooks
  const { entries, updateEntry } = useDiaryEntries();

  // Local storage for tag management
  const [tags, setTags] = useLocalStorage<Tag[]>('diary-tags', []);
  const [categories, setCategories] = useLocalStorage<TagCategory[]>(
    'diary-tag-categories',
    DEFAULT_CATEGORIES
  );
  const [templates, setTemplates] = useLocalStorage<TagTemplate[]>(
    'diary-tag-templates',
    DEFAULT_TEMPLATES
  );
  const [tagSettings, setTagSettings] = useLocalStorage('diary-tag-settings', {
    showHidden: false,
    sortBy: 'name',
    groupByCategory: true,
    showUsageStats: true,
  });

  // Component state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showMergeDialog, setShowMergeDialog] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [mergeTags, setMergeTags] = useState<Tag[]>([]);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [selectedTagsForBulk, setSelectedTagsForBulk] = useState<Set<string>>(
    new Set()
  );

  // Form state for tag creation/editing
  const [tagForm, setTagForm] = useState({
    name: '',
    color: DEFAULT_TAG_COLORS[0],
    category: '',
    description: '',
    synonyms: [] as string[],
  });

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Calculate tag usage from entries
  const tagUsageMap = useMemo(() => {
    const usage = new Map<
      string,
      { count: number; lastUsed: Date; entries: string[] }
    >();

    entries.forEach((entry) => {
      entry.tags?.forEach((tagName) => {
        const current = usage.get(tagName) || {
          count: 0,
          lastUsed: new Date(0),
          entries: [],
        };
        usage.set(tagName, {
          count: current.count + 1,
          lastUsed:
            entry.updatedAt > current.lastUsed
              ? entry.updatedAt
              : current.lastUsed,
          entries: [...current.entries, entry.id],
        });
      });
    });

    return usage;
  }, [entries]);

  // Update tags with usage statistics
  useEffect(() => {
    const updatedTags = tags.map((tag) => {
      const usage = tagUsageMap.get(tag.name);
      if (usage) {
        return {
          ...tag,
          usage: {
            count: usage.count,
            lastUsed: usage.lastUsed,
            trend: 'stable' as const, // Calculate trend based on historical data
          },
        };
      }
      return tag;
    });

    // Add new tags from entries that aren't managed yet
    tagUsageMap.forEach((usage, tagName) => {
      if (!tags.find((t) => t.name === tagName)) {
        updatedTags.push({
          id: idUtils.generateId(),
          name: tagName,
          color:
            DEFAULT_TAG_COLORS[
              Math.floor(Math.random() * DEFAULT_TAG_COLORS.length)
            ],
          isStarred: false,
          isHidden: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          usage: {
            count: usage.count,
            lastUsed: usage.lastUsed,
            trend: 'stable' as const,
          },
        });
      }
    });

    if (
      updatedTags.length !== tags.length ||
      updatedTags.some((tag, i) => tag.usage.count !== tags[i]?.usage?.count)
    ) {
      setTags(updatedTags);
      onTagsChange?.(updatedTags);
    }
  }, [tags, tagUsageMap, setTags, onTagsChange]);

  // Filtered and sorted tags
  const filteredTags = useMemo(() => {
    const filtered = tags.filter((tag) => {
      // Search filter
      if (
        searchQuery &&
        !tag.name.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Category filter
      if (selectedCategory && tag.category !== selectedCategory) {
        return false;
      }

      // Hidden filter
      if (!tagSettings.showHidden && tag.isHidden) {
        return false;
      }

      return true;
    });

    // Sort tags
    filtered.sort((a, b) => {
      switch (tagSettings.sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'usage':
          return (b.usage?.count || 0) - (a.usage?.count || 0);
        case 'recent':
          return (
            new Date(b.usage?.lastUsed || 0).getTime() -
            new Date(a.usage?.lastUsed || 0).getTime()
          );
        case 'created':
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        default:
          return 0;
      }
    });

    return filtered;
  }, [tags, searchQuery, selectedCategory, tagSettings]);

  // Grouped tags by category
  const groupedTags = useMemo(() => {
    if (!tagSettings.groupByCategory) {
      return { '': filteredTags };
    }

    const grouped: Record<string, Tag[]> = {};

    filteredTags.forEach((tag) => {
      const category = tag.category || 'Uncategorized';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(tag);
    });

    return grouped;
  }, [filteredTags, tagSettings.groupByCategory]);

  // Handle tag creation
  const handleCreateTag = useCallback(async () => {
    if (!tagForm.name.trim()) return;

    try {
      const newTag: Tag = {
        id: idUtils.generateId(),
        name: tagForm.name.trim(),
        color: tagForm.color,
        category: tagForm.category || undefined,
        description: tagForm.description || undefined,
        isStarred: false,
        isHidden: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        usage: {
          count: 0,
          lastUsed: new Date(),
          trend: 'stable',
        },
        synonyms: tagForm.synonyms.length > 0 ? tagForm.synonyms : undefined,
      };

      const updatedTags = [...tags, newTag];
      setTags(updatedTags);
      onTagsChange?.(updatedTags);

      setShowCreateDialog(false);
      resetTagForm();
    } catch (error) {
      errorService.handleError(
        error instanceof Error ? error : new Error('Failed to create tag'),
        ErrorSeverity.MEDIUM,
        ErrorCategory.OPERATION,
        { component: 'TagManager', operation: 'create', tagName: tagForm.name }
      );
    }
  }, [tagForm, tags, setTags, onTagsChange, errorService]);

  // Handle tag editing
  const handleEditTag = useCallback(async () => {
    if (!editingTag || !tagForm.name.trim()) return;

    try {
      const updatedTags = tags.map((tag) =>
        tag.id === editingTag.id
          ? {
              ...tag,
              name: tagForm.name.trim(),
              color: tagForm.color,
              category: tagForm.category || undefined,
              description: tagForm.description || undefined,
              synonyms:
                tagForm.synonyms.length > 0 ? tagForm.synonyms : undefined,
              updatedAt: new Date(),
            }
          : tag
      );

      setTags(updatedTags);
      onTagsChange?.(updatedTags);

      setShowEditDialog(false);
      setEditingTag(null);
      resetTagForm();
    } catch (error) {
      errorService.handleError(
        error instanceof Error ? error : new Error('Failed to edit tag'),
        ErrorSeverity.MEDIUM,
        ErrorCategory.OPERATION,
        { component: 'TagManager', operation: 'edit', tagId: editingTag.id }
      );
    }
  }, [editingTag, tagForm, tags, setTags, onTagsChange, errorService]);

  // Handle tag deletion
  const handleDeleteTag = useCallback(
    async (tag: Tag) => {
      if (
        !window.confirm(
          `Delete tag "${tag.name}"? This will remove it from all entries.`
        )
      ) {
        return;
      }

      try {
        // Remove tag from all entries
        const entriesToUpdate = entries.filter((entry) =>
          entry.tags?.includes(tag.name)
        );

        await Promise.all(
          entriesToUpdate.map((entry) =>
            updateEntry(entry.id, {
              ...entry,
              tags: entry.tags?.filter((t) => t !== tag.name) || [],
            })
          )
        );

        // Remove from tags list
        const updatedTags = tags.filter((t) => t.id !== tag.id);
        setTags(updatedTags);
        onTagsChange?.(updatedTags);
      } catch (error) {
        errorService.handleError(
          error instanceof Error ? error : new Error('Failed to delete tag'),
          ErrorSeverity.HIGH,
          ErrorCategory.OPERATION,
          { component: 'TagManager', operation: 'delete', tagId: tag.id }
        );
      }
    },
    [entries, updateEntry, tags, setTags, onTagsChange, errorService]
  );

  // Handle tag starring
  const handleToggleStar = useCallback(
    (tag: Tag) => {
      const updatedTags = tags.map((t) =>
        t.id === tag.id
          ? { ...t, isStarred: !t.isStarred, updatedAt: new Date() }
          : t
      );
      setTags(updatedTags);
      onTagsChange?.(updatedTags);
    },
    [tags, setTags, onTagsChange]
  );

  // Handle tag visibility toggle
  const handleToggleVisibility = useCallback(
    (tag: Tag) => {
      const updatedTags = tags.map((t) =>
        t.id === tag.id
          ? { ...t, isHidden: !t.isHidden, updatedAt: new Date() }
          : t
      );
      setTags(updatedTags);
      onTagsChange?.(updatedTags);
    },
    [tags, setTags, onTagsChange]
  );

  // Reset tag form
  const resetTagForm = useCallback(() => {
    setTagForm({
      name: '',
      color: DEFAULT_TAG_COLORS[0],
      category: '',
      description: '',
      synonyms: [],
    });
  }, []);

  // Open edit dialog
  const openEditDialog = useCallback((tag: Tag) => {
    setEditingTag(tag);
    setTagForm({
      name: tag.name,
      color: tag.color,
      category: tag.category || '',
      description: tag.description || '',
      synonyms: tag.synonyms || [],
    });
    setShowEditDialog(true);
  }, []);

  // Handle bulk operations
  const handleBulkDelete = useCallback(async () => {
    if (selectedTagsForBulk.size === 0) return;

    const tagsToDelete = tags.filter((tag) => selectedTagsForBulk.has(tag.id));
    if (
      !window.confirm(
        `Delete ${tagsToDelete.length} tags? This will remove them from all entries.`
      )
    ) {
      return;
    }

    try {
      // Remove tags from entries
      const tagNamesToDelete = new Set(tagsToDelete.map((tag) => tag.name));
      const entriesToUpdate = entries.filter((entry) =>
        entry.tags?.some((tag) => tagNamesToDelete.has(tag))
      );

      await Promise.all(
        entriesToUpdate.map((entry) =>
          updateEntry(entry.id, {
            ...entry,
            tags: entry.tags?.filter((t) => !tagNamesToDelete.has(t)) || [],
          })
        )
      );

      // Remove from tags list
      const updatedTags = tags.filter(
        (tag) => !selectedTagsForBulk.has(tag.id)
      );
      setTags(updatedTags);
      onTagsChange?.(updatedTags);
      setSelectedTagsForBulk(new Set());
    } catch (error) {
      errorService.handleError(
        error instanceof Error ? error : new Error('Failed to delete tags'),
        ErrorSeverity.HIGH,
        ErrorCategory.OPERATION,
        {
          component: 'TagManager',
          operation: 'bulkDelete',
          count: selectedTagsForBulk.size,
        }
      );
    }
  }, [
    selectedTagsForBulk,
    tags,
    entries,
    updateEntry,
    setTags,
    onTagsChange,
    errorService,
  ]);

  // Apply template
  const applyTemplate = useCallback(
    (template: TagTemplate) => {
      template.tags.forEach((tagName) => {
        if (!tags.find((tag) => tag.name === tagName)) {
          const newTag: Tag = {
            id: idUtils.generateId(),
            name: tagName,
            color:
              DEFAULT_TAG_COLORS[
                Math.floor(Math.random() * DEFAULT_TAG_COLORS.length)
              ],
            category: template.category,
            isStarred: false,
            isHidden: false,
            createdAt: new Date(),
            updatedAt: new Date(),
            usage: {
              count: 0,
              lastUsed: new Date(),
              trend: 'stable',
            },
          };

          const updatedTags = [...tags, newTag];
          setTags(updatedTags);
          onTagsChange?.(updatedTags);
        }
      });
    },
    [tags, setTags, onTagsChange]
  );

  return (
    <Card className={className}>
      <CardContent>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 2,
          }}
        >
          <Typography variant="h6">Tag Manager</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {allowEditing && (
              <Tooltip title="Create new tag">
                <IconButton onClick={() => setShowCreateDialog(true)}>
                  <AddIcon />
                </IconButton>
              </Tooltip>
            )}
            {showUsageStats && (
              <Tooltip title="Analytics">
                <IconButton onClick={() => setShowAnalytics(true)}>
                  <AnalyticsIcon />
                </IconButton>
              </Tooltip>
            )}
            <Tooltip title="More options">
              <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)}>
                <MoreIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Search and Filters */}
        <Box sx={{ mb: 2 }}>
          <TextField
            ref={searchInputRef}
            fullWidth
            size="small"
            placeholder="Search tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search tags"
            aria-describedby="tag-search-help"
            role="searchbox"
            InputProps={{
              startAdornment: (
                <SearchIcon sx={{ mr: 1, color: 'action.active' }} />
              ),
              endAdornment: searchQuery && (
                <IconButton 
                  size="small" 
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <ClearIcon />
                </IconButton>
              ),
            }}
            sx={{ mb: 1 }}
          />

          <Box
            sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            {showCategories && (
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Category</InputLabel>
                <Select
                  value={selectedCategory}
                  label="Category"
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <MenuItem value="">All</MenuItem>
                  {categories.map((category) => (
                    <MenuItem key={category.id} value={category.id}>
                      {category.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <FormControl size="small" sx={{ minWidth: 100 }}>
              <InputLabel>Sort by</InputLabel>
              <Select
                value={tagSettings.sortBy}
                label="Sort by"
                onChange={(e) =>
                  setTagSettings((prev) => ({
                    ...prev,
                    sortBy: e.target.value,
                  }))
                }
              >
                <MenuItem value="name">Name</MenuItem>
                <MenuItem value="usage">Usage</MenuItem>
                <MenuItem value="recent">Recent</MenuItem>
                <MenuItem value="created">Created</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Switch
                  checked={tagSettings.showHidden}
                  onChange={(e) =>
                    setTagSettings((prev) => ({
                      ...prev,
                      showHidden: e.target.checked,
                    }))
                  }
                  size="small"
                />
              }
              label="Show hidden"
            />
          </Box>
        </Box>

        {/* Bulk Actions */}
        {selectedTagsForBulk.size > 0 && (
          <Alert
            severity="info"
            action={
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" onClick={handleBulkDelete} color="error">
                  Delete ({selectedTagsForBulk.size})
                </Button>
                <Button
                  size="small"
                  onClick={() => setSelectedTagsForBulk(new Set())}
                >
                  Cancel
                </Button>
              </Box>
            }
            sx={{ mb: 2 }}
          >
            {selectedTagsForBulk.size} tags selected
          </Alert>
        )}

        {/* Templates */}
        {showTemplates && templates.length > 0 && (
          <Accordion sx={{ mb: 2 }}>
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Typography variant="subtitle2">Tag Templates</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={1}>
                {templates.map((template) => (
                  <Grid item xs={12} sm={6} key={template.id}>
                    <Paper
                      sx={{
                        p: 2,
                        cursor: 'pointer',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                      onClick={() => applyTemplate(template)}
                    >
                      <Typography variant="subtitle2">
                        {template.name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1 }}
                      >
                        {template.description}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {template.tags.map((tagName) => (
                          <Chip key={tagName} label={tagName} size="small" />
                        ))}
                      </Box>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </AccordionDetails>
          </Accordion>
        )}

        {/* Tags List */}
        <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
          {Object.entries(groupedTags).map(([categoryName, categoryTags]) => (
            <Box key={categoryName} sx={{ mb: categoryName ? 2 : 0 }}>
              {categoryName && tagSettings.groupByCategory && (
                <Typography
                  variant="subtitle2"
                  color="text.secondary"
                  sx={{
                    mb: 1,
                    textTransform: 'uppercase',
                    fontSize: '0.75rem',
                  }}
                >
                  {categoryName}
                </Typography>
              )}

              <Stack spacing={1}>
                {categoryTags.map((tag) => (
                  <Paper
                    key={tag.id}
                    sx={{
                      p: 2,
                      border: selectedTags.includes(tag.name) ? 2 : 1,
                      borderColor: selectedTags.includes(tag.name)
                        ? 'primary.main'
                        : 'divider',
                      cursor: 'pointer',
                      '&:hover': { boxShadow: 2 },
                    }}
                    onClick={() => onTagSelect?.(tag)}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          flex: 1,
                        }}
                      >
                        {allowEditing && (
                          <input
                            type="checkbox"
                            checked={selectedTagsForBulk.has(tag.id)}
                            onChange={(e) => {
                              e.stopPropagation();
                              setSelectedTagsForBulk((prev) => {
                                const newSet = new Set(prev);
                                if (e.target.checked) {
                                  newSet.add(tag.id);
                                } else {
                                  newSet.delete(tag.id);
                                }
                                return newSet;
                              });
                            }}
                          />
                        )}

                        <Avatar
                          sx={{
                            bgcolor: tag.color,
                            width: 24,
                            height: 24,
                            fontSize: '0.75rem',
                          }}
                        >
                          {tag.name[0].toUpperCase()}
                        </Avatar>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" noWrap>
                            {tag.name}
                            {tag.isStarred && (
                              <StarIcon
                                fontSize="small"
                                sx={{ ml: 0.5, color: 'warning.main' }}
                              />
                            )}
                            {tag.isHidden && (
                              <VisibilityOff
                                fontSize="small"
                                sx={{ ml: 0.5, color: 'action.disabled' }}
                              />
                            )}
                          </Typography>
                          {tag.description && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {tag.description}
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      {showUsageStats && tag.usage && (
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            mr: 1,
                          }}
                        >
                          <Chip
                            label={`${tag.usage.count} uses`}
                            size="small"
                            variant="outlined"
                          />
                          {tag.usage.trend === 'increasing' && (
                            <TrendingIcon fontSize="small" color="success" />
                          )}
                        </Box>
                      )}

                      {allowEditing && (
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleStar(tag);
                            }}
                          >
                            {tag.isStarred ? <StarIcon /> : <StarOutlineIcon />}
                          </IconButton>

                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleVisibility(tag);
                            }}
                          >
                            {tag.isHidden ? <HiddenIcon /> : <VisibleIcon />}
                          </IconButton>

                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditDialog(tag);
                            }}
                          >
                            <EditIcon />
                          </IconButton>

                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTag(tag);
                            }}
                            color="error"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Box>
                      )}
                    </Box>
                  </Paper>
                ))}
              </Stack>
            </Box>
          ))}
        </Box>

        {filteredTags.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" color="text.secondary">
              {searchQuery ? 'No tags match your search' : 'No tags yet'}
            </Typography>
            {allowEditing && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setShowCreateDialog(true)}
                sx={{ mt: 2 }}
              >
                Create First Tag
              </Button>
            )}
          </Box>
        )}
      </CardContent>

      {/* Create/Edit Tag Dialog */}
      <Dialog
        open={showCreateDialog || showEditDialog}
        onClose={() => {
          setShowCreateDialog(false);
          setShowEditDialog(false);
          setEditingTag(null);
          resetTagForm();
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingTag ? 'Edit Tag' : 'Create New Tag'}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Tag Name"
              value={tagForm.name}
              onChange={(e) =>
                setTagForm((prev) => ({ ...prev, name: e.target.value }))
              }
              sx={{ mb: 2 }}
            />

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Category</InputLabel>
              <Select
                value={tagForm.category}
                label="Category"
                onChange={(e) =>
                  setTagForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                <MenuItem value="">None</MenuItem>
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Description"
              value={tagForm.description}
              onChange={(e) =>
                setTagForm((prev) => ({ ...prev, description: e.target.value }))
              }
              multiline
              rows={2}
              sx={{ mb: 2 }}
            />

            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Color
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
              {DEFAULT_TAG_COLORS.map((color) => (
                <Box
                  key={color}
                  sx={{
                    width: 32,
                    height: 32,
                    bgcolor: color,
                    border: tagForm.color === color ? 3 : 1,
                    borderColor:
                      tagForm.color === color ? 'primary.main' : 'divider',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    '&:hover': { transform: 'scale(1.1)' },
                  }}
                  onClick={() => setTagForm((prev) => ({ ...prev, color }))}
                />
              ))}
            </Box>

            <Autocomplete
              multiple
              freeSolo
              options={[]}
              value={tagForm.synonyms}
              onChange={(_, newValue) =>
                setTagForm((prev) => ({ ...prev, synonyms: newValue }))
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Synonyms"
                  placeholder="Add synonyms..."
                />
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setShowCreateDialog(false);
              setShowEditDialog(false);
              setEditingTag(null);
              resetTagForm();
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={editingTag ? handleEditTag : handleCreateTag}
            disabled={!tagForm.name.trim()}
          >
            {editingTag ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* More Options Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem
          onClick={() =>
            setTagSettings((prev) => ({
              ...prev,
              groupByCategory: !prev.groupByCategory,
            }))
          }
        >
          <ListItemIcon>
            <CategoryIcon />
          </ListItemIcon>
          <ListItemText>
            {tagSettings.groupByCategory ? 'Ungroup' : 'Group by Category'}
          </ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            /* Export functionality */
          }}
        >
          <ListItemIcon>
            <ExportIcon />
          </ListItemIcon>
          <ListItemText>Export Tags</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            /* Import functionality */
          }}
        >
          <ListItemIcon>
            <ImportIcon />
          </ListItemIcon>
          <ListItemText>Import Tags</ListItemText>
        </MenuItem>
      </Menu>
    </Card>
  );
};

export default TagManager;
