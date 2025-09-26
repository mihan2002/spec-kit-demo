# Component Contracts: Diary Entry CRUD Operations

## DiaryEntryService Interface

**Purpose**: Defines the contract for all diary entry data operations

```typescript
interface DiaryEntryService {
  // Create operations
  createEntry(
    entry: Omit<DiaryEntry, "id" | "createdAt" | "updatedAt">
  ): Promise<DiaryEntry>;

  // Read operations
  getAllEntries(): Promise<DiaryEntry[]>;
  getEntryById(id: string): Promise<DiaryEntry | null>;
  getEntriesByDateRange(
    startDate: string,
    endDate: string
  ): Promise<DiaryEntry[]>;
  getEntryByDate(date: string): Promise<DiaryEntry | null>;

  // Update operations
  updateEntry(
    id: string,
    updates: Partial<Pick<DiaryEntry, "content" | "date">>
  ): Promise<DiaryEntry>;

  // Delete operations
  deleteEntry(id: string): Promise<boolean>;
  deleteAllEntries(): Promise<boolean>;

  // Utility operations
  getEntryCount(): Promise<number>;
  searchEntries(query: string): Promise<DiaryEntry[]>;
  exportEntries(): Promise<string>; // JSON string for backup
  importEntries(jsonData: string): Promise<boolean>;
}
```

**Error Handling**:

- All methods must handle storage quota exceeded
- Invalid ID formats should throw validation errors
- Date format validation required for date parameters
- Import operations must validate data structure integrity

## Component Props Contracts

### DiaryEntryForm Component

```typescript
interface DiaryEntryFormProps {
  entry?: DiaryEntry; // Optional: for editing existing entry
  initialDate?: string; // Optional: default date for new entry
  onSave: (entry: DiaryEntry) => void; // Callback when entry saved
  onCancel: () => void; // Callback when form cancelled
  autoSave?: boolean; // Optional: enable auto-save (default: true)
  readOnly?: boolean; // Optional: read-only mode (default: false)
}
```

### DiaryEntryList Component

```typescript
interface DiaryEntryListProps {
  entries: DiaryEntry[]; // Array of entries to display
  sortBy: "newest" | "oldest"; // Sort order for entries
  onEntrySelect: (entry: DiaryEntry) => void; // Callback when entry selected
  onEntryDelete: (id: string) => void; // Callback when entry deleted
  loading?: boolean; // Optional: show loading state
  emptyMessage?: string; // Optional: message when no entries
}
```

### DiaryEntryCard Component

```typescript
interface DiaryEntryCardProps {
  entry: DiaryEntry; // Entry data to display
  compact?: boolean; // Optional: compact display mode
  showActions?: boolean; // Optional: show edit/delete actions
  onEdit?: (entry: DiaryEntry) => void; // Optional: edit callback
  onDelete?: (id: string) => void; // Optional: delete callback
  onClick?: (entry: DiaryEntry) => void; // Optional: click callback
}
```

### DatePicker Component

```typescript
interface DatePickerProps {
  selectedDate: string; // Currently selected date (ISO format)
  onDateChange: (date: string) => void; // Callback when date changes
  minDate?: string; // Optional: minimum selectable date
  maxDate?: string; // Optional: maximum selectable date
  highlightedDates?: string[]; // Optional: dates with entries
  disabled?: boolean; // Optional: disable interaction
}
```

## Custom Hooks Contracts

### useDiaryEntries Hook

```typescript
interface UseDiaryEntriesReturn {
  entries: DiaryEntry[];
  loading: boolean;
  error: string | null;
  createEntry: (
    entry: Omit<DiaryEntry, "id" | "createdAt" | "updatedAt">
  ) => Promise<DiaryEntry>;
  updateEntry: (
    id: string,
    updates: Partial<DiaryEntry>
  ) => Promise<DiaryEntry>;
  deleteEntry: (id: string) => Promise<void>;
  refreshEntries: () => Promise<void>;
}

function useDiaryEntries(): UseDiaryEntriesReturn;
```

### useLocalStorage Hook

```typescript
interface UseLocalStorageReturn<T> {
  value: T;
  setValue: (value: T) => void;
  loading: boolean;
  error: string | null;
  clear: () => void;
}

function useLocalStorage<T>(
  key: string,
  defaultValue: T
): UseLocalStorageReturn<T>;
```

### useAutoSave Hook

```typescript
interface UseAutoSaveOptions {
  delay?: number; // Debounce delay in milliseconds (default: 500)
  enabled?: boolean; // Enable/disable auto-save (default: true)
}

interface UseAutoSaveReturn {
  isDirty: boolean; // Whether there are unsaved changes
  isSaving: boolean; // Whether save is in progress
  saveNow: () => Promise<void>; // Force immediate save
  lastSaved: Date | null; // Timestamp of last successful save
}

function useAutoSave<T>(
  value: T,
  saveFunction: (value: T) => Promise<void>,
  options?: UseAutoSaveOptions
): UseAutoSaveReturn;
```

## Event Contracts

### DiaryEntry Events

```typescript
// Custom events dispatched by diary entry operations
interface DiaryEntryEvents {
  "diary:entry:created": CustomEvent<{ entry: DiaryEntry }>;
  "diary:entry:updated": CustomEvent<{ entry: DiaryEntry }>;
  "diary:entry:deleted": CustomEvent<{ entryId: string }>;
  "diary:entries:loaded": CustomEvent<{ count: number }>;
  "diary:storage:error": CustomEvent<{ error: Error; operation: string }>;
}
```

## Validation Contracts

### Entry Validation Rules

```typescript
interface EntryValidationRules {
  content: {
    required: true;
    minLength: 1;
    maxLength: 50000;
  };
  date: {
    required: true;
    format: "YYYY-MM-DD";
    range: {
      min: "1900-01-01";
      max: "2100-12-31";
    };
  };
  id: {
    format: "uuid-v4";
    immutable: true;
  };
}
```

### Form Validation Contract

```typescript
interface FormValidation {
  validate(entry: Partial<DiaryEntry>): ValidationResult;
  validateField(field: keyof DiaryEntry, value: any): FieldValidationResult;
}

interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string[]>;
}

interface FieldValidationResult {
  isValid: boolean;
  errors: string[];
}
```

## Storage Contracts

### LocalStorage Service Interface

```typescript
interface StorageService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
  getSize(): Promise<number>;
  getRemainingQuota(): Promise<number>;
}
```

### Migration Service Interface

```typescript
interface MigrationService {
  getCurrentVersion(): string;
  getLatestVersion(): string;
  needsMigration(): boolean;
  migrate(): Promise<boolean>;
  rollback(): Promise<boolean>;
}
```

## Testing Contracts

### Component Test Requirements

- All components must have unit tests with >90% coverage
- User interaction tests required for all interactive components
- Accessibility tests required (aria-labels, keyboard navigation)
- Responsive design tests for mobile/desktop breakpoints

### Integration Test Requirements

- Full CRUD workflow tests (create, read, update, delete entry)
- Auto-save functionality tests
- Error handling tests (storage quota, malformed data)
- Cross-browser compatibility tests

### Mock Service Contracts

```typescript
interface MockDiaryService extends DiaryEntryService {
  reset(): void; // Reset mock to initial state
  setError(operation: string, error: Error): void; // Simulate errors
  getCallHistory(): ServiceCall[]; // Get history of service calls
}
```
