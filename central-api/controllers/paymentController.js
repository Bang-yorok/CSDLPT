// central-api/controllers/paymentController.js
const { getConnection, sql } = require('../db');

// Xử lý thanh toán từ ví
async function processPayment(req, res) {
    const { MaUser, SoTien, MatKhauThanhToan } = req.body;
    if (!MaUser || !SoTien || !MatKhauThanhToan) {
        return res.status(400).json({ error: 'Thiếu thông tin thanh toán' });
    }

    try {
        const pool = await getConnection();
        // Lấy thông tin tài chính của user
        const userInfo = await pool.request()
            .input('MaUser', sql.NVarChar, MaUser)
            .query('SELECT SoDuVi, MatKhauThanhToan FROM ThongTinTaiChinh WHERE MaUser = @MaUser');
        
        if (userInfo.recordset.length === 0) {
            return res.status(404).json({ error: 'Không tìm thấy thông tin tài chính' });
        }

        const user = userInfo.recordset[0];
        // Kiểm tra mật khẩu thanh toán (trong thực tế nên hash, ở đây so sánh plain cho đơn giản)
        if (user.MatKhauThanhToan !== MatKhauThanhToan) {
            return res.status(400).json({ error: 'Sai mật khẩu thanh toán' });
        }

        if (user.SoDuVi < SoTien) {
            return res.status(400).json({ error: 'Số dư không đủ' });
        }

        // Trừ tiền
        await pool.request()
            .input('MaUser', sql.NVarChar, MaUser)
            .input('SoTien', sql.Float, SoTien)
            .query('UPDATE ThongTinTaiChinh SET SoDuVi = SoDuVi - @SoTien WHERE MaUser = @MaUser');

        res.json({ message: 'Thanh toán thành công' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { processPayment };