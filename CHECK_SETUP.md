# Checklist Setup - Jira Lite AI

Kiểm tra xem bạn đã setup đầy đủ chưa:

## ✅ Checklist

### 1. Database Schema
- [x] Đã chạy `supabase-schema.sql` trong Supabase SQL Editor
- [x] Thấy message "Success. No rows returned"
- [ ] Kiểm tra tables đã được tạo (xem bên dưới)

**Cách kiểm tra tables:**
1. Vào Supabase Dashboard
2. Click **Table Editor** ở sidebar
3. Kiểm tra các tables sau đã có:
   - `profiles`
   - `teams`
   - `team_members`
   - `projects`
   - `issues`
   - `project_statuses`
   - `project_labels`
   - `comments`
   - `notifications`
   - `ai_results`
   - `ai_rate_limits`

### 2. Environment Variables
- [ ] Đã tạo file `.env.local` trong thư mục `jira-lite/`
- [ ] Đã điền `NEXT_PUBLIC_SUPABASE_URL`
- [ ] Đã điền `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Đã điền `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Đã điền `OPENAI_API_KEY`

**Cách tạo `.env.local`:**
1. Copy file `.env.example` thành `.env.local`
2. Điền các giá trị thực tế từ Supabase và OpenAI

### 3. Supabase Configuration
- [ ] Đã enable Google OAuth (nếu muốn dùng Google login)
- [ ] Đã cấu hình redirect URLs (cho production)

### 4. Development Server
- [ ] Server đang chạy tại http://localhost:3000
- [ ] Không có lỗi trong terminal
- [ ] Có thể truy cập trang chủ

## 🔍 Kiểm tra Chi Tiết

### Kiểm tra Database Connection

Mở browser console (F12) và chạy:

```javascript
// Test Supabase connection
fetch('/api/test-connection')
  .then(r => r.json())
  .then(console.log)
```

Hoặc kiểm tra trong code:
1. Mở `src/app/page.tsx`
2. Thêm test connection code (tạm thời)

### Kiểm tra Environment Variables

Trong terminal, chạy:

```bash
# Windows PowerShell
$env:NEXT_PUBLIC_SUPABASE_URL

# Hoặc kiểm tra trong code
node -e "console.log(process.env.NEXT_PUBLIC_SUPABASE_URL)"
```

**Lưu ý:** Environment variables chỉ load khi restart server!

### Kiểm tra Tables trong Supabase

1. Vào Supabase Dashboard
2. Click **Table Editor**
3. Kiểm tra các tables sau:

**Required Tables:**
- ✅ `profiles`
- ✅ `teams`
- ✅ `team_members`
- ✅ `team_invites`
- ✅ `projects`
- ✅ `project_favorites`
- ✅ `project_statuses`
- ✅ `project_labels`
- ✅ `issues`
- ✅ `issue_labels`
- ✅ `issue_subtasks`
- ✅ `comments`
- ✅ `issue_histories`
- ✅ `activity_logs`
- ✅ `notifications`
- ✅ `ai_results`
- ✅ `ai_rate_limits`

**Required Enums:**
- ✅ `team_role` (OWNER, ADMIN, MEMBER)
- ✅ `issue_priority` (HIGH, MEDIUM, LOW)

## 🚨 Troubleshooting

### Lỗi: "Invalid API key"
- Kiểm tra `.env.local` đã được tạo chưa
- Kiểm tra keys đã copy đúng chưa (không có spaces thừa)
- **Restart server** sau khi tạo/sửa `.env.local`

### Lỗi: "Table does not exist"
- Chạy lại `supabase-schema.sql` trong SQL Editor
- Kiểm tra schema đã được apply vào đúng database chưa

### Lỗi: "Unauthorized" hoặc "Forbidden"
- Kiểm tra `NEXT_PUBLIC_SUPABASE_ANON_KEY` đã đúng chưa
- Kiểm tra `SUPABASE_SERVICE_ROLE_KEY` đã đúng chưa (cho API routes)

### Server không chạy
- Kiểm tra port 3000 có bị chiếm không: `netstat -ano | findstr :3000`
- Thử port khác: `npm run dev -- -p 3001`

## ✅ Sau Khi Setup Xong

1. **Truy cập**: http://localhost:3000
2. **Sign Up**: Tạo tài khoản mới
3. **Tạo Team**: Tạo team đầu tiên
4. **Tạo Project**: Tạo project trong team
5. **Tạo Issue**: Tạo issue và test các tính năng

## 📚 Tài Liệu Tham Khảo

- [QUICK_START.md](./QUICK_START.md) - Hướng dẫn nhanh
- [SETUP_SUPABASE.md](./SETUP_SUPABASE.md) - Setup Supabase chi tiết
- [TESTING.md](./TESTING.md) - Hướng dẫn testing

