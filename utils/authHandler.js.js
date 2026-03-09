let jwt = require('jsonwebtoken')
let userController = require('../controllers/users')

module.exports = {
    // Kiểm tra đã đăng nhập chưa
    checkLogin: async function (req, res, next) {
        let token
        if (req.cookies.token) {
            token = req.cookies.token
        } else {
            token = req.headers.authorization;
            if (!token || !token.startsWith("Bearer")) {
                res.status(403).json({ message: "Bạn chưa đăng nhập" })
                return;
            }
            token = token.split(' ')[1];
        }
        try {
            let result = jwt.verify(token, 'secret');
            if (result && result.exp * 1000 > Date.now()) {
                req.userId = result.id;
                next();
            } else {
                res.status(403).json({ message: "Bạn chưa đăng nhập" })
            }
        } catch (error) {
            res.status(403).json({ message: "Token không hợp lệ" })
        }
    },

    // Kiểm tra quyền vai trò
    checkRole: function (...requiredRole) {
        return async function (req, res, next) {
            try {
                let userId = req.userId;
                let user = await userController.FindUserById(userId);
                if (!user) {
                    return res.status(404).json({ message: "Người dùng không tồn tại" });
                }
                let currentRole = user.role.name;
                if (requiredRole.includes(currentRole)) {
                    next();
                } else {
                    res.status(403).json({ message: "Bạn không có quyền truy cập" });
                }
            } catch (error) {
                res.status(500).json({ message: "Lỗi kiểm tra quyền", error: error.message });
            }
        }
    },

    // Cho phép truy cập nếu đã đăng nhập hoặc là ADMIN/MODERATOR (để đọc toàn bộ)
    checkLoginOrPublic: async function (req, res, next) {
        let token
        if (req.cookies.token) {
            token = req.cookies.token
        } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(' ')[1];
        }
        
        if (token) {
            try {
                let result = jwt.verify(token, 'secret');
                if (result && result.exp * 1000 > Date.now()) {
                    req.userId = result.id;
                    req.isLoggedIn = true;
                }
            } catch (error) {
                req.isLoggedIn = false;
            }
        } else {
            req.isLoggedIn = false;
        }
        next();
    }
}