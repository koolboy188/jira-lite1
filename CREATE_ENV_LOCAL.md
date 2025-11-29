# Hướng Dẫn Tạo File .env.local

## Vấn Đề

Bạn đang gặp lỗi "Application error: a client-side exception has occurred" vì file `.env.local` chưa được tạo hoặc chưa có đầy đủ environment variables.

## Giải Pháp

### Bước 1: Tạo File .env.local

**Windows PowerShell:**
```powershell
# Trong thư mục jira-lite/
New-Item -Path .env.local -ItemType File
```

**Hoặc tạo thủ công:**
1. Mở Notepad hoặc text editor
2. Tạo file mới
3. Lưu với tên `.env.local` (có dấu chấm ở đầu)
4. Đảm bảo lưu trong thư mục `jira-lite/`

### Bước 2: Thêm Nội Dung Vào File

Mở file `.env.local` và thêm:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
OPENAI_API_KEY=sk-your-openai-api-key-here
```

### Bước 3: Lấy Các Keys

#### Supabase Keys:

1. Vào [supabase.com](https://supabase.com) và đăng nhập
2. Chọn project của bạn
3. Vào **Settings** (biểu tượng bánh răng) > **API**
4. Copy các giá trị:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret** → `SUPABASE_SERVICE_ROLE_KEY` (click icon 👁️ để hiện)

#### OpenAI Key:

1. Vào [platform.openai.com](https://platform.openai.com/api-keys)
2. Tạo API key mới
3. Copy key → `OPENAI_API_KEY`

### Bước 4: Kiểm Tra File

File `.env.local` của bạn nên trông như thế này:

```env
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTY0MDAwMDAwMCwiZXhwIjoxOTU1MzY0MDAwfQ.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNjQwMDAwMDAwLCJleHAiOjE5NTUzNjQwMDB9.yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**Lưu ý:**
- Không có dấu ngoặc kép
- Không có khoảng trắng thừa
- Mỗi dòng một biến

### Bước 5: Restart Development Server

**QUAN TRỌNG:** Sau khi tạo/sửa `.env.local`, bạn PHẢI restart server:

1. Dừng server hiện tại: Nhấn `Ctrl+C` trong terminal
2. Chạy lại: `npm run dev`
3. Refresh browser

### Bước 6: Kiểm Tra

1. Mở browser: http://localhost:3000
2. Nếu thấy trang login/signup → ✅ Setup thành công!
3. Nếu vẫn thấy lỗi → Kiểm tra lại các keys đã đúng chưa

## Troubleshooting

### Lỗi: "File not found" khi tạo .env.local

**Windows:**
- File Explorer có thể ẩn files bắt đầu bằng dấu chấm
- Dùng PowerShell hoặc Command Prompt để tạo
- Hoặc đổi tên thành `env.local` (không có dấu chấm) và Next.js vẫn sẽ đọc

### Lỗi: "Invalid API key"

- Kiểm tra keys đã copy đúng chưa (không có spaces thừa)
- Kiểm tra Supabase project đang active
- Restart server sau khi sửa file

### Lỗi: Vẫn thấy lỗi sau khi restart

1. Kiểm tra file `.env.local` có trong thư mục `jira-lite/` không
2. Kiểm tra tên file đúng là `.env.local` (có dấu chấm)
3. Xóa `.next` folder và chạy lại:
   ```bash
   rm -rf .next
   npm run dev
   ```

## Xem Thêm

- [SETUP_SUPABASE.md](./SETUP_SUPABASE.md) - Hướng dẫn chi tiết lấy Supabase keys
- [QUICK_START.md](./QUICK_START.md) - Hướng dẫn nhanh
- [CHECK_SETUP.md](./CHECK_SETUP.md) - Checklist setup

