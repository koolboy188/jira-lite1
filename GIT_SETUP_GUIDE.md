# Hướng Dẫn Cài Đặt Git trên Windows

## 🔍 Kiểm Tra Git Đã Cài Đặt Chưa

Mở PowerShell hoặc Command Prompt và chạy:

```powershell
git --version
```

Nếu hiển thị version (ví dụ: `git version 2.42.0`), Git đã được cài đặt. Nếu không, bạn cần cài đặt.

---

## 📥 Cài Đặt Git trên Windows

### Cách 1: Download Git for Windows (Khuyên dùng)

1. **Download Git**:
   - Truy cập: https://git-scm.com/download/win
   - Download file `.exe` (khoảng 50MB)
   - Hoặc dùng winget (nếu có):
     ```powershell
     winget install --id Git.Git -e --source winget
     ```

2. **Cài Đặt**:
   - Chạy file installer vừa download
   - Click "Next" qua các bước
   - **Quan trọng**: Chọn "Git from the command line and also from 3rd-party software" khi được hỏi về PATH
   - Chọn "Use bundled OpenSSH"
   - Chọn "Use the OpenSSL library"
   - Chọn "Checkout Windows-style, commit Unix-style line endings"
   - Click "Install"

3. **Verify**:
   - Mở PowerShell mới (quan trọng: phải mở lại terminal)
   - Chạy: `git --version`
   - Nếu hiển thị version → ✅ Thành công!

### Cách 2: Sử dụng GitHub Desktop

1. Download GitHub Desktop: https://desktop.github.com/
2. Cài đặt và đăng nhập
3. GitHub Desktop sẽ tự động cài Git

### Cách 3: Sử dụng Chocolatey (nếu đã có)

```powershell
choco install git
```

---

## ⚙️ Cấu Hình Git (Sau Khi Cài Đặt)

Mở PowerShell và chạy các lệnh sau:

```powershell
# Cấu hình tên và email (thay bằng thông tin của bạn)
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"

# Cấu hình line endings (quan trọng cho Windows)
git config --global core.autocrlf true

# Cấu hình editor (optional)
git config --global core.editor "code --wait"  # Nếu dùng VS Code
```

---

## 🚀 Sau Khi Cài Đặt Git

### 1. Khởi Động Lại Terminal

**Quan trọng**: Đóng và mở lại PowerShell/Command Prompt để Git được nhận diện.

### 2. Verify Git Hoạt Động

```powershell
git --version
```

### 3. Kiểm Tra Cấu Hình

```powershell
git config --list
```

### 4. Bắt Đầu Sử Dụng

Bây giờ bạn có thể chạy các lệnh Git:

```powershell
# Kiểm tra trạng thái
git status

# Thêm files
git add .

# Commit
git commit -m "Your message"

# Push lên GitHub
git push origin main
```

---

## 🔧 Troubleshooting

### Lỗi: "git is not recognized"

**Nguyên nhân**: Git chưa được thêm vào PATH hoặc chưa cài đặt.

**Giải pháp**:
1. Đảm bảo đã cài Git
2. Khởi động lại terminal
3. Kiểm tra PATH:
   ```powershell
   $env:PATH -split ';' | Select-String git
   ```
4. Nếu không thấy, thêm thủ công:
   - Tìm thư mục cài Git (thường là `C:\Program Files\Git\cmd`)
   - Thêm vào System PATH (Settings → System → Advanced → Environment Variables)

### Lỗi: "Permission denied"

**Giải pháp**: Chạy PowerShell/Command Prompt với quyền Administrator.

### Lỗi: "SSL certificate problem"

**Giải pháp**:
```powershell
git config --global http.sslVerify false
```

---

## 📚 Tài Liệu Tham Khảo

- [Git Official Documentation](https://git-scm.com/doc)
- [Git for Windows](https://git-scm.com/download/win)
- [GitHub Guides](https://guides.github.com/)

---

## ✅ Checklist

- [ ] Git đã được cài đặt
- [ ] `git --version` hiển thị version
- [ ] Đã cấu hình user.name và user.email
- [ ] Terminal đã được khởi động lại
- [ ] Có thể chạy `git status` thành công

---

**Sau khi cài đặt xong, quay lại [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) để tiếp tục deploy!**

