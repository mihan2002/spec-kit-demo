/**
 * Component prop interfaces and related types
 * Defines props for all React components in the diary application
 */

import {
  DiaryEntry,
  DiaryEntrySearchFilters,
  DiaryEntrySortField,
  SortOrder,
} from './DiaryEntry';
import { DiarySettings } from './DiarySettings';
import {
  ReactNode,
  MouseEvent,
  KeyboardEvent,
  ChangeEvent,
  FormEvent,
} from 'react';

/**
 * Common UI component props
 */
export interface BaseProps {
  /** Custom CSS class name */
  className?: string;

  /** Test ID for testing */
  testId?: string;

  /** Whether the component is disabled */
  disabled?: boolean;

  /** Loading state */
  isLoading?: boolean;

  /** Child components */
  children?: ReactNode;
}

/**
 * App component props
 */
export interface DiaryAppProps extends BaseProps {
  /** Initial settings for the app */
  initialSettings?: DiarySettings;

  /** Development mode flag */
  isDevelopment?: boolean;

  /** Version information */
  version?: string;
}

/**
 * Entry form component props
 */
export interface EntryFormProps extends BaseProps {
  /** Existing entry to edit (null for new entry) */
  entry?: DiaryEntry | null;

  /** Called when form is submitted */
  onSave: (entry: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;

  /** Called when form is cancelled */
  onCancel: () => void;

  /** Auto-save functionality enabled */
  autoSave?: boolean;

  /** Validation errors */
  validationErrors?: Record<string, string>;

  /** Available tags for autocomplete */
  availableTags?: string[];

  /** Default tags to pre-fill */
  defaultTags?: string[];

  /** Form mode */
  mode?: 'create' | 'edit';
}

/**
 * Entry list component props
 */
export interface EntryListProps extends BaseProps {
  /** Array of diary entries to display */
  entries: DiaryEntry[];

  /** Currently selected entry ID */
  selectedEntryId?: string | null;

  /** Called when an entry is selected */
  onEntrySelect?: (entry: DiaryEntry) => void;

  /** Called when edit is requested */
  onEntryEdit?: (entry: DiaryEntry) => void;

  /** Called when delete is requested */
  onEntryDelete?: (entryId: string) => void;

  /** View mode for the list */
  viewMode?: 'list' | 'grid' | 'compact';

  /** Whether to show entry previews */
  showPreviews?: boolean;

  /** Whether to enable virtual scrolling */
  virtualScrolling?: boolean;

  /** Number of items per page */
  itemsPerPage?: number;

  /** Current sort configuration */
  sortBy?: DiaryEntrySortField;
  sortOrder?: SortOrder;

  /** Search/filter configuration */
  searchFilters?: DiaryEntrySearchFilters;
}

/**
 * Entry card component props
 */
export interface EntryCardProps extends BaseProps {
  /** The diary entry to display */
  entry: DiaryEntry;

  /** Whether the entry is selected */
  isSelected?: boolean;

  /** Whether to show entry content preview */
  showPreview?: boolean;

  /** Length of content preview */
  previewLength?: number;

  /** Display mode */
  variant?: 'default' | 'compact' | 'expanded';

  /** Click handlers */
  onClick?: (entry: DiaryEntry) => void;
  onEdit?: (entry: DiaryEntry) => void;
  onDelete?: (entryId: string) => void;

  /** Whether actions are visible */
  showActions?: boolean;

  /** Custom actions */
  customActions?: Array<{
    label: string;
    icon?: ReactNode;
    onClick: (entry: DiaryEntry) => void;
    disabled?: boolean;
  }>;
}

/**
 * Search bar component props
 */
export interface SearchBarProps extends BaseProps {
  /** Current search query */
  searchQuery: string;

  /** Called when search query changes */
  onSearchChange: (query: string) => void;

  /** Called when search is submitted */
  onSearchSubmit?: (query: string) => void;

