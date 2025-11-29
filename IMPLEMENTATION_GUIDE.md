# Implementation Guide - New Features

## 📦 Installed Packages

- `@tanstack/react-query` - Client-side caching and data fetching
- `zod` - Schema validation
- `@sentry/nextjs` - Error monitoring

## 🔧 Setup Instructions

### 1. React Query (Caching)

React Query is already integrated in `src/app/layout.tsx`. Use it in your components:

```typescript
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

// Example: Fetch projects with caching
function useProjects(teamId: string) {
  return useQuery({
    queryKey: ["projects", teamId],
    queryFn: async () => {
      const { data } = await supabaseBrowserClient
        .from("projects")
        .select("*")
        .eq("team_id", teamId)
        .is("deleted_at", null);
      return data;
    },
    staleTime: 60 * 1000, // 1 minute
  });
}

// Example: Mutate with cache invalidation
function useCreateProject() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (project: Project) => {
      const { data } = await supabaseBrowserClient
        .from("projects")
        .insert(project);
      return data;
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}
```

### 2. Data Validation (Zod)

Validation schemas are in `src/lib/validations.ts`. Use them:

```typescript
import { issueSchema, useValidation } from "@/lib/validations";

function IssueForm() {
  const { validate, errors, getError } = useValidation(issueSchema);
  const [formData, setFormData] = useState({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    
    if (validate(formData)) {
      // Form is valid, submit
      // formData is now sanitized
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        name="title"
        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
      />
      {getError("title") && (
        <span className="text-red-600">{getError("title")}</span>
      )}
    </form>
  );
}
```

### 3. Analytics

Analytics is available in `src/lib/analytics.ts`. Track events:

```typescript
import { analytics } from "@/lib/analytics";

// Track page view
analytics.pageView("/dashboard");

// Track feature usage
analytics.featureUsed("create_issue", { project_id: "123" });

// Track user action
analytics.userAction("click_button", { button: "create_project" });

// Track errors
try {
  // some code
} catch (error) {
  analytics.error(error, { context: "issue_creation" });
}
```

**Setup External Analytics:**

Add to your `.env.local`:
```env
NEXT_PUBLIC_ANALYTICS_ENABLED=true
```

For Plausible, add to `src/app/layout.tsx`:
```tsx
<Script
  defer
  data-domain="yourdomain.com"
  src="https://plausible.io/js/script.js"
/>
```

### 4. Error Monitoring (Sentry)

Sentry is configured in `sentry.client.config.ts`, `sentry.server.config.ts`, and `sentry.edge.config.ts`.

**Setup:**

1. Get Sentry DSN from https://sentry.io
2. Add to `.env.local`:
```env
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn_here
```

3. Use ErrorBoundary in your app:
```tsx
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function Layout({ children }) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
```

4. Capture errors manually:
```typescript
import { errorMonitor } from "@/lib/error-monitoring";

try {
  // some code
} catch (error) {
  errorMonitor.captureException(error, {
    context: "issue_creation",
    userId: user.id,
  });
}

// Set user context
errorMonitor.setUser({
  id: user.id,
  email: user.email,
  name: user.name,
});
```

### 5. Next.js Config Update

Update `next.config.ts` to include Sentry:

```typescript
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig = {
  // your existing config
};

// Export with Sentry (only in production)
export default process.env.NODE_ENV === "production"
  ? withSentryConfig(nextConfig, {
      silent: true,
      org: "your-org",
      project: "jira-lite",
    })
  : nextConfig;
```

## 📝 Environment Variables

Add to `.env.local`:

```env
# Sentry (optional)
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn_here

# Analytics (optional)
NEXT_PUBLIC_ANALYTICS_ENABLED=true
```

## ✅ Checklist

- [x] React Query installed and configured
- [x] Zod validation schemas created
- [x] Analytics tracking setup
- [x] Error monitoring with Sentry configured
- [ ] Update components to use React Query
- [ ] Add validation to forms
- [ ] Add analytics tracking to key events
- [ ] Setup Sentry DSN
- [ ] Test error monitoring

## 🚀 Next Steps

1. **Migrate existing data fetching to React Query**
   - Replace `useEffect` + `useState` patterns
   - Add caching for frequently accessed data

2. **Add validation to all forms**
   - Use `useValidation` hook
   - Show error messages
   - Sanitize inputs

3. **Add analytics tracking**
   - Track page views
   - Track feature usage
   - Track user actions

4. **Setup Sentry**
   - Get DSN from Sentry.io
   - Configure alerts
   - Test error capture

---

**Last Updated**: 2025-01-XX

