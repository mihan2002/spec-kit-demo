import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  TextField,
  Chip,
  Autocomplete,
  Select,
  MenuItem,
  FormControl,
  InputAdornment,
  IconButton,
  Button,
  Paper,
  Typography,
  Collapse,
  Card,
  CardContent,
  Badge,
  ToggleButton,
  ToggleButtonGroup,
  Slider,
  FormControlLabel,
  Switch,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  Sort as SortIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
  DateRange as DateIcon,
  Tag as TagIcon,
  Mood as MoodIcon,
  TrendingUp as TrendingIcon,
  History as HistoryIcon,
  ViewList as ViewListIcon,
  ViewModule as ViewGridIcon,
} from '@mui/icons-material';

// Types and utilities
import type { DiaryEntry } from '../types/DiaryEntry';
import { visualHierarchy, designTokens, componentPatterns } from '../utils/designSystem';
import { animationUtils, animationPresets } from '../utils/animationUtils';

// Advanced search types
export interface SearchFilters {
  dateRange?: {
    start?: Date;
    end?: Date;
  };
  tags?: string[];
  mood?: string[];
  contentLength?: {
    min: number;
    max: number;
  };
  hasTitle?: boolean;
  favoriteOnly?: boolean;
}

export interface SortOption {
  field: 'date' | 'title' | 'content' | 'tags' | 'lastModified';
  direction: 'asc' | 'desc';
  label: string;
}

export interface SearchState {
  query: string;
  filters: SearchFilters;
  sortBy: SortOption;
  suggestions: string[];
  recentSearches: string[];
  savedSearches: SavedSearch[];
}

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters: SearchFilters;
  sortBy: SortOption;
  createdAt: Date;
}

export interface AdvancedSearchProps {
  entries: DiaryEntry[];
  onSearch: (results: DiaryEntry[], searchState: SearchState) => void;
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  showFilters?: boolean;
  showSorting?: boolean;
  showSuggestions?: boolean;
  compact?: boolean;
}

// Sort options
const sortOptions: SortOption[] = [
  { field: 'date', direction: 'desc', label: 'Newest First' },
  { field: 'date', direction: 'asc', label: 'Oldest First' },
  { field: 'title', direction: 'asc', label: 'Title A-Z' },
  { field: 'title', direction: 'desc', label: 'Title Z-A' },
  { field: 'lastModified', direction: 'desc', label: 'Recently Modified' },
  { field: 'content', direction: 'desc', label: 'Longest First' },
  { field: 'content', direction: 'asc', label: 'Shortest First' },
];

