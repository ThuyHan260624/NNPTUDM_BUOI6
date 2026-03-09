#!/bin/bash

# 🔑 TEST SCRIPT - Kiểm thử authentication và authorization

BASE_URL=\"http://localhost:3000/api/v1\"

echo \"╔════════════════════════════════════════════════════╗\"
echo \"║  TEST AUTHENTICATION & AUTHORIZATION SYSTEM       ║\"
echo \"╚════════════════════════════════════════════════════╝\"

# 1️⃣ REGISTER
echo -e \"\\n\\n1️⃣  [POST] /auth/register\"
echo \"────────────────────────────────────────────────\"
curl -X POST \"$BASE_URL/auth/register\" \\
  -H \"Content-Type: application/json\" \\
  -d '{
    \"username\": \"testuser\",
    \"password\": \"test123456\",
    \"email\": \"test@example.com\"
  }'

echo -e \"\\n\\n\"

# 2️⃣ LOGIN
echo -e \"2️⃣  [POST] /auth/login\"
echo \"────────────────────────────────────────────────\"
LOGIN_RESPONSE=$(curl -s -X POST \"$BASE_URL/auth/login\" \\
  -H \"Content-Type: application/json\" \\
  -d '{
    \"username\": \"testuser\",
    \"password\": \"test123456\"
  }')

echo \"$LOGIN_RESPONSE\"
TOKEN=$(echo \"$LOGIN_RESPONSE\" | grep -o '\"token\":\"[^\"]*' | cut -d'\"' -f4)

echo -e \"\\n\\n\"

# 3️⃣ GET PROFILE (Đã đăng nhập)
echo \"3️⃣  [GET] /auth/me (với Bearer Token)\"
echo \"────────────────────────────────────────────────\"
curl -X GET \"$BASE_URL/auth/me\" \\
  -H \"Authorization: Bearer $TOKEN\"

echo -e \"\\n\\n\"

# 4️⃣ GET PRODUCTS (Public - không cần đăng nhập)
echo \"4️⃣  [GET] /products (Public Access)\"
echo \"────────────────────────────────────────────────\"
curl -X GET \"$BASE_URL/products\" \\
  -H \"Content-Type: application/json\"

echo -e \"\\n\\n\"

# 5️⃣ GET USERS (Cần ADMIN/MOD: không có token)
echo \"5️⃣  [GET] /users (Yêu cầu ADMIN hoặc MOD)\"
echo \"────────────────────────────────────────────────\"
echo \"❌ Không có token - sẽ lỗi 403\"
curl -X GET \"$BASE_URL/users\" \\
  -H \"Content-Type: application/json\"

echo -e \"\\n\\n\"

# 6️⃣ GET USERS (Với token USER thường - không đủ quyền)
echo \"6️⃣  [GET] /users (Với token USER thường)\"
echo \"────────────────────────────────────────────────\"
echo \"❌ Token không có role ADMIN/MOD - sẽ lỗi 403\"
curl -X GET \"$BASE_URL/users\" \\
  -H \"Authorization: Bearer $TOKEN\" \\
  -H \"Content-Type: application/json\"

echo -e \"\\n\\n\"

# 7️⃣ CHANGE PASSWORD
echo \"7️⃣  [POST] /auth/change-password\"
echo \"────────────────────────────────────────────────\"
curl -X POST \"$BASE_URL/auth/change-password\" \\
  -H \"Authorization: Bearer $TOKEN\" \\
  -H \"Content-Type: application/json\" \\
  -d '{
    \"oldPassword\": \"test123456\",
    \"newPassword\": \"newpassword123\"
  }'

echo -e \"\\n\\n\"

# 8️⃣ LOGOUT
echo \"8️⃣  [POST] /auth/logout\"
echo \"────────────────────────────────────────────────\"
curl -X POST \"$BASE_URL/auth/logout\" \\
  -H \"Authorization: Bearer $TOKEN\" \\
  -H \"Content-Type: application/json\"

echo -e \"\\n\\n\"

echo \"╔════════════════════════════════════════════════════╗\"
echo \"║  TẤT CẢ TEST HOÀN THÀNH                           ║\"
echo \"╚════════════════════════════════════════════════════╝\"
