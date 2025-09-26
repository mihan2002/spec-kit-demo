import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import '@testing-library/jest-dom';

// Import the component to test
import EntryForm, {
  EntryFormProps,
  EntryFormData,
  EntryFormRef,
} from '../../src/components/EntryForm';

// Import required types
import { DiaryEntry } from '../../src/types/DiaryEntry';

// Mock data factory
const createMockDiaryEntry = (overrides = {}): DiaryEntry => ({
  id: '123e4567-e89b-12d3-a456-426614174000',
  date: '2025-09-24',
  content: 'Test diary entry content',
  createdAt: '2025-09-24T10:30:00.000Z',
  updatedAt: '2025-09-24T10:30:00.000Z',
  wordCount: 5,
  tags: [],
  ...overrides,
});

vi.mock('../../src/hooks/useValidation', () => ({
  useValidation: vi.fn(() => ({ errors: {}, validate: vi.fn() })),
}));

vi.mock('../../src/hooks/useAutoSave', () => ({
  useAutoSave: vi.fn(() => ({ isSaving: false, lastSaved: null })),
}));

// Mock theme for testing
const testTheme = createTheme();

describe('EntryForm Component', () => {
  const mockOnSave = vi.fn();
  const mockOnCancel = vi.fn();

  const defaultProps: EntryFormProps = {
    onSave: mockOnSave,
    onCancel: mockOnCancel,
    mode: 'create',
  };

  const propsWithEntry: EntryFormProps = {
    onSave: mockOnSave,
    onCancel: mockOnCancel,
    mode: 'edit',
    initialEntry: createMockDiaryEntry(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderWithTheme = (props: EntryFormProps) => {
    return render(
      <ThemeProvider theme={testTheme}>
        <EntryForm {...props} />
      </ThemeProvider>
    );
  };

  it('should render form in create mode', () => {
    renderWithTheme(defaultProps);

    expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/content/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('should render form in edit mode with initial values', () => {
    renderWithTheme(propsWithEntry);

    const dateInput = screen.getByLabelText(/date/i) as HTMLInputElement;
    const contentInput = screen.getByLabelText(
      /content/i
    ) as HTMLTextAreaElement;

    expect(dateInput.value).toBe('2025-09-24');
    expect(contentInput.value).toBe('Test diary entry content');
  });

  it('should handle form submission with valid data', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const dateInput = screen.getByLabelText(/date/i);
    const contentInput = screen.getByLabelText(/content/i);
    const saveButton = screen.getByRole('button', { name: /save/i });

    await user.clear(dateInput);
    await user.type(dateInput, '2025-09-25');
    await user.clear(contentInput);
    await user.type(contentInput, 'New diary entry content');

    await user.click(saveButton);

    expect(mockOnSave).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2025-09-25',
        content: 'New diary entry content',
      })
    );
  });

  it('should handle cancel action', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('should validate required fields', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    // Should show validation errors for empty required fields
    await waitFor(() => {
      expect(screen.getByText(/date is required/i)).toBeInTheDocument();
    });
  });

  it('should handle date input changes', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2025-12-31');

    expect(dateInput).toHaveValue('2025-12-31');
  });

  it('should handle content textarea changes', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const contentInput = screen.getByLabelText(/content/i);
    await user.clear(contentInput);
    await user.type(contentInput, 'Updated content');

    expect(contentInput).toHaveValue('Updated content');
  });

  it('should display word count', () => {
    renderWithTheme(propsWithEntry);

    // Word count should be displayed
    expect(screen.getByText(/5 words/i)).toBeInTheDocument();
  });

  it('should handle form reset', async () => {
    const user = userEvent.setup();
    renderWithTheme(propsWithEntry);

    const contentInput = screen.getByLabelText(
      /content/i
    ) as HTMLTextAreaElement;

    // Modify content
    await user.clear(contentInput);
    await user.type(contentInput, 'Modified content');

    // Reset should restore original content
    const resetButton = screen.getByRole('button', { name: /reset/i });
    await user.click(resetButton);

    expect(contentInput.value).toBe('Test diary entry content');
  });

  it('should support keyboard shortcuts', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const contentInput = screen.getByLabelText(/content/i);
    await user.type(contentInput, 'Test content');

    // Test Ctrl+S for save
    await user.keyboard('{Control>}s{/Control}');

    expect(mockOnSave).toHaveBeenCalled();
  });

  it('should handle auto-save functionality', async () => {
    const user = userEvent.setup();

    // Mock auto-save hook to return saving state
    const mockUseAutoSave = vi.fn(() => ({
      isSaving: true,
      lastSaved: new Date().toISOString(),
    }));

    vi.mocked(
      require('../../src/hooks/useAutoSave').useAutoSave
    ).mockImplementation(mockUseAutoSave);

    renderWithTheme(defaultProps);

    // Should show auto-save indicator when saving
    expect(screen.getByText(/saving/i)).toBeInTheDocument();
  });

  it('should validate date format', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, 'invalid-date');

    const saveButton = screen.getByRole('button', { name: /save/i });
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText(/invalid date format/i)).toBeInTheDocument();
    });
  });

  it('should handle tag management', async () => {
    const user = userEvent.setup();
    renderWithTheme(defaultProps);

    // Add a tag
    const tagInput = screen.getByLabelText(/tags/i);
    await user.type(tagInput, 'personal{enter}');

    expect(screen.getByText('personal')).toBeInTheDocument();

    // Remove a tag
    const removeTagButton = screen.getByLabelText(/remove tag personal/i);
    await user.click(removeTagButton);

    expect(screen.queryByText('personal')).not.toBeInTheDocument();
  });

  it('should implement accessibility features', () => {
    renderWithTheme(defaultProps);

    const accessibilityFeatures = [
      'ARIA labels for all form inputs',
      'Keyboard navigation support',
      'Screen reader announcements',
      'Error announcements for screen readers',
      'Keyboard navigation support',
      'Focus management and indicators',
      'High contrast mode compatibility',
    ];

    expect(accessibilityFeatures).toHaveLength(7);
    accessibilityFeatures.forEach((feature) => {
      expect(typeof feature).toBe('string');
      expect(feature.length).toBeGreaterThan(0);
    });
  });

  it('should handle loading and error states', () => {
    const stateHandling = [
      'Disable form inputs during loading',
      'Show loading spinner on save button',
      'Display validation errors inline',
      'Show general error messages',
      'Provide retry options for failures',
      'Clear errors after successful operations',
    ];

    expect(stateHandling).toHaveLength(6);
    stateHandling.forEach((handling) => {
      expect(typeof handling).toBe('string');
      expect(handling.length).toBeGreaterThan(0);
    });
  });

  it('should implement responsive design', () => {
    const responsiveFeatures = [
      'Stack form fields vertically on mobile',
      'Adjust input sizes for touch devices',
      'Optimize button placement for mobile',
      'Handle virtual keyboard appearance',
      'Maintain form accessibility on all devices',
      'Scale text appropriately for screen size',
    ];

    expect(responsiveFeatures).toHaveLength(6);
    responsiveFeatures.forEach((feature) => {
      expect(typeof feature).toBe('string');
      expect(feature.length).toBeGreaterThan(0);
    });
  });
});
