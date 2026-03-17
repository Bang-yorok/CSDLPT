// central-api/controllers/orderController.js
const { getConnection, sql } = require('../db');
const { getRegionFromAddress } = require('../utils/regionHelper');

// Tạo đơn hàng (xử lý liên vùng)
async function createOrder(req, res) {
    // Dữ liệu gửi lên: { MaUser_Mua, DiaChiGiao, Items, TongTien }
    // Items: [{ MaSP, SoLuong, DonGia, MaShop }]
    const { MaUser_Mua, DiaChiGiao, Items, TongTien } = req.body;
    if (!MaUser_Mua || !DiaChiGiao || !Items || !Items.length) {
        return res.status(400).json({ error: 'Thiếu thông tin đơn hàng' });
    }

    // Xác định vùng giao hàng từ địa chỉ
    const MaCN_GiaoHang = getRegionFromAddress(DiaChiGiao);

    const pool = await getConnection();
    const transaction = pool.transaction();
    await transaction.begin();

    try {
        // Tạo mã đơn hàng (có thể dùng timestamp + random)
        const MaDH = 'DH' + Date.now() + Math.floor(Math.random() * 1000);

        // 1. Thêm vào bảng DonHang
        await transaction.request()
            .input('MaDH', sql.NVarChar, MaDH)
            .input('NgayDat', sql.DateTime, new Date())
            .input('TongTien', sql.Float, TongTien)
            .input('TrangThai', sql.NVarChar, 'Chờ xác nhận')
            .input('DiaChiGiao', sql.NVarChar, DiaChiGiao)
            .input('MaUser_Mua', sql.NVarChar, MaUser_Mua)
            .input('MaCN_GiaoHang', sql.NVarChar, MaCN_GiaoHang)
            .query(`
                INSERT INTO DonHang (MaDH, NgayDat, TongTien, TrangThai, DiaChiGiao, MaUser_Mua, MaCN_GiaoHang)
                VALUES (@MaDH, @NgayDat, @TongTien, @TrangThai, @DiaChiGiao, @MaUser_Mua, @MaCN_GiaoHang)
            `);

        // 2. Với mỗi sản phẩm: giảm tồn kho và thêm chi tiết đơn
        for (let item of Items) {
            // Kiểm tra tồn kho (trong bảng ChiTietSP)
            const stockCheck = await transaction.request()
                .input('MaSP', sql.NVarChar, item.MaSP)
                .input('MaShop', sql.NVarChar, item.MaShop)
                .query('SELECT SoLuongTon FROM ChiTietSP WHERE MaSP = @MaSP AND MaShop = @MaShop');
            
            if (stockCheck.recordset.length === 0 || stockCheck.recordset[0].SoLuongTon < item.SoLuong) {
                throw new Error(`Sản phẩm ${item.MaSP} không đủ hàng (tồn: ${stockCheck.recordset[0]?.SoLuongTon || 0})`);
            }

            // Giảm tồn
            await transaction.request()
                .input('MaSP', sql.NVarChar, item.MaSP)
                .input('MaShop', sql.NVarChar, item.MaShop)
                .input('SoLuong', sql.Int, item.SoLuong)
                .query('UPDATE ChiTietSP SET SoLuongTon = SoLuongTon - @SoLuong WHERE MaSP = @MaSP AND MaShop = @MaShop');

            // Thêm chi tiết đơn
            await transaction.request()
                .input('MaDH', sql.NVarChar, MaDH)
                .input('MaSP', sql.NVarChar, item.MaSP)
                .input('SoLuong', sql.Int, item.SoLuong)
                .input('DonGia', sql.Float, item.DonGia)
                .query('INSERT INTO ChiTietDon (MaDH, MaSP, SoLuong, DonGia) VALUES (@MaDH, @MaSP, @SoLuong, @DonGia)');
        }

        await transaction.commit();
        res.status(201).json({ MaDH, message: 'Đặt hàng thành công' });
    } catch (err) {
        await transaction.rollback();
        console.error(err);
        res.status(500).json({ error: err.message });
    }
}

// Lấy danh sách đơn hàng của một người dùng
async function getOrdersByUser(req, res) {
    try {
        const { userId } = req.params;
        const pool = await getConnection();
        const result = await pool.request()
            .input('userId', sql.NVarChar, userId)
            .query('SELECT * FROM DonHang WHERE MaUser_Mua = @userId ORDER BY NgayDat DESC');
        res.json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { createOrder, getOrdersByUser };