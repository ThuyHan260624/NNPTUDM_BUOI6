# 🏗️ Authentication & Authorization Architecture

## Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    REQUEST FLOW                             │
└─────────────────────────────────────────────────────────────┘

1️⃣  CLIENT
    ├─ POST /auth/register
    │  └─ Username, Password, Email
    │     └─ Response: Success message
    │
    └─ POST /auth/login
       └─ Username, Password
          └─ Response: JWT Token + Set Cookie
             │
             └─ Token stored in:
                ├─ Response body
                └─ HttpOnly Cookie

2️⃣  SUBSEQUENT REQUESTS (Protected Routes)
    
    Client gửi token qua 2 cách:
    
    ├─ Option A: Authorization Header
    │  └─ Authorization: Bearer eyJhbGc...
    │
    └─ Option B: Cookie
       └─ Cookie: token=eyJhbGc...

3️⃣  SERVER MIDDLEWARE CHAIN

    Request
      ↓
    [1] Parse token từ Cookie hoặc Header
      ↓
    [2] Verify JWT signature & expiry
      ↓
    [3] Extract userId từ token
      ↓
    [4] Set req.userId = userId
      ↓
    [5] Get user từ database
      ↓
    [6] Extract user.role.name
      ↓
    [7] Check role trong requiredRole list
      ↓
    [8] ✅ PASS → Next handler
          OR
       ❌ FAIL → Return 403 Forbidden

4️⃣  PASSWORD CHANGE FLOW

    POST /auth/change-password
      ├─ Extract token → Get userId
      ├─ Query: User by userId
      ├─ bcrypt.compareSync(oldPassword, user.password)
      │  ├─ ✅ Match → Proceed
      │  └─ ❌ No Match → Error 400
      ├─ Set: user.password = newPassword
      ├─ Save: trigger pre-hook bcrypt hash
      │  └─ Hash new password automatically
      └─ Return: updatedUser
```

---

## Role-Based Access Control (RBAC) Tree

```
ROOT
├── PUBLIC ROUTES (No login required)
│   ├─ POST /auth/register
│   ├─ POST /auth/login
│   ├─ GET /products
│   └─ GET /products/:id
│
├── AUTHENTICATED (Login required but no role check)
│   ├─ GET /auth/me
│   ├─ POST /auth/logout
│   ├─ POST /auth/change-password
│   ├─ GET /users/:id
│   └─ PUT /users/:id (own profile)
│
├── ADMIN LEVEL
│   ├─ GET /users (list all)
│   ├─ POST /users
│   ├─ PUT /users/:id (any user)
│   ├─ DELETE /users/:id
│   ├─ POST /products
│   ├─ PUT /products/:id
│   └─ DELETE /products/:id
│
└── MODERATOR LEVEL
    ├─ GET /users (list all, read-only)
    ├─ POST /products
    ├─ PUT /products/:id
    └─ ❌ Cannot DELETE /products/:id
```

---

## Token Lifecycle

```
LOGIN REQUEST
    │
    ↓
┌─────────────────────────────────┐
│ Generate JWT Token              │
│ Payload:                        │
│  - id: userId                   │
│  - exp: now + 1 hour            │
│  - iat: now                     │
│ Sign with SECRET_KEY            │
└─────────────────────────────────┘
    │
    ├─ Set HttpOnly Cookie (expires: 1h)
    └─ Return in Response Body
       │
       ↓
    CLIENT STORES TOKEN
       │
       ├─ Browser: Cookie (automatic)
       └─ Mobile: Local Storage / SecureStorage
       │
       ↓
    TOKEN USED IN REQUESTS
       ├─ Cookie: Auto sent with requests
       └─ Header: Manual include
       │
       ↓
    SERVER VERIFICATION
       ├─ Extract Token
       ├─ Verify Signature
       ├─ Check Expiry (exp * 1000 > Date.now())
       ├─ Extract userId
       ├─ Get User from DB
       └─ Check User Role
       │
       ↓
    TOKEN STATUS
       ├─ ✅ Valid & Not Expired → Allow
       ├─ ❌ Invalid Signature → 403
       └─ ❌ Expired → 403 (request new login)

TOKEN EXPIRY
    ├─ After 1 hour
    ├─ Must login again
    └─ Get new token
```

---

## Middleware Priority & Order

```
Express Request → Middleware Stack

[1] Router Definition
    ├─ router.get('/path', middleware1, middleware2, handler)
    └─ Middlewares execute in ORDER

[2] checkLogin Middleware
    ├─ IF no token:
    │  └─ Return 403 \"Ban chua dang nhap\"
    ├─ IF invalid signature:
    │  └─ Return 403 \"Token khong hop le\"
    ├─ IF token expired:
    │  └─ Return 403 \"Token het han\"
    └─ IF valid:
       └─ Set req.userId + call next()

[3] checkRole Middleware
    ├─ Get userId from req
    ├─ Query User from DB
    ├─ Extract user.role.name
    ├─ Check IF role IN requiredRoles
    │  ├─ ✅ YES:  call next()
    │  └─ ❌ NO:   Return 403 \"Ban khong co quyen\"
    └─ Catch error → Return 500

[4] Route Handler
    ├─ Execute business logic
    └─ Send response

Example Route:
router.post('/create-user',
  checkLogin,           // [1] Must be authenticated
  checkRole('ADMIN'),  // [2] Must have ADMIN role
  validator,           // [3] Validate request body
  handler              // [4] Create user
)

