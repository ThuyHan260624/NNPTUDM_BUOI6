# 🔐 API Authorization Quick Reference

## 📊 Permission Matrix

### Users Endpoints
```
┌─────────────────┬──────────┬────────────┬──────────────────┐
│ Endpoint        │ Method   │ Public     │ Required Role    │
├─────────────────┼──────────┼────────────┼──────────────────┤
│ /               │ GET      │ ❌ No      │ ADMIN, MODERATOR │
│ /:id            │ GET      │ ❌ No      │ Any logged in    │
│ /               │ POST     │ ❌ No      │ ADMIN            │
│ /:id            │ PUT      │ ❌ No      │ ADMIN or own     │
│ /:id            │ DELETE   │ ❌ No      │ ADMIN            │
└─────────────────┴──────────┴────────────┴──────────────────┘
```

### Products Endpoints
```
┌─────────────────┬──────────┬──────────────┬──────────────────┐
│ Endpoint        │ Method   │ Public       │ Required Role    │
├─────────────────┼──────────┼──────────────┼──────────────────┤
│ /               │ GET      │ ✅ Yes       │ None             │
│ /:id            │ GET      │ ✅ Yes       │ None             │
│ /               │ POST     │ ❌ No        │ ADMIN, MODERATOR │
│ /:id            │ PUT      │ ❌ No        │ ADMIN, MODERATOR │
│ /:id            │ DELETE   │ ❌ No        │ ADMIN            │
└─────────────────┴──────────┴──────────────┴──────────────────┘
```

### Auth Endpoints
```
┌──────────────────────┬──────────┬────────────┬─────────────────┐
│ Endpoint             │ Method   │ Public     │ Required Role   │
├──────────────────────┼──────────┼────────────┼─────────────────┤
│ /register            │ POST     │ ✅ Yes     │ None            │
│ /login               │ POST     │ ✅ Yes     │ None            │
│ /me                  │ GET      │ ❌ No      │ Any logged in   │
│ /logout              │ POST     │ ❌ No      │ Any logged in   │
│ /change-password     │ POST     │ ❌ No      │ Any logged in   │
└──────────────────────┴──────────┴────────────┴─────────────────┘
```

## 🎯 Role-Based Access

### ADMIN
- ✅ Quản lý Users (CREATE, READ, UPDATE, DELETE)
- ✅ Quản lý Products (CREATE, READ, UPDATE, DELETE)
- ✅ Quản lý Roles
- ✅ Xem danh sách Users

### MODERATOR (MOD)
- ✅ Quản lý Products (CREATE, READ, UPDATE) - KHÔNG DELETE
- ✅ Xem danh sách Users (READ-ONLY)
- ❌ KHÔNG thể xóa Users/Products
- ❌ KHÔNG thể quản lý Roles

### USER (Mặc Định)
- ✅ Xem sản phẩm (PUBLIC)
- ✅ Sửa profile của mình
- ✅ Đổi mật khẩu
- ❌ KHÔNG thể xem danh sách Users
- ❌ KHÔNG thể quản lý Products

## 🔑 Token & Authentication

### Lấy Token
**Cách 1 - Response trực tiếp từ login**
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \\
  -H \"Content-Type: application/json\" \\
  -d '{\"username\": \"user\", \"password\": \"pass\"}'

# Response:
{
  \"message\": \"Đăng nhập thành công\",
  \"token\": \"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...\"
}
```

**Cách 2 - Từ Cookie (tự động từ login)**
- Khi login, token được lưu vào cookie httpOnly
- Các request tiếp theo sẽ tự động gửi cookie

### Sử Dụng Token

**Với Authorization Header:**
```bash
curl -X GET http://localhost:3000/api/v1/auth/me \\
  -H \"Authorization: Bearer YOUR_TOKEN_HERE\"
```

**Với Cookie:**
```bash
curl -X GET http://localhost:3000/api/v1/auth/me \\
  -H \"Cookie: token=YOUR_TOKEN_HERE\"
```

## 🛡️ Security Features

1. **Password Hashing:**
   - Sử dụng bcrypt 10 salt rounds
   - Mật khẩu không bao giờ được không hash
   - So sánh mật khẩu dùng `bcrypt.compareSync()`

2. **Token Validation:**
   - JWT token hết hạn sau 1 giờ
   - Kiểm tra exp time trong token
   - Verify signature với secret key

3. **Soft Delete:**
   - Không xóa thật dữ liệu
   - Chỉ set `isDeleted: true`
   - Tất cả query đều filter `isDeleted: false`

4. **Authorization Check:**
   - Mỗi protected route kiểm tra token
   - Kiểm tra role trước khi cho phép truy cập
   - Các lỗi trả về status code 403

## 📝 Status Codes

| Code | Ý Nghĩa |
|------|---------|
| 200  | Thành công |
| 201  | Tạo mới thành công |
| 400  | Bad request (thiếu data, dữ liệu sai) |
| 401  | Unauthorized (login sai) |
| 403  | Forbidden (không có quyền) |
| 404  | Not found (không tìm thấy resource) |
| 500  | Internal server error |

## 💡 Common Errors & Solutions

### ❌ \"Ban chua dang nhap\" (403)
**Nguyên nhân:** Token không được gửi hoặc token hết hạn
**Giải pháp:** 
- Kiểm tra Authorization header hoặc cookie
- Đăng nhập lại để lấy token mới

### ❌ \"Ban khong co quyen\" (403)
**Nguyên nhân:** Role không đủ quyền
**Giải pháp:**
- Kiểm tra role trong database
- Chỉ người dùng ADMIN/MOD mới có quyền

### ❌ \"Sai THONG TIN DANG NHAP\" (401)
**Nguyên nhân:** Username hoặc password sai
**Giải pháp:**
- Kiểm tra xem user có tồn tại không
- Kiểm tra mật khẩu (phân biệt chữ hoa/thường)

### ❌ \"Mật khẩu cũ không đúng\" (400)
**Nguyên nhân:** Nhập sai mật khẩu cũ trong change-password
**Giải pháp:**
- Nhập lại mật khẩu cũ chính xác
- Nếu quên, đăng xuất và login lại

## 🔄 Workflow Example

```
1. Register new user
   POST /auth/register

2. Login
   POST /auth/login → Get Token

3. View public products
   GET /products (no token needed)

4. View user profile
   GET /auth/me (with token)

5. Change password
   POST /auth/change-password (with token + oldPassword + newPassword)

6. As ADMIN - Manage users
   GET /users (with admin token)
   POST /users
   PUT /users/:id
   DELETE /users/:id

7. As MOD - Manage products
   POST /products (with mod token)
   PUT /products/:id
   (DELETE not allowed for MOD)

8. Logout
   POST /auth/logout
```

## 📚 File References

- **Authentication Logic:** [utils/authHandler.js.js](../utils/authHandler.js.js)
- **Auth Routes:** [routes/auth.js](../routes/auth.js)
- **User Routes:** [routes/users.js](../routes/users.js)
- **Product Routes:** [routes/products.js](../routes/products.js)
- **User Controller:** [controllers/users.js](../controllers/users.js)
- **User Schema:** [schemas/users.js](../schemas/users.js)
