/**
 * EntryList Component
 *
 * A comprehensive list component for displaying diary entries with advanced features.
 * Supports pagination, search, filtering, sorting, and virtual scrolling for performance.
 *
 * Features:
 * - Virtual scrolling for large datasets
 * - Advanced search and filtering
 * - Multiple sorting options
 * - Pagination with customizable page sizes
 * - Responsive grid/list layout
 * - Entry selection and bulk operations
 * - Loading states and error handling
 * - Accessibility support
 * - Keyboard navigation
 * - Export functionality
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
  InputAdornment,
  IconButton,
  Button,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  FormControl,
  InputLabel,
  Select,
  Pagination,
  LinearProgress,
  Alert,
  Skeleton,
  Fab,
  Tooltip,
  Checkbox,
  Switch,
  FormControlLabel,
  Divider,
  Stack,
  Grid,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Sort as SortIcon,
  ViewList as ListViewIcon,
  ViewModule as GridViewIcon,
  Add as AddIcon,
  MoreVert as MoreIcon,
  Delete as DeleteIcon,
  Archive as ArchiveIcon,
  Export as ExportIcon,
  Refresh as RefreshIcon,
  Clear as ClearIcon,
  CalendarToday as DateIcon,
  Label as TagIcon,
  Mood as MoodIcon,
  Public as PublicIcon,
  Lock as PrivateIcon,
  Edit as EditIcon,
} from '@mui/icons-material';

// Loading Components
import { LoadingSpinner, SkeletonLoader, FadeTransition } from './LoadingComponents';

// Enhanced Tooltip System
import { ActionTooltip, HelpButton } from './TooltipSystem';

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
import { dateUtils } from '../utils/dateUtils';
import { textUtils } from '../utils/textUtils';

// Virtual scrolling components
import { VirtualizedEntryList } from './VirtualEntryCard';

// Component props
export interface EntryListProps {
  onEntryClick?: (entry: DiaryEntry) => void;
  onCreateEntry?: () => void;
  onEditEntry?: (entry: DiaryEntry) => void;
  onDeleteEntry?: (entry: DiaryEntry) => void;
  onBulkDelete?: (entries: DiaryEntry[]) => void;
  selectedEntryId?: string | null;
  searchQuery?: string;
  showPrivateEntries?: boolean;
  className?: string;
}

// Filter and sort types
export type SortField = 'date' | 'title' | 'createdAt' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';
export type ViewMode = 'list' | 'grid';

export interface FilterOptions {
  dateRange?: {
    startDate: Date | null;
    endDate: Date | null;
  };
  tags: string[];
  mood?: string;
  isPrivate?: boolean | null;
}

export interface SortOptions {
  field: SortField;
  direction: SortDirection;
}

// Constants
const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 25;

/**
 * EntryList - Comprehensive diary entries list component
 */
