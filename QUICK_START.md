# 🚀 QUICK START GUIDE

## 📋 Tóm Tắt Các Thay Đổi

### ✅ Đã Hoàn Thành:
1. ✅ Authentication middleware (checkLogin, checkRole)
2. ✅ ADMIN: full access - MOD: read-only
3. ✅ Product permissions (public GET, auth create/update, admin delete)
4. ✅ Password change with oldPassword & newPassword
5. ✅ Bcrypt password hashing & verification
6. ✅ Improved error handling

---

## 🚀 Bắt Đầu Nhanh

### 1. Khởi động server
```bash
npm start
# Server chạy tại: http://localhost:3000
```

### 2. Tls nhất 3 yêu cầu cơ bản

#### a) Đăng Ký (Register)
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "password123",
    "email": "test@example.com"
  }'
```

#### b) Đăng Nhập (Login)
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "password123"
  }'

# ⬇️ Lưu token từ response
```

#### c) Xem Sản Phẩm (Public - không cần token)
```bash
curl http://localhost:3000/api/v1/products
```

---

## 🔐 Các Endpoint Chính

### Auth Routes
```
POST   /api/v1/auth/register           ✅ Public
POST   /api/v1/auth/login              ✅ Public
GET    /api/v1/auth/me                 📌 Cần token
POST   /api/v1/auth/logout             📌 Cần token
POST   /api/v1/auth/change-password    📌 Cần token
```

### Users Routes
```
GET    /api/v1/users                   📌 ADMIN/MOD
GET    /api/v1/users/:id               📌 Cần token
POST   /api/v1/users                   📌 ADMIN only
PUT    /api/v1/users/:id               📌 ADMIN hoặc chính user
DELETE /api/v1/users/:id               📌 ADMIN only
```

### Products Routes
```
GET    /api/v1/products                ✅ Public
GET    /api/v1/products/:id            ✅ Public
POST   /api/v1/products                📌 ADMIN/MOD
PUT    /api/v1/products/:id            📌 ADMIN/MOD
DELETE /api/v1/products/:id            📌 ADMIN only
```

---

## 🎯 Ví Dụ Thực Tế

### Scenario 1: USER Bình Thường

```bash
# 1. Đăng ký
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john",
    "password": "john123",
    "email": "john@example.com"
  }'
# Response: { message: "Đăng ký thành công" }

# 2. Đăng nhập
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john",
    "password": "john123"
  }' | jq -r '.token')

# 3. Xem sản phẩm (public)
curl http://localhost:3000/api/v1/products

# 4. Xem profile của mình
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/auth/me

# 5. Sửa profile
curl -X PUT http://localhost:3000/api/v1/users/USER_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fullName": "John Doe"}'

# 6. Đổi mật khẩu
curl -X POST http://localhost:3000/api/v1/auth/change-password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "oldPassword": "john123",
    "newPassword": "john_new_password"
  }'

# 7. Cố gắng xem danh sách users (sẽ lỗi 403)
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/users
# Response: { message: "Ban khong co quyen" }

# 8. Đăng xuất
curl -X POST http://localhost:3000/api/v1/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

### Scenario 2: MOD (Moderator)

```bash
# Giả sử ADMIN/MOD user đã tồn tại hoặc gán role MODERATOR
MOD_TOKEN=\"your_mod_token\"

# MOD có thể xem danh sách users
curl -H "Authorization: Bearer $MOD_TOKEN" \
  http://localhost:3000/api/v1/users
# ✅ Response: [list of users]

# MOD có thể tạo sản phẩm
curl -X POST http://localhost:3000/api/v1/products \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": \"New Product\",
    "price": 100,
    "description": \"Product description\"
  }'
# ✅ 201 Created

# MOD KHÔNG thể xóa sản phẩm
curl -X DELETE http://localhost:3000/api/v1/products/PRODUCT_ID \
  -H "Authorization: Bearer $MOD_TOKEN"
# ❌ 403 Forbidden: \"Ban khong co quyen\"
```

### Scenario 3: ADMIN

```bash
# ADMIN có toàn quyền
ADMIN_TOKEN=\"your_admin_token\"

# ADMIN có thể xem danh sách users
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:3000/api/v1/users

# ADMIN có thể tạo user mới
curl -X POST http://localhost:3000/api/v1/users \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": \"newadmin\",
    \"password\": \"admin_pass\",
    \"email\": \"admin@example.com\",
    \"role\": \"ROLE_ID\"
  }'

# ADMIN có thể xóa sản phẩm
curl -X DELETE http://localhost:3000/api/v1/products/PRODUCT_ID \
  -H \"Authorization: Bearer $ADMIN_TOKEN\"
# ✅ 200 Success
```

---

## 🔄 Luồng Đổi Mật Khẩu Chi Tiết

```bash
# 1. Đăng nhập để lấy token
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "user",
    "password": "oldpass"
  }' | jq -r '.token')

