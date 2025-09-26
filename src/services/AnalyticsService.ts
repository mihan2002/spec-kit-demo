/**
 * Analytics Service for tracking user interactions and application metrics
 */

export interface AnalyticsEvent {
  type: string;
  action: string;
  category: string;
  label?: string;
  value?: number;
  properties?: Record<string, any>;
  timestamp: Date;
  userId?: string;
  sessionId: string;
}

export interface AnalyticsMetrics {
  pageViews: number;
  uniqueVisitors: number;
  sessionDuration: number;
  bounceRate: number;
  conversionRate: number;
  errorRate: number;
}

class AnalyticsService {
  private static instance: AnalyticsService;
  private events: AnalyticsEvent[] = [];
  private sessionId: string;
  private userId?: string;
  private sessionStartTime: Date;
  private isEnabled: boolean = true;

  private constructor() {
    this.sessionId = this.generateSessionId();
    this.sessionStartTime = new Date();

    // Listen for page unload to flush events
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.flush();
      });
    }
  }

  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  /**
   * Track an analytics event
   */
  public track(
    type: string,
    action: string,
    category: string,
    options: {
      label?: string;
      value?: number;
      properties?: Record<string, any>;
    } = {}
  ): void {
    if (!this.isEnabled) return;

    const event: AnalyticsEvent = {
      type,
      action,
      category,
      label: options.label,
      value: options.value,
      properties: options.properties,
      timestamp: new Date(),
      userId: this.userId,
      sessionId: this.sessionId,
    };

    this.events.push(event);

    // Auto-flush if we have too many events
    if (this.events.length >= 100) {
      this.flush();
    }
  }

  /**
   * Track page view
   */
  public trackPageView(path: string, title?: string): void {
    this.track('page_view', 'view', 'navigation', {
      properties: {
        path,
        title,
        referrer:
          typeof document !== 'undefined' ? document.referrer : undefined,
      },
    });
  }

  /**
   * Track user action
   */
  public trackAction(action: string, category: string, label?: string): void {
    this.track('user_action', action, category, { label });
  }

  /**
   * Track diary entry creation
   */
  public trackEntryCreation(
    entryId: string,
    properties: Record<string, any> = {}
  ): void {
    this.track('entry_creation', 'create', 'diary', {
      label: entryId,
      properties: {
        ...properties,
        entryId,
      },
    });
  }

  /**
   * Track diary entry editing
   */
  public trackEntryEdit(
    entryId: string,
    properties: Record<string, any> = {}
  ): void {
    this.track('entry_edit', 'edit', 'diary', {
      label: entryId,
      properties: {
        ...properties,
        entryId,
      },
    });
  }

  /**
   * Track search usage
   */
  public trackSearch(query: string, resultsCount: number): void {
    this.track('search', 'query', 'search', {
      label: query,
      value: resultsCount,
      properties: {
        query,
        resultsCount,
      },
    });
  }

  /**
   * Track feature usage
   */
  public trackFeatureUsage(feature: string, action: string): void {
    this.track('feature_usage', action, feature);
  }

  /**
   * Track error
   */
  public trackError(error: Error, context: Record<string, any> = {}): void {
    this.track('error', 'exception', 'error', {
      properties: {
        message: error.message,
        stack: error.stack,
        name: error.name,
        ...context,
      },
    });
  }

  /**
   * Track performance metric
   */
  public trackPerformance(
    metric: string,
    value: number,
    unit: string = 'ms'
  ): void {
    this.track('performance', 'metric', 'performance', {
      label: metric,
      value,
      properties: {
        unit,
      },
    });
  }

  /**
   * Set user ID for tracking
   */
  public setUserId(userId: string): void {
    this.userId = userId;
  }

  /**
   * Enable or disable analytics tracking
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Get all tracked events
   */
  public getEvents(): AnalyticsEvent[] {
    return [...this.events];
  }

  /**
   * Get events matching criteria
   */
  public getEventsByType(type: string): AnalyticsEvent[] {
    return this.events.filter((event) => event.type === type);
  }

  /**
   * Get analytics metrics
   */
  public getMetrics(): AnalyticsMetrics {
    const pageViews = this.getEventsByType('page_view').length;
    const sessionDuration = Date.now() - this.sessionStartTime.getTime();
    const errors = this.getEventsByType('error').length;
    const totalEvents = this.events.length;

    return {
      pageViews,
      uniqueVisitors: this.userId ? 1 : 0,
      sessionDuration,
      bounceRate: pageViews === 1 ? 1 : 0,
      conversionRate: 0, // Would need to define conversion events
      errorRate: totalEvents > 0 ? errors / totalEvents : 0,
    };
  }

  /**
   * Clear all events
   */
  public clear(): void {
    this.events = [];
  }

  /**
   * Flush events (send to analytics service)
   */
  public flush(): void {
    if (this.events.length === 0) return;

    // In a real implementation, this would send events to an analytics service
    console.log('Analytics: Flushing', this.events.length, 'events');

    // For now, just store in localStorage for debugging
    if (typeof localStorage !== 'undefined') {
      const existingEvents = JSON.parse(
        localStorage.getItem('analytics_events') || '[]'
      );
      localStorage.setItem(
        'analytics_events',
        JSON.stringify([...existingEvents, ...this.events])
      );
    }

    this.clear();
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export default AnalyticsService;