// Default mood options
const moodOptions = [
  'happy', 'excited', 'grateful', 'peaceful', 'content', 'hopeful',
  'sad', 'anxious', 'frustrated', 'tired', 'confused', 'nostalgic',
  'inspired', 'motivated', 'reflective', 'curious'
];

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  entries,
  onSearch,
  onQueryChange,
  placeholder = 'Search your diary...',
  showFilters = true,
  showSorting = true,
  showSuggestions = true,
  compact = false,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Search state
  const [searchState, setSearchState] = useState<SearchState>({
    query: '',
    filters: {
      contentLength: { min: 0, max: 10000 },
    },
    sortBy: sortOptions[0],
    suggestions: [],
    recentSearches: JSON.parse(localStorage.getItem('diary-recent-searches') || '[]'),
    savedSearches: JSON.parse(localStorage.getItem('diary-saved-searches') || '[]'),
  });

  // UI state
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [showSuggestionDropdown, setShowSuggestionDropdown] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Extract tags and suggestions from entries
  const { availableTags, suggestions } = useMemo(() => {
    const tags = new Set<string>();
    const words = new Set<string>();

    entries.forEach(entry => {
      // Extract tags
      entry.tags?.forEach(tag => tags.add(tag));
      
      // Extract words for suggestions
      const text = `${entry.title} ${entry.content}`.toLowerCase();
      const textWords = text.match(/\b\w{3,}\b/g) || [];
      textWords.forEach(word => words.add(word));
    });

    return {
      availableTags: Array.from(tags),
      suggestions: Array.from(words).slice(0, 50), // Limit suggestions
    };
  }, [entries]);

  // Search algorithm
  const performSearch = useCallback((state: SearchState) => {
    let results = [...entries];

    // Text search
    if (state.query.trim()) {
      const query = state.query.toLowerCase().trim();
      const isTagSearch = query.startsWith('#');
      
      results = results.filter(entry => {
        if (isTagSearch) {
          const tagQuery = query.slice(1);
          return entry.tags?.some(tag => 
            tag.toLowerCase().includes(tagQuery)
          ) || false;
        }
        
        // Full text search
        const searchText = `${entry.title} ${entry.content}`.toLowerCase();
        return searchText.includes(query);
      });
    }

    // Apply filters
    const { filters } = state;

    // Date range filter
    if (filters.dateRange?.start || filters.dateRange?.end) {
      results = results.filter(entry => {
        const entryDate = new Date(entry.date);
        const startOk = !filters.dateRange?.start || entryDate >= filters.dateRange.start;
        const endOk = !filters.dateRange?.end || entryDate <= filters.dateRange.end;
        return startOk && endOk;
      });
    }

    // Tags filter
    if (filters.tags && filters.tags.length > 0) {
      results = results.filter(entry =>
        filters.tags!.some(tag => entry.tags?.includes(tag))
      );
    }

    // Mood filter
    if (filters.mood && filters.mood.length > 0) {
      results = results.filter(entry =>
        filters.mood!.some(mood => 
          entry.mood === mood || 
          entry.content.toLowerCase().includes(mood.toLowerCase())
        )
      );
    }

    // Content length filter
    if (filters.contentLength) {
      results = results.filter(entry => {
        const length = entry.content.length;
        return length >= filters.contentLength!.min && length <= filters.contentLength!.max;
      });
    }

    // Title filter
    if (filters.hasTitle !== undefined) {
      results = results.filter(entry => 
        filters.hasTitle ? entry.title && entry.title.trim() : !entry.title?.trim()
      );
    }

    // Favorite filter (assuming a favorite property exists)
    if (filters.favoriteOnly) {
      results = results.filter(entry => (entry as any).favorite === true);
    }

    // Apply sorting
    const { sortBy } = state;
    results.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy.field) {
        case 'date':
          aValue = new Date(a.date);
          bValue = new Date(b.date);
          break;
        case 'title':
          aValue = (a.title || '').toLowerCase();
          bValue = (b.title || '').toLowerCase();
          break;
        case 'content':
          aValue = a.content.length;
          bValue = b.content.length;
          break;
        case 'lastModified':
          aValue = new Date(a.lastModified || a.date);
          bValue = new Date(b.lastModified || b.date);
          break;
        case 'tags':
          aValue = (a.tags || []).length;
          bValue = (b.tags || []).length;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortBy.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortBy.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return results;
  }, [entries]);

  // Update search results when state changes
  useEffect(() => {
    const results = performSearch(searchState);
    onSearch(results, searchState);
  }, [searchState, performSearch, onSearch]);

  // Update suggestions based on current query
  useEffect(() => {
    if (searchState.query.length >= 2) {
      const query = searchState.query.toLowerCase();
      const matchingSuggestions = suggestions
        .filter(s => s.toLowerCase().includes(query) && s !== query)
        .slice(0, 8);
      
      setSearchState(prev => ({ ...prev, suggestions: matchingSuggestions }));
      setShowSuggestionDropdown(matchingSuggestions.length > 0);
    } else {
      setShowSuggestionDropdown(false);
    }
  }, [searchState.query, suggestions]);

  // Handle query change
  const handleQueryChange = useCallback((newQuery: string) => {
    setSearchState(prev => ({ ...prev, query: newQuery }));
    onQueryChange?.(newQuery);

    // Add to recent searches if it's a substantial query
    if (newQuery.trim().length >= 3) {
      const recentSearches = [
        newQuery,
        ...prev.recentSearches.filter(s => s !== newQuery)
      ].slice(0, 10);
      
      localStorage.setItem('diary-recent-searches', JSON.stringify(recentSearches));
      setSearchState(prev => ({ ...prev, recentSearches }));
    }
  }, [onQueryChange]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilters: Partial<SearchFilters>) => {
    setSearchState(prev => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters }
    }));
  }, []);

  // Handle sort change
  const handleSortChange = useCallback((newSort: SortOption) => {
    setSearchState(prev => ({ ...prev, sortBy: newSort }));
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setSearchState(prev => ({
      ...prev,
      query: '',
      filters: { contentLength: { min: 0, max: 10000 } }
    }));
    onQueryChange?.('');
  }, [onQueryChange]);

  // Save current search
  const saveSearch = useCallback(() => {
    const name = prompt('Name for this search:');
    if (name) {
      const savedSearch: SavedSearch = {
        id: Date.now().toString(),
        name,
        query: searchState.query,
        filters: searchState.filters,
        sortBy: searchState.sortBy,
        createdAt: new Date(),
      };

      const savedSearches = [...searchState.savedSearches, savedSearch];
      localStorage.setItem('diary-saved-searches', JSON.stringify(savedSearches));
      setSearchState(prev => ({ ...prev, savedSearches }));
    }
  }, [searchState]);

  // Load saved search
  const loadSavedSearch = useCallback((savedSearch: SavedSearch) => {
    setSearchState(prev => ({
      ...prev,
      query: savedSearch.query,
      filters: savedSearch.filters,
      sortBy: savedSearch.sortBy,
    }));
    onQueryChange?.(savedSearch.query);
  }, [onQueryChange]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    const { filters } = searchState;
    
    if (filters.dateRange?.start || filters.dateRange?.end) count++;
    if (filters.tags && filters.tags.length > 0) count++;
    if (filters.mood && filters.mood.length > 0) count++;
    if (filters.hasTitle !== undefined) count++;
    if (filters.favoriteOnly) count++;
    if (filters.contentLength && 
        (filters.contentLength.min > 0 || filters.contentLength.max < 10000)) count++;
    
    return count;
  }, [searchState.filters]);

  return (
    <Paper
      elevation={2}
      sx={{
        ...componentPatterns.entryCard(theme),
        mb: designTokens.spacing.lg / 8,
        ...animationUtils.respectsReducedMotion(
          animationPresets.cardHover(theme)
        ),
      }}
    >
      <Box sx={{ p: designTokens.spacing.md / 8 }}>
        {/* Main search bar */}
        <Box sx={{ position: 'relative' }}>
          <TextField
            fullWidth
            value={searchState.query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder={placeholder}
            variant="outlined"
            size={compact ? 'small' : 'medium'}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  {searchState.query && (
                    <IconButton
                      size="small"
                      onClick={() => handleQueryChange('')}
                      sx={animationPresets.iconButtonHover()}
                    >
                      <ClearIcon />
                    </IconButton>
                  )}
                </InputAdornment>
              ),
            }}
            sx={{
              ...componentPatterns.formField(theme),
              mb: 0,
            }}
          />

          {/* Search suggestions dropdown */}
          <Collapse in={showSuggestionDropdown && showSuggestions}>
            <Paper
              elevation={4}
              sx={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                zIndex: 1000,
                mt: 0.5,
                maxHeight: 200,
                overflow: 'auto',
                ...animationUtils.respectsReducedMotion(
                  animationUtils.createEntranceAnimation('fadeInDown', '200ms')
                ),
              }}
            >
              {searchState.suggestions.map((suggestion, index) => (
                <Box
                  key={index}
                  sx={{
                    p: 1.5,
                    cursor: 'pointer',
                    ...componentPatterns.navItem(theme),
                  }}
                  onClick={() => {
                    handleQueryChange(suggestion);
                    setShowSuggestionDropdown(false);
                  }}
                >
                  <Typography variant="body2">{suggestion}</Typography>
                </Box>
              ))}
            </Paper>
          </Collapse>
        </Box>

        {/* Control buttons */}
        <Box
          sx={{
            ...visualHierarchy.layout.spaceBetween(),
            mt: designTokens.spacing.sm / 8,
          }}
        >
          <Box sx={visualHierarchy.layout.row('sm')(theme)}>
            {showFilters && (
              <Badge badgeContent={activeFilterCount} color="primary">
                <Button
                  variant={filtersExpanded ? 'contained' : 'outlined'}
                  size="small"
                  startIcon={<FilterIcon />}
                  onClick={() => setFiltersExpanded(!filtersExpanded)}
                  sx={visualHierarchy.interactive.button.secondary(theme)}
                >
                  Filters
                </Button>
              </Badge>
            )}

            {showSorting && (
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <Select
                  value={sortOptions.indexOf(searchState.sortBy)}
                  onChange={(e) => handleSortChange(sortOptions[e.target.value as number])}
                  startAdornment={<SortIcon sx={{ mr: 1, fontSize: 16 }} />}
                  variant="outlined"
                >
                  {sortOptions.map((option, index) => (
                    <MenuItem key={index} value={index}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, value) => value && setViewMode(value)}
              size="small"
            >
              <ToggleButton value="list">
                <ViewListIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="grid">
                <ViewGridIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box sx={visualHierarchy.layout.row('xs')(theme)}>
            <Button
              size="small"
              onClick={saveSearch}
              disabled={!searchState.query.trim() && activeFilterCount === 0}
              sx={visualHierarchy.interactive.button.text(theme)}
            >
              Save
            </Button>
            <Button
              size="small"
              onClick={clearFilters}
              disabled={!searchState.query.trim() && activeFilterCount === 0}
              sx={visualHierarchy.interactive.button.text(theme)}
            >
              Clear
            </Button>
          </Box>
        </Box>

        {/* Advanced filters */}
        <Collapse in={filtersExpanded}>
          <Card
            variant="outlined"
            sx={{
              mt: designTokens.spacing.md / 8,
              ...visualHierarchy.containers.well(theme),
            }}
          >
            <CardContent>
              <Typography
                variant="subtitle2"
                sx={{
                  ...visualHierarchy.typography.cardTitle(theme),
                  mb: designTokens.spacing.md / 8,
                }}
              >
                Advanced Filters
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: designTokens.spacing.md / 8,
                }}
              >
                {/* Tags filter */}
                <FormControl size="small">
                  <Autocomplete
                    multiple
                    options={availableTags}
                    value={searchState.filters.tags || []}
                    onChange={(_, value) => handleFilterChange({ tags: value })}
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => (
                        <Chip
                          {...getTagProps({ index })}
                          key={option}
                          label={option}
                          size="small"
                          icon={<TagIcon />}
                        />
                      ))
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Tags"
                        placeholder="Select tags..."
                        size="small"
                      />
                    )}
                  />
                </FormControl>

                {/* Mood filter */}
                <FormControl size="small">
                  <Autocomplete
                    multiple
                    options={moodOptions}
                    value={searchState.filters.mood || []}
                    onChange={(_, value) => handleFilterChange({ mood: value })}
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => (
                        <Chip
                          {...getTagProps({ index })}
                          key={option}
                          label={option}
                          size="small"
                          icon={<MoodIcon />}
                        />
                      ))
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Mood"
                        placeholder="Select mood..."
                        size="small"
                      />
                    )}
                  />
                </FormControl>

                {/* Content length filter */}
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Content Length
                  </Typography>
                  <Slider
                    value={[
                      searchState.filters.contentLength?.min || 0,
                      searchState.filters.contentLength?.max || 10000
                    ]}
                    onChange={(_, value) => {
                      const [min, max] = value as number[];
                      handleFilterChange({ contentLength: { min, max } });
                    }}
                    min={0}
                    max={10000}
                    step={100}
                    valueLabelDisplay="auto"
                    size="small"
                  />
                </Box>

                {/* Toggle filters */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={searchState.filters.hasTitle || false}
                        onChange={(e) => handleFilterChange({ hasTitle: e.target.checked })}
                        size="small"
                      />
                    }
                    label="Has Title"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={searchState.filters.favoriteOnly || false}
                        onChange={(e) => handleFilterChange({ favoriteOnly: e.target.checked })}
                        size="small"
                      />
                    }
                    label="Favorites Only"
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Collapse>

        {/* Recent and saved searches */}
        {(searchState.recentSearches.length > 0 || searchState.savedSearches.length > 0) && (
          <Box sx={{ mt: designTokens.spacing.md / 8 }}>
            {searchState.recentSearches.length > 0 && (
              <Box sx={{ mb: designTokens.spacing.sm / 8 }}>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                  Recent Searches
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {searchState.recentSearches.slice(0, 5).map((search, index) => (
                    <Chip
                      key={index}
                      label={search}
                      size="small"
                      variant="outlined"
                      icon={<HistoryIcon />}
                      onClick={() => handleQueryChange(search)}
                      sx={animationPresets.buttonPress()}
                    />
                  ))}
                </Box>
              </Box>
            )}

            {searchState.savedSearches.length > 0 && (
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                  Saved Searches
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {searchState.savedSearches.map((search) => (
                    <Chip
                      key={search.id}
                      label={search.name}
                      size="small"
                      color="primary"
                      variant="outlined"
                      onClick={() => loadSavedSearch(search)}
                      onDelete={() => {
                        const filtered = searchState.savedSearches.filter(s => s.id !== search.id);
                        localStorage.setItem('diary-saved-searches', JSON.stringify(filtered));
                        setSearchState(prev => ({ ...prev, savedSearches: filtered }));
                      }}
                      sx={animationPresets.buttonPress()}
                    />
                  ))}
                </Box>
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default AdvancedSearch;