/**
 * Optimized Entry Card Component for Virtual Scrolling
 *
 * A lightweight, memoized entry card component optimized for virtual scrolling.
 * Includes measuring capabilities and performance optimizations.
 */

import React, { memo, useRef, useEffect, forwardRef } from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Chip,
  IconButton,
  Box,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';
import { DiaryEntry } from '../types/DiaryEntry';

interface VirtualEntryCardProps {
  entry: DiaryEntry;
  index: number;
  style: React.CSSProperties;
  selected: boolean;
  isCurrentEntry: boolean;
  variant?: 'grid' | 'list';
  onClick: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  onSelectionChange: (selected: boolean) => void;
  onMeasure?: (index: number, height: number) => void;
}

const VirtualEntryCard = memo(
  forwardRef<HTMLDivElement, VirtualEntryCardProps>(
    (
      {
        entry,
        index,
        style,
        selected,
        isCurrentEntry,
        variant = 'list',
        onClick,
        onEdit,
        onDelete,
        onSelectionChange,
        onMeasure,
      },
      ref
    ) => {
      const cardRef = useRef<HTMLDivElement>(null);

      // Measure card height for virtual scrolling
      useEffect(() => {
        if (onMeasure && cardRef.current) {
          const resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
              onMeasure(index, entry.contentRect.height);
            }
          });

          resizeObserver.observe(cardRef.current);

          // Initial measurement
          onMeasure(index, cardRef.current.getBoundingClientRect().height);

          return () => {
            resizeObserver.disconnect();
          };
        }
      }, [index, onMeasure]);

      // Format date
      const formattedDate = new Date(entry.date).toLocaleDateString();

      // Truncate content for preview
      const previewContent =
        entry.content.length > 200
          ? `${entry.content.substring(0, 200)}...`
          : entry.content;

      return (
        <div
          ref={ref}
          style={{
            ...style,
            position: 'absolute',
            top: style.top,
            left: 0,
            right: 0,
            paddingBottom: 8,
          }}
        >
          <Card
            ref={cardRef}
            sx={{
              cursor: 'pointer',
              transition: 'all 0.2s ease-in-out',
              transform: selected ? 'scale(1.02)' : 'scale(1)',
              border: isCurrentEntry ? 2 : 1,
              borderColor: isCurrentEntry ? 'primary.main' : 'divider',
              '&:hover': {
                boxShadow: 3,
                transform: 'scale(1.01)',
              },
              ...(variant === 'list' && {
                display: 'flex',
                alignItems: 'center',
              }),
            }}
            onClick={onClick}
          >
            {/* Selection Checkbox */}
            <Box sx={{ position: 'absolute', top: 8, left: 8, zIndex: 1 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={selected}
                    onChange={(e) => {
                      e.stopPropagation();
                      onSelectionChange(e.target.checked);
                    }}
                  />
                }
                label=""
                sx={{ margin: 0 }}
              />
            </Box>

            <CardContent
              sx={{
                flex: 1,
                pt: variant === 'list' ? 1 : 4, // Account for checkbox
                pl: variant === 'list' ? 5 : 2,
              }}
            >
              {/* Header */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  mb: 1,
                }}
              >
                <Typography
                  variant="h6"
                  component="h3"
                  sx={{
                    fontWeight: isCurrentEntry ? 'bold' : 'medium',
                    flex: 1,
                    mr: 1,
                  }}
                >
                  {entry.title}
                </Typography>

                {/* Privacy indicator */}
                {entry.isPrivate && (
                  <VisibilityOffIcon
                    fontSize="small"
                    color="action"
                    sx={{ ml: 1 }}
                  />
                )}
              </Box>

              {/* Date */}
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {formattedDate}
              </Typography>

              {/* Content Preview */}
              {variant === 'grid' && (
                <Typography
                  variant="body2"
                  sx={{
                    mb: 2,
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {previewContent}
                </Typography>
              )}

              {variant === 'list' && (
                <Typography
                  variant="body2"
                  sx={{
                    mb: 1,
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {previewContent}
                </Typography>
              )}

              {/* Tags */}
              {entry.tags && entry.tags.length > 0 && (
                <Box sx={{ mb: 1 }}>
                  {entry.tags
                    .slice(0, variant === 'grid' ? 3 : 5)
                    .map((tag) => (
                      <Chip
                        key={tag}
                        label={tag}
                        size="small"
                        variant="outlined"
                        sx={{ mr: 0.5, mb: 0.5 }}
                      />
                    ))}
                  {entry.tags.length > (variant === 'grid' ? 3 : 5) && (
                    <Chip
                      label={`+${entry.tags.length - (variant === 'grid' ? 3 : 5)}`}
                      size="small"
                      variant="outlined"
                      sx={{ mr: 0.5, mb: 0.5 }}
                    />
                  )}
                </Box>
              )}
            </CardContent>

            {/* Actions */}
            <CardActions
              sx={{
                pt: 0,
                ...(variant === 'list' && { flexDirection: 'column' }),
              }}
            >
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(e);
                }}
                aria-label={`Edit ${entry.title}`}
              >
                <EditIcon fontSize="small" />
              </IconButton>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(e);
                }}
                aria-label={`Delete ${entry.title}`}
                color="error"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </CardActions>
          </Card>
        </div>
      );
    }
  )
);

