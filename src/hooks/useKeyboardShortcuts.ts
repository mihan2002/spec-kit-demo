import { useEffect, useRef, useCallback } from 'react';

export interface KeyboardShortcut {
  key: string;
  callback: () => void;
  description?: string;
}

export interface UseKeyboardShortcutsOptions {
  preventDefault?: boolean;
  stopPropagation?: boolean;
  enabled?: boolean;
  target?: HTMLElement | Document | Window;
}

export function useKeyboardShortcuts(
  shortcuts:
    | Record<string, (() => void) | KeyboardShortcut>
    | KeyboardShortcut[],
  enabled: boolean = true,
  options: UseKeyboardShortcutsOptions = {}
) {
  const {
    preventDefault = true,
    stopPropagation = false,
    target = document,
  } = options;

  const shortcutsRef = useRef<Map<string, KeyboardShortcut>>(new Map());

  // Convert shortcuts to normalized format
  useEffect(() => {
    const normalizedShortcuts = new Map<string, KeyboardShortcut>();

    if (Array.isArray(shortcuts)) {
      shortcuts.forEach((shortcut) => {
        normalizedShortcuts.set(shortcut.key.toLowerCase(), shortcut);
      });
    } else {
      Object.entries(shortcuts).forEach(([key, value]) => {
        if (typeof value === 'function') {
          normalizedShortcuts.set(key.toLowerCase(), { key, callback: value });
        } else {
          normalizedShortcuts.set(key.toLowerCase(), value);
        }
      });
    }

    shortcutsRef.current = normalizedShortcuts;
  }, [shortcuts]);

  // Parse key combination into normalized format
  const parseKeyCombo = useCallback((event: KeyboardEvent): string => {
    const parts: string[] = [];

    if (event.ctrlKey || event.metaKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');

    // Handle special keys
    let key = event.key.toLowerCase();
    if (key === ' ') key = 'space';
    if (key === 'escape') key = 'escape';
    if (key === 'enter') key = 'enter';
    if (key === 'tab') key = 'tab';
    if (key === 'backspace') key = 'backspace';
    if (key === 'delete') key = 'delete';
    if (key.startsWith('arrow')) key = key.replace('arrow', '');
    if (key.startsWith('f') && /^f\d+$/.test(key)) key = key; // F1-F12

    parts.push(key);

    return parts.join('+');
  }, []);

  // Handle keydown events
  const handleKeyDown = useCallback(
    (event: Event) => {
      const keyboardEvent = event as KeyboardEvent;
      if (!enabled) return;

      const keyCombo = parseKeyCombo(keyboardEvent);
      const shortcut = shortcutsRef.current.get(keyCombo);

      if (shortcut) {
        if (preventDefault) {
          keyboardEvent.preventDefault();
        }
        if (stopPropagation) {
          keyboardEvent.stopPropagation();
        }

        shortcut.callback();
      }
    },
    [enabled, preventDefault, stopPropagation, parseKeyCombo]
  );

  // Attach/detach event listeners
  useEffect(() => {
    if (enabled && target) {
      target.addEventListener('keydown', handleKeyDown);

      return () => {
        target.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [enabled, target, handleKeyDown]);

  // Return utility functions
  return {
    parseKeyCombo,
    getRegisteredShortcuts: () => Array.from(shortcutsRef.current.values()),
    isRegistered: (keyCombo: string) =>
      shortcutsRef.current.has(keyCombo.toLowerCase()),
  };
}
