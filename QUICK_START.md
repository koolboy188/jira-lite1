# Quick Start Guide - Jira Lite AI

Hướng dẫn nhanh để chạy ứng dụng Jira Lite AI.

## Bước 1: Kiểm tra Environment Variables

Tạo file `.env.local` trong thư mục `jira-lite/` với nội dung:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
```

**Nếu chưa có file `.env.local`:**
1. Xem hướng dẫn chi tiết: [SETUP_SUPABASE.md](./SETUP_SUPABASE.md)
2. Tạo Supabase project tại [supabase.com](https://supabase.com)
3. Lấy các keys từ Supabase dashboard
4. Tạo OpenAI API key tại [platform.openai.com](https://platform.openai.com)

## Bước 2: Setup Database

1. Mở Supabase dashboard
2. Vào **SQL Editor**
3. Copy nội dung file `supabase-schema.sql`
4. Paste và chạy trong SQL Editor
5. Kiểm tra các tables đã được tạo

## Bước 3: Chạy Development Server

```bash
npm run dev
```

Server sẽ chạy tại: **http://localhost:3000**

## Bước 4: Truy cập Ứng dụng

1. Mở browser và truy cập: **http://localhost:3000**
2. Click **"Sign Up"** để tạo tài khoản mới
3. Hoặc click **"Login"** nếu đã có tài khoản

## Bước 5: Sử dụng Ứng dụng

1. **Tạo Team**: Sau khi login, tạo team đầu tiên
2. **Tạo Project**: Tạo project trong team
3. **Tạo Issue**: Tạo issue trong project
4. **Sử dụng Kanban**: Drag & drop issues giữa các columns

## Troubleshooting

### Lỗi: "Invalid API key" hoặc "Unauthorized"
- Kiểm tra `.env.local` đã được tạo chưa
- Kiểm tra các keys đã đúng chưa
- Restart development server sau khi thêm `.env.local`

### Lỗi: "Table does not exist"
- Chạy lại `supabase-schema.sql` trong Supabase SQL Editor
- Kiểm tra database connection

### Lỗi: "Port already in use"
- Port 3000 đang được sử dụng
- Chạy: `npm run dev -- -p 3001` để dùng port khác

## Cần Giúp Đỡ?

- **Setup chi tiết**: Xem [SETUP_SUPABASE.md](./SETUP_SUPABASE.md)
- **Testing**: Xem [TESTING.md](./TESTING.md)
- **Features**: Xem [FEATURES.md](./FEATURES.md)
- **Architecture**: Xem [ARCHITECTURE.md](./ARCHITECTURE.md)

