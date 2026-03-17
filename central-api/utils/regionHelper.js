// central-api/utils/regionHelper.js
// Hàm xác định vùng dựa trên địa chỉ (tỉnh/thành)
function getRegionFromAddress(address) {
    if (!address) return 'Bac'; // mặc định
    const lowerAddr = address.toLowerCase();
    if (lowerAddr.includes('hà nội') || lowerAddr.includes('bắc') || lowerAddr.includes('ha noi')) {
        return 'Bac';
    }
    if (lowerAddr.includes('đà nẵng') || lowerAddr.includes('trung') || lowerAddr.includes('da nang')) {
        return 'Trung';
    }
    if (lowerAddr.includes('hồ chí minh') || lowerAddr.includes('tp hcm') || lowerAddr.includes('sài gòn') || lowerAddr.includes('nam')) {
        return 'Nam';
    }
    // Nếu không xác định, có thể dựa vào một logic khác, tạm thời trả về Bac
    return 'Bac';
}

module.exports = { getRegionFromAddress };