VirtualEntryCard.displayName = 'VirtualEntryCard';

export { VirtualEntryCard };

// Optimized list component that uses virtual scrolling
interface VirtualizedEntryListProps {
  entries: DiaryEntry[];
  selectedEntries: Set<string>;
  currentEntryId?: string;
  onEntryClick: (entry: DiaryEntry) => void;
  onEntryEdit: (entry: DiaryEntry, e: React.MouseEvent) => void;
  onEntryDelete: (entry: DiaryEntry, e: React.MouseEvent) => void;
  onEntrySelection: (entryId: string, selected: boolean) => void;
  variant?: 'grid' | 'list';
  height: number;
  estimatedItemHeight?: number;
}

export const VirtualizedEntryList = memo<VirtualizedEntryListProps>(
  ({
    entries,
    selectedEntries,
    currentEntryId,
    onEntryClick,
    onEntryEdit,
    onEntryDelete,
    onEntrySelection,
    variant = 'list',
    height,
    estimatedItemHeight = variant === 'grid' ? 200 : 120,
  }) => {
    // Simple virtual scrolling implementation
    const containerRef = useRef<HTMLDivElement>(null);
    const [scrollTop, setScrollTop] = React.useState(0);

    const itemHeight = estimatedItemHeight;
    const visibleCount = Math.ceil(height / itemHeight) + 2; // Add buffer
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(startIndex + visibleCount, entries.length);

    const visibleItems = entries.slice(startIndex, endIndex);
    const totalHeight = entries.length * itemHeight;
    const offsetY = startIndex * itemHeight;

    const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
      setScrollTop(event.currentTarget.scrollTop);
    };

    return (
      <div
        ref={containerRef}
        style={{
          height,
          overflowY: 'auto',
        }}
        onScroll={handleScroll}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {visibleItems.map((entry, index) => (
            <VirtualEntryCard
              key={entry.id}
              entry={entry}
              index={startIndex + index}
              style={{
                top: offsetY + index * itemHeight,
              }}
              selected={selectedEntries.has(entry.id)}
              isCurrentEntry={currentEntryId === entry.id}
              variant={variant}
              onClick={() => onEntryClick(entry)}
              onEdit={(e) => onEntryEdit(entry, e)}
              onDelete={(e) => onEntryDelete(entry, e)}
              onSelectionChange={(selected) =>
                onEntrySelection(entry.id, selected)
              }
            />
          ))}
        </div>
      </div>
    );
  }
);

VirtualizedEntryList.displayName = 'VirtualizedEntryList';
