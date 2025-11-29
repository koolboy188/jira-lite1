# Quick Deploy Guide - Jira Lite AI

## 🚀 Deploy trong 5 phút

### Bước 1: Push lên GitHub (2 phút)

```bash
# Kiểm tra git status
git status

# Thêm tất cả files
git add .

# Commit
git commit -m "Ready for deployment"

# Thêm remote (thay YOUR_USERNAME và REPO_NAME)
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git

# Push
git branch -M main
git push -u origin main
```

**Lưu ý**: Tạo repository trên GitHub trước nếu chưa có.

### Bước 2: Deploy lên Vercel (3 phút)

1. **Đăng nhập Vercel**: https://vercel.com → Sign in with GitHub

2. **Import Project**:
   - Click "Add New..." → "Project"
   - Chọn repository `jira-lite`
   - Click "Import"

3. **Add Environment Variables**:
   - Scroll xuống "Environment Variables"
   - Thêm từng biến sau:

   ```
   NEXT_PUBLIC_SUPABASE_URL = [lấy từ Supabase Dashboard → Settings → API]
   NEXT_PUBLIC_SUPABASE_ANON_KEY = [lấy từ Supabase Dashboard → Settings → API]
   SUPABASE_SERVICE_ROLE_KEY = [lấy từ Supabase Dashboard → Settings → API]
   OPENAI_API_KEY = [lấy từ OpenAI Platform → API Keys]
   ```

4. **Deploy**:
   - Click "Deploy"
   - Đợi 2-3 phút
   - ✅ Done! URL: `https://your-project.vercel.app`

### Bước 3: Cấu hình Supabase (1 phút)

1. Vào [Supabase Dashboard](https://app.supabase.com)
2. Chọn project → **Settings** → **API**
3. Thêm Vercel URL vào **Site URL**:
   ```
   https://your-project.vercel.app
   ```
4. Vào **Authentication** → **URL Configuration**
5. Thêm vào **Redirect URLs**:
   ```
   https://your-project.vercel.app/auth/callback
   ```

### Bước 4: Test (1 phút)

1. Mở URL Vercel: `https://your-project.vercel.app`
2. Test:
   - ✅ Sign up
   - ✅ Login
   - ✅ Tạo team
   - ✅ Tạo project

---

## 📝 Lấy Keys

### Supabase Keys

1. Vào https://app.supabase.com
2. Chọn project
3. **Settings** → **API**
4. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`

### OpenAI Key

1. Vào https://platform.openai.com/api-keys
2. Click "Create new secret key"
3. Copy key → `OPENAI_API_KEY`

---

## ⚠️ Troubleshooting

**Build fails?**
- Kiểm tra environment variables đã đầy đủ chưa
- Xem logs trong Vercel dashboard

**App error?**
- Kiểm tra Supabase URL và keys
- Kiểm tra database schema đã chạy chưa

**Auth không hoạt động?**
- Kiểm tra redirect URLs trong Supabase
- Kiểm tra Site URL đã set đúng chưa

---

**Xem hướng dẫn chi tiết**: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)

