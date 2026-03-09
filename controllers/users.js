let userModel = require('../schemas/users')
let bcrypt = require('bcrypt');

module.exports = {
    CreateAnUser: async function (username, password, email, role,
        avatarUrl, fullName, status, loginCount
    ) {
        let newUser = new userModel({
            username: username,
            password: password,
            email: email,
            role: role,
            avatarUrl: avatarUrl,
            fullName: fullName,
            status: status,
            loginCount: loginCount
        })
        await newUser.save();
        return newUser;
    },

    QueryByUserNameAndPassword: async function (username, password) {
        let getUser = await userModel.findOne({ username: username });
        if (!getUser) {
            return false;
        }
        // So sánh mật khẩu với hash
        let isPasswordValid = bcrypt.compareSync(password, getUser.password);
        if (isPasswordValid) {
            return getUser;
        }
        return false;
    },

    FindUserById: async function (id) {
        return await userModel.findOne({
            _id: id,
            isDeleted:false
        }).populate('role')
    },

    // Thay đổi mật khẩu
    ChangePassword: async function (userId, oldPassword, newPassword) {
        let user = await userModel.findById(userId);
        if (!user) {
            throw new Error("Người dùng không tồn tại");
        }
        
        // Kiểm tra mật khẩu cũ
        let isValidOldPassword = bcrypt.compareSync(oldPassword, user.password);
        if (!isValidOldPassword) {
            throw new Error("Mật khẩu cũ không đúng");
        }
        
        // Cập nhật mật khẩu mới (pre hook sẽ hash tự động)
        user.password = newPassword;
        await user.save();
        
        return user;
    }
}