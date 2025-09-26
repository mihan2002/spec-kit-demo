import { useState, useMemo, useCallback, useEffect } from 'react';

export interface UseDateNavigationOptions {
  initialDate?: Date;
  dateFormat?: string;
  minDate?: Date;
  maxDate?: Date;
  onDateChange?: (date: Date) => void;
}

export interface UseDateNavigationReturn {
  currentDate: Date;
  displayDate: string;
  canGoNext: boolean;
  canGoPrevious: boolean;
  goToNext: () => void;
  goToPrevious: () => void;
  goToToday: () => void;
  goToDate: (date: Date) => void;
  getDateRange: (days: number) => Date[];
  isToday: boolean;
  formatDate: (date: Date, format?: string) => string;
}

export function useDateNavigation(
  options: UseDateNavigationOptions = {}
): UseDateNavigationReturn {
  const {
    initialDate = new Date(),
    dateFormat = 'MM/DD/YYYY',
    minDate,
    maxDate,
    onDateChange,
  } = options;

  const [currentDate, setCurrentDate] = useState<Date>(initialDate);

  // Format date helper
  const formatDate = useCallback(
    (date: Date, format: string = dateFormat): string => {
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];

      switch (format) {
        case 'MM/DD/YYYY':
          return `${month}/${day}/${year}`;
        case 'DD/MM/YYYY':
          return `${day}/${month}/${year}`;
        case 'YYYY-MM-DD':
          return `${year}-${month}-${day}`;
        case 'MMM DD, YYYY':
          return `${monthNames[date.getMonth()]} ${day}, ${year}`;
        case 'DD MMM YYYY':
          return `${day} ${monthNames[date.getMonth()]} ${year}`;
        default:
          return `${month}/${day}/${year}`;
      }
    },
    [dateFormat]
  );

  // Computed values
  const displayDate = useMemo(
    () => formatDate(currentDate),
    [currentDate, formatDate]
  );

  const canGoNext = useMemo(() => {
    if (!maxDate) return true;
    const nextDay = new Date(currentDate);
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay <= maxDate;
  }, [currentDate, maxDate]);

  const canGoPrevious = useMemo(() => {
    if (!minDate) return true;
    const previousDay = new Date(currentDate);
    previousDay.setDate(previousDay.getDate() - 1);
    return previousDay >= minDate;
  }, [currentDate, minDate]);

  const isToday = useMemo(() => {
    const today = new Date();
    return currentDate.toDateString() === today.toDateString();
  }, [currentDate]);

  // Navigation functions
  const goToNext = useCallback(() => {
    if (canGoNext) {
      const nextDate = new Date(currentDate);
      nextDate.setDate(nextDate.getDate() + 1);
      setCurrentDate(nextDate);
    }
  }, [currentDate, canGoNext]);

  const goToPrevious = useCallback(() => {
    if (canGoPrevious) {
      const previousDate = new Date(currentDate);
      previousDate.setDate(previousDate.getDate() - 1);
      setCurrentDate(previousDate);
    }
  }, [currentDate, canGoPrevious]);

  const goToToday = useCallback(() => {
    const today = new Date();

    // Check if today is within bounds
    if (minDate && today < minDate) return;
    if (maxDate && today > maxDate) return;

    setCurrentDate(today);
  }, [minDate, maxDate]);

  const goToDate = useCallback(
    (date: Date) => {
      // Check if date is within bounds
      if (minDate && date < minDate) return;
      if (maxDate && date > maxDate) return;

      setCurrentDate(date);
    },
    [minDate, maxDate]
  );

  const getDateRange = useCallback(
    (days: number): Date[] => {
      const dates: Date[] = [];
      const startDate = new Date(currentDate);
      startDate.setDate(startDate.getDate() - Math.floor(days / 2));

      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        dates.push(date);
      }

      return dates;
    },
    [currentDate]
  );

  // Effect to call onDateChange when currentDate changes (but not on initialization)
  useEffect(() => {
    if (onDateChange && currentDate !== initialDate) {
      onDateChange(currentDate);
    }
  }, [currentDate, onDateChange]); // Intentionally excluding initialDate to prevent initial call

  return {
    currentDate,
    displayDate,
    canGoNext,
    canGoPrevious,
    goToNext,
    goToPrevious,
    goToToday,
    goToDate,
    getDateRange,
    isToday,
    formatDate,
  };
}
