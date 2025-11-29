# Hướng Dẫn Setup Supabase - Lấy API Keys

Tài liệu này hướng dẫn chi tiết cách lấy các API keys từ Supabase để cấu hình ứng dụng.

## Bước 1: Tạo Supabase Project

1. Truy cập [https://supabase.com](https://supabase.com)
2. Đăng nhập hoặc đăng ký tài khoản
3. Click **"New Project"** hoặc **"Create a new project"**
4. Điền thông tin:
   - **Name**: Tên project (ví dụ: `jira-lite`)
   - **Database Password**: Tạo password mạnh (lưu lại để dùng sau)
   - **Region**: Chọn region gần bạn nhất
   - **Pricing Plan**: Chọn Free tier (đủ cho development)
5. Click **"Create new project"**
6. Đợi project được tạo (khoảng 2-3 phút)

## Bước 2: Lấy API Keys

### 2.1. Lấy Project URL và Anon Key

1. Trong Supabase Dashboard, vào project vừa tạo
2. Click vào **Settings** (biểu tượng bánh răng) ở sidebar bên trái
3. Click vào **API** trong menu Settings
4. Bạn sẽ thấy section **"Project API keys"**

Tại đây bạn sẽ thấy:

#### **Project URL**
```
https://xxxxxxxxxxxxx.supabase.co
```
- Copy URL này → Đây là `NEXT_PUBLIC_SUPABASE_URL`

#### **anon public key**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4eHh4eHh4eHh4eHh4eHh4eCIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNjQwMDAwMDAwLCJleHAiOjE5NTUzNjQwMDB9.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```
- Copy key này → Đây là `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Key này **AN TOÀN** để expose trong client-side code (có prefix `NEXT_PUBLIC_`)

### 2.2. Lấy Service Role Key

**⚠️ QUAN TRỌNG: Service Role Key là SECRET, không được expose trong client-side!**

1. Vẫn trong trang **Settings > API**
2. Scroll xuống section **"Project API keys"**
3. Tìm **"service_role secret"**
4. Click vào icon **👁️ (eye)** để hiển thị key
5. Copy key này → Đây là `SUPABASE_SERVICE_ROLE_KEY`

**Lưu ý:**
- Service Role Key có quyền **FULL ACCESS** đến database
- **KHÔNG BAO GIỜ** commit key này vào Git
- **KHÔNG BAO GIỜ** expose trong client-side code
- Chỉ dùng trong server-side code (API routes)

## Bước 3: Cấu hình Environment Variables

### 3.1. Tạo file `.env.local`

Trong thư mục root của project (`jira-lite/`), tạo file `.env.local`:

```bash
# Windows PowerShell
New-Item -Path .env.local -ItemType File

# Linux/Mac
touch .env.local
```

### 3.2. Thêm các keys vào `.env.local`

Mở file `.env.local` và thêm:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenAI Configuration
OPENAI_API_KEY=sk-...
```

**Lưu ý:**
- Thay `xxxxxxxxxxxxx` bằng Project URL thực tế
- Thay các keys bằng keys thực tế từ Supabase
- Không có dấu ngoặc kép hoặc khoảng trắng thừa

### 3.3. Verify `.gitignore`

Đảm bảo file `.env.local` đã được ignore trong Git:

```bash
# Kiểm tra .gitignore
cat .gitignore | grep .env
```

Nếu chưa có, thêm vào `.gitignore`:
```
.env*.local
```

## Bước 4: Chạy Database Schema

1. Trong Supabase Dashboard, click vào **SQL Editor** ở sidebar
2. Click **"New query"**
3. Mở file `supabase-schema.sql` trong project
4. Copy toàn bộ nội dung và paste vào SQL Editor
5. Click **"Run"** hoặc nhấn `Ctrl+Enter` (Windows) / `Cmd+Enter` (Mac)
6. Đợi query chạy xong (có thể mất vài giây)
7. Kiểm tra kết quả:
   - Nếu thành công: Sẽ thấy message "Success. No rows returned"
   - Nếu có lỗi: Sẽ thấy error message (thường là do đã chạy schema trước đó)

## Bước 5: Enable Google OAuth (Optional)

Nếu muốn sử dụng Google OAuth login:

1. Trong Supabase Dashboard, vào **Authentication > Providers**
2. Tìm **Google** và click để enable
3. Cần có Google OAuth credentials:
   - Tạo project tại [Google Cloud Console](https://console.cloud.google.com)
   - Enable Google+ API
   - Tạo OAuth 2.0 credentials
   - Lấy Client ID và Client Secret
4. Điền vào Supabase:
   - **Client ID (for OAuth)**: Google Client ID
   - **Client Secret (for OAuth)**: Google Client Secret
5. Thêm Redirect URL trong Google Console:
   ```
   https://xxxxxxxxxxxxx.supabase.co/auth/v1/callback
   ```
   (Thay `xxxxxxxxxxxxx` bằng project ID của bạn)

## Bước 6: Verify Setup

### 6.1. Kiểm tra Database Tables

1. Vào **Table Editor** trong Supabase Dashboard
2. Kiểm tra các tables đã được tạo:
   - `profiles`
   - `teams`
   - `team_members`
   - `projects`
   - `issues`
   - `project_statuses`
   - `project_labels`
   - `comments`
   - `notifications`
   - ... và các tables khác

### 6.2. Test Connection

Chạy development server:

```bash
npm run dev
```

Mở browser console và kiểm tra:
- Không có lỗi về Supabase connection
- Có thể sign up/login thành công

## Troubleshooting

### Lỗi: "Invalid API key"

**Nguyên nhân:**
- Key bị copy sai (thiếu ký tự, có khoảng trắng)
- Key không đúng (anon key vs service role key)

**Giải pháp:**
- Copy lại key từ Supabase Dashboard
- Đảm bảo không có khoảng trắng thừa
- Kiểm tra lại prefix: `NEXT_PUBLIC_` cho anon key

### Lỗi: "JWT expired" hoặc "Invalid JWT"

**Nguyên nhân:**
- Key đã bị rotate hoặc thay đổi
- Key không đúng format

**Giải pháp:**
- Lấy lại key mới từ Supabase Dashboard
- Update `.env.local` với key mới
- Restart development server

### Lỗi: "relation does not exist"

**Nguyên nhân:**
- Database schema chưa được chạy
- Schema chạy không thành công

**Giải pháp:**
- Chạy lại `supabase-schema.sql` trong SQL Editor
- Kiểm tra error messages trong SQL Editor
- Verify tables đã được tạo trong Table Editor

### Lỗi: "permission denied"

**Nguyên nhân:**
- Row Level Security (RLS) policies chưa được setup
- Service role key không được dùng đúng chỗ

**Giải pháp:**
- Kiểm tra RLS policies trong Supabase
- Đảm bảo service role key chỉ dùng trong API routes (server-side)

## Security Best Practices

1. **Never commit `.env.local`**
   - File này chứa secrets
   - Đã được ignore trong `.gitignore`

2. **Use Anon Key in Client**
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` an toàn cho client-side
   - Có RLS policies để bảo vệ data

3. **Use Service Role Key Only in Server**
   - `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng trong API routes
   - Không expose trong client-side code

4. **Rotate Keys Regularly**
   - Nếu key bị leak, rotate ngay lập tức
   - Vào Settings > API > Reset API keys

## Visual Guide

### Vị trí các keys trong Supabase Dashboard:

```
Supabase Dashboard
├── Settings (⚙️)
    └── API
        ├── Project URL → NEXT_PUBLIC_SUPABASE_URL
        ├── anon public → NEXT_PUBLIC_SUPABASE_ANON_KEY
        └── service_role → SUPABASE_SERVICE_ROLE_KEY (👁️ để hiện)
```

## Next Steps

Sau khi setup xong Supabase:

1. ✅ Verify environment variables trong `.env.local`
2. ✅ Chạy database schema
3. ✅ Test connection với `npm run dev`
4. ✅ Thử sign up/login
5. ✅ Xem [TESTING.md](./TESTING.md) để test các features

## Tham Khảo

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase API Keys Guide](https://supabase.com/docs/guides/api/api-keys)
- [Supabase Auth Setup](https://supabase.com/docs/guides/auth)

