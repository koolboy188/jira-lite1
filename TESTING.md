# Hướng Dẫn Testing - Jira Lite AI

Tài liệu này hướng dẫn cách test toàn bộ các tính năng của ứng dụng Jira Lite AI.

## Mục Lục

1. [Setup Môi Trường Test](#setup-môi-trường-test)
2. [Test Authentication](#test-authentication)
3. [Test Teams & Projects](#test-teams--projects)
4. [Test Issues & Kanban](#test-issues--kanban)
5. [Test AI Features](#test-ai-features)
6. [Test Comments & Notifications](#test-comments--notifications)
7. [Test Dashboards](#test-dashboards)
8. [Test Edge Cases & Error Handling](#test-edge-cases--error-handling)

---

## Setup Môi Trường Test

### 1. Chuẩn bị

```bash
# Clone và cài đặt dependencies
cd jira-lite
npm install

# Tạo file .env.local với các biến môi trường
cp .env.example .env.local
# Điền các giá trị thực tế vào .env.local
```

### 2. Setup Supabase

1. Tạo project mới trên [supabase.com](https://supabase.com)
2. Vào SQL Editor và chạy file `supabase-schema.sql`
3. Enable Google OAuth trong Authentication > Providers
4. Lấy các keys:
   - Project URL
   - Anon key
   - Service role key

### 3. Setup OpenAI

1. Tạo API key tại [platform.openai.com](https://platform.openai.com)
2. Thêm vào `.env.local`:
   ```
   OPENAI_API_KEY=sk-...
   ```

### 4. Chạy Development Server

```bash
npm run dev
```

Truy cập: http://localhost:3000

---

## Test Authentication

### Test Case 1: Sign Up với Email/Password

**Bước:**
1. Vào `/signup`
2. Điền form:
   - Email: `test@example.com`
   - Name: `Test User`
   - Password: `password123` (min 6 ký tự)
3. Click "Sign Up"

**Kỳ vọng:**
- ✅ Tạo tài khoản thành công
- ✅ Tự động login và redirect về home
- ✅ Hiển thị email trong header

**Test lỗi:**
- Email đã tồn tại → Hiển thị lỗi
- Password < 6 ký tự → Validation error
- Email format sai → Validation error

### Test Case 2: Login với Email/Password

**Bước:**
1. Vào `/login`
2. Điền email và password đã đăng ký
3. Click "Login"

**Kỳ vọng:**
- ✅ Login thành công
- ✅ Redirect về home
- ✅ Session được lưu (refresh page vẫn còn login)

**Test lỗi:**
- Email/password sai → "Email or password is incorrect"
- Email chưa đăng ký → Error message

### Test Case 3: Google OAuth Login

**Bước:**
1. Vào `/login`
2. Click "Sign in with Google"
3. Chọn Google account

**Kỳ vọng:**
- ✅ Redirect đến Google OAuth
- ✅ Login thành công
- ✅ Tự động tạo profile nếu là user mới
- ✅ Redirect về home

### Test Case 4: Password Reset

**Bước:**
1. Vào `/login`
2. Click "Forgot password?"
3. Nhập email
4. Check email và click link reset
5. Nhập password mới

**Kỳ vọng:**
- ✅ Nhận email reset password
- ✅ Link có hiệu lực trong 1 giờ
- ✅ Đổi password thành công
- ✅ Login được với password mới

### Test Case 5: Profile Management

**Bước:**
1. Login
2. Vào Settings > Profile
3. Cập nhật name và profile image URL
4. Save

**Kỳ vọng:**
- ✅ Cập nhật thành công
- ✅ Hiển thị ngay lập tức
- ✅ Validation: name 1-50 ký tự

### Test Case 6: Password Change

**Bước:**
1. Login với email/password (không phải Google OAuth)
2. Vào Settings > Change Password
3. Nhập:
   - Current password
   - New password
   - Confirm password
4. Save

**Kỳ vọng:**
- ✅ Đổi password thành công
- ✅ Logout và phải login lại với password mới
- ✅ Google OAuth users không thể đổi password (button disabled)

**Test lỗi:**
- Current password sai → Error
- New password != confirm password → Error

### Test Case 7: Account Deletion

**Bước:**
1. Tạo team và làm OWNER
2. Vào Settings > Delete Account
3. Thử xóa

**Kỳ vọng:**
- ✅ Nếu có owned teams → Error: "Please delete owned teams or transfer ownership first"
- ✅ Nếu không có owned teams → Xóa thành công (soft delete)
- ✅ Logout và không thể login lại

---

## Test Teams & Projects

### Test Case 8: Create Team

**Bước:**
1. Login
2. Vào `/teams`
3. Click "Create Team"
4. Nhập name: `Test Team`
5. Submit

**Kỳ vọng:**
- ✅ Tạo team thành công
- ✅ User tự động trở thành OWNER
- ✅ Hiển thị trong teams list
- ✅ Validation: name 1-50 ký tự

**Test limits:**
- Name > 50 ký tự → Validation error
- Name rỗng → Validation error

### Test Case 9: Team Member Management

**Bước:**
1. Vào team detail
2. Vào Members tab
3. Invite member:
   - Nhập email: `member@example.com`
   - Click "Send Invite"
4. Test role changes (OWNER only):
   - Promote MEMBER → ADMIN
   - Demote ADMIN → MEMBER
   - Transfer OWNER → ADMIN (OWNER cũ thành ADMIN)

**Kỳ vọng:**
- ✅ Invite được gửi (check email hoặc database)
- ✅ Invite expires sau 7 ngày
- ✅ Role changes thành công
- ✅ Phải có ít nhất 1 OWNER

**Test permissions:**
- ADMIN không thể transfer OWNER
- MEMBER không thể change roles
- OWNER không thể leave (chỉ có thể delete team)

### Test Case 10: Create Project

**Bước:**
1. Vào team
2. Click "Create Project"
3. Nhập:
   - Name: `Test Project`
   - Description: `Test description`
4. Submit

**Kỳ vọng:**
- ✅ Tạo project thành công
- ✅ Hiển thị trong projects list
- ✅ Validation: name 1-100 ký tự, description max 2000
- ✅ Limit: max 15 projects per team

**Test limits:**
- Tạo 15 projects → Project thứ 16 bị reject
- Name > 100 ký tự → Validation error

### Test Case 11: Project Favorites & Archive

**Bước:**
1. Vào projects list
2. Click star icon để favorite
3. Click "Archive" để archive project

**Kỳ vọng:**
- ✅ Favorite projects hiển thị đầu tiên
- ✅ Archived projects không hiển thị trong list chính
- ✅ Issues trong archived projects là read-only
- ✅ Có thể restore archived projects

---

## Test Issues & Kanban

### Test Case 12: Create Issue

**Bước:**
1. Vào project detail
2. Click "New Issue"
3. Điền form:
   - Title: `Test Issue`
   - Description: `This is a test issue description`
   - Status: Backlog
   - Priority: HIGH
   - Assignee: Chọn team member
   - Due date: Chọn ngày
   - Labels: Chọn 1-5 labels
4. Submit

**Kỳ vọng:**
- ✅ Tạo issue thành công
- ✅ Hiển thị trong Kanban board
- ✅ Validation: title 1-200 ký tự, description max 5000
- ✅ Limit: max 200 issues per project

**Test limits:**
- Tạo 200 issues → Issue thứ 201 bị reject
- Title > 200 ký tự → Validation error
- Chọn > 5 labels → Warning message

### Test Case 13: Kanban Board Drag & Drop

**Bước:**
1. Vào project detail > Kanban view
2. Drag issue từ "Backlog" sang "In Progress"
3. Drag issue trong cùng column để reorder

**Kỳ vọng:**
- ✅ Status thay đổi khi drag sang column khác
- ✅ Position được lưu khi reorder trong cùng column
- ✅ Refresh page vẫn giữ nguyên vị trí
- ✅ WIP limit warning khi vượt quá

**Test WIP limit:**
1. Set WIP limit = 3 cho column "In Progress"
2. Thêm 4 issues vào column
3. Kỳ vọng: Header column đổi màu (red) và hiển thị warning

### Test Case 14: Custom Statuses

**Bước:**
1. Vào Project Settings > Statuses
2. Click "Add Status"
3. Nhập:
   - Name: `In Review`
   - Color: Chọn màu
   - WIP Limit: 5
4. Save

**Kỳ vọng:**
- ✅ Tạo status thành công
- ✅ Hiển thị trong Kanban board
- ✅ Limit: max 5 custom statuses (total 8 với 3 default)
- ✅ Có thể edit và delete
- ✅ Khi delete, issues chuyển về Backlog

**Test limits:**
- Tạo 5 custom statuses → Status thứ 6 bị reject

### Test Case 15: Labels Management

**Bước:**
1. Vào Project Settings > Labels
2. Click "Add Label"
3. Nhập:
   - Name: `bug`
   - Color: Chọn màu
4. Save

**Kỳ vọng:**
- ✅ Tạo label thành công
- ✅ Có thể apply vào issues
- ✅ Limit: max 20 labels per project
- ✅ Max 5 labels per issue

### Test Case 16: Subtasks

**Bước:**
1. Vào issue detail
2. Scroll xuống Subtasks section
3. Thêm subtasks:
   - "Subtask 1"
   - "Subtask 2"
   - "Subtask 3"
4. Check/uncheck subtasks

**Kỳ vọng:**
- ✅ Thêm subtask thành công
- ✅ Progress hiển thị: "2/3" (done/total)
- ✅ Progress hiển thị trên issue card trong Kanban
- ✅ Limit: max 20 subtasks per issue

### Test Case 17: Issue Change History

**Bước:**
1. Vào issue detail
2. Click "Edit"
3. Thay đổi:
   - Status: Backlog → In Progress
   - Priority: MEDIUM → HIGH
   - Assignee: User A → User B
4. Save
5. Vào History tab

**Kỳ vọng:**
- ✅ Mỗi thay đổi được ghi lại
- ✅ Hiển thị: field, old value, new value, actor, timestamp
- ✅ Sắp xếp theo thời gian (mới nhất trước)

---

## Test AI Features

### Test Case 18: AI Summary

**Bước:**
1. Vào issue detail với description > 10 ký tự
2. Scroll xuống "AI Summary"
3. Click "Generate Summary"

**Kỳ vọng:**
- ✅ Generate summary 2-4 câu
- ✅ Cache result (click lại không gọi API)
- ✅ Invalidate cache khi description thay đổi
- ✅ Error nếu description ≤ 10 ký tự

**Test rate limiting:**
- Gọi 10 lần trong 1 phút → Lần thứ 11 bị rate limit
- Message: "Rate limit exceeded: 10 requests per minute"

### Test Case 19: AI Suggestion

**Bước:**
1. Vào issue detail
2. Click "Get Suggestion"

**Kỳ vọng:**
- ✅ Generate suggestion thực tế
- ✅ Cache và invalidate giống AI Summary

### Test Case 20: AI Auto-Label

**Bước:**
1. Vào Create Issue form
2. Nhập title và description
3. Click "AI Label Recommendation"

**Kỳ vọng:**
- ✅ Recommend tối đa 3 labels từ project labels
- ✅ Labels được highlight
- ✅ User có thể accept/reject
- ✅ Chỉ recommend nếu có labels trong project

### Test Case 21: AI Duplicate Detection

**Bước:**
1. Tạo issue với title: "Fix login bug"
2. Tạo issue mới với title tương tự: "Fix login issue"
3. Trong form, click "Check for Duplicates"

**Kỳ vọng:**
- ✅ Hiển thị warning với danh sách similar issues (max 3)
- ✅ Có links đến các issues tương tự
- ✅ User có thể ignore và tiếp tục tạo

### Test Case 22: AI Comment Summary

**Bước:**
1. Vào issue có ≥ 5 comments
2. Vào Comments tab
3. Click "AI Comment Summary"

**Kỳ vọng:**
- ✅ Generate summary 3-5 câu
- ✅ Chỉ enable khi có ≥ 5 comments
- ✅ Cache invalidate khi có comment mới

---

## Test Comments & Notifications

### Test Case 23: Comments

**Bước:**
1. Vào issue detail > Comments tab
2. Nhập comment: "This is a test comment"
3. Submit
4. Test edit và delete

**Kỳ vọng:**
- ✅ Comment được thêm và hiển thị ngay
- ✅ Sắp xếp theo thời gian (cũ nhất trước)
- ✅ Author có thể delete
- ✅ Issue owner, project owner, team OWNER/ADMIN có thể delete
- ✅ Validation: 1-1000 ký tự

### Test Case 24: Notifications

**Bước:**
1. User A assign issue cho User B
2. User B check notification bell

**Kỳ vọng:**
- ✅ User B nhận notification "You were assigned to issue: ..."
- ✅ Unread count hiển thị
- ✅ Click notification → Mark as read
- ✅ "Mark all as read" hoạt động

**Test các notification types:**
- Issue assigned → Assignee nhận notification
- Comment added → Issue owner và assignee nhận
- Due date approaching (1 day before) → Assignee nhận
- Due date today → Assignee nhận
- Team invite → Invited user nhận
- Role changed → Member nhận

---

## Test Dashboards

### Test Case 25: Personal Dashboard

**Bước:**
1. Login
2. Vào `/dashboard`
3. Check các sections

**Kỳ vọng:**
- ✅ Total Assigned Issues: Số lượng issues được assign
- ✅ Due Today: Issues due hôm nay
- ✅ Due Soon: Issues due trong 7 ngày
- ✅ Issues by Status: Breakdown theo status
- ✅ My Recent Comments: 5 comments gần nhất
- ✅ My Assigned Issues: List issues được assign

### Test Case 26: Project Dashboard

**Bước:**
1. Vào project
2. Vào Dashboard tab
3. Check charts và stats

**Kỳ vọng:**
- ✅ Total Issues: Tổng số issues
- ✅ Completion Rate: (Done / Total) * 100
- ✅ Issues by Status: Pie chart
- ✅ Issues by Priority: Bar chart
- ✅ Recently Created Issues: 5 issues mới nhất
- ✅ Issues Due Soon: Issues due trong 7 ngày

---

## Test Edge Cases & Error Handling

### Test Case 27: Soft Delete

**Bước:**
1. Delete team/project/issue
2. Check database

**Kỳ vọng:**
- ✅ `deleted_at` được set (không phải hard delete)
- ✅ Không hiển thị trong lists
- ✅ Không thể access qua URL trực tiếp

### Test Case 28: Permissions

**Bước:**
1. User A (MEMBER) thử:
   - Delete team (OWNER only)
   - Change member roles (OWNER only)
   - Delete project (OWNER/ADMIN/project owner only)

**Kỳ vọng:**
- ✅ 403 Forbidden hoặc button disabled
- ✅ Error message rõ ràng

### Test Case 29: Data Limits

**Test các limits:**
- ✅ Max 15 projects per team
- ✅ Max 200 issues per project
- ✅ Max 20 labels per project
- ✅ Max 5 labels per issue
- ✅ Max 20 subtasks per issue
- ✅ Max 5 custom statuses per project

**Kỳ vọng:**
- ✅ Validation error khi vượt limit
- ✅ UI disable button hoặc hiển thị warning

### Test Case 30: Mobile Responsive

**Bước:**
1. Mở DevTools > Toggle device toolbar
2. Test trên mobile viewport (375px, 768px)

**Kỳ vọng:**
- ✅ Layout responsive
- ✅ Sidebar collapse trên mobile
- ✅ Kanban board scrollable horizontal
- ✅ Forms và buttons dễ click

### Test Case 31: Error States

**Test các error scenarios:**
- ✅ Network error → Hiển thị error message
- ✅ API error → User-friendly error message
- ✅ Invalid data → Validation errors
- ✅ Unauthorized access → Redirect to login
- ✅ Not found → 404 page

---

## Test Data Mẫu

### Tạo Test Data Nhanh

```sql
-- Tạo test users (sau khi signup)
-- Tạo test team
INSERT INTO teams (name, owner_id) VALUES ('Test Team', 'user-id');

-- Tạo test project
INSERT INTO projects (team_id, owner_id, name) VALUES ('team-id', 'user-id', 'Test Project');

-- Tạo default statuses cho project
INSERT INTO project_statuses (project_id, name, position, is_default) VALUES
  ('project-id', 'Backlog', 0, true),
  ('project-id', 'In Progress', 1, true),
  ('project-id', 'Done', 2, true);
```

---

## Checklist Test Trước Khi Deploy

- [ ] Tất cả authentication flows hoạt động
- [ ] Team và project CRUD hoạt động
- [ ] Kanban drag & drop hoạt động
- [ ] AI features hoạt động (cần OpenAI key)
- [ ] Notifications hoạt động
- [ ] Dashboards hiển thị đúng data
- [ ] Mobile responsive
- [ ] Error handling đầy đủ
- [ ] Data limits được enforce
- [ ] Permissions được enforce
- [ ] Soft delete hoạt động
- [ ] Caching và rate limiting hoạt động

---

## Troubleshooting

### Lỗi thường gặp:

1. **"Not authenticated"**
   - Check session trong browser
   - Clear cookies và login lại

2. **AI features không hoạt động**
   - Check `OPENAI_API_KEY` trong `.env.local`
   - Check rate limit trong database

3. **Database errors**
   - Verify schema đã được apply
   - Check foreign key constraints

4. **Google OAuth không hoạt động**
   - Check redirect URLs trong Supabase
   - Verify OAuth credentials

---

## Ghi Chú

- Test với nhiều browsers: Chrome, Firefox, Safari
- Test với nhiều users và roles khác nhau
- Test với data lớn (nhiều issues, comments)
- Monitor API calls và performance
- Check console logs cho errors

