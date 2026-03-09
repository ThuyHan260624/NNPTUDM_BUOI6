var express = require("express");
var router = express.Router();
let { postUserValidator, validateResult } = require('../utils/validatorHandler')
let userController = require('../controllers/users')

let { checkLogin, checkRole } = require('../utils/authHandler.js')


let userModel = require("../schemas/users");
//- Strong password

/* GET - Xem danh sách tất cả người dùng (ADMIN: full, MOD: read-only) */
router.get("/", checkLogin,
  checkRole("ADMIN", "MODERATOR"), async function (req, res, next) {
    try {
      let users = await userModel
        .find({ isDeleted: false })
        .populate({
          'path': 'role',
          'select': "name"
        })
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });

/* GET - Xem chi tiết người dùng */
router.get("/:id", checkLogin, async function (req, res, next) {
  try {
    let result = await userModel
      .findOne({ _id: req.params.id, isDeleted: false })
      .populate('role')
    if (result) {
      res.json(result);
    }
    else {
      res.status(404).json({ message: "Người dùng không tồn tại" });
    }
  } catch (error) {
    res.status(404).json({ message: "Người dùng không tồn tại" });
  }
});

/* POST - Tạo người dùng (chỉ ADMIN) */
router.post("/",checkLogin,checkRole("ADMIN"), postUserValidator, validateResult,
  async function (req, res, next) {
    try {
      let newItem = await userController.CreateAnUser(
        req.body.username,
        req.body.password,
        req.body.email,
        req.body.role
      )
      // populate cho đẹp
      let saved = await userModel
        .findById(newItem._id)
        .populate('role')
      res.status(201).json(saved);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  });

/* PUT - Cập nhật thông tin người dùng (ADMIN: full, MOD/USER: own profile) */
router.put("/:id", checkLogin, async function (req, res, next) {
  try {
    let id = req.params.id;
    let user = await userModel.findById(req.userId).populate('role');
    
    // Kiểm tra quyền: chỉ ADMIN hoặc chính người dùng mới có thể sửa
    if (user.role.name !== "ADMIN" && req.userId !== id) {
      return res.status(403).json({ message: "Bạn không có quyền sửa người dùng này" });
    }
    
    // Ngăn chặn sửa role nếu không phải ADMIN
    if (user.role.name !== "ADMIN" && req.body.role) {
      delete req.body.role;
    }
    
    let updatedItem = await userModel.findById(id);
    if (!updatedItem) {
      return res.status(404).json({ message: "Người dùng không tồn tại" });
    }
    
    for (const key of Object.keys(req.body)) {
      if (key !== 'password') { // Không cho sửa password qua endpoint này
        updatedItem[key] = req.body[key];
      }
    }
    await updatedItem.save();

    let populated = await userModel
      .findById(updatedItem._id)
      .populate('role')
    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

/* DELETE - Xóa người dùng (chỉ ADMIN) */
router.delete("/:id", checkLogin, checkRole("ADMIN"), async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await userModel.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );
    if (!updatedItem) {
      return res.status(404).json({ message: "Người dùng không tồn tại" });
    }
    res.json({ message: "Xóa người dùng thành công", user: updatedItem });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;