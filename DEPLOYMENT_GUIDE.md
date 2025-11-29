# Hướng Dẫn Deploy - Jira Lite AI

## 📋 Tổng Quan

Tài liệu này hướng dẫn cách push code lên GitHub và deploy ứng dụng lên Vercel.

---

## 🔧 Bước 0: Kiểm Tra & Cài Đặt Git

### 0.1. Kiểm Tra Git

Mở PowerShell và chạy:

```powershell
git --version
```

**Nếu hiển thị lỗi "git is not recognized"**: Git chưa được cài đặt.

### 0.2. Cài Đặt Git (Nếu Chưa Có)

**📖 Xem hướng dẫn chi tiết**: [GIT_SETUP_GUIDE.md](./GIT_SETUP_GUIDE.md)

**Cách nhanh**:
1. Download Git: https://git-scm.com/download/win
2. Chạy installer và cài đặt
3. **Quan trọng**: Khởi động lại PowerShell sau khi cài
4. Verify: `git --version`

**Hoặc dùng winget** (nếu có):
```powershell
winget install --id Git.Git -e --source winget
```

### 0.3. Cấu Hình Git (Lần Đầu)

```powershell
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

---

## 🚀 Bước 1: Push Code Lên GitHub

### 1.1. Tạo Repository trên GitHub

1. Đăng nhập vào [GitHub](https://github.com)
2. Click **"New repository"** hoặc **"+"** → **"New repository"**
3. Điền thông tin:
   - **Repository name**: `jira-lite` (hoặc tên bạn muốn)
   - **Description**: "AI-Powered Issue Tracking Application"
   - **Visibility**: Public hoặc Private (tùy chọn)
   - **Không** check "Initialize with README" (vì đã có code)
4. Click **"Create repository"**

### 1.2. Push Code Lên GitHub

Mở terminal trong thư mục project và chạy các lệnh sau:

```bash
# Kiểm tra git status
git status

# Thêm tất cả files (trừ .env.local đã được ignore)
git add .

# Commit code
git commit -m "Initial commit: Jira Lite AI application"

# Thêm remote repository (thay YOUR_USERNAME và YOUR_REPO_NAME)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push code lên GitHub
git branch -M main
git push -u origin main
```

**Lưu ý**: 
- Thay `YOUR_USERNAME` bằng GitHub username của bạn
- Thay `YOUR_REPO_NAME` bằng tên repository bạn vừa tạo
- Nếu repository là private, bạn có thể cần authenticate

### 1.3. Verify

Kiểm tra trên GitHub để đảm bảo code đã được push thành công.

---

## 🌐 Bước 2: Deploy Lên Vercel

### 2.1. Tạo Tài Khoản Vercel

1. Truy cập [Vercel](https://vercel.com)
2. Click **"Sign Up"**
3. Chọn **"Continue with GitHub"** để đăng nhập bằng GitHub account
4. Authorize Vercel để truy cập GitHub repositories

### 2.2. Import Project

1. Sau khi đăng nhập, click **"Add New..."** → **"Project"**
2. Tìm và chọn repository `jira-lite` của bạn
3. Click **"Import"**

### 2.3. Cấu Hình Project

Vercel sẽ tự động detect Next.js project. Cấu hình như sau:

**Framework Preset**: Next.js (tự động detect)

**Root Directory**: `./` (hoặc để mặc định)

**Build Command**: `npm run build` (mặc định)

**Output Directory**: `.next` (mặc định)

**Install Command**: `npm install` (mặc định)

### 2.4. Cấu Hình Environment Variables

Trong màn hình cấu hình project, scroll xuống phần **"Environment Variables"** và thêm các biến sau:

#### Required Variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
```

#### Optional Variables:

```env
# Sentry (nếu sử dụng error monitoring)
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn

# Analytics (nếu sử dụng)
NEXT_PUBLIC_ANALYTICS_ENABLED=true
```

**Cách lấy các keys:**

1. **Supabase Keys**:
   - Vào [Supabase Dashboard](https://app.supabase.com)
   - Chọn project của bạn
   - Vào **Settings** → **API**
   - Copy:
     - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
     - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

2. **OpenAI API Key**:
   - Vào [OpenAI API Keys](https://platform.openai.com/api-keys)
   - Tạo API key mới hoặc sử dụng key hiện có
   - Copy vào `OPENAI_API_KEY`

3. **Sentry DSN** (Optional):
   - Vào [Sentry](https://sentry.io)
   - Tạo project mới
   - Copy DSN vào `NEXT_PUBLIC_SENTRY_DSN`

### 2.5. Deploy

1. Sau khi thêm tất cả environment variables, click **"Deploy"**
2. Vercel sẽ:
   - Install dependencies
   - Build project
   - Deploy lên production
3. Quá trình này mất khoảng 2-5 phút

### 2.6. Verify Deployment

1. Sau khi deploy xong, bạn sẽ thấy:
   - ✅ **Deployment successful**
   - **Production URL**: `https://your-project.vercel.app`
2. Click vào URL để mở ứng dụng
3. Test các chức năng cơ bản:
   - Login/Signup
   - Tạo team
   - Tạo project
   - Tạo issue

---

## 🔄 Bước 3: Continuous Deployment

### 3.1. Auto Deploy

Vercel tự động deploy mỗi khi bạn push code lên GitHub:

1. Push code lên GitHub:
   ```bash
   git add .
   git commit -m "Your commit message"
   git push origin main
   ```

2. Vercel sẽ tự động:
   - Detect changes
   - Build project
   - Deploy lên production

### 3.2. Preview Deployments

Vercel tự động tạo preview deployments cho mỗi Pull Request:
- Mỗi PR sẽ có một preview URL riêng
- Có thể test trước khi merge vào main

---

## 🗄️ Bước 4: Setup Database trên Supabase

### 4.1. Run SQL Schema

1. Vào [Supabase Dashboard](https://app.supabase.com)
2. Chọn project của bạn
3. Vào **SQL Editor**
4. Copy nội dung từ file `supabase-schema.sql` trong project
5. Paste vào SQL Editor
6. Click **"Run"** để execute

### 4.2. Verify Tables

Vào **Table Editor** để kiểm tra các tables đã được tạo:
- `profiles`
- `teams`
- `team_members`
- `projects`
- `project_statuses`
- `issues`
- `issue_labels`
- `issue_issue_labels`
- `issue_subtasks`
- `comments`
- `notifications`
- `activity_logs`
- `project_favorites`
- `team_invites`
- `ai_results`
- `ai_rate_limits`

### 4.3. Enable Row Level Security (RLS)

Đảm bảo RLS policies đã được setup đúng trong schema SQL.

---

## 🔐 Bước 5: Cấu Hình Supabase Auth

### 5.1. Email Auth

1. Vào **Authentication** → **Providers**
2. Enable **Email** provider
3. Cấu hình email templates (optional)

### 5.2. Google OAuth (Optional)

1. Vào **Authentication** → **Providers**
2. Enable **Google** provider
3. Thêm **Client ID** và **Client Secret** từ Google Cloud Console
4. Thêm **Redirect URL**: `https://your-project.vercel.app/auth/callback`

**Lấy Google OAuth Credentials:**
1. Vào [Google Cloud Console](https://console.cloud.google.com)
2. Tạo project mới hoặc chọn project hiện có
3. Enable **Google+ API**
4. Tạo **OAuth 2.0 Client ID**
5. Add **Authorized redirect URIs**: 
   - `https://your-project.vercel.app/auth/callback`
   - `http://localhost:3000/auth/callback` (cho development)

### 5.3. Email Templates (Optional)

1. Vào **Authentication** → **Email Templates**
2. Customize templates cho:
   - Password reset
   - Email confirmation
   - Magic link

---

## 📧 Bước 6: Setup Email Service (Optional)

### 6.1. Supabase Email

Supabase có email service mặc định, nhưng có giới hạn. Để production, nên dùng:

- **SendGrid**
- **Mailgun**
- **AWS SES**
- **Resend**

### 6.2. Cấu Hình SMTP

1. Vào **Settings** → **Auth** → **SMTP Settings**
2. Điền thông tin SMTP từ email service provider
3. Test email sending

---

## 🧪 Bước 7: Testing Production

### 7.1. Test Checklist

- [ ] Login/Signup hoạt động
- [ ] Google OAuth hoạt động (nếu enabled)
- [ ] Password reset hoạt động
- [ ] Tạo team thành công
- [ ] Tạo project thành công
- [ ] Tạo issue thành công
- [ ] Kanban board hiển thị đúng
- [ ] Drag & drop issues hoạt động
- [ ] Drag & drop columns hoạt động
- [ ] AI features hoạt động (nếu có OpenAI key)
- [ ] Search hoạt động
- [ ] Dashboard charts hiển thị

### 7.2. Common Issues

**Issue**: "Application error"
- **Solution**: Kiểm tra environment variables đã được set đúng chưa

**Issue**: "Database connection error"
- **Solution**: Kiểm tra Supabase URL và keys

**Issue**: "CORS error"
- **Solution**: Thêm domain Vercel vào Supabase allowed origins

**Issue**: "OpenAI API error"
- **Solution**: Kiểm tra OpenAI API key và quota

---

## 🔧 Bước 8: Custom Domain (Optional)

### 8.1. Add Custom Domain

1. Vào Vercel project dashboard
2. Vào **Settings** → **Domains**
3. Thêm domain của bạn
4. Follow instructions để setup DNS

### 8.2. Update Supabase Redirect URLs

1. Vào Supabase Dashboard
2. Vào **Authentication** → **URL Configuration**
3. Thêm custom domain vào:
   - **Site URL**
   - **Redirect URLs**

---

## 📊 Bước 9: Monitoring & Analytics

### 9.1. Vercel Analytics

1. Vào **Analytics** tab trong Vercel dashboard
2. Enable **Web Analytics** (free tier available)
3. Xem traffic và performance metrics

### 9.2. Error Monitoring

Nếu đã setup Sentry:
1. Vào Sentry dashboard
2. Xem errors và performance
3. Setup alerts

### 9.3. Logs

1. Vào **Deployments** tab
2. Click vào deployment
3. Xem **Function Logs** để debug

---

## 🔄 Bước 10: Update Code

### 10.1. Local Development

```bash
# Pull latest code
git pull origin main

# Make changes
# ...

# Commit and push
git add .
git commit -m "Your changes"
git push origin main
```

### 10.2. Vercel Auto Deploy

Vercel sẽ tự động:
1. Detect push to GitHub
2. Build project
3. Deploy to production
4. Send notification email

---

## 📝 Environment Variables Reference

### Production (.env trên Vercel)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenAI
OPENAI_API_KEY=sk-...

# Optional - Sentry
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...

# Optional - Analytics
NEXT_PUBLIC_ANALYTICS_ENABLED=true
```

### Development (.env.local)

```env
# Same as above, but use local Supabase if needed
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
# ... other variables
```

---

## 🚨 Troubleshooting

### Build Fails

**Error**: "Module not found"
- **Solution**: Kiểm tra `package.json` có đầy đủ dependencies

**Error**: "TypeScript errors"
- **Solution**: Fix TypeScript errors trước khi deploy

**Error**: "Environment variable missing"
- **Solution**: Thêm tất cả required env vars vào Vercel

### Runtime Errors

**Error**: "Supabase client error"
- **Solution**: 
  - Kiểm tra Supabase URL và keys
  - Kiểm tra RLS policies
  - Kiểm tra network connectivity

**Error**: "OpenAI API error"
- **Solution**:
  - Kiểm tra API key
  - Kiểm tra quota/usage limits
  - Kiểm tra rate limiting

### Database Issues

**Error**: "Table does not exist"
- **Solution**: Run `supabase-schema.sql` trong Supabase SQL Editor

**Error**: "Permission denied"
- **Solution**: Kiểm tra RLS policies và user permissions

---

## 📚 Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Supabase Documentation](https://supabase.com/docs)
- [GitHub Guides](https://guides.github.com)

---

## ✅ Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] Repository is accessible
- [ ] Vercel account created
- [ ] Project imported to Vercel
- [ ] Environment variables configured
- [ ] Database schema executed
- [ ] RLS policies enabled
- [ ] Auth providers configured
- [ ] Email service configured (optional)
- [ ] Custom domain added (optional)
- [ ] Production URL tested
- [ ] All features working
- [ ] Error monitoring setup (optional)
- [ ] Analytics enabled (optional)

---

**Last Updated**: 2025-01-XX
**Version**: 1.0