# 2. Gọi change-password endpoint
curl -X POST http://localhost:3000/api/v1/auth/change-password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "oldPassword": "oldpass",
    "newPassword": "newpass123"
  }'

# Response Success:
# {
#   \"message\": \"Đổi mật khẩu thành công\",
#   \"user\": { ...user data }
# }

# 3. Bây giờ có thể đăng nhập lại với mật khẩu mới
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "user",
    "password": "newpass123"
  }'
# ✅ Login success with new password
```

---

## 📋 Ghi Chú Quan Trọng

### Token Management
- ✅ Token hết hạn sau **1 giờ**
- ✅ Lưu token ở **HttpOnly Cookie** hoặc **Local Storage**
- ✅ Gửi token qua **Authorization: Bearer** header

### Password Security
- ✅ Mật khẩu **luôn hash** với bcrypt (10 rounds)
- ✅ KHÔNG thể xem mật khẩu gốc trong DB
- ✅ So sánh dùng **bcrypt.compareSync()**

### Soft Delete
- ✅ Xóa users/products không xóa thật
- ✅ Chỉ set `isDeleted: true`
- ✅ Tất cả query filter `isDeleted: false`

### Permissions
- ✅ ADMIN: Toàn quyền
- ✅ MOD: Đọc tất cả, tạo/sửa (không xóa)
- ✅ USER: Xem sản phẩm, chỉnh sửa profile của mình

---

## 🐛 Troubleshooting

### Error: \"Ban chua dang nhap\" (403)
**Nguyên nhân:** Token bị thiếu hoặc hết hạn
```bash
# Giải pháp: Đăng nhập lại
curl -X POST http://localhost:3000/api/v1/auth/login ...
```

### Error: \"Ban khong co quyen\" (403)
**Nguyên nhân:** Role không đủ quyền
```bash
# Giải pháp: Kiểm tra role trong Database
# Nếu cần ADMIN/MOD mà bạn là USER, hãy liên hệ admin
```

### Error: \"Sai THONG TIN DANG NHAP\" (401)
**Nguyên nhân:** Username hoặc password sai
```bash
# Giải pháp: Kiểm tra lại username & password
```

### Error: \"Mật khẩu cũ không đúng\" (400)
**Nguyên nhân:** Nhập sai mật khẩu hiện tại
```bash
# Giải pháp: Nhập lại mật khẩu cũ chính xác
# Nếu quên, liên hệ admin để reset password
```

---

## 📚 Dokumentasi Lengkap

- **SUMMARY.md** - Tóm tắt thay đổi
- **IMPLEMENTATION_GUIDE.md** - Hướng dẫn triển khai chi tiết
- **API_REFERENCE.md** - Danh sách tất cả endpoints
- **ARCHITECTURE.md** - Kiến trúc hệ thống
- **TEST_API.sh** - Script test API

---

## ✅ Checklist Kiểm Thử

```
Basics
□ Register new user
□ Login with correct credentials
□ Login with wrong password (expect 401)

Public Access
□ GET /products (no token needed)
□ GET /products/:id (no token needed)

User Permissions
□ GET /auth/me (with token)
□ PUT /users/:id own profile (with token)
□ DELETE /users/:id (expect 403)

Admin/Mod Permissions
□ Get /users (ADMIN/MOD only)
□ POST /products (ADMIN/MOD)
□ PUT /products/:id (ADMIN/MOD)
□ DELETE /products/:id (ADMIN only, MOD get 403)

Password Change
□ POST /auth/change-password (correct old password)
□ POST /auth/change-password (wrong old password - expect 400)
□ Login with new password
□ Logout
```

---

## 🎓 Học Thêm

### JWT Token Format
```
Header.Payload.Signature
eyJhbGc...  .  eyJpZC I...  .  SflKxw...

- Header: { alg: \"HS256\", typ: \"JWT\" }
- Payload: { id: userId, exp: expiryTime, iat: issuedAt }
- Signature: HMAC-SHA256(header + payload, secret)
```

### Bcrypt Hashing
```
plaintext: \"password123\"
           ↓ (bcrypt.genSaltSync(10))
           ↓ (bcrypt.hashSync(plaintext, salt))
hashed: \"$2b$10$N9qo8uLOickgx2Z...\"
        ↓ (bcrypt.compareSync(plaintext, hashed))
        ✅ true / ❌ false
```

---

## 💡 Next Steps

1. **Test tất cả endpoints** sử dụng Postman hoặc curl
2. **Tạo roles** (ADMIN, MODERATOR, USER) trong database
3. **Assign roles** cho test users
4. **Setup frontend** để lưu token và gửi requests
5. **Implement refresh token** (nâng cao)
6. **Setup CORS** nếu frontend ở domain khác
7. **Add rate limiting** để chặn brute force attacks

---

**🎉 Chúc mừng! Hệ thống authentication & authorization đã sẵn sàng!**
