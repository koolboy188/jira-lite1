// Error monitoring setup
// Uses Sentry if configured, otherwise falls back to console logging

class ErrorMonitor {
  private sentryEnabled: boolean;

  constructor() {
    this.sentryEnabled = 
      typeof window !== "undefined" &&
      process.env.NEXT_PUBLIC_SENTRY_DSN !== undefined;
  }

  init() {
    if (this.sentryEnabled && typeof window !== "undefined") {
      // Sentry is initialized in sentry.client.config.ts
      // This is just a wrapper
      try {
        // Sentry will be available if configured
        if ((window as any).Sentry) {
          console.log("Sentry initialized");
        }
      } catch (error) {
        console.error("Sentry initialization error:", error);
      }
    }
  }

  captureException(error: Error, context?: Record<string, any>) {
    if (this.sentryEnabled && typeof window !== "undefined") {
      try {
        // Use Sentry if available
        if ((window as any).Sentry) {
          (window as any).Sentry.captureException(error, {
            contexts: {
              custom: context || {},
            },
          });
          return;
        }
      } catch (err) {
        console.error("Sentry capture error:", err);
      }
    }

    // Fallback to console and analytics
    console.error("Error captured:", error, context);
    
    // Track in analytics
    if (typeof window !== "undefined") {
      const analytics = (window as any).analytics;
      if (analytics) {
        analytics.error(error, context);
      }
    }
  }

  captureMessage(message: string, level: "info" | "warning" | "error" = "info", context?: Record<string, any>) {
    if (this.sentryEnabled && typeof window !== "undefined") {
      try {
        if ((window as any).Sentry) {
          (window as any).Sentry.captureMessage(message, {
            level,
            contexts: {
              custom: context || {},
            },
          });
          return;
        }
      } catch (err) {
        console.error("Sentry capture error:", err);
      }
    }

    // Fallback
    const logMethod = level === "error" ? console.error : level === "warning" ? console.warn : console.log;
    logMethod(`[${level.toUpperCase()}]`, message, context);
  }

  setUser(user: { id: string; email?: string; name?: string }) {
    if (this.sentryEnabled && typeof window !== "undefined") {
      try {
        if ((window as any).Sentry) {
          (window as any).Sentry.setUser(user);
        }
      } catch (err) {
        console.error("Sentry setUser error:", err);
      }
    }
  }
}

export const errorMonitor = new ErrorMonitor();

// Initialize on client side
if (typeof window !== "undefined") {
  errorMonitor.init();
}

