// Simple analytics tracking
// Can be replaced with Plausible, PostHog, or Google Analytics

type AnalyticsEvent = {
  name: string;
  properties?: Record<string, any>;
};

class Analytics {
  private enabled: boolean;

  constructor() {
    // Enable analytics in production or when explicitly enabled
    this.enabled = process.env.NODE_ENV === "production" || 
                   process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
  }

  track(event: AnalyticsEvent) {
    if (!this.enabled) {
      return;
    }

    try {
      // Log to console in development
      if (process.env.NODE_ENV === "development") {
        console.log("[Analytics]", event.name, event.properties);
      }

      // Send to analytics service (implement based on your choice)
      // Example: Plausible
      if (typeof window !== "undefined" && (window as any).plausible) {
        (window as any).plausible(event.name, { props: event.properties });
      }

      // Example: PostHog
      if (typeof window !== "undefined" && (window as any).posthog) {
        (window as any).posthog.capture(event.name, event.properties);
      }

      // Example: Google Analytics
      if (typeof window !== "undefined" && (window as any).gtag) {
        (window as any).gtag("event", event.name, event.properties);
      }
    } catch (error) {
      console.error("Analytics error:", error);
    }
  }

  // Track page views
  pageView(path: string) {
    this.track({
      name: "page_view",
      properties: { path },
    });
  }

  // Track feature usage
  featureUsed(feature: string, properties?: Record<string, any>) {
    this.track({
      name: "feature_used",
      properties: { feature, ...properties },
    });
  }

  // Track user actions
  userAction(action: string, properties?: Record<string, any>) {
    this.track({
      name: "user_action",
      properties: { action, ...properties },
    });
  }

  // Track errors
  error(error: Error, context?: Record<string, any>) {
    this.track({
      name: "error",
      properties: {
        error_message: error.message,
        error_stack: error.stack,
        ...context,
      },
    });
  }
}

export const analytics = new Analytics();

// React hook for tracking
export function useAnalytics() {
  return analytics;
}