  /** Called when filters change */
  onFilterChange?: (filters: DiaryEntrySearchFilters) => void;

  /** Available tags for filtering */
  availableTags?: string[];

  /** Currently selected tags */
  selectedTags?: string[];

  /** Placeholder text */
  placeholder?: string;

  /** Whether to show advanced filters */
  showFilters?: boolean;

  /** Search suggestions */
  suggestions?: string[];

  /** Recent searches */
  recentSearches?: string[];
}

/**
 * Tag manager component props
 */
export interface TagManagerProps extends BaseProps {
  /** Available tags */
  tags: string[];

  /** Currently selected tags */
  selectedTags: string[];

  /** Called when tag selection changes */
  onTagSelect: (tag: string, selected: boolean) => void;

  /** Called when a new tag is created */
  onTagCreate?: (tag: string) => void;

  /** Called when a tag is edited */
  onTagEdit?: (oldTag: string, newTag: string) => void;

  /** Called when a tag is deleted */
  onTagDelete?: (tag: string) => void;

  /** Whether creating tags is allowed */
  allowCreate?: boolean;

  /** Whether editing tags is allowed */
  allowEdit?: boolean;

  /** Whether deleting tags is allowed */
  allowDelete?: boolean;

  /** Maximum number of selectable tags */
  maxTags?: number;

  /** Tag suggestions based on usage */
  suggestions?: Array<{ tag: string; count: number }>;
}

/**
 * Entry editor component props
 */
export interface EntryEditorProps extends BaseProps {
  /** Entry to edit/view */
  entry: DiaryEntry | null;

  /** Whether in edit mode */
  isEditing?: boolean;

  /** Whether in read-only mode */
  readOnly?: boolean;

  /** Called when save is requested */
  onSave?: (entry: DiaryEntry) => void;

  /** Called when edit mode is toggled */
  onEdit?: () => void;

  /** Called when delete is requested */
  onDelete?: (entryId: string) => void;

  /** Called when editor is closed */
  onClose?: () => void;

  /** Auto-save configuration */
  autoSave?: {
    enabled: boolean;
    interval: number;
  };

  /** Whether to show metadata */
  showMetadata?: boolean;

  /** Available formatting options */
  formatOptions?: {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    lists: boolean;
    links: boolean;
    images: boolean;
  };
}

/**
 * Date picker component props
 */
export interface DatePickerProps extends BaseProps {
  /** Selected date value */
  value: Date | null;

  /** Called when date changes */
  onChange: (date: Date | null) => void;

  /** Minimum selectable date */
  minDate?: Date;

  /** Maximum selectable date */
  maxDate?: Date;

  /** Date format for display */
  format?: string;

  /** Placeholder text */
  placeholder?: string;

  /** Whether the field is required */
  required?: boolean;

  /** Error message */
  error?: string;

  /** Helper text */
  helperText?: string;
}

/**
 * Loading spinner component props
 */
export interface LoadingSpinnerProps extends BaseProps {
  /** Size of the spinner */
  size?: 'small' | 'medium' | 'large' | number;

  /** Color of the spinner */
  color?: 'primary' | 'secondary' | 'inherit' | string;

  /** Loading message */
  message?: string;

  /** Whether to show overlay */
  overlay?: boolean;

  /** Spinner variant */
  variant?: 'circular' | 'linear' | 'dots';
}

/**
 * Error boundary component props
 */
export interface ErrorBoundaryProps extends BaseProps {
  /** Fallback UI when error occurs */
  fallback?: ReactNode | ((error: Error) => ReactNode);

  /** Called when error occurs */
  onError?: (error: Error, errorInfo: any) => void;

  /** Whether to reset on props change */
  resetOnPropsChange?: boolean;

  /** Reset keys that trigger error reset */
  resetKeys?: Array<string | number>;
}

/**
 * Confirmation dialog component props
 */
export interface ConfirmationDialogProps extends BaseProps {
  /** Whether dialog is open */
  open: boolean;

