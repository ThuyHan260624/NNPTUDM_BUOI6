var express = require('express');
var router = express.Router();
let userController = require('../controllers/users');
let jwt = require('jsonwebtoken')
let { checkLogin } = require('../utils/authHandler.js')

/* Đăng ký tài khoản */
router.post('/register', async function (req, res, next) {
    try {
        if (!req.body.username || !req.body.password || !req.body.email) {
            return res.status(400).json({ message: "Thiếu thông tin bắt buộc" })
        }
        let newUser = await userController.CreateAnUser(
            req.body.username,
            req.body.password,
            req.body.email,
            "69a5462f086d74c9e772b804" // ID role USER mặc định
        )
        res.json({
            message: "Đăng ký thành công",
            user: newUser
        })
    } catch (error) {
        res.status(400).json({ message: error.message })
    }
});

/* Đăng nhập */
router.post('/login', async function (req, res, next) {
    try {
        if (!req.body.username || !req.body.password) {
            return res.status(400).json({ message: "Thiếu username hoặc password" })
        }
        
        let result = await userController.QueryByUserNameAndPassword(
            req.body.username, req.body.password
        )
        
        if (result) {
            let token = jwt.sign({
                id: result.id
            }, 'secret', {
                expiresIn: '1h'
            })
            res.cookie("token", token, {
                maxAge: 60 * 60 * 1000,
                httpOnly: true
            });
            res.json({ 
                message: "Đăng nhập thành công",
                token: token 
            })
        } else {
            res.status(401).json({ message: "Thông tin đăng nhập sai" })
        }
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
});

/* Lấy thông tin người dùng hiện tại */
router.get('/me', checkLogin, async function (req, res, next) {
    try {
        let getUser = await userController.FindUserById(req.userId);
        res.json(getUser);
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

/* Đăng xuất */
router.post('/logout', checkLogin, function (req, res, next) {
    res.cookie('token', null, {
        maxAge: 0,
        httpOnly: true
    })
    res.json({ message: "Đăng xuất thành công" })
})

/* Đổi mật khẩu */
router.post('/change-password', checkLogin, async function (req, res, next) {
    try {
        if (!req.body.oldPassword || !req.body.newPassword) {
            return res.status(400).json({ message: "Thiếu mật khẩu cũ hoặc mật khẩu mới" })
        }
        
        if (req.body.newPassword.length < 6) {
            return res.status(400).json({ message: "Mật khẩu mới phải ít nhất 6 ký tự" })
        }
        
        let updatedUser = await userController.ChangePassword(
            req.userId,
            req.body.oldPassword,
            req.body.newPassword
        )
        
        res.json({ 
            message: "Đổi mật khẩu thành công",
            user: updatedUser
        })
    } catch (error) {
        res.status(400).json({ message: error.message })
    }
})

module.exports = router;
