/**
 * DiaryCollection interface and related types
 * Manages collections of diary entries with metadata
 */

import { DiaryEntry } from './DiaryEntry';

export interface DiaryCollection {
  /** Unique identifier for the collection */
  id: string;

  /** Name of the collection */
  name: string;

  /** Optional description of the collection */
  description?: string;

  /** Array of diary entry IDs in this collection */
  entryIds: string[];

  /** Timestamp when the collection was created */
  createdAt: Date;

  /** Timestamp when the collection was last updated */
  updatedAt: Date;

  /** Color theme for the collection */
  color: string;

  /** Whether the collection is archived */
  isArchived: boolean;

  /** Sort order for entries within the collection */
  sortBy: 'date' | 'title' | 'createdAt' | 'updatedAt';
  sortOrder: 'asc' | 'desc';
}

/**
 * Input type for creating a new collection
 */
export type CreateDiaryCollectionInput = Omit<
  DiaryCollection,
  'id' | 'createdAt' | 'updatedAt' | 'entryIds'
> & {
  entryIds?: string[];
};

/**
 * Input type for updating an existing collection
 */
export type UpdateDiaryCollectionInput = {
  id: string;
} & Partial<Omit<DiaryCollection, 'id' | 'createdAt' | 'updatedAt'>>;

/**
 * Collection with populated diary entries
 */
export interface PopulatedDiaryCollection
  extends Omit<DiaryCollection, 'entryIds'> {
  entries: DiaryEntry[];
}

/**
 * Collection statistics
 */
export interface DiaryCollectionStats {
  /** Total number of entries */
  totalEntries: number;

  /** Total word count */
  totalWords: number;

  /** Date range of entries */
  dateRange: {
    earliest: Date;
    latest: Date;
  };

  /** Most common tags */
  topTags: Array<{ tag: string; count: number }>;

  /** Entry count by month */
  entriesByMonth: Array<{ month: string; count: number }>;
}

/**
 * Collection view options
 */
export interface DiaryCollectionView {
  /** Display mode */
  viewMode: 'list' | 'grid' | 'timeline';

  /** Items per page for pagination */
  itemsPerPage: number;

  /** Show collection metadata */
  showMetadata: boolean;

  /** Show entry previews */
  showPreviews: boolean;

  /** Filter options */
  filters: {
    tags?: string[];
    dateRange?: {
      startDate: Date;
      endDate: Date;
    };
    searchQuery?: string;
  };
}

/**
 * Predefined collection types
 */
export const PREDEFINED_COLLECTIONS = {
  ALL_ENTRIES: 'all-entries',
  FAVORITES: 'favorites',
  RECENT: 'recent',
  DRAFTS: 'drafts',
  ARCHIVED: 'archived',
} as const;

export type PredefinedCollectionType =
  (typeof PREDEFINED_COLLECTIONS)[keyof typeof PREDEFINED_COLLECTIONS];

/**
 * Collection color theme options
 */
export const COLLECTION_COLORS = [
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#45B7D1', // Blue
  '#96CEB4', // Green
  '#FFEAA7', // Yellow
  '#DDA0DD', // Plum
  '#98D8C8', // Mint
  '#F7DC6F', // Light Yellow
  '#BB8FCE', // Light Purple
  '#85C1E9', // Light Blue
] as const;

export type CollectionColor = (typeof COLLECTION_COLORS)[number];

/**
 * Collection sharing configuration
 */
export interface DiaryCollectionShare {
  /** Unique share ID */
  shareId: string;

  /** Collection ID being shared */
  collectionId: string;

  /** Share permissions */
  permissions: {
    canView: boolean;
    canComment: boolean;
    canEdit: boolean;
  };

  /** Expiration date for the share */
  expiresAt?: Date;

  /** Password protection */
  passwordProtected: boolean;

  /** Share URL */
  shareUrl: string;

  /** Creation timestamp */
  createdAt: Date;
}

/**
 * Collection backup data structure
 */
export interface DiaryCollectionBackup {
  /** Backup metadata */
  metadata: {
    version: string;
    createdAt: Date;
    source: 'manual' | 'automatic';
  };

  /** Collection data */
  collections: DiaryCollection[];

  /** Entry data */
  entries: DiaryEntry[];

  /** Settings data */
  settings: Record<string, any>;
}