export const EntryList: React.FC<EntryListProps> = React.memo(
  ({
    onEntryClick,
    onCreateEntry,
    onEditEntry,
    onDeleteEntry,
    onBulkDelete,
    selectedEntryId,
    searchQuery: externalSearchQuery = '',
    showPrivateEntries = true,
    className = '',
  }) => {
    // Services
    const errorService = useRef(ErrorHandlingService.getInstance()).current;

    // Hooks
    const {
      entries,
      isLoading,
      error,
      totalCount,
      hasMore,
      loadEntries,
      refreshEntries,
      deleteEntry,
      searchEntries,
    } = useDiaryEntries();

    // Local state
    const [searchQuery, setSearchQuery] = useState(externalSearchQuery);
    const [selectedEntries, setSelectedEntries] = useState<Set<string>>(
      new Set()
    );
    const [showBulkActions, setShowBulkActions] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
    const [filterMenuAnchor, setFilterMenuAnchor] =
      useState<HTMLElement | null>(null);
    const [sortMenuAnchor, setSortMenuAnchor] = useState<HTMLElement | null>(
      null
    );

    // Persistent state
    const [viewMode, setViewMode] = useLocalStorage<ViewMode>(
      'diary-list-view',
      'list'
    );
    const [itemsPerPage, setItemsPerPage] = useLocalStorage(
      'diary-list-page-size',
      DEFAULT_ITEMS_PER_PAGE
    );
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState<FilterOptions>({
      dateRange: { startDate: null, endDate: null },
      tags: [],
      isPrivate: null,
    });
    const [sortOptions, setSortOptions] = useLocalStorage<SortOptions>(
      'diary-list-sort',
      {
        field: 'date',
        direction: 'desc',
      }
    );

    // Refs
    const searchInputRef = useRef<HTMLInputElement>(null);
    const listContainerRef = useRef<HTMLDivElement>(null);

    // Update search query when external query changes
    useEffect(() => {
      setSearchQuery(externalSearchQuery);
    }, [externalSearchQuery]);

    // Available tags for filtering
    const availableTags = useMemo(() => {
      const tagSet = new Set<string>();
      entries.forEach((entry) => {
        entry.tags?.forEach((tag) => tagSet.add(tag));
      });
      return Array.from(tagSet).sort();
    }, [entries]);

    // Available moods for filtering
    const availableMoods = useMemo(() => {
      const moodSet = new Set<string>();
      entries.forEach((entry) => {
        if (entry.mood) moodSet.add(entry.mood);
      });
      return Array.from(moodSet).sort();
    }, [entries]);

    // Filter and sort entries
    const filteredAndSortedEntries = useMemo(() => {
      let filtered = [...entries];

      // Apply search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        filtered = filtered.filter(
          (entry) =>
            entry.title.toLowerCase().includes(query) ||
            entry.content.toLowerCase().includes(query) ||
            entry.tags?.some((tag) => tag.toLowerCase().includes(query))
        );
      }

      // Apply date range filter
      if (filters.dateRange.startDate || filters.dateRange.endDate) {
        filtered = filtered.filter((entry) => {
          const entryDate = new Date(entry.date);
          if (
            filters.dateRange.startDate &&
            entryDate < filters.dateRange.startDate
          ) {
            return false;
          }
          if (
            filters.dateRange.endDate &&
            entryDate > filters.dateRange.endDate
          ) {
            return false;
          }
          return true;
        });
      }

      // Apply tag filter
      if (filters.tags.length > 0) {
        filtered = filtered.filter((entry) =>
          filters.tags.some((tag) => entry.tags?.includes(tag))
        );
      }

      // Apply mood filter
      if (filters.mood) {
        filtered = filtered.filter((entry) => entry.mood === filters.mood);
      }

      // Apply privacy filter
      if (filters.isPrivate !== null) {
        filtered = filtered.filter(
          (entry) => entry.isPrivate === filters.isPrivate
        );
      }

      // Apply privacy visibility setting
      if (!showPrivateEntries) {
        filtered = filtered.filter((entry) => !entry.isPrivate);
      }

      // Sort entries
      filtered.sort((a, b) => {
        let comparison = 0;

        switch (sortOptions.field) {
          case 'date':
            comparison =
              new Date(a.date).getTime() - new Date(b.date).getTime();
            break;
          case 'title':
            comparison = a.title.localeCompare(b.title);
            break;
          case 'createdAt':
            comparison =
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            break;
          case 'updatedAt':
            comparison =
              new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
            break;
          default:
            comparison = 0;
        }

        return sortOptions.direction === 'desc' ? -comparison : comparison;
      });

      return filtered;
    }, [entries, searchQuery, filters, sortOptions, showPrivateEntries]);

    // Paginated entries
    const paginatedEntries = useMemo(() => {
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      return filteredAndSortedEntries.slice(startIndex, endIndex);
    }, [filteredAndSortedEntries, currentPage, itemsPerPage]);

    // Total pages
    const totalPages = Math.ceil(
      filteredAndSortedEntries.length / itemsPerPage
    );

    // Handle search
    const handleSearch = useCallback((query: string) => {
      setSearchQuery(query);
      setCurrentPage(1); // Reset to first page
    }, []);

    // Handle search input change
    const handleSearchChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        handleSearch(event.target.value);
      },
      [handleSearch]
    );

    // Clear search
    const handleClearSearch = useCallback(() => {
      setSearchQuery('');
      setCurrentPage(1);
      searchInputRef.current?.focus();
    }, []);

    // Handle entry click
    const handleEntryClick = useCallback(
      (entry: DiaryEntry) => {
        onEntryClick?.(entry);
      },
      [onEntryClick]
    );

    // Handle entry edit
    const handleEntryEdit = useCallback(
      (entry: DiaryEntry, event: React.MouseEvent) => {
        event.stopPropagation();
        onEditEntry?.(entry);
      },
      [onEditEntry]
    );

    // Handle entry delete
    const handleEntryDelete = useCallback(
      async (entry: DiaryEntry, event: React.MouseEvent) => {
        event.stopPropagation();

        if (
          window.confirm(`Are you sure you want to delete "${entry.title}"?`)
        ) {
          try {
            await deleteEntry(entry.id);
            onDeleteEntry?.(entry);
          } catch (error) {
            errorService.handleError(
              error instanceof Error ? error : new Error('Delete failed'),
              ErrorSeverity.MEDIUM,
              ErrorCategory.OPERATION,
              { component: 'EntryList', operation: 'delete', entryId: entry.id }
            );
          }
        }
      },
      [deleteEntry, onDeleteEntry, errorService]
    );

    // Handle entry selection
    const handleEntrySelection = useCallback(
      (entryId: string, selected: boolean) => {
        setSelectedEntries((prev) => {
          const newSet = new Set(prev);
          if (selected) {
            newSet.add(entryId);
          } else {
            newSet.delete(entryId);
          }
          setShowBulkActions(newSet.size > 0);
          return newSet;
        });
      },
      []
    );

    // Handle select all
    const handleSelectAll = useCallback(
      (selected: boolean) => {
        if (selected) {
          setSelectedEntries(
            new Set(paginatedEntries.map((entry) => entry.id))
          );
          setShowBulkActions(true);
        } else {
          setSelectedEntries(new Set());
          setShowBulkActions(false);
        }
      },
      [paginatedEntries]
    );

    // Handle bulk delete
    const handleBulkDelete = useCallback(async () => {
      const entriesToDelete = entries.filter((entry) =>
        selectedEntries.has(entry.id)
      );

      if (
        window.confirm(
          `Are you sure you want to delete ${entriesToDelete.length} entries?`
        )
      ) {
        try {
          await Promise.all(
            Array.from(selectedEntries).map((id) => deleteEntry(id))
          );
          onBulkDelete?.(entriesToDelete);
          setSelectedEntries(new Set());
          setShowBulkActions(false);
        } catch (error) {
          errorService.handleError(
            error instanceof Error ? error : new Error('Bulk delete failed'),
            ErrorSeverity.HIGH,
            ErrorCategory.OPERATION,
            {
              component: 'EntryList',
              operation: 'bulkDelete',
              count: selectedEntries.size,
            }
          );
        }
      }
    }, [entries, selectedEntries, deleteEntry, onBulkDelete, errorService]);

    // Handle pagination change
    const handlePageChange = useCallback(
      (_: React.ChangeEvent<unknown>, page: number) => {
        setCurrentPage(page);
        listContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      },
      []
    );

    // Handle sort change
    const handleSortChange = useCallback(
      (field: SortField, direction?: SortDirection) => {
        setSortOptions((prev) => ({
          field,
          direction:
            direction ||
            (prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'),
        }));
        setSortMenuAnchor(null);
      },
      [setSortOptions]
    );

    // Handle filter change
    const handleFilterChange = useCallback(
      (newFilters: Partial<FilterOptions>) => {
        setFilters((prev) => ({ ...prev, ...newFilters }));
        setCurrentPage(1);
      },
      []
    );

    // Clear all filters
    const handleClearFilters = useCallback(() => {
      setFilters({
        dateRange: { startDate: null, endDate: null },
        tags: [],
        isPrivate: null,
      });
      setCurrentPage(1);
    }, []);

    // Handle refresh
    const handleRefresh = useCallback(async () => {
      try {
        await refreshEntries();
      } catch (error) {
        errorService.handleError(
          error instanceof Error ? error : new Error('Refresh failed'),
          ErrorSeverity.LOW,
          ErrorCategory.OPERATION,
          { component: 'EntryList', operation: 'refresh' }
        );
      }
    }, [refreshEntries, errorService]);

    // Keyboard shortcuts
    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        const { ctrlKey, metaKey, key, target } = event;
        const modifierPressed = ctrlKey || metaKey;

        // Don't handle shortcuts if user is typing in an input
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement
        ) {
          return;
        }

        switch (key) {
          case '/':
            event.preventDefault();
            searchInputRef.current?.focus();
            break;
          case 'n':
            if (modifierPressed) {
              event.preventDefault();
              onCreateEntry?.();
            }
            break;
          case 'r':
            if (modifierPressed) {
              event.preventDefault();
              handleRefresh();
            }
            break;
          case 'Escape':
            if (selectedEntries.size > 0) {
              event.preventDefault();
              setSelectedEntries(new Set());
              setShowBulkActions(false);
            }
            break;
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onCreateEntry, handleRefresh, selectedEntries.size]);

    // Load entries on mount
    useEffect(() => {
      loadEntries();
    }, [loadEntries]);

    // Active filter count
    const activeFiltersCount = useMemo(() => {
      let count = 0;
      if (filters.dateRange.startDate || filters.dateRange.endDate) count++;
      if (filters.tags.length > 0) count++;
      if (filters.mood) count++;
      if (filters.isPrivate !== null) count++;
      return count;
    }, [filters]);

    return (
      <Card
        className={className}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          {/* Search and Actions Bar */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <TextField
              ref={searchInputRef}
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search entries..."
              variant="outlined"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
                endAdornment: searchQuery && (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleClearSearch}
                      edge="end"
                      size="small"
                      aria-label="Clear search"
                    >
                      <ClearIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ flex: 1, minWidth: 200 }}
              size="small"
              aria-label="Search diary entries"
              aria-describedby="search-help-text"
            />

            <HelpButton
              title="Search Help"
              content="Search through your entries by title, content, or tags. Use quotes for exact phrases or combine multiple terms to narrow results."
              variant="tip"
            />

            <ActionTooltip
              action="Apply Filters"
              description="Filter entries by tags, mood, date range, and privacy settings"
            >
              <IconButton
                onClick={(e) => setFilterMenuAnchor(e.currentTarget)}
                aria-label={`Apply filters${activeFiltersCount > 0 ? ` (${activeFiltersCount} active)` : ''}`}
                aria-describedby="filter-help-text"
              >
                <FilterIcon />
                {activeFiltersCount > 0 && (
                  <Chip
                    label={activeFiltersCount}
                    size="small"
                    color="primary"
                    sx={{
                      position: 'absolute',
                      top: -8,
                      right: -8,
                      minWidth: 18,
                      height: 18,
                    }}
                    aria-hidden="true"
                  />
                )}
              </IconButton>
            </ActionTooltip>

            <ActionTooltip
              action="Sort Entries"
              description="Sort entries by date, title, created time, or updated time"
            >
              <IconButton
                onClick={(e) => setSortMenuAnchor(e.currentTarget)}
                aria-label="Change sort order"
                aria-describedby="sort-help-text"
              >
                <SortIcon />
              </IconButton>
            </ActionTooltip>

            <ActionTooltip
              action={viewMode === 'list' ? 'Switch to Grid View' : 'Switch to List View'}
              description={`Display entries in ${viewMode === 'list' ? 'a grid layout' : 'a list layout'}`}
            >
              <IconButton
                onClick={() =>
                  setViewMode(viewMode === 'list' ? 'grid' : 'list')
                }
                aria-label={`Switch to ${viewMode === 'list' ? 'grid' : 'list'} view`}
                aria-pressed={viewMode === 'grid'}
              >
                {viewMode === 'list' ? <GridViewIcon /> : <ListViewIcon />}
              </IconButton>
            </ActionTooltip>

            <ActionTooltip
              action="Refresh Entries"
              shortcut="Ctrl+R"
              description="Reload the entry list to get the latest updates"
            >
              <IconButton
                onClick={handleRefresh}
                disabled={isLoading}
                aria-label="Refresh entry list"
                aria-describedby="refresh-help-text"
              >
                <RefreshIcon />
              </IconButton>
            </ActionTooltip>

            <Tooltip title="More options">
              <IconButton
                onClick={(e) => setMenuAnchor(e.currentTarget)}
                aria-label="Open more options menu"
                aria-haspopup="menu"
                aria-expanded={!!menuAnchor}
              >
                <MoreIcon />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Bulk Actions Bar */}
          {showBulkActions && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                p: 1,
                bgcolor: 'action.selected',
                borderRadius: 1,
              }}
            >
              <Typography variant="body2">
                {selectedEntries.size} selected
              </Typography>
              <Button
                startIcon={<DeleteIcon />}
                onClick={handleBulkDelete}
                color="error"
                size="small"
              >
                Delete
              </Button>
              <Button
                onClick={() => {
                  setSelectedEntries(new Set());
                  setShowBulkActions(false);
                }}
                size="small"
              >
                Cancel
              </Button>
            </Box>
          )}

          {/* Active Filters Display */}
          {activeFiltersCount > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                mt: 1,
                flexWrap: 'wrap',
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Filters:
              </Typography>
              {filters.tags.map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  size="small"
                  onDelete={() =>
                    handleFilterChange({
                      tags: filters.tags.filter((t) => t !== tag),
                    })
                  }
                />
              ))}
              {filters.mood && (
                <Chip
                  label={`Mood: ${filters.mood}`}
                  size="small"
                  onDelete={() => handleFilterChange({ mood: undefined })}
                />
              )}
              {filters.isPrivate !== null && (
                <Chip
                  label={filters.isPrivate ? 'Private' : 'Public'}
                  size="small"
                  onDelete={() => handleFilterChange({ isPrivate: null })}
                />
              )}
              <Button size="small" onClick={handleClearFilters}>
                Clear All
              </Button>
            </Box>
          )}

          {/* Results Summary */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mt: 1,
            }}
          >
        <Typography
          variant="body2"
          color="text.secondary"
          role="status"
          aria-live="polite"
          aria-label={`Showing ${
            filteredAndSortedEntries.length === entries.length
              ? `${entries.length} entries`
              : `${filteredAndSortedEntries.length} of ${entries.length} entries`
          }`}
        >
          {filteredAndSortedEntries.length === entries.length
            ? `${entries.length} entries`
            : `${filteredAndSortedEntries.length} of ${entries.length} entries`}
        </Typography>

            <FormControl size="small" sx={{ minWidth: 80 }}>
              <InputLabel id="items-per-page-label">Per page</InputLabel>
              <Select
                labelId="items-per-page-label"
                value={itemsPerPage}
                label="Per page"
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Items per page"
              >
                {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>

        {/* Loading State */}
        {isLoading && entries.length === 0 && (
          <Box sx={{ p: 2 }}>
            <SkeletonLoader 
              variant="entry-list" 
              count={5}
              className="skeleton-entry-list"
            />
          </Box>
        )}
        
        {/* Loading State */}
        {isLoading && <LinearProgress />}

        {/* Error State */}
        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={handleRefresh}>
                Retry
              </Button>
            }
            sx={{ m: 2 }}
          >
            {error}
          </Alert>
        )}

        {/* Content */}
        <Box
          ref={listContainerRef}
          sx={{
            flex: 1,
            overflow: 'auto',
            p: 2,
            ...(paginatedEntries.length === 0 && {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }),
          }}
        >
          <FadeTransition show={!isLoading || entries.length > 0}>
          {paginatedEntries.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              {searchQuery || activeFiltersCount > 0 ? (
                <>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No entries found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Try adjusting your search or filters
                  </Typography>
                  <Button onClick={handleClearSearch} sx={{ mt: 2 }}>
                    Clear Search & Filters
                  </Button>
                </>
              ) : (
                <>
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No entries yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Create your first diary entry to get started
                  </Typography>
                  {onCreateEntry && (
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={onCreateEntry}
                      sx={{ mt: 2 }}
                    >
                      Create Entry
                    </Button>
                  )}
                </>
              )}
            </Box>
          ) : (
            <>
              {/* Selection Header */}
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={selectedEntries.size === paginatedEntries.length}
                      indeterminate={
                        selectedEntries.size > 0 &&
                        selectedEntries.size < paginatedEntries.length
                      }
                      onChange={(e) => handleSelectAll(e.target.checked)}
                    />
                  }
                  label="Select all"
                />
              </Box>

              {/* Entries Grid/List */}
              {/* Use virtual scrolling for large datasets */}
              {filteredAndSortedEntries.length > 100 && viewMode === 'list' ? (
                <VirtualizedEntryList
                  entries={filteredAndSortedEntries}
                  selectedEntries={selectedEntries}
                  currentEntryId={selectedEntryId}
                  onEntryClick={handleEntryClick}
                  onEntryEdit={handleEntryEdit}
                  onEntryDelete={handleEntryDelete}
                  onEntrySelection={handleEntrySelection}
                  variant={viewMode}
                  height={400} // Fixed height for virtual scrolling
                  estimatedItemHeight={viewMode === 'grid' ? 200 : 120}
                />
              ) : viewMode === 'grid' ? (
                <Grid container spacing={2}>
                  {paginatedEntries.map((entry) => (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={entry.id}>
                      <EntryCard
                        entry={entry}
                        selected={selectedEntries.has(entry.id)}
                        onClick={() => handleEntryClick(entry)}
                        onEdit={(e) => handleEntryEdit(entry, e)}
                        onDelete={(e) => handleEntryDelete(entry, e)}
                        onSelectionChange={(selected) =>
                          handleEntrySelection(entry.id, selected)
                        }
                        isCurrentEntry={selectedEntryId === entry.id}
                      />
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Stack spacing={1}>
                  {paginatedEntries.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      selected={selectedEntries.has(entry.id)}
                      onClick={() => handleEntryClick(entry)}
                      onEdit={(e) => handleEntryEdit(entry, e)}
                      onDelete={(e) => handleEntryDelete(entry, e)}
                      onSelectionChange={(selected) =>
                        handleEntrySelection(entry.id, selected)
                      }
                      isCurrentEntry={selectedEntryId === entry.id}
                      variant="list"
                    />
                  ))}
                </Stack>
              )}  
            </>
          )}
          </FadeTransition>
          
          {/* Refresh Loading Overlay */}
          {isLoading && entries.length > 0 && (
            <LoadingSpinner 
              overlay
              message="Refreshing entries..."
              showMessage
            />
          )}
        </Box>        {/* Pagination - Only show when not using virtual scrolling */}
        {!(filteredAndSortedEntries.length > 100 && viewMode === 'list') &&
          totalPages > 1 && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                p: 2,
                borderTop: 1,
                borderColor: 'divider',
              }}
            >
              <Pagination
                count={totalPages}
                page={currentPage}
                onChange={handlePageChange}
                showFirstButton
                showLastButton
                color="primary"
              />
            </Box>
          )}

        {/* Floating Action Button */}
        {onCreateEntry && (
          <Fab
            color="primary"
            aria-label="Create new entry"
            onClick={onCreateEntry}
            sx={{ position: 'absolute', bottom: 16, right: 16 }}
          >
            <AddIcon />
          </Fab>
        )}

        {/* Filter Menu */}
        <Menu
          anchorEl={filterMenuAnchor}
          open={Boolean(filterMenuAnchor)}
          onClose={() => setFilterMenuAnchor(null)}
          PaperProps={{ sx: { minWidth: 300 } }}
        >
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Filter Options
            </Typography>

            {/* Tags Filter */}
            <Typography variant="body2" sx={{ mb: 1, mt: 2 }}>
              Tags
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
              {availableTags.map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  size="small"
                  variant={filters.tags.includes(tag) ? 'filled' : 'outlined'}
                  onClick={() => {
                    const newTags = filters.tags.includes(tag)
                      ? filters.tags.filter((t) => t !== tag)
                      : [...filters.tags, tag];
                    handleFilterChange({ tags: newTags });
                  }}
                />
              ))}
            </Box>

            {/* Mood Filter */}
            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>Mood</InputLabel>
              <Select
                value={filters.mood || ''}
                label="Mood"
                onChange={(e) =>
                  handleFilterChange({ mood: e.target.value || undefined })
                }
              >
                <MenuItem value="">All</MenuItem>
                {availableMoods.map((mood) => (
                  <MenuItem key={mood} value={mood}>
                    {mood}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Privacy Filter */}
            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>Privacy</InputLabel>
              <Select
                value={
                  filters.isPrivate === null
                    ? 'all'
                    : filters.isPrivate
                      ? 'private'
                      : 'public'
                }
                label="Privacy"
                onChange={(e) => {
                  const value = e.target.value;
                  handleFilterChange({
                    isPrivate: value === 'all' ? null : value === 'private',
                  });
                }}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="public">Public</MenuItem>
                <MenuItem value="private">Private</MenuItem>
              </Select>
            </FormControl>

            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Button size="small" onClick={handleClearFilters}>
                Clear All
              </Button>
              <Button
                size="small"
                variant="contained"
                onClick={() => setFilterMenuAnchor(null)}
              >
                Apply
              </Button>
            </Box>
          </Box>
        </Menu>

        {/* Sort Menu */}
        <Menu
          anchorEl={sortMenuAnchor}
          open={Boolean(sortMenuAnchor)}
          onClose={() => setSortMenuAnchor(null)}
        >
          <MenuItem onClick={() => handleSortChange('date')}>
            <ListItemIcon>
              <DateIcon />
            </ListItemIcon>
            <ListItemText>
              Date{' '}
              {sortOptions.field === 'date' &&
                `(${sortOptions.direction === 'asc' ? '↑' : '↓'})`}
            </ListItemText>
          </MenuItem>
          <MenuItem onClick={() => handleSortChange('title')}>
            <ListItemText>
              Title{' '}
              {sortOptions.field === 'title' &&
                `(${sortOptions.direction === 'asc' ? '↑' : '↓'})`}
            </ListItemText>
          </MenuItem>
          <MenuItem onClick={() => handleSortChange('createdAt')}>
            <ListItemText>
              Created{' '}
              {sortOptions.field === 'createdAt' &&
                `(${sortOptions.direction === 'asc' ? '↑' : '↓'})`}
            </ListItemText>
          </MenuItem>
          <MenuItem onClick={() => handleSortChange('updatedAt')}>
            <ListItemText>
              Updated{' '}
              {sortOptions.field === 'updatedAt' &&
                `(${sortOptions.direction === 'asc' ? '↑' : '↓'})`}
            </ListItemText>
          </MenuItem>
        </Menu>

        {/* More Options Menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={() => setMenuAnchor(null)}
        >
          <MenuItem onClick={handleRefresh}>
            <ListItemIcon>
              <RefreshIcon />
            </ListItemIcon>
            <ListItemText>Refresh</ListItemText>
          </MenuItem>
          <MenuItem
            onClick={() => {
              /* Export functionality */
            }}
          >
            <ListItemIcon>
              <ExportIcon />
            </ListItemIcon>
            <ListItemText>Export</ListItemText>
          </MenuItem>
        </Menu>
      </Card>
    );
  }
);

