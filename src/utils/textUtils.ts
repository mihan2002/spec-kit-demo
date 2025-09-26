/**
 * Text Processing Utilities
 *
 * Comprehensive text processing utilities for the diary application.
 * Provides sanitization, markdown support, search highlighting,
 * excerpt generation, and content analysis with TypeScript safety.
 *
 * Features:
 * - HTML sanitization and XSS prevention
 * - Markdown parsing and rendering
 * - Search text highlighting with context
 * - Smart excerpt generation
 * - Content analysis (word count, reading time)
 * - Text transformation utilities
 * - Performance optimized with caching
 */

import {
  ErrorHandlingService,
  ErrorCategory,
  ErrorSeverity,
} from '../services/ErrorHandlingService';

// Text processing options
export interface TextProcessingOptions {
  maxLength?: number;
  preserveFormatting?: boolean;
  allowedTags?: string[];
  stripTags?: boolean;
  normalizeWhitespace?: boolean;
}

// Search highlighting options
export interface HighlightOptions {
  className?: string;
  tag?: string;
  caseSensitive?: boolean;
  wholeWords?: boolean;
  maxHighlights?: number;
  contextLength?: number;
}

// Excerpt generation options
export interface ExcerptOptions {
  length?: number;
  suffix?: string;
  preserveWords?: boolean;
  stripMarkdown?: boolean;
  stripHtml?: boolean;
}

// Content analysis result
export interface ContentAnalysis {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
  complexity: 'simple' | 'moderate' | 'complex';
  sentiment?: 'positive' | 'negative' | 'neutral';
}

// Markdown parsing options
export interface MarkdownOptions {
  allowHtml?: boolean;
  sanitize?: boolean;
  breaks?: boolean;
  linkify?: boolean;
  typographer?: boolean;
}

// Sanitization result
export interface SanitizationResult {
  cleaned: string;
  removedTags: string[];
  removedAttributes: string[];
  isModified: boolean;
}

/**
 * TextUtils class providing comprehensive text processing operations
 */
export class TextUtils {
  private static instance: TextUtils;
  private errorService = ErrorHandlingService.getInstance();
  private analysisCache = new Map<string, ContentAnalysis>();
  private sanitizationCache = new Map<string, SanitizationResult>();

  // Common word lists for analysis
  private readonly STOP_WORDS = new Set([
    'a',
    'an',
    'and',
    'are',
    'as',
    'at',
    'be',
    'by',
    'for',
    'from',
    'has',
    'he',
    'in',
    'is',
    'it',
    'its',
    'of',
    'on',
    'that',
    'the',
    'to',
    'was',
    'were',
    'will',
    'with',
    'the',
    'this',
    'but',
    'they',
    'have',
    'had',
    'what',
    'said',
    'each',
    'which',
    'she',
    'do',
    'how',
    'their',
    'if',
    'up',
    'out',
    'many',
    'then',
    'them',
    'these',
    'so',
  ]);

