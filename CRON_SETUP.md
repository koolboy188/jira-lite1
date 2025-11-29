# Due Date Reminders - Cron Setup Guide

The application includes an API route for checking and creating due date reminder notifications. To enable automatic daily reminders, you need to set up a cron job.

## API Endpoint

**GET** `/api/notifications/due-date-reminders`

This endpoint:
- Checks for issues due tomorrow (creates "due_date_approaching" notifications)
- Checks for issues due today (creates "due_date_today" notifications)
- Prevents duplicate notifications
- Returns statistics about created notifications

## Setup Options

### Option 1: Vercel Cron Jobs (Recommended for Vercel deployments)

1. Create `vercel.json` in the project root:

```json
{
  "crons": [
    {
      "path": "/api/notifications/due-date-reminders",
      "schedule": "0 9 * * *"
    }
  ]
}
```

This runs daily at 9 AM UTC.

2. Deploy to Vercel - cron jobs are automatically enabled.

### Option 2: GitHub Actions

Create `.github/workflows/due-date-reminders.yml`:

```yaml
name: Due Date Reminders

on:
  schedule:
    - cron: '0 9 * * *'  # Daily at 9 AM UTC
  workflow_dispatch:  # Allow manual trigger

jobs:
  remind:
    runs-on: ubuntu-latest
    steps:
      - name: Call API
        run: |
          curl -X GET "${{ secrets.APP_URL }}/api/notifications/due-date-reminders"
```

### Option 3: External Cron Service

Use services like:
- **cron-job.org** (free)
- **EasyCron** (free tier available)
- **Cronitor** (free tier available)

Configure to call:
```
GET https://your-app.vercel.app/api/notifications/due-date-reminders
```

Schedule: Daily at your preferred time (e.g., 9 AM UTC)

### Option 4: Manual Testing

You can manually trigger the endpoint:

```bash
curl https://your-app.vercel.app/api/notifications/due-date-reminders
```

Or visit the URL in your browser.

## Response Format

```json
{
  "success": true,
  "approaching": 5,
  "today": 2,
  "notificationsCreated": 7
}
```

## Notes

- The endpoint is idempotent - it won't create duplicate notifications
- Only creates notifications for issues with assignees
- Only creates notifications for non-deleted issues
- Checks for existing unread notifications before creating new ones

## Environment Variables Required

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Make sure these are set in your deployment environment.

