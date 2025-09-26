/**
 * SearchBar Component
 *
 * A comprehensive search input component for diary entries with advanced features.
 * Provides autocomplete, recent searches, advanced filters, and search suggestions.
 *
 * Features:
 * - Real-time search with debouncing
 * - Autocomplete with suggestions from entry titles and content
 * - Recent searches with local storage persistence
 * - Advanced filter toggles (tags, date range, privacy)
 * - Search history management
 * - Keyboard navigation and shortcuts
 * - Voice search support (optional)
 * - Search analytics and metrics
 * - Accessibility support
 * - Mobile-optimized interface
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
  TextField,
  InputAdornment,
  IconButton,
  Paper,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Typography,
  Chip,
  Button,
  Menu,
  MenuItem,
  Divider,
  Tooltip,
  Fade,
  FormControlLabel,
  Switch,
  Slider,
  Autocomplete,
  Badge,
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon,
  History as HistoryIcon,
  TrendingUp as TrendingIcon,
  Mic as MicIcon,
  Close as CloseIcon,
  Settings as SettingsIcon,
  BookmarkBorder as SavedSearchIcon,
  AccessTime as RecentIcon,
  Tag as TagIcon,
  DateRange as DateRangeIcon,
  Lock as PrivateIcon,
  Public as PublicIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
} from '@mui/icons-material';

// Types
import { DiaryEntry } from '../types/DiaryEntry';

// Hooks
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useDiaryEntries } from '../hooks/useDiaryEntries';

// Services
import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Utilities
import { textUtils } from '../utils/textUtils';
import { dateUtils } from '../utils/dateUtils';

// Search types
export interface SearchQuery {
  text: string;
  filters: SearchFilters;
  timestamp: Date;
}

export interface SearchFilters {
  tags: string[];
  dateRange?: {
    startDate: Date | null;
    endDate: Date | null;
  };
  isPrivate?: boolean | null;
  hasImages?: boolean;
  wordCount?: {
    min: number;
    max: number;
  };
  mood?: string[];
}

export interface SearchSuggestion {
  type: 'recent' | 'popular' | 'entry' | 'tag' | 'content';
  text: string;
  count?: number;
  entry?: DiaryEntry;
  highlighted?: string;
}

// Component props
export interface SearchBarProps {
  onSearch: (query: string, filters?: SearchFilters) => void;
  onFilterChange?: (filters: SearchFilters) => void;
  placeholder?: string;
  initialQuery?: string;
  initialFilters?: SearchFilters;
  showAdvancedFilters?: boolean;
  showRecentSearches?: boolean;
  showSuggestions?: boolean;
  maxSuggestions?: number;
  maxRecentSearches?: number;
  debounceMs?: number;
  className?: string;
}

// Constants
const DEFAULT_DEBOUNCE_MS = 300;
const MAX_RECENT_SEARCHES = 10;
const MAX_SUGGESTIONS = 8;
const MIN_SEARCH_LENGTH = 2;

/**
 * SearchBar - Comprehensive search component for diary entries
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  onFilterChange,
  placeholder = 'Search entries...',
  initialQuery = '',
  initialFilters = {
    tags: [],
    dateRange: { startDate: null, endDate: null },
    isPrivate: null,
    hasImages: false,
    wordCount: { min: 0, max: 10000 },
    mood: [],
  },
  showAdvancedFilters = true,
  showRecentSearches = true,
  showSuggestions = true,
  maxSuggestions = MAX_SUGGESTIONS,
  maxRecentSearches = MAX_RECENT_SEARCHES,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  className = '',
}) => {
  // Services
  const errorService = useRef(ErrorHandlingService.getInstance()).current;

  // Hooks
  const { entries, searchEntries } = useDiaryEntries();
  const [recentSearches, setRecentSearches] = useLocalStorage<SearchQuery[]>(
    'diary-recent-searches',
    []
  );
  const [savedSearches, setSavedSearches] = useLocalStorage<SearchQuery[]>(
    'diary-saved-searches',
    []
  );
  const [searchHistory, setSearchHistory] = useLocalStorage<string[]>(
    'diary-search-history',
    []
  );

  // State
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [showSuggestions, setShowSuggestionsList] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [filterMenuAnchor, setFilterMenuAnchor] = useState<HTMLElement | null>(
    null
  );
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [isVoiceSearching, setIsVoiceSearching] = useState(false);

  // Refs
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  // Voice search support check
  const supportsVoiceSearch = useMemo(() => {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  }, []);

  // Extract tags from all entries
  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    entries.forEach((entry) => {
      entry.tags?.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [entries]);

  // Extract moods from all entries
  const availableMoods = useMemo(() => {
    const moodSet = new Set<string>();
    entries.forEach((entry) => {
      if (entry.mood) moodSet.add(entry.mood);
    });
    return Array.from(moodSet).sort();
  }, [entries]);

  // Generate search suggestions
  const generateSuggestions = useCallback(
    (searchText: string): SearchSuggestion[] => {
      if (searchText.length < MIN_SEARCH_LENGTH) {
        return recentSearches.slice(0, maxSuggestions).map((search) => ({
          type: 'recent',
          text: search.text,
          highlighted: search.text,
        }));
      }

      const suggestions: SearchSuggestion[] = [];
      const lowerQuery = searchText.toLowerCase();

      // Recent searches that match
      recentSearches
        .filter((search) => search.text.toLowerCase().includes(lowerQuery))
        .slice(0, 3)
        .forEach((search) => {
          suggestions.push({
            type: 'recent',
            text: search.text,
            highlighted: textUtils.highlightText(search.text, searchText),
          });
        });

      // Entry titles that match
      entries
        .filter((entry) => entry.title.toLowerCase().includes(lowerQuery))
        .slice(0, 3)
        .forEach((entry) => {
          suggestions.push({
            type: 'entry',
            text: entry.title,
            entry,
            highlighted: textUtils.highlightText(entry.title, searchText),
          });
        });

      // Tags that match
      availableTags
        .filter((tag) => tag.toLowerCase().includes(lowerQuery))
        .slice(0, 2)
        .forEach((tag) => {
          suggestions.push({
            type: 'tag',
            text: `#${tag}`,
            highlighted: `#${textUtils.highlightText(tag, searchText)}`,
          });
        });

      // Content matches
      entries
        .filter(
          (entry) =>
            entry.content.toLowerCase().includes(lowerQuery) &&
            !entry.title.toLowerCase().includes(lowerQuery)
        )
        .slice(0, 2)
        .forEach((entry) => {
          const contentMatch = textUtils.extractSearchSnippet(
            entry.content,
            searchText
          );
          suggestions.push({
            type: 'content',
            text: contentMatch,
            entry,
            highlighted: textUtils.highlightText(contentMatch, searchText),
          });
        });

      return suggestions.slice(0, maxSuggestions);
    },
    [recentSearches, entries, availableTags, maxSuggestions]
  );

  // Update suggestions when query changes
  useEffect(() => {
    if (
      showSuggestions &&
      (query.length >= MIN_SEARCH_LENGTH || recentSearches.length > 0)
    ) {
      const newSuggestions = generateSuggestions(query);
      setSuggestions(newSuggestions);
    } else {
      setSuggestions([]);
    }
  }, [query, showSuggestions, generateSuggestions, recentSearches.length]);

  // Debounced search
  const debouncedSearch = useCallback(
    (searchQuery: string, searchFilters: SearchFilters) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        onSearch(searchQuery, searchFilters);

        // Add to search history if not empty and not duplicate
        if (searchQuery.trim() && !searchHistory.includes(searchQuery)) {
          setSearchHistory((prev) => [searchQuery, ...prev.slice(0, 49)]); // Keep last 50
        }
      }, debounceMs);
    },
    [onSearch, debounceMs, searchHistory, setSearchHistory]
  );

  // Handle input change
  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      setQuery(value);
      setSelectedSuggestionIndex(-1);

      if (
        value.trim() ||
        Object.keys(filters).some((key) => {
          const filterValue = filters[key as keyof SearchFilters];
          return Array.isArray(filterValue)
            ? filterValue.length > 0
            : filterValue !== null && filterValue !== undefined;
        })
      ) {
        debouncedSearch(value, filters);
      }
    },
    [filters, debouncedSearch]
  );

  // Handle search submit
  const handleSearch = useCallback(
    (searchText?: string, useFilters?: SearchFilters) => {
      const finalQuery = searchText || query;
      const finalFilters = useFilters || filters;

      setIsSearching(true);

      try {
        onSearch(finalQuery, finalFilters);

        // Add to recent searches
        if (finalQuery.trim()) {
          const newSearch: SearchQuery = {
            text: finalQuery,
            filters: finalFilters,
            timestamp: new Date(),
          };

          setRecentSearches((prev) => {
            const filtered = prev.filter(
              (search) => search.text !== finalQuery
            );
            return [newSearch, ...filtered].slice(0, maxRecentSearches);
          });
        }

        setShowSuggestionsList(false);
        setShowHistory(false);
        inputRef.current?.blur();
      } catch (error) {
        errorService.handleError(
          error instanceof Error ? error : new Error('Search failed'),
          ErrorSeverity.MEDIUM,
          ErrorCategory.SEARCH,
          { component: 'SearchBar', query: finalQuery }
        );
      } finally {
        setIsSearching(false);
      }
    },
    [
      query,
      filters,
      onSearch,
      maxRecentSearches,
      setRecentSearches,
      errorService,
    ]
  );

  // Handle suggestion selection
  const handleSuggestionClick = useCallback(
    (suggestion: SearchSuggestion) => {
      let searchText = suggestion.text;

      // Clean up tag suggestions
      if (suggestion.type === 'tag' && searchText.startsWith('#')) {
        searchText = searchText.slice(1);
        setFilters((prev) => ({
          ...prev,
          tags: [...prev.tags, searchText],
        }));
        searchText = '';
      }

      setQuery(searchText);
      handleSearch(searchText, filters);
    },
    [filters, handleSearch]
  );

  // Handle filter changes
  const handleFilterChange = useCallback(
    (newFilters: Partial<SearchFilters>) => {
      const updatedFilters = { ...filters, ...newFilters };
      setFilters(updatedFilters);
      onFilterChange?.(updatedFilters);
      debouncedSearch(query, updatedFilters);
    },
    [filters, onFilterChange, query, debouncedSearch]
  );

  // Clear search
  const handleClear = useCallback(() => {
    setQuery('');
    const clearedFilters: SearchFilters = {
      tags: [],
      dateRange: { startDate: null, endDate: null },
      isPrivate: null,
      hasImages: false,
      wordCount: { min: 0, max: 10000 },
      mood: [],
    };
    setFilters(clearedFilters);
    onSearch('', clearedFilters);
    onFilterChange?.(clearedFilters);
    inputRef.current?.focus();
  }, [onSearch, onFilterChange]);

  // Voice search
  const handleVoiceSearch = useCallback(() => {
    if (!supportsVoiceSearch) return;

    setIsVoiceSearching(true);

    const SpeechRecognition =
      window.webkitSpeechRecognition || window.SpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      handleSearch(transcript);
    };

    recognition.onerror = (event) => {
      errorService.handleError(
        new Error(`Voice search error: ${event.error}`),
        ErrorSeverity.LOW,
        ErrorCategory.SEARCH,
        { component: 'SearchBar', feature: 'voiceSearch' }
      );
    };

    recognition.onend = () => {
      setIsVoiceSearching(false);
    };

    recognition.start();
  }, [supportsVoiceSearch, handleSearch, errorService]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (!showSuggestions || suggestions.length === 0) {
        if (event.key === 'Enter') {
          event.preventDefault();
          handleSearch();
        }
        return;
      }

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          setSelectedSuggestionIndex((prev) =>
            prev < suggestions.length - 1 ? prev + 1 : 0
          );
          break;

        case 'ArrowUp':
          event.preventDefault();
          setSelectedSuggestionIndex((prev) =>
            prev > 0 ? prev - 1 : suggestions.length - 1
          );
          break;

        case 'Enter':
          event.preventDefault();
          if (selectedSuggestionIndex >= 0) {
            handleSuggestionClick(suggestions[selectedSuggestionIndex]);
          } else {
            handleSearch();
          }
          break;

        case 'Escape':
          setShowSuggestionsList(false);
          setSelectedSuggestionIndex(-1);
          break;
      }
    },
    [
      showSuggestions,
      suggestions,
      selectedSuggestionIndex,
      handleSearch,
      handleSuggestionClick,
    ]
  );

  // Focus and blur handlers
  const handleFocus = useCallback(() => {
    setShowSuggestionsList(true);
    if (showRecentSearches || query.length >= MIN_SEARCH_LENGTH) {
      const newSuggestions = generateSuggestions(query);
      setSuggestions(newSuggestions);
    }
  }, [showRecentSearches, query, generateSuggestions]);

  const handleBlur = useCallback(() => {
    // Delay hiding suggestions to allow clicks
    setTimeout(() => {
      setShowSuggestionsList(false);
      setSelectedSuggestionIndex(-1);
    }, 200);
  }, []);

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.tags.length > 0) count++;
    if (filters.dateRange?.startDate || filters.dateRange?.endDate) count++;
    if (filters.isPrivate !== null) count++;
    if (filters.hasImages) count++;
    if (filters.mood && filters.mood.length > 0) count++;
    return count;
  }, [filters]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return (
    <Box className={className} sx={{ position: 'relative' }}>
      {/* Main Search Input */}
      <TextField
        inputRef={inputRef}
        fullWidth
        placeholder={placeholder}
        value={query}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        aria-label="Search diary entries"
        aria-describedby="search-help-text"
        role="searchbox"
        aria-expanded={showSuggestions}
        aria-controls={showSuggestions ? 'search-suggestions' : undefined}
        aria-autocomplete="list"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color={isSearching ? 'primary' : 'action'} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {/* Voice Search */}
                {supportsVoiceSearch && (
                  <Tooltip title="Voice search">
                    <IconButton
                      size="small"
                      onClick={handleVoiceSearch}
                      disabled={isVoiceSearching}
                      color={isVoiceSearching ? 'primary' : 'default'}
                      aria-label={
                        isVoiceSearching
                          ? 'Listening for voice input'
                          : 'Start voice search'
                      }
                      aria-pressed={isVoiceSearching}
                    >
                      <MicIcon />
                    </IconButton>
                  </Tooltip>
                )}

                {/* Filter Toggle */}
                {showAdvancedFilters && (
                  <Tooltip title="Filters">
                    <IconButton
                      size="small"
                      onClick={(e) => setFilterMenuAnchor(e.currentTarget)}
                    >
                      <Badge badgeContent={activeFiltersCount} color="primary">
                        <FilterIcon />
                      </Badge>
                    </IconButton>
                  </Tooltip>
                )}

                {/* History */}
                {showRecentSearches && (
                  <Tooltip title="Recent searches">
                    <IconButton
                      size="small"
                      onClick={() => setShowHistory(!showHistory)}
                    >
                      <HistoryIcon />
                    </IconButton>
                  </Tooltip>
                )}

                {/* Clear */}
                {(query || activeFiltersCount > 0) && (
                  <Tooltip title="Clear">
                    <IconButton size="small" onClick={handleClear}>
                      <ClearIcon />
                    </IconButton>
                  </Tooltip>
                )}
              </Box>
            </InputAdornment>
          ),
        }}
        sx={{ '& .MuiInputBase-root': { borderRadius: 2 } }}
      />

      {/* Active Filters Display */}
      {activeFiltersCount > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
          {filters.tags.map((tag) => (
            <Chip
              key={tag}
              label={`#${tag}`}
              size="small"
              onDelete={() =>
                handleFilterChange({
                  tags: filters.tags.filter((t) => t !== tag),
                })
              }
              color="primary"
              variant="outlined"
            />
          ))}
          {filters.isPrivate !== null && (
            <Chip
              label={filters.isPrivate ? 'Private' : 'Public'}
              size="small"
              onDelete={() => handleFilterChange({ isPrivate: null })}
              icon={filters.isPrivate ? <PrivateIcon /> : <PublicIcon />}
              color="primary"
              variant="outlined"
            />
          )}
          {filters.hasImages && (
            <Chip
              label="Has images"
              size="small"
              onDelete={() => handleFilterChange({ hasImages: false })}
              color="primary"
              variant="outlined"
            />
          )}
          {filters.mood && filters.mood.length > 0 && (
            <Chip
              label={`Mood: ${filters.mood.join(', ')}`}
              size="small"
              onDelete={() => handleFilterChange({ mood: [] })}
              color="primary"
              variant="outlined"
            />
          )}
        </Box>
      )}

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <Fade in={showSuggestions}>
          <Paper
            ref={suggestionsRef}
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              zIndex: 1300,
              mt: 0.5,
              maxHeight: 300,
              overflow: 'auto',
              boxShadow: 3,
            }}
          >
            <List dense>
              {suggestions.map((suggestion, index) => (
                <ListItemButton
                  key={`${suggestion.type}-${index}`}
                  selected={selectedSuggestionIndex === index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  sx={{ py: 1 }}
                >
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    {suggestion.type === 'recent' && (
                      <RecentIcon fontSize="small" />
                    )}
                    {suggestion.type === 'popular' && (
                      <TrendingIcon fontSize="small" />
                    )}
                    {suggestion.type === 'entry' && (
                      <SearchIcon fontSize="small" />
                    )}
                    {suggestion.type === 'tag' && <TagIcon fontSize="small" />}
                    {suggestion.type === 'content' && (
                      <SearchIcon fontSize="small" />
                    )}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box
                        dangerouslySetInnerHTML={{
                          __html: suggestion.highlighted || suggestion.text,
                        }}
                      />
                    }
                    secondary={
                      suggestion.entry ? (
                        <Typography variant="caption" color="text.secondary">
                          {dateUtils.formatRelative(suggestion.entry.date)}
                        </Typography>
                      ) : suggestion.type === 'recent' ? (
                        <Typography variant="caption" color="text.secondary">
                          Recent search
                        </Typography>
                      ) : null
                    }
                  />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        </Fade>
      )}

      {/* Filter Menu */}
      <Menu
        anchorEl={filterMenuAnchor}
        open={Boolean(filterMenuAnchor)}
        onClose={() => setFilterMenuAnchor(null)}
        PaperProps={{ sx: { minWidth: 350, maxHeight: 500 } }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Search Filters
          </Typography>

          {/* Tags Filter */}
          <Typography variant="body2" sx={{ mb: 1, mt: 2 }}>
            Tags
          </Typography>
          <Autocomplete
            multiple
            size="small"
            options={availableTags}
            value={filters.tags}
            onChange={(_, newValue) => handleFilterChange({ tags: newValue })}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Select tags..."
                variant="outlined"
                size="small"
              />
            )}
            renderTags={(tags, getTagProps) =>
              tags.map((tag, index) => (
                <Chip
                  key={index}
                  label={tag}
                  size="small"
                  {...getTagProps({ index })}
                />
              ))
            }
            sx={{ mb: 2 }}
          />

          {/* Privacy Filter */}
          <Typography variant="body2" sx={{ mb: 1 }}>
            Privacy
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
            <Button
              size="small"
              variant={filters.isPrivate === null ? 'contained' : 'outlined'}
              onClick={() => handleFilterChange({ isPrivate: null })}
            >
              All
            </Button>
            <Button
              size="small"
              variant={filters.isPrivate === false ? 'contained' : 'outlined'}
              onClick={() => handleFilterChange({ isPrivate: false })}
              startIcon={<PublicIcon />}
            >
              Public
            </Button>
            <Button
              size="small"
              variant={filters.isPrivate === true ? 'contained' : 'outlined'}
              onClick={() => handleFilterChange({ isPrivate: true })}
              startIcon={<PrivateIcon />}
            >
              Private
            </Button>
          </Box>

          {/* Mood Filter */}
          <Typography variant="body2" sx={{ mb: 1 }}>
            Mood
          </Typography>
          <Autocomplete
            multiple
            size="small"
            options={availableMoods}
            value={filters.mood || []}
            onChange={(_, newValue) => handleFilterChange({ mood: newValue })}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Select moods..."
                variant="outlined"
                size="small"
              />
            )}
            sx={{ mb: 2 }}
          />

          {/* Content Filters */}
          <FormControlLabel
            control={
              <Switch
                checked={filters.hasImages || false}
                onChange={(e) =>
                  handleFilterChange({ hasImages: e.target.checked })
                }
                size="small"
              />
            }
            label="Has images"
            sx={{ mb: 1 }}
          />

          {/* Word Count Filter */}
          <Typography variant="body2" sx={{ mb: 1 }}>
            Word Count: {filters.wordCount?.min} - {filters.wordCount?.max}
          </Typography>
          <Slider
            value={[
              filters.wordCount?.min || 0,
              filters.wordCount?.max || 10000,
            ]}
            onChange={(_, newValue) => {
              const [min, max] = newValue as number[];
              handleFilterChange({ wordCount: { min, max } });
            }}
            min={0}
            max={10000}
            step={50}
            valueLabelDisplay="auto"
            size="small"
            sx={{ mb: 2 }}
          />

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              size="small"
              onClick={() => {
                const clearedFilters: SearchFilters = {
                  tags: [],
                  dateRange: { startDate: null, endDate: null },
                  isPrivate: null,
                  hasImages: false,
                  wordCount: { min: 0, max: 10000 },
                  mood: [],
                };
                handleFilterChange(clearedFilters);
              }}
            >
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

      {/* Search History */}
      {showHistory && recentSearches.length > 0 && (
        <Paper
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1300,
            mt: 0.5,
            maxHeight: 200,
            overflow: 'auto',
            boxShadow: 3,
          }}
        >
          <List dense>
            <ListItem>
              <ListItemText
                primary="Recent Searches"
                primaryTypographyProps={{ variant: 'subtitle2' }}
              />
              <Button
                size="small"
                onClick={() => {
                  setRecentSearches([]);
                  setShowHistory(false);
                }}
              >
                Clear
              </Button>
            </ListItem>
            <Divider />
            {recentSearches.map((search, index) => (
              <ListItemButton
                key={index}
                onClick={() => {
                  setQuery(search.text);
                  setFilters(search.filters);
                  handleSearch(search.text, search.filters);
                  setShowHistory(false);
                }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}>
                  <HistoryIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={search.text || 'Advanced search'}
                  secondary={dateUtils.formatRelative(search.timestamp)}
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
};

export default SearchBar;
