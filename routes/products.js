var express = require('express');
let slugify = require('slugify')
var router = express.Router();
let modelProduct = require('../schemas/products')
let { checkLogin, checkRole, checkLoginOrPublic } = require('../utils/authHandler.js')


/* GET - Xem danh sách sản phẩm (không cần đăng nhập) */
//localhost:3000/api/v1
router.get('/', async function (req, res, next) {
  try {
    let data = await modelProduct.find({});
    let queries = req.query;
    let titleQ = queries.title ? queries.title : '';
    let maxPrice = queries.maxPrice ? queries.maxPrice : 1E4;
    let minPrice = queries.minPrice ? queries.minPrice : 0;
    let limit = queries.limit ? queries.limit : 5;
    let page = queries.page ? queries.page : 1;
    let result = data.filter(
      function (e) {
        return (!e.isDeleted) && e.price >= minPrice
          && e.price <= maxPrice && e.title.toLowerCase().includes(titleQ);
      }
    )
    result = result.splice(limit * (page - 1), limit)
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
/* GET - Xem chi tiết sản phẩm (không cần đăng nhập) */
router.get('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let result = await modelProduct.findById(id)
    if (result&&(!result.isDeleted)) {
      res.json(result)
    } else {
      res.status(404).json({
        message: "Sản phẩm không tồn tại"
      })
    }
  } catch (error) {
    res.status(404).json({
      message: "Sản phẩm không tồn tại"
    })
  }
})

/* POST - Tạo sản phẩm (chỉ MOD và ADMIN) */
router.post('/', checkLogin, checkRole("ADMIN", "MODERATOR"), async function (req, res, next) {
  try {
    if (!req.body.title || !req.body.price) {
      return res.status(400).json({ message: "Thiếu tiêu đề hoặc giá sản phẩm" })
    }
    
    let newObj = new modelProduct({
      title: req.body.title,
      slug: slugify(req.body.title, {
        replacement: '-', remove: undefined,
        locale: 'vi', trim: true
      }), 
      price: req.body.price,
      description: req.body.description,
      category: req.body.category,
      images: req.body.images
    })
    await newObj.save();
    res.status(201).json(newObj)
  } catch (error) {
    res.status(400).json({ message: error.message })
  }
})
/* PUT - Cập nhật sản phẩm (chỉ MOD và ADMIN) */
router.put('/:id', checkLogin, checkRole("ADMIN", "MODERATOR"), async function (req, res, next) {
  let id = req.params.id;
  try {
    if (!id) {
      return res.status(400).json({ message: "ID sản phẩm không hợp lệ" })
    }
    
    // Nếu cập nhật tiêu đề, cập nhật slug
    if (req.body.title) {
      req.body.slug = slugify(req.body.title, {
        replacement: '-', remove: undefined,
        locale: 'vi', trim: true
      })
    }
    
    let result = await modelProduct.findByIdAndUpdate(
      id, req.body, {
      new: true
    }
    )
    
    if (!result) {
      return res.status(404).json({ message: "Sản phẩm không tồn tại" })
    }
    
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message })
  }
})
/* DELETE - Xóa sản phẩm (chỉ ADMIN) */
router.delete('/:id', checkLogin, checkRole("ADMIN"), async function (req, res, next) {
  let id = req.params.id;
  try {
    if (!id) {
      return res.status(400).json({ message: "ID sản phẩm không hợp lệ" })
    }
    
    let result = await modelProduct.findByIdAndUpdate(
      id, {
        isDeleted: true
      }, {
      new: true
    }
    )
    
    if (!result) {
      return res.status(404).json({ message: "Sản phẩm không tồn tại" })
    }
    
    res.json({ message: "Xóa sản phẩm thành công", product: result });
  } catch (error) {
    res.status(400).json({ message: error.message })
  }
})

module.exports = router;
