# Data Model: Simple Diary App

## Core Entities

### DiaryEntry

**Purpose**: Represents a single diary entry with associated metadata

**TypeScript Interface**:

```typescript
interface DiaryEntry {
  id: string; // UUID for unique identification
  date: string; // ISO 8601 date string (YYYY-MM-DD)
  content: string; // Diary entry text content
  createdAt: string; // ISO 8601 timestamp
  updatedAt: string; // ISO 8601 timestamp
  wordCount?: number; // Derived field for display purposes
}
```

**Field Descriptions**:

- `id`: Unique identifier using UUID v4 format
- `date`: Calendar date in ISO format for consistent sorting and filtering
- `content`: Raw text content with preserved line breaks
- `createdAt`: Creation timestamp for audit trail
- `updatedAt`: Last modification timestamp for sync tracking
- `wordCount`: Optional calculated field for entry statistics

**Validation Rules**:

- `id`: Must be valid UUID format, required, immutable after creation
- `date`: Must be valid ISO date format (YYYY-MM-DD), required
- `content`: String, required, minimum length 1 character, maximum 50,000 characters
- `createdAt`: Must be valid ISO timestamp, auto-generated on creation
- `updatedAt`: Must be valid ISO timestamp, auto-updated on modification
- `wordCount`: Non-negative integer, auto-calculated from content

**Business Rules**:

- One diary entry per date maximum (can be enforced or allow multiple with different IDs)
- Entries can be created for past or future dates
- Content should preserve formatting (line breaks, basic text structure)
- Deletion requires user confirmation

### DiaryCollection

**Purpose**: Root collection containing all diary entries with metadata

**TypeScript Interface**:

```typescript
interface DiaryCollection {
  version: string; // Schema version for migrations
  entries: DiaryEntry[]; // Array of all diary entries
  metadata: {
    totalEntries: number; // Cached count for performance
    lastBackup?: string; // ISO timestamp of last backup (if implemented)
    settings: DiarySettings; // User preferences
  };
}
```

**Field Descriptions**:

- `version`: Schema version for handling data migrations (starts at "1.0.0")
- `entries`: Complete collection of diary entries
- `metadata.totalEntries`: Cached count to avoid array length calculations
- `metadata.lastBackup`: Optional timestamp for future backup features
- `metadata.settings`: User configuration and preferences

### DiarySettings

**Purpose**: User preferences and application configuration

**TypeScript Interface**:

```typescript
interface DiarySettings {
  theme: "light" | "dark" | "system"; // UI theme preference
  dateFormat: "MM/DD/YYYY" | "DD/MM/YYYY" | "YYYY-MM-DD"; // Date display format
  autoSave: boolean; // Auto-save while typing
  confirmDelete: boolean; // Show confirmation on delete
  defaultSort: "newest" | "oldest"; // Default entry sorting
}
```

**Default Values**:

- `theme`: 'system'
- `dateFormat`: Browser locale default or 'MM/DD/YYYY'
- `autoSave`: true
- `confirmDelete`: true
- `defaultSort`: 'newest'

## Data Relationships

### Entry-to-Date Relationship

- **Type**: One-to-Many (one date can have multiple entries) or One-to-One (one entry per date)
- **Implementation**: Date field serves as logical grouping key
- **Sorting**: Primary sort by date (desc/asc), secondary by createdAt

### Collection-to-Entry Relationship

- **Type**: One-to-Many (collection contains many entries)
- **Implementation**: Array of entries within collection object
- **Constraints**: All entries must have unique IDs within collection

## State Transitions

### Entry Lifecycle

```
[Not Created] → [Draft] → [Saved] → [Edited] → [Saved] → [Deleted]
                   ↓         ↓         ↓         ↓
                [Auto-Save] [Auto-Save] [Auto-Save] [Confirm Delete]
```

**State Descriptions**:

- **Draft**: Entry being created but not yet saved
- **Saved**: Entry persisted to localStorage
- **Edited**: Existing entry being modified
- **Deleted**: Entry marked for removal (immediate or soft delete)

### Auto-Save Behavior

- Trigger: 500ms debounce after user stops typing
- Condition: Content length > 0 characters
- Action: Update existing entry or create new entry
- Feedback: Visual indicator showing save status

## Data Storage Schema

### LocalStorage Structure

```typescript
// Key: "diary-app-data"
// Value: Stringified DiaryCollection
{
  "version": "1.0.0",
  "entries": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "date": "2025-09-24",
      "content": "Today was a great day...",
      "createdAt": "2025-09-24T10:30:00.000Z",
      "updatedAt": "2025-09-24T10:30:00.000Z",
      "wordCount": 15
    }
  ],
  "metadata": {
    "totalEntries": 1,
    "settings": {
      "theme": "system",
      "dateFormat": "MM/DD/YYYY",
      "autoSave": true,
      "confirmDelete": true,
      "defaultSort": "newest"
    }
  }
}
```

### Migration Strategy

**Version 1.0.0 → 1.1.0**: Add new optional fields

- Preserve existing data structure
- Add default values for new fields
- Update version number

**Breaking Changes**: Require data export/import or transformation utility

## Performance Considerations

### Data Loading

- **Strategy**: Load all data on app initialization
- **Rationale**: Small dataset size, localStorage is synchronous
- **Optimization**: Lazy load entry content for large entries (future)

### Data Persistence

- **Strategy**: Immediate persistence on all changes
- **Debouncing**: Auto-save debounced to prevent excessive writes
- **Error Handling**: Retry logic for storage quota exceeded scenarios

### Search and Filtering

- **Implementation**: In-memory filtering of loaded entries
- **Indexing**: Date-based sorting with binary search (future optimization)
- **Full-text search**: Linear scan through content (acceptable for personal use)

## Validation and Error Handling

### Data Validation

- **Client-side**: TypeScript interfaces + runtime validation
- **Storage-level**: JSON schema validation before persistence
- **Migration**: Version-aware data structure validation

### Error Scenarios

- **Storage quota exceeded**: User notification + cleanup suggestions
- **Malformed data**: Attempt recovery + user notification
- **Date conflicts**: Allow multiple entries per date or merge prompts
- **Network unavailable**: Not applicable (localStorage only)

## Security and Privacy

### Data Protection

- **Encryption**: Not implemented (localStorage only accessible to same origin)
- **Privacy**: All data stored locally, never transmitted
- **Backup**: User-controlled export/import (future feature)
- **Deletion**: Complete removal from localStorage on user request

### Access Control

- **Single User**: No authentication required
- **Browser Security**: Relies on browser's same-origin policy
- **Incognito Mode**: Data not persisted (acceptable limitation)
