# Hướng Dẫn Triển Khai Authentication, Authorization & Password Change

## 📋 Tóm Tắt Các Thay Đổi

### 1. ✅ **Cải Tiến Authentication (utils/authHandler.js.js)**

#### Các Middleware:

```javascript
// checkLogin - Kiểm tra đã đăng nhập chưa
router.get('/protected-route', checkLogin, handler)

// checkRole - Kiểm tra quyền vai trò
router.post('/admin-only', checkLogin, checkRole("ADMIN"), handler)

// checkLoginOrPublic - Cho phép truy cập công khai
router.get('/public', checkLoginOrPublic, handler)
```

### 2. ✅ **Cách Thức Quản Lý Quyền**

#### **ADMIN - Toàn Quyền:**
- Users: GET (danh sách), GET (chi tiết), POST (tạo), PUT (sửa), DELETE (xóa)
- Products: POST (tạo), PUT (sửa), DELETE (xóa)
- Roles: Tất cả quyền

#### **MODERATOR - Đọc Toàn Bộ (Read-Only):**
- Users: GET (danh sách), GET (chi tiết) - KHÔNG thể sửa/xóa
- Products: POST (tạo), PUT (sửa) - KHÔNG thể xóa
- Cannot access role management

#### **USER (Mặc Định):**
- GET (Products) - xem sản phẩm
- PUT (own profile) - chỉnh sửa profile của mình
- Change password - đổi mật khẩu

### 3. ✅ **Quyền Sản Phẩm (Products)**

```
GET    /products      - Tất cả người dùng (không cần đăng nhập) ✔️
GET    /products/:id  - Tất cả người dùng
POST   /products      - ADMIN, MODERATOR
PUT    /products/:id  - ADMIN, MODERATOR
DELETE /products/:id  - ADMIN ONLY
```

### 4. ✅ **Đổi Mật Khẩu (Endpoint Mới)**

**Endpoint:** `POST /api/v1/auth/change-password`

**Body Request:**
```json
{
  "oldPassword": "mật khẩu cũ",
  "newPassword": "mật khẩu mới"
}
```

**Response:**
```json
{
  "message": "Đổi mật khẩu thành công",
  "user": { ...user data }
}
```

**Yêu cầu:**
- Phải đăng nhập (Bearer token hoặc cookie token)
- Mật khẩu mới phải ≥ 6 ký tự
- Phải nhập đúng mật khẩu cũ

## 📝 Danh Sách Endpoints

### **Authentication Routes** (`/api/v1/auth`)

| Method | Endpoint | Quyền | Mô Tả |
|--------|----------|-------|-------|
| POST | `/register` | Public | Đăng ký tài khoản mới |
| POST | `/login` | Public | Đăng nhập |
| GET | `/me` | Đã đăng nhập | Lấy thông tin user hiện tại |
| POST | `/logout` | Đã đăng nhập | Đăng xuất |
| POST | `/change-password` | Đã đăng nhập | Đổi mật khẩu |

### **Users Routes** (`/api/v1/users`)

| Method | Endpoint | Quyền | Mô Tả |
|--------|----------|-------|-------|
| GET | `/` | ADMIN, MOD | Danh sách tất cả người dùng |
| GET | `/:id` | Đã đăng nhập | Chi tiết người dùng |
| POST | `/` | ADMIN | Tạo người dùng mới |
| PUT | `/:id` | ADMIN hoặc own | Sửa thông tin người dùng |
| DELETE | `/:id` | ADMIN | Xóa người dùng |

### **Products Routes** (`/api/v1/products`)

| Method | Endpoint | Quyền | Mô Tả |
|--------|----------|-------|-------|
| GET | `/` | Public | Danh sách sản phẩm |
| GET | `/:id` | Public | Chi tiết sản phẩm |
| POST | `/` | ADMIN, MOD | Tạo sản phẩm mới |
| PUT | `/:id` | ADMIN, MOD | Sửa sản phẩm |
| DELETE | `/:id` | ADMIN | Xóa sản phẩm |

## 🔐 Cách Đăng Nhập & Sử Dụng Token

### 1. **Đăng Ký:**
```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "username": "user123",
  "password": "password123",
  "email": "user@example.com"
}
```

### 2. **Đăng Nhập:**
```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "user123",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Đăng nhập thành công",
  "token": "eyJhbGc..."
}
```

### 3. **Sử Dụng Token (2 cách):**

**Cách 1 - Cookie (Tự động từ login):**
```bash
GET /api/v1/auth/me
# Token được gửi tự động qua cookie
```

**Cách 2 - Authorization Header:**
```bash
GET /api/v1/products
Authorization: Bearer eyJhbGc...
```

### 4. **Đổi Mật Khẩu:**
```bash
POST /api/v1/auth/change-password
Authorization: Bearer eyJhbGc...
Content-Type: application/json

{
  "oldPassword": "password123",
  "newPassword": "newpassword456"
}
```

## 🔄 Chi Tiết Triển Khai

### **File Thay Đổi:**

1. **`utils/authHandler.js.js`** - Cải tiến middleware
   - ✅ Thêm try-catch để xử lý lỗi
   - ✅ Cải tiến checkRole dengan error handling
   - ✅ Thêm checkLoginOrPublic cho endpoints công khai

2. **`controllers/users.js`** - Bổ sung logic
   - ✅ Sử dụng `bcrypt.compareSync()` verify password login
   - ✅ Thêm hàm `ChangePassword()` dùng bcrypt

3. **`routes/auth.js`** - Cập nhật endpoints
   - ✅ Cải tiến login với bcrypt verification
   - ✅ Thêm error handling toàn bộ
   - ✅ Thêm endpoint `/change-password`
   - ✅ Return JSON responses

4. **`routes/products.js`** - Bổ sung quyền
   - ✅ GET: PUBLIC (không cần đăng nhập)
   - ✅ POST/PUT: `checkLogin` + `checkRole("ADMIN", "MODERATOR")`
   - ✅ DELETE: `checkLogin` + `checkRole("ADMIN")`

5. **`routes/users.js`** - Bổ sung quyền
   - ✅ GET /: ADMIN & MODERATOR only
   - ✅ POST: ADMIN only
   - ✅ PUT: ADMIN or own user
   - ✅ DELETE: ADMIN only

## 🚨 Ghi Chú Quan Trọng

1. **Password Hashing:** Mật khẩu tự động hash khi save nhờ pre-hook trong schema
2. **Token Expiry:** Token hết hạn sau 1 giờ
3. **Xóa Mềm (Soft Delete):** Users/Products không bị xóa thật, chỉ set `isDeleted: true`
4. **Role Names:** Sử dụng "ADMIN" và "MODERATOR" (phần lớn là chữ hoa)

## 📌 Test Endpoints

### Test GET products (public)
```bash
curl http://localhost:3000/api/v1/products
```

### Test protected route
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3000/api/v1/users
```

### Test password change
```bash
curl -X POST http://localhost:3000/api/v1/auth/change-password \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "oldPassword": "old123",
    "newPassword": "new456"
  }'
```

## ✨ Hoàn Thành!

Tất cả yêu cầu đã được triển khai:
- ✅ Check login cho user và role
- ✅ Quyền ADMIN: full access
- ✅ Quyền MOD: read all
- ✅ Product permissions: get (public), create/update (mod,admin), delete (admin)
- ✅ Chức năng đổi mật khẩu với oldPassword & newPassword
