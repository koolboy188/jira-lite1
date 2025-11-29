# Architecture Documentation - Jira Lite AI

This document describes the architecture, design decisions, and code organization of Jira Lite AI.

## Table of Contents

1. [System Architecture](#system-architecture)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Database Design](#database-design)
5. [Authentication & Authorization](#authentication--authorization)
6. [API Design](#api-design)
7. [AI Integration](#ai-integration)
8. [State Management](#state-management)
9. [Error Handling](#error-handling)
10. [Performance Optimizations](#performance-optimizations)
11. [Security Considerations](#security-considerations)

---

## System Architecture

### High-Level Architecture

```
┌─────────────────┐
│   Next.js App   │
│  (Frontend +    │
│   API Routes)   │
└────────┬────────┘
         │
         ├─────────────────┐
         │                 │
         ▼                 ▼
┌─────────────────┐  ┌──────────────┐
│   Supabase      │  │   OpenAI     │
│  (PostgreSQL +  │  │   GPT-4 API  │
│   Auth)         │  │              │
└─────────────────┘  └──────────────┘
```

### Architecture Patterns

- **Full-Stack Framework**: Next.js 14 App Router for both frontend and backend
- **Server-Side Rendering**: React Server Components where applicable
- **API Routes**: Next.js API routes for backend logic
- **Database**: Supabase PostgreSQL with Row Level Security (RLS) ready
- **Authentication**: Supabase Auth with session management
- **AI Integration**: Server-side API routes calling OpenAI API

---

## Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **UI Library**: React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Drag & Drop**: @dnd-kit/core
- **Charts**: Recharts
- **Markdown**: react-markdown + remark-gfm

### Backend
- **Runtime**: Node.js 18+
- **API**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **AI**: OpenAI GPT-4 (gpt-4o-mini)

### Development Tools
- **Package Manager**: npm
- **Type Checking**: TypeScript
- **Linting**: ESLint
- **Build Tool**: Next.js built-in

---

## Project Structure

```
jira-lite/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (auth)/                   # Auth route group
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   └── reset-password/
│   │   ├── (app)/                    # Protected app routes
│   │   │   ├── dashboard/            # Personal dashboard
│   │   │   ├── settings/             # User settings
│   │   │   └── teams/                # Team management
│   │   │       └── [teamId]/
│   │   │           ├── projects/     # Project management
│   │   │           ├── issues/        # Issue detail
│   │   │           ├── members/      # Team members
│   │   │           ├── activity/      # Activity log
│   │   │           └── stats/        # Team statistics
│   │   ├── api/                      # API routes
│   │   │   ├── ai/                   # AI endpoints
│   │   │   └── notifications/       # Notification endpoints
│   │   └── invites/                  # Invite acceptance
│   ├── components/                    # React components
│   │   ├── auth/                     # Auth components
│   │   │   └── AuthGuard.tsx         # Route protection
│   │   ├── issues/                   # Issue components
│   │   │   ├── IssueDetail.tsx       # Issue detail view
│   │   │   ├── IssueForm.tsx         # Create/edit form
│   │   │   ├── IssueListView.tsx     # List view with filters
│   │   │   ├── CommentsList.tsx      # Comments component
│   │   │   ├── SubtasksList.tsx      # Subtasks component
│   │   │   ├── ChangeHistory.tsx    # History component
│   │   │   └── AISummary.tsx        # AI features UI
│   │   ├── kanban/                   # Kanban components
│   │   │   ├── KanbanBoard.tsx       # Main board
│   │   │   ├── KanbanColumn.tsx      # Status column
│   │   │   └── IssueCard.tsx         # Issue card
│   │   ├── layout/                   # Layout components
│   │   │   └── Header.tsx            # App header
│   │   ├── notifications/            # Notification components
│   │   │   └── NotificationBell.tsx # Notification bell
│   │   ├── projects/                 # Project components
│   │   │   └── ProjectItem.tsx       # Project list item
│   │   └── ui/                       # UI components
│   │       └── MarkdownRenderer.tsx  # Markdown renderer
│   └── lib/                          # Utility libraries
│       ├── ai.ts                     # AI service functions
│       ├── authz.ts                  # Authorization helpers
│       ├── issueHistory.ts           # Issue history logging
│       ├── notifications.ts          # Notification helpers
│       ├── supabaseClient.ts         # Client-side Supabase
│       └── supabaseServer.ts        # Server-side Supabase
├── supabase-schema.sql               # Database schema
├── README.md                         # Main documentation
├── FEATURES.md                       # Feature documentation
├── TESTING.md                        # Testing guide
├── SETUP_SUPABASE.md                 # Supabase setup guide
├── ARCHITECTURE.md                   # This file
└── package.json                      # Dependencies
```

---

## Database Design

### Entity Relationship Diagram

```
profiles (users)
    │
    ├── team_members ──── teams
    │                        │
    │                        ├── projects
    │                        │     │
    │                        │     ├── project_statuses
    │                        │     ├── project_labels
    │                        │     │
    │                        │     └── issues
    │                        │           │
    │                        │           ├── issue_labels
    │                        │           ├── issue_subtasks
    │                        │           ├── comments
    │                        │           └── issue_histories
    │                        │
    │                        └── team_invites
    │
    ├── project_favorites
    ├── notifications
    └── ai_rate_limits
```

### Key Design Decisions

1. **Soft Delete**: All major entities use `deleted_at` timestamp instead of physical deletion
2. **Many-to-Many Relationships**: 
   - `issue_labels` for issue-label relationship
   - `team_members` for user-team relationship
3. **Enums**: 
   - `team_role`: OWNER, ADMIN, MEMBER
   - `issue_priority`: HIGH, MEDIUM, LOW
4. **Indexes**: Foreign keys and frequently queried fields are indexed
5. **Timestamps**: `created_at` and `updated_at` on all entities

### Database Tables

See `supabase-schema.sql` for complete schema definition.

---

## Authentication & Authorization

### Authentication Flow

1. **Email/Password**:
   - User signs up → Supabase creates auth user → Profile created
   - User logs in → Supabase validates → Session created (24h)

2. **Google OAuth**:
   - User clicks "Sign in with Google" → OAuth flow → Supabase creates/updates user → Session created

3. **Session Management**:
   - Sessions stored in Supabase
   - 24-hour expiration
   - Automatic refresh handled by Supabase

### Authorization

**Role Hierarchy**:
- **OWNER**: Full control (delete team, transfer ownership)
- **ADMIN**: Manage members (kick MEMBERs), manage projects
- **MEMBER**: Work on projects/issues

**Permission Checks**:
- Client-side: UI elements hidden based on role
- Server-side: API routes verify team membership via `lib/authz.ts`
- Returns 404 for non-existent resources
- Returns 403 for unauthorized actions

**Authorization Helpers** (`lib/authz.ts`):
- `verifyTeamMembership()` - Check user is team member
- `verifyProjectAccess()` - Check user can access project
- `verifyIssueAccess()` - Check user can access issue
- `hasPermission()` - Check permission level

---

## API Design

### API Routes Structure

```
/api/
├── ai/
│   ├── summary/          POST - Generate issue summary
│   ├── suggestion/       POST - Generate solution suggestion
│   ├── labels/           POST - Recommend labels
│   ├── duplicates/       POST - Detect duplicate issues
│   └── comment-summary/  POST - Summarize comments
└── notifications/
    └── due-date-reminders/ GET - Check and create reminders
```

### API Design Principles

1. **RESTful**: Use appropriate HTTP methods
2. **Authentication**: All routes require Bearer token
3. **Authorization**: Verify team membership on all routes
4. **Error Handling**: Consistent error responses
5. **Rate Limiting**: AI routes enforce rate limits
6. **Caching**: AI results cached in database

### Request/Response Format

**Request**:
```typescript
Headers: {
  Authorization: "Bearer <token>",
  Content-Type: "application/json"
}
Body: { ... }
```

**Response**:
```typescript
Success: {
  data: { ... }
}
Error: {
  error: "Error message",
  status: 400/401/403/404/429/500
}
```

---

## AI Integration

### AI Service Architecture

```
Client Component
    │
    ▼
API Route (/api/ai/*)
    │
    ├── Verify Authentication
    ├── Verify Authorization (team membership)
    ├── Check Rate Limit
    ├── Check Cache
    │   └── Return cached if exists
    ├── Call OpenAI API
    ├── Cache Result
    └── Return Response
```

### AI Features

1. **Summary** (`lib/ai.ts:generateSummary`)
   - Input: Issue description
   - Output: 2-4 sentence summary
   - Cache: By issue ID + description hash

2. **Suggestion** (`lib/ai.ts:generateSuggestion`)
   - Input: Issue description
   - Output: Solution suggestions
   - Cache: By issue ID + description hash

3. **Auto-Label** (`lib/ai.ts:recommendLabels`)
   - Input: Title, description, available labels
   - Output: Up to 3 recommended label IDs
   - No caching (project-specific)

4. **Duplicate Detection** (`lib/ai.ts:detectDuplicates`)
   - Input: Title, description, candidate issues
   - Output: Up to 3 similar issue IDs
   - No caching (real-time check)

5. **Comment Summary** (`lib/ai.ts:summarizeComments`)
   - Input: List of comments
   - Output: 3-5 sentence summary
   - Cache: By issue ID + comment count

### Rate Limiting

- **Storage**: `ai_rate_limits` table
- **Limits**: 10/minute or 100/day per user
- **Enforcement**: `lib/ai.ts:checkRateLimit`
- **Error**: Returns 429 with remaining time/count

### Caching

- **Storage**: `ai_results` table
- **Key**: Issue ID + task type + content hash
- **Invalidation**:
  - Summary/Suggestion: When description changes
  - Comment Summary: When new comment added
- **Functions**: `getCachedResult()`, `saveCachedResult()`

---

## State Management

### Client-Side State

- **React Hooks**: `useState`, `useEffect` for local state
- **No Global State Library**: Simple component-level state
- **Server State**: Fetched on-demand via Supabase client

### Data Fetching Patterns

1. **On Mount**: `useEffect(() => { loadData() }, [])`
2. **On Dependency Change**: `useEffect(() => { loadData() }, [dependency])`
3. **On User Action**: Event handlers call async functions

### State Updates

- **Optimistic Updates**: Not implemented (can be added)
- **Refetch After Mutation**: Call `loadData()` after create/update/delete
- **Real-time**: Not implemented (requires WebSocket)

---

## Error Handling

### Client-Side Error Handling

1. **Try-Catch Blocks**: All async functions wrapped
2. **Error State**: `useState` for error messages
3. **User Feedback**: Alert dialogs or inline messages
4. **Loading States**: Show spinners during async operations

### Server-Side Error Handling

1. **API Routes**: Try-catch with appropriate status codes
2. **Database Errors**: Caught and returned as 500
3. **Validation Errors**: Return 400 with message
4. **Authorization Errors**: Return 403/404

### Error Types

- **400 Bad Request**: Invalid input, validation errors
- **401 Unauthorized**: Missing or invalid token
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource doesn't exist or access denied
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Server/database errors

---

## Performance Optimizations

### Frontend

1. **Code Splitting**: Next.js automatic code splitting
2. **Image Optimization**: Next.js Image component (if used)
3. **Lazy Loading**: Components loaded on demand
4. **Pagination**: Large lists paginated (20 items per page)
5. **Debouncing**: Search inputs debounced (can be added)

### Backend

1. **Database Indexes**: Foreign keys and frequently queried fields
2. **Query Optimization**: Select only needed fields
3. **Caching**: AI results cached in database
4. **Rate Limiting**: Prevents API abuse

### Database

1. **Indexes**: On foreign keys and search fields
2. **Soft Delete**: Efficient filtering with `deleted_at IS NULL`
3. **Pagination**: Limit results with `.range()`

---

## Security Considerations

### Authentication Security

1. **Password Hashing**: Handled by Supabase (bcrypt)
2. **Session Management**: Secure cookies via Supabase
3. **Token Expiration**: 24-hour sessions
4. **OAuth**: Secure OAuth 2.0 flow

### Authorization Security

1. **Team Membership Verification**: All API routes verify membership
2. **Role-Based Access**: Permissions checked before actions
3. **Resource Isolation**: Users can only access their team's resources
4. **404 for Unauthorized**: Don't reveal existence of resources

### Data Security

1. **Input Validation**: All inputs validated (length, format)
2. **SQL Injection**: Prevented by Supabase parameterized queries
3. **XSS Prevention**: React automatically escapes content
4. **CSRF Protection**: Next.js built-in protection

### API Security

1. **Authentication Required**: All routes require Bearer token
2. **Rate Limiting**: AI routes rate-limited
3. **Error Messages**: Don't leak sensitive information
4. **Service Role Key**: Only used server-side, never exposed

### Environment Variables

- **Client-Side**: Only `NEXT_PUBLIC_*` variables exposed
- **Server-Side**: `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY` kept secret
- **Never Commit**: `.env.local` in `.gitignore`

---

## Future Enhancements

### Recommended Improvements

1. **Real-time Updates**: WebSocket integration for live updates
2. **Row Level Security**: Implement Supabase RLS policies
3. **Unit Tests**: Add Jest/React Testing Library tests
4. **E2E Tests**: Add Playwright/Cypress tests
5. **Error Monitoring**: Add Sentry or similar
6. **Performance Monitoring**: Add analytics
7. **Advanced Search**: Full-text search with PostgreSQL
8. **File Attachments**: Add file upload to issues
9. **Email Notifications**: Implement actual email sending
10. **Cron Jobs**: Set up automated due date reminders

---

## Code Quality

### TypeScript

- **Strict Mode**: Enabled
- **Type Safety**: All functions typed
- **Interfaces**: Defined for all data structures

### Code Organization

- **Component Structure**: Logical grouping by feature
- **Reusable Components**: Shared UI components
- **Helper Functions**: Utility functions in `lib/`
- **Separation of Concerns**: Clear boundaries between layers

### Best Practices

- **DRY Principle**: Reusable functions and components
- **Single Responsibility**: Each component/function has one purpose
- **Error Handling**: Comprehensive error handling
- **Loading States**: User feedback during async operations
- **Accessibility**: Basic ARIA attributes (can be enhanced)

---

## Deployment

### Vercel Deployment

1. **Build**: `npm run build`
2. **Environment Variables**: Set in Vercel dashboard
3. **Supabase Redirect URLs**: Update to include Vercel domain
4. **Database Migrations**: Run schema on Supabase

### Post-Deployment Checklist

- [ ] Environment variables configured
- [ ] Supabase redirect URLs updated
- [ ] Google OAuth configured
- [ ] Database schema applied
- [ ] Test authentication flows
- [ ] Test AI features
- [ ] Monitor error logs

---

## Maintenance

### Regular Tasks

1. **Dependency Updates**: Keep packages up to date
2. **Security Patches**: Apply security updates promptly
3. **Database Backups**: Supabase handles automatic backups
4. **Error Monitoring**: Review and fix errors
5. **Performance Monitoring**: Optimize slow queries

### Code Maintenance

- **Refactoring**: Improve code quality over time
- **Documentation**: Keep docs up to date
- **Testing**: Add tests for new features
- **Code Review**: Review before merging

---

## Conclusion

Jira Lite AI is built with modern web technologies and follows best practices for security, performance, and maintainability. The architecture is scalable and can be extended with additional features as needed.

For questions or contributions, please refer to the main [README.md](./README.md).