  private readonly ALLOWED_HTML_TAGS = [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    'span',
    'div',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'blockquote',
    'code',
    'pre',
  ];

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): TextUtils {
    if (!TextUtils.instance) {
      TextUtils.instance = new TextUtils();
    }
    return TextUtils.instance;
  }

  /**
   * Sanitize HTML content to prevent XSS attacks
   *
   * @param html HTML content to sanitize
   * @param options Sanitization options
   * @returns Sanitization result
   */
  sanitizeHtml(
    html: string,
    options: TextProcessingOptions = {}
  ): SanitizationResult {
    try {
      const {
        allowedTags = this.ALLOWED_HTML_TAGS,
        stripTags = false,
        normalizeWhitespace = true,
      } = options;

      // Check cache first
      const cacheKey = `${html}-${JSON.stringify(options)}`;
      const cached = this.sanitizationCache.get(cacheKey);
      if (cached) return cached;

      let cleaned = html;
      const removedTags: string[] = [];
      const removedAttributes: string[] = [];

      if (stripTags) {
        // Remove all HTML tags
        const tagMatches = html.match(/<[^>]*>/g) || [];
        tagMatches.forEach((tag) => {
          const tagName = tag.match(/<\/?([a-zA-Z0-9]+)/)?.[1];
          if (tagName) removedTags.push(tagName);
        });
        cleaned = html.replace(/<[^>]*>/g, '');
      } else {
        // Remove dangerous tags and attributes
        cleaned = this.removeDangerousTags(cleaned, allowedTags, removedTags);
        cleaned = this.removeDangerousAttributes(cleaned, removedAttributes);
      }

      // Normalize whitespace if requested
      if (normalizeWhitespace) {
        cleaned = this.normalizeWhitespace(cleaned);
      }

      const result: SanitizationResult = {
        cleaned,
        removedTags,
        removedAttributes,
        isModified: cleaned !== html,
      };

      // Cache result
      if (this.sanitizationCache.size > 100) {
        const firstKey = this.sanitizationCache.keys().next().value;
        this.sanitizationCache.delete(firstKey);
      }
      this.sanitizationCache.set(cacheKey, result);

      return result;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.MEDIUM,
        ErrorCategory.VALIDATION,
        { html: html.substring(0, 100), options }
      );

      return {
        cleaned: this.stripHtmlTags(html),
        removedTags: [],
        removedAttributes: [],
        isModified: true,
      };
    }
  }

  /**
   * Convert markdown to HTML
   *
   * @param markdown Markdown content
   * @param options Markdown parsing options
   * @returns HTML string
   */
  markdownToHtml(markdown: string, options: MarkdownOptions = {}): string {
    try {
      const {
        allowHtml = false,
        sanitize = true,
        breaks = true,
        linkify = true,
        typographer = true,
      } = options;

      let html = this.parseMarkdown(markdown, { breaks, linkify, typographer });

      if (!allowHtml) {
        html = this.stripHtmlTags(html);
      }

      if (sanitize) {
        const sanitized = this.sanitizeHtml(html, {
          allowedTags: this.ALLOWED_HTML_TAGS,
          normalizeWhitespace: true,
        });
        html = sanitized.cleaned;
      }

      return html;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { markdown: markdown.substring(0, 100), options }
      );

      return this.escapeHtml(markdown);
    }
  }

  /**
   * Highlight search terms in text
   *
   * @param text Text to search in
   * @param searchTerm Search term to highlight
   * @param options Highlighting options
   * @returns Text with highlighted search terms
   */
  highlightSearch(
    text: string,
    searchTerm: string,
    options: HighlightOptions = {}
  ): string {
    try {
      if (!searchTerm.trim()) return text;

      const {
        className = 'highlight',
        tag = 'mark',
        caseSensitive = false,
        wholeWords = false,
        maxHighlights = -1,
        contextLength = -1,
      } = options;

      let searchPattern = this.escapeRegExp(searchTerm);

      if (wholeWords) {
        searchPattern = `\\b${searchPattern}\\b`;
      }

      const flags = caseSensitive ? 'g' : 'gi';
      const regex = new RegExp(searchPattern, flags);

      let highlightedText = text;
      let matchCount = 0;

      // If context length is specified, extract context around matches
      if (contextLength > 0) {
        const matches = Array.from(text.matchAll(regex));
        if (matches.length === 0) return text;

        const contexts: string[] = [];

        for (const match of matches) {
          if (maxHighlights > 0 && matchCount >= maxHighlights) break;

          const matchStart = match.index!;
          const matchEnd = matchStart + match[0].length;

          const contextStart = Math.max(0, matchStart - contextLength);
          const contextEnd = Math.min(text.length, matchEnd + contextLength);

          let context = text.substring(contextStart, contextEnd);

          // Add ellipsis if context is truncated
          if (contextStart > 0) context = '...' + context;
          if (contextEnd < text.length) context = context + '...';

          // Highlight the match within the context
          const relativeMatchStart =
            matchStart - contextStart + (contextStart > 0 ? 3 : 0);
          const relativeMatchEnd = relativeMatchStart + match[0].length;

          context =
            context.substring(0, relativeMatchStart) +
            `<${tag} class="${className}">` +
            context.substring(relativeMatchStart, relativeMatchEnd) +
            `</${tag}>` +
            context.substring(relativeMatchEnd);

          contexts.push(context);
          matchCount++;
        }

        return contexts.join(' ... ');
      }

      // Highlight all matches in full text
      highlightedText = text.replace(regex, (match) => {
        if (maxHighlights > 0 && matchCount >= maxHighlights) {
          return match;
        }
        matchCount++;
        return `<${tag} class="${className}">${match}</${tag}>`;
      });

      return highlightedText;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { text: text.substring(0, 100), searchTerm, options }
      );

      return text;
    }
  }

  /**
   * Generate an excerpt from text
   *
   * @param text Source text
   * @param options Excerpt generation options
   * @returns Generated excerpt
   */
  generateExcerpt(text: string, options: ExcerptOptions = {}): string {
    try {
      const {
        length = 160,
        suffix = '...',
        preserveWords = true,
        stripMarkdown = true,
        stripHtml = true,
      } = options;

      let processedText = text;

      // Strip markdown if requested
      if (stripMarkdown) {
        processedText = this.stripMarkdown(processedText);
      }

      // Strip HTML if requested
      if (stripHtml) {
        processedText = this.stripHtmlTags(processedText);
      }

      // Normalize whitespace
      processedText = this.normalizeWhitespace(processedText);

      // Return as-is if shorter than requested length
      if (processedText.length <= length) {
        return processedText;
      }

      let excerpt = processedText.substring(0, length);

      // Preserve word boundaries if requested
      if (preserveWords) {
        const lastSpaceIndex = excerpt.lastIndexOf(' ');
        if (lastSpaceIndex > length * 0.7) {
          // Only if we don't lose too much content
          excerpt = excerpt.substring(0, lastSpaceIndex);
        }
      }

      // Remove trailing punctuation and add suffix
      excerpt = excerpt.replace(/[.,;:!?]+$/, '');

      return excerpt + suffix;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { text: text.substring(0, 100), options }
      );

      return (
        text.substring(0, options.length || 160) + (options.suffix || '...')
      );
    }
  }

  /**
   * Analyze text content for statistics and insights
   *
   * @param text Text to analyze
   * @returns Content analysis results
   */
  analyzeContent(text: string): ContentAnalysis {
    try {
      // Check cache first
      const cached = this.analysisCache.get(text);
      if (cached) return cached;

      const cleanText = this.stripHtmlTags(this.stripMarkdown(text));

      const characters = cleanText.length;
      const charactersNoSpaces = cleanText.replace(/\s/g, '').length;

      // Count words (split on whitespace, filter empty)
      const words = cleanText.trim() ? cleanText.trim().split(/\s+/).length : 0;

      // Count sentences (split on sentence endings)
      const sentences = cleanText
        .split(/[.!?]+/)
        .filter((s) => s.trim().length > 0).length;

      // Count paragraphs (split on double newlines)
      const paragraphs = text
        .split(/\n\s*\n/)
        .filter((p) => p.trim().length > 0).length;

      // Calculate reading time (average 200 words per minute)
      const readingTimeMinutes = Math.ceil(words / 200);

      // Determine complexity based on average words per sentence
      const avgWordsPerSentence = sentences > 0 ? words / sentences : 0;
      let complexity: 'simple' | 'moderate' | 'complex' = 'simple';

      if (avgWordsPerSentence > 20) {
        complexity = 'complex';
      } else if (avgWordsPerSentence > 12) {
        complexity = 'moderate';
      }

      const result: ContentAnalysis = {
        characters,
        charactersNoSpaces,
        words,
        sentences,
        paragraphs,
        readingTimeMinutes: Math.max(1, readingTimeMinutes),
        complexity,
      };

      // Cache result
      if (this.analysisCache.size > 50) {
        const firstKey = this.analysisCache.keys().next().value;
        this.analysisCache.delete(firstKey);
      }
      this.analysisCache.set(text, result);

      return result;
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { text: text.substring(0, 100) }
      );

      return {
        characters: 0,
        charactersNoSpaces: 0,
        words: 0,
        sentences: 0,
        paragraphs: 0,
        readingTimeMinutes: 1,
        complexity: 'simple',
      };
    }
  }

  /**
   * Extract keywords from text
   *
   * @param text Text to analyze
   * @param maxKeywords Maximum number of keywords to return
   * @returns Array of keywords sorted by relevance
   */
  extractKeywords(text: string, maxKeywords: number = 10): string[] {
    try {
      const cleanText = this.stripHtmlTags(
        this.stripMarkdown(text.toLowerCase())
      );

      // Split into words and filter
      const words = cleanText
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(
          (word) =>
            word.length > 2 && !this.STOP_WORDS.has(word) && !/^\d+$/.test(word)
        );

      // Count word frequency
      const wordCounts = new Map<string, number>();
      words.forEach((word) => {
        wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
      });

      // Sort by frequency and return top keywords
      return Array.from(wordCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxKeywords)
        .map(([word]) => word);
    } catch (error) {
      this.errorService.handleError(
        error instanceof Error ? error : new Error(String(error)),
        ErrorSeverity.LOW,
        ErrorCategory.VALIDATION,
        { text: text.substring(0, 100), maxKeywords }
      );

      return [];
    }
  }

  /**
   * Normalize whitespace in text
   *
   * @param text Text to normalize
   * @returns Normalized text
   */
  normalizeWhitespace(text: string): string {
    return text
      .replace(/\r\n/g, '\n') // Normalize line endings
      .replace(/\r/g, '\n') // Convert remaining \r to \n
      .replace(/\t/g, '    ') // Convert tabs to spaces
      .replace(/ +/g, ' ') // Collapse multiple spaces
      .replace(/\n +/g, '\n') // Remove spaces at line start
      .replace(/ +\n/g, '\n') // Remove spaces at line end
      .replace(/\n{3,}/g, '\n\n') // Collapse multiple newlines
      .trim();
  }

  /**
   * Convert text to title case
   *
   * @param text Text to convert
   * @returns Title cased text
   */
  toTitleCase(text: string): string {
    const minorWords = new Set([
      'a',
      'an',
      'and',
      'as',
      'at',
      'but',
      'by',
      'for',
      'if',
      'in',
      'nor',
      'of',
      'on',
      'or',
      'so',
      'the',
      'to',
      'up',
      'yet',
    ]);

    return text
      .toLowerCase()
      .split(' ')
      .map((word, index) => {
        // Always capitalize first word
        if (index === 0) {
          return this.capitalizeWord(word);
        }

        // Don't capitalize minor words unless they start the title
        if (minorWords.has(word)) {
          return word;
        }

        return this.capitalizeWord(word);
      })
      .join(' ');
  }

  /**
   * Escape HTML special characters
   *
   * @param text Text to escape
   * @returns Escaped text
   */
  escapeHtml(text: string): string {
    const htmlEscapes: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#x27;',
      '/': '&#x2F;',
    };

    return text.replace(/[&<>"'\/]/g, (char) => htmlEscapes[char]);
  }

  /**
   * Unescape HTML entities
   *
   * @param text Text to unescape
   * @returns Unescaped text
   */
  unescapeHtml(text: string): string {
    const htmlUnescapes: Record<string, string> = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#x27;': "'",
      '&#x2F;': '/',
      '&nbsp;': ' ',
    };

    return text.replace(
      /&(?:amp|lt|gt|quot|#x27|#x2F|nbsp);/g,
      (entity) => htmlUnescapes[entity] || entity
    );
  }

  /**
   * Strip HTML tags from text
   *
   * @param html HTML text
   * @returns Plain text
   */
  stripHtmlTags(html: string): string {
    return html.replace(/<[^>]*>/g, '');
  }

  /**
   * Strip markdown formatting from text
   *
   * @param markdown Markdown text
   * @returns Plain text
   */
  stripMarkdown(markdown: string): string {
    return (
      markdown
        // Remove headers
        .replace(/^#{1,6}\s+/gm, '')
        // Remove bold/italic
        .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
        .replace(/_{1,3}([^_]+)_{1,3}/g, '$1')
        // Remove links
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        // Remove inline code
        .replace(/`([^`]+)`/g, '$1')
        // Remove code blocks
        .replace(/```[\s\S]*?```/g, '')
        // Remove blockquotes
        .replace(/^>\s+/gm, '')
        // Remove horizontal rules
        .replace(/^---+$/gm, '')
        // Remove list markers
        .replace(/^\s*[-*+]\s+/gm, '')
        .replace(/^\s*\d+\.\s+/gm, '')
    );
  }

  /**
   * Truncate text to specified length
   *
   * @param text Text to truncate
   * @param length Maximum length
   * @param suffix Suffix to append if truncated
   * @returns Truncated text
   */
  truncate(text: string, length: number, suffix: string = '...'): string {
    if (text.length <= length) return text;
    return text.substring(0, length - suffix.length) + suffix;
  }

  /**
   * Count occurrences of a substring in text
   *
   * @param text Text to search in
   * @param searchTerm Term to count
   * @param caseSensitive Whether search is case sensitive
   * @returns Number of occurrences
   */
  countOccurrences(
    text: string,
    searchTerm: string,
    caseSensitive: boolean = false
  ): number {
    if (!searchTerm) return 0;

    const searchText = caseSensitive ? text : text.toLowerCase();
    const searchFor = caseSensitive ? searchTerm : searchTerm.toLowerCase();

    return (
      searchText.match(new RegExp(this.escapeRegExp(searchFor), 'g')) || []
    ).length;
  }

  // Private helper methods

  private parseMarkdown(
    markdown: string,
    options: { breaks: boolean; linkify: boolean; typographer: boolean }
  ): string {
    let html = markdown;

    // Headers
    html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');

    // Bold
    html = html.replace(/\*\*(.*)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');

    // Italic
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/_(.*?)_/g, '<em>$1</em>');

    // Links
    if (options.linkify) {
      html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    }

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Line breaks
    if (options.breaks) {
      html = html.replace(/\n/g, '<br>');
    }

    // Paragraphs
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';
    html = html.replace(/<p><\/p>/g, '');

    return html;
  }

  private removeDangerousTags(
    html: string,
    allowedTags: string[],
    removedTags: string[]
  ): string {
    const dangerousTags = [
      'script',
      'iframe',
      'object',
      'embed',
      'form',
      'input',
      'textarea',
      'button',
      'select',
      'option',
      'style',
      'link',
    ];

    let cleaned = html;

    // Remove dangerous tags
    dangerousTags.forEach((tag) => {
      const regex = new RegExp(`<${tag}[^>]*>.*?<\/${tag}>`, 'gis');
      if (regex.test(cleaned)) {
        removedTags.push(tag);
        cleaned = cleaned.replace(regex, '');
      }
    });

    // Remove non-allowed tags
    const tagRegex = /<\/?([a-zA-Z0-9]+)[^>]*>/g;
    cleaned = cleaned.replace(tagRegex, (match, tagName) => {
      if (!allowedTags.includes(tagName.toLowerCase())) {
        removedTags.push(tagName);
        return '';
      }
      return match;
    });

    return cleaned;
  }

  private removeDangerousAttributes(
    html: string,
    removedAttributes: string[]
  ): string {
    const dangerousAttributes = [
      'onload',
      'onerror',
      'onclick',
      'onmouseover',
      'onfocus',
      'onblur',
      'onchange',
      'onsubmit',
      'onreset',
      'onselect',
      'onunload',
      'javascript:',
      'vbscript:',
      'data:',
    ];

    let cleaned = html;

    dangerousAttributes.forEach((attr) => {
      const regex = new RegExp(
        `\\s*${attr}[^\\s>]*(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]*))?`,
        'gi'
      );
      if (regex.test(cleaned)) {
        removedAttributes.push(attr);
        cleaned = cleaned.replace(regex, '');
      }
    });

    return cleaned;
  }

  private capitalizeWord(word: string): string {
    if (!word) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

// Export singleton instance
export const textUtils = TextUtils.getInstance();

// Convenience functions for common operations
export const sanitizeHtml = (html: string, options?: TextProcessingOptions) =>
  textUtils.sanitizeHtml(html, options);

export const markdownToHtml = (markdown: string, options?: MarkdownOptions) =>
  textUtils.markdownToHtml(markdown, options);

export const highlightSearch = (
  text: string,
  searchTerm: string,
  options?: HighlightOptions
) => textUtils.highlightSearch(text, searchTerm, options);

export const generateExcerpt = (text: string, options?: ExcerptOptions) =>
  textUtils.generateExcerpt(text, options);

export const analyzeContent = (text: string) => textUtils.analyzeContent(text);

export const extractKeywords = (text: string, maxKeywords?: number) =>
  textUtils.extractKeywords(text, maxKeywords);

export const normalizeWhitespace = (text: string) =>
  textUtils.normalizeWhitespace(text);

export const toTitleCase = (text: string) => textUtils.toTitleCase(text);

export const escapeHtml = (text: string) => textUtils.escapeHtml(text);

export const unescapeHtml = (text: string) => textUtils.unescapeHtml(text);

export const stripHtmlTags = (html: string) => textUtils.stripHtmlTags(html);

export const stripMarkdown = (markdown: string) =>
  textUtils.stripMarkdown(markdown);

export const truncate = (text: string, length: number, suffix?: string) =>
  textUtils.truncate(text, length, suffix);

// Export types for external use
export type {
  TextProcessingOptions,
  HighlightOptions,
  ExcerptOptions,
  ContentAnalysis,
  MarkdownOptions,
  SanitizationResult,
};