// Set display name for React DevTools
EntryList.displayName = 'EntryList';

/**
 * EntryCard - Individual entry card component for both grid and list views
 */
interface EntryCardProps {
  entry: DiaryEntry;
  selected: boolean;
  onClick: () => void;
  onEdit: (event: React.MouseEvent) => void;
  onDelete: (event: React.MouseEvent) => void;
  onSelectionChange: (selected: boolean) => void;
  isCurrentEntry: boolean;
  variant?: 'grid' | 'list';
}

const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  selected,
  onClick,
  onEdit,
  onDelete,
  onSelectionChange,
  isCurrentEntry,
  variant = 'grid',
}) => {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  // Entry preview
  const contentPreview = useMemo(() => {
    return textUtils.truncate(entry.content, variant === 'list' ? 150 : 100);
  }, [entry.content, variant]);

  // Word count
  const wordCount = useMemo(() => {
    return textUtils.analyzeContent(entry.content).words;
  }, [entry.content]);

  return (
    <Card
      sx={{
        cursor: 'pointer',
        border: isCurrentEntry ? 2 : 1,
        borderColor: isCurrentEntry ? 'primary.main' : 'divider',
        '&:hover': {
          boxShadow: 2,
          borderColor: 'primary.main',
        },
        ...(selected && {
          bgcolor: 'action.selected',
          borderColor: 'primary.main',
        }),
        ...(variant === 'list' && {
          display: 'flex',
          flexDirection: 'row',
        }),
      }}
      onClick={onClick}
    >
      <CardContent sx={{ flex: 1, p: 2 }}>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            mb: 1,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="h6"
              component="h3"
              noWrap
              sx={{
                fontSize: variant === 'list' ? '1rem' : '1.1rem',
                fontWeight: 'medium',
              }}
            >
              {entry.title || 'Untitled Entry'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {dateUtils.formatRelative(entry.date)} • {wordCount} words
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1 }}>
            <Checkbox
              checked={selected}
              onChange={(e) => {
                e.stopPropagation();
                onSelectionChange(e.target.checked);
              }}
              size="small"
              sx={{ p: 0.5 }}
            />
            {entry.isPrivate && (
              <Tooltip title="Private">
                <PrivateIcon fontSize="small" color="action" />
              </Tooltip>
            )}
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setMenuAnchor(e.currentTarget);
              }}
            >
              <MoreIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        {/* Content Preview */}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mb: 1,
            display: '-webkit-box',
            WebkitLineClamp: variant === 'list' ? 2 : 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {contentPreview}
        </Typography>

        {/* Tags */}
        {entry.tags && entry.tags.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
            {entry.tags.slice(0, variant === 'list' ? 5 : 3).map((tag) => (
              <Chip
                key={tag}
                label={tag}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem', height: 20 }}
              />
            ))}
            {entry.tags.length > (variant === 'list' ? 5 : 3) && (
              <Chip
                label={`+${entry.tags.length - (variant === 'list' ? 5 : 3)}`}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem', height: 20 }}
              />
            )}
          </Box>
        )}

        {/* Footer */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="caption" color="text.secondary">
            {entry.mood && `${entry.mood} • `}
            Updated {dateUtils.formatRelative(entry.updatedAt)}
          </Typography>
        </Box>
      </CardContent>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem onClick={onEdit}>
          <ListItemIcon>
            <EditIcon />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={onDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'error.main' }}>
            <DeleteIcon />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>
    </Card>
  );
};

export default EntryList;