Request Flow:
Client → checkLogin? → checkRole? → validator? → handler → Response
```

---

## Database Schema - User & Role

```
┌──────────────────────────────┐
│         User Schema          │
├──────────────────────────────┤
│ _id: ObjectId                │
│ username: String (unique)    │
│ password: String (hashed)    │
│ email: String (unique)       │
│ fullName: String             │
│ avatarUrl: String            │
│ role: ObjectId → Role        │ ◄─── FK Reference
│ status: Boolean              │
│ loginCount: Number           │
│ isDeleted: Boolean           │
│ createdAt: Date              │
│ updatedAt: Date              │
└──────────────────────────────┘
         │
         │ (Reference)
         ↓
┌──────────────────────────────┐
│        Role Schema           │
├──────────────────────────────┤
│ _id: ObjectId                │
│ name: String (unique)        │
│  ├─ \"ADMIN\"                │
│  ├─ \"MODERATOR\"            │
│  └─ \"USER\"                 │
│ description: String          │
│ isDeleted: Boolean           │
│ createdAt: Date              │
│ updatedAt: Date              │
└──────────────────────────────┘
```

---

## Password Hashing Process

```
SAVE PASSWORD
    │
    ├─ User.password = \"plaintext123\"
    ├─ await user.save()
    │  │
    │  └─ TRIGGER: userSchema.pre('save', ...hook)
    │     │
    │     ├─ bcrypt.genSaltSync(10)
    │     │  └─ Generate 10-round salt
    │     │
    │     ├─ bcrypt.hashSync(password, salt)
    │     │  └─ Hash password with salt
    │     │     Produce: \"$2b$10$...\"
    │     │
    │     └─ this.password = hashedPassword
    │        └─ Replace with hash
    │
    └─ Save hashed password to DB

VERIFY PASSWORD
    │
    ├─ User enters: \"plaintext123\"
    ├─ Query DB: user = findOne({username})
    ├─ Get user.password = \"$2b$10$...\" (hashed)
    │
    ├─ bcrypt.compareSync(plaintext, hashedPassword)
    │  ├─ RE-hash plaintext with SAME salt
    │  ├─ Compare two hashes
    │  └─ Return: true/false
    │
    └─ ✅ Return user OR ❌ Return false

WHY BCRYPT?
├─ Slow (Salt rounds: computational cost)
├─ Can't reverse (one-way hash)
├─ Attack-resistant (rainbow table attacks)
└─ Industry standard for passwords
```

---

## Error Handling Flow

```
REQUEST
  │
  ├─ TRY
  │  ├─ Parse token
  │  ├─ Verify token
  │  ├─ Get user
  │  ├─ Check role
  │  └─ Execute handler
  │
  └─ CATCH ERROR
     │
     ├─ Token parsing error
     │  └─ Return 403 {message: \"Token khong hop le\"}
     │
     ├─ User not found
     │  └─ Return 404 {message: \"Nguoi dung khong ton tai\"}
     │
     ├─ Insufficient permissions
     │  └─ Return 403 {message: \"Ban khong co quyen\"}
     │
     ├─ Database error
     │  └─ Return 500 {message: error.message}
     │
     └─ Other errors
        └─ Return 400/500 with error details
```

---

## Security Best Practices Implemented

```
✅ KEY SECURITY MEASURES

1. PASSWORD SECURITY
   ├─ Bcrypt hashing (10 rounds)
   ├─ compareSync for verification
   ├─ Never store plain passwords
   └─ Pre-hook automatic hashing

2. TOKEN SECURITY
   ├─ JWT verification (signature + expiry)
   ├─ 1-hour expiration
   ├─ HttpOnly cookies (XSS protection)
   ├─ Bearer token option (for mobile)
   └─ Secret key for signing

3. ACCESS CONTROL
   ├─ Role-based permissions (RBAC)
   ├─ Per-endpoint authorization
   ├─ User owns data check
   └─ Soft delete (data recovery)

4. INPUT VALIDATION
   ├─ Request validator
   ├─ Required fields check
   ├─ Email format validation
   └─ Password length validation

5. ERROR HANDLING
   ├─ No sensitive data in errors
   ├─ Appropriate HTTP status codes
   ├─ Try-catch blocks
   └─ Descriptive error messages

⚠️ FUTURE IMPROVEMENTS
   ├─ Rate limiting (brute force protection)
   ├─ CORS configuration
   ├─ Request logging
   ├─ 2FA/MFA implementation
   ├─ Refresh tokens
   └─ API key authentication
```

---

## Testing Checklist

```
AUTHENTICATION TESTS
□ Register new user
□ Login with correct credentials
□ Login with wrong password → 401
□ Access protected route without token → 403
□ Access protected route with expired token → 403
□ Access protected route with invalid token → 403

AUTHORIZATION TESTS
□ ADMIN access /users → 200
□ MOD access /users → 200
□ USER access /users → 403
□ ADMIN delete product → 200
□ MOD delete product → 403
□ USER delete product → 403
□ Public GET /products → 200 (no token)

PASSWORD CHANGE TESTS
□ Change password with correct old password → 200
□ Change password with wrong old password → 400
□ Change password with short new password → 400
□ Login with new password → 200
□ Login with old password → 401

EDGE CASES
□ Soft delete user (isDeleted=true)
□ User not found in DB
□ Invalid ObjectId format
□ Duplicate username/email
□ Empty request body
□ Special characters in password
```
