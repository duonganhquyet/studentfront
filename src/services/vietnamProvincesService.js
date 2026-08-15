import axios from 'axios';

const PROVINCES_API_URL = 'https://provinces.open-api.vn/api/v2';

export const vietnamProvincesService = {
  getProvinces: async () => {
    try {
      const response = await axios.get(`${PROVINCES_API_URL}/p/`);
      return response.data; // List of provinces
    } catch (error) {
      console.error('Lỗi khi tải danh sách Tỉnh/Thành phố:', error);
      throw error;
    }
  },

  getWardsByProvince: async (provinceCode) => {
    if (!provinceCode) return [];
    try {
      // Depth = 2 fetches the wards in API v2
      const response = await axios.get(`${PROVINCES_API_URL}/p/${provinceCode}?depth=2`);
      return response.data.wards || [];
    } catch (error) {
      console.error('Lỗi khi tải danh sách Phường/Xã:', error);
      throw error;
    }
  }
};
