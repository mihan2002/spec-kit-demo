/**
 * useFocusManagement Hook
 * 
 * Provides utilities for managing focus state, focus trapping in modals,
 * and restoring focus when components unmount. Essential for accessibility.
 * 
 * Features:
 * - Focus trapping for modal dialogs
 * - Focus restoration on component unmount
 * - Logical tab order management
 * - Focus visible handling for keyboard vs mouse users
 * - Integration with React components and Material-UI
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';

export interface UseFocusManagementOptions {
  /** Whether to trap focus within the container */
  trapFocus?: boolean;
  /** Whether to restore focus when unmounting */
  restoreFocus?: boolean;
  /** Initial element to focus when mounting */
  initialFocus?: HTMLElement | string;
  /** Element to return focus to on unmount */
  returnFocus?: HTMLElement;
}

export interface UseFocusManagementReturn {
  /** Ref to attach to the focus container */
  containerRef: React.RefObject<HTMLElement>;
  /** Manually focus the first focusable element */
  focusFirst: () => void;
  /** Manually focus the last focusable element */
  focusLast: () => void;
  /** Get all focusable elements in container */
  getFocusableElements: () => HTMLElement[];
  /** Check if element is focusable */
  isFocusable: (element: HTMLElement) => boolean;
}

const FOCUSABLE_ELEMENTS = [
  'a[href]',
  'area[href]',
  'input:not([disabled]):not([type="hidden"]):not([aria-hidden])',
  'select:not([disabled]):not([aria-hidden])',
  'textarea:not([disabled]):not([aria-hidden])',
  'button:not([disabled]):not([aria-hidden])',
  'iframe',
  'object',
  'embed',
  '[contenteditable]',
  '[tabindex]:not([tabindex^="-"])',
];

export function useFocusManagement(
  options: UseFocusManagementOptions = {}
): UseFocusManagementReturn {
  const {
    trapFocus = false,
    restoreFocus = true,
    initialFocus,
    returnFocus,
  } = options;

  const containerRef = useRef<HTMLElement>(null);
  const previouslyFocusedElement = useRef<HTMLElement | null>(null);

  // Get all focusable elements within container
  const getFocusableElements = useCallback((): HTMLElement[] => {
    if (!containerRef.current) return [];

    const elements = containerRef.current.querySelectorAll(
      FOCUSABLE_ELEMENTS.join(', ')
    );

    return Array.from(elements).filter((element) => {
      const htmlElement = element as HTMLElement;
      return (
        htmlElement.offsetWidth > 0 ||
        htmlElement.offsetHeight > 0 ||
        htmlElement === document.activeElement
      );
    }) as HTMLElement[];
  }, []);

  // Check if an element is focusable
  const isFocusable = useCallback((element: HTMLElement): boolean => {
    const focusableElements = getFocusableElements();
    return focusableElements.includes(element);
  }, [getFocusableElements]);

  // Focus the first focusable element
  const focusFirst = useCallback(() => {
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }
  }, [getFocusableElements]);

  // Focus the last focusable element
  const focusLast = useCallback(() => {
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      focusableElements[focusableElements.length - 1].focus();
    }
  }, [getFocusableElements]);

  // Handle initial focus
  useEffect(() => {
    if (!containerRef.current) return;

    // Store the previously focused element
    previouslyFocusedElement.current = document.activeElement as HTMLElement;

    // Set initial focus
    if (initialFocus) {
      let elementToFocus: HTMLElement | null = null;

      if (typeof initialFocus === 'string') {
        elementToFocus = containerRef.current.querySelector(initialFocus);
      } else {
        elementToFocus = initialFocus;
      }

      if (elementToFocus) {
        elementToFocus.focus();
      } else {
        focusFirst();
      }
    } else {
      focusFirst();
    }
  }, [initialFocus, focusFirst]);

  // Handle focus trapping
  useEffect(() => {
    if (!trapFocus || !containerRef.current) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        // Shift + Tab: move backwards
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: move forwards
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    const container = containerRef.current;
    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [trapFocus, getFocusableElements]);

  // Handle focus restoration on unmount
  useEffect(() => {
    return () => {
      if (restoreFocus && previouslyFocusedElement.current) {
        const elementToReturn = returnFocus || previouslyFocusedElement.current;
        
        // Delay focus restoration to avoid issues with React's batching
        setTimeout(() => {
          if (elementToReturn && document.contains(elementToReturn)) {
            elementToReturn.focus();
          }
        }, 0);
      }
    };
  }, [restoreFocus, returnFocus]);

  return {
    containerRef,
    focusFirst,
    focusLast,
    getFocusableElements,
    isFocusable,
  };
}

/**
 * Custom hook for managing focus visible state
 * Helps distinguish between mouse and keyboard focus
 */
export function useFocusVisible() {
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const hadKeyboardEvent = useRef(true);

  useEffect(() => {
    const handlePointerDown = () => {
      hadKeyboardEvent.current = false;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.altKey || event.ctrlKey) {
        return;
      }
      hadKeyboardEvent.current = true;
    };

    const handleFocus = () => {
      setIsFocusVisible(hadKeyboardEvent.current);
    };

    const handleBlur = () => {
      setIsFocusVisible(false);
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('focus', handleFocus, true);
    document.addEventListener('blur', handleBlur, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('focus', handleFocus, true);
      document.removeEventListener('blur', handleBlur, true);
    };
  }, []);

  return isFocusVisible;
}