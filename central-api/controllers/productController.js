// central-api/controllers/productController.js
const { getConnection, sql } = require('../db');

// Lấy tất cả sản phẩm, có thể lọc theo vùng (region)
async function getAllProducts(req, res) {
    try {
        const { region } = req.query;
        const pool = await getConnection();
        let query = `
            SELECT sp.MaSP, sp.TenSP, sp.MaNganh, gh.MaCN as Region, ct.GiaBan, ct.SoLuongTon, gh.TenShop
            FROM SanPham sp
            JOIN ChiTietSP ct ON sp.MaSP = ct.MaSP
            JOIN GianHang gh ON ct.MaShop = gh.MaShop
        `;
        const request = pool.request();
        if (region) {
            query += ` WHERE gh.MaCN = @region`;
            request.input('region', sql.NVarChar, region);
        }
        const result = await request.query(query);
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// Lấy sản phẩm theo ID
async function getProductById(req, res) {
    try {
        const { id } = req.params;
        const pool = await getConnection();
        const result = await pool.request()
            .input('id', sql.NVarChar, id)
            .query('SELECT * FROM SanPham WHERE MaSP = @id');
        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// Tạo sản phẩm mới (được gọi từ site khi thêm sản phẩm)
async function createProduct(req, res) {
    try {
        const { MaSP, TenSP, MaNganh } = req.body;
        const pool = await getConnection();
        await pool.request()
            .input('MaSP', sql.NVarChar, MaSP)
            .input('TenSP', sql.NVarChar, TenSP)
            .input('MaNganh', sql.NVarChar, MaNganh)
            .query('INSERT INTO SanPham (MaSP, TenSP, MaNganh) VALUES (@MaSP, @TenSP, @MaNganh)');
        res.status(201).json({ message: 'Product created' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { getAllProducts, getProductById, createProduct };