  /** Called when dialog should close */
  onClose: () => void;

  /** Called when confirmed */
  onConfirm: () => void;

  /** Called when cancelled */
  onCancel?: () => void;

  /** Dialog title */
  title: string;

  /** Dialog message/content */
  message: ReactNode;

  /** Confirm button text */
  confirmText?: string;

  /** Cancel button text */
  cancelText?: string;

  /** Severity level */
  severity?: 'info' | 'warning' | 'error' | 'success';

  /** Whether to show loading state */
  loading?: boolean;
}

/**
 * Layout component props
 */
export interface LayoutProps extends BaseProps {
  /** Navigation items */
  navigationItems?: Array<{
    id: string;
    label: string;
    icon?: ReactNode;
    path: string;
    badge?: string | number;
  }>;

  /** User information */
  user?: {
    name?: string;
    avatar?: string;
  };

  /** App title */
  title?: string;

  /** Whether sidebar is collapsed */
  sidebarCollapsed?: boolean;

  /** Called when sidebar toggle is requested */
  onSidebarToggle?: () => void;

  /** Theme mode */
  themeMode?: 'light' | 'dark' | 'auto';

  /** Called when theme changes */
  onThemeChange?: (mode: 'light' | 'dark' | 'auto') => void;
}

/**
 * Settings panel component props
 */
export interface SettingsPanelProps extends BaseProps {
  /** Current settings */
  settings: DiarySettings;

  /** Called when settings change */
  onSettingsChange: (settings: Partial<DiarySettings>) => void;

  /** Called when settings are saved */
  onSave?: () => void;

  /** Called when settings are reset */
  onReset?: () => void;

  /** Validation errors */
  errors?: Record<string, string>;

  /** Available sections to show */
  sections?: Array<keyof DiarySettings>;

  /** Whether changes are pending */
  hasChanges?: boolean;
}

/**
 * Common event handler types
 */
export interface CommonEventHandlers {
  onClick?: (event: MouseEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyUp?: (event: KeyboardEvent) => void;
  onChange?: (event: ChangeEvent) => void;
  onSubmit?: (event: FormEvent) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

/**
 * Form field props
 */
export interface FormFieldProps extends BaseProps, CommonEventHandlers {
  /** Field name */
  name?: string;

  /** Field label */
  label?: string;

  /** Field value */
  value?: any;

  /** Whether field is required */
  required?: boolean;

  /** Error message */
  error?: string;

  /** Helper text */
  helperText?: string;

  /** Placeholder text */
  placeholder?: string;

  /** Field variant */
  variant?: 'outlined' | 'filled' | 'standard';

  /** Field size */
  size?: 'small' | 'medium' | 'large';
}

/**
 * Modal component props
 */
export interface ModalProps extends BaseProps {
  /** Whether modal is open */
  open: boolean;

  /** Called when modal should close */
  onClose: () => void;

  /** Modal title */
  title?: string;

  /** Modal size */
  size?: 'small' | 'medium' | 'large' | 'fullscreen';

  /** Whether to show backdrop */
  backdrop?: boolean;

  /** Whether clicking backdrop closes modal */
  backdropClose?: boolean;

  /** Whether to show close button */
  showCloseButton?: boolean;

  /** Z-index for modal */
  zIndex?: number;
}

/**
 * Toast notification props
 */
export interface ToastProps extends BaseProps {
  /** Toast message */
  message: string;

  /** Toast type */
  type?: 'success' | 'error' | 'warning' | 'info';

  /** Auto-hide duration in ms */
  duration?: number;

  /** Whether toast can be closed */
  closable?: boolean;

  /** Called when toast is closed */
  onClose?: () => void;

  /** Toast position */
  position?:
    | 'top-left'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-right'
    | 'top-center'
    | 'bottom-center';

  /** Action button */
  action?: {
    label: string;
    onClick: () => void;
  };
}
