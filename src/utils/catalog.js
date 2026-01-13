import axios from 'axios';
import { API_BASE_URL } from './auth';

export const fetchCategories = async () => {
  const response = await axios.get(`${API_BASE_URL}/categories`);
  return response.data;
};

export const fetchCategoryById = async (categoryId) => {
  if (!categoryId) {
    throw new Error('Kategoriya ID talab qilinadi');
  }
  const response = await axios.get(`${API_BASE_URL}/categories/${categoryId}`);
  return response.data;
};

// Rasm yuklash funksiyasi
export const uploadImage = async (imageUri, token) => {
  if (!imageUri) return null;
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }

  const formData = new FormData();
  const filename = imageUri.split('/').pop();
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1]}` : 'image/jpeg';

  formData.append('file', {
    uri: imageUri,
    name: filename,
    type,
  });

  const response = await axios.post(
    `${API_BASE_URL}/upload`,
    formData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
};

// Admin funksiyalari
export const createCategory = async (categoryData, token) => {
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.post(
    `${API_BASE_URL}/categories`,
    categoryData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
};

export const deleteCategory = async (categoryId, token) => {
  if (!categoryId) {
    throw new Error('Kategoriya ID talab qilinadi');
  }
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.delete(
    `${API_BASE_URL}/categories/${categoryId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

// Mahsulot funksiyalari
export const fetchProducts = async () => {
  const response = await axios.get(`${API_BASE_URL}/products`);
  return response.data;
};

export const createProduct = async (categoryId, productData, token) => {
  if (!categoryId) {
    throw new Error('Kategoriya ID talab qilinadi');
  }
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.post(
    `${API_BASE_URL}/categories/${categoryId}/products`,
    productData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
};

// Buyurtma funksiyalari
export const fetchOrders = async (token) => {
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.get(
    `${API_BASE_URL}/orders`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

// Admin uchun barcha buyurtmalarni olish
export const fetchAllOrders = async (token) => {
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.get(
    `${API_BASE_URL}/orders/admin/all`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

export const fetchOrderById = async (orderId, token) => {
  if (!orderId) {
    throw new Error('Buyurtma ID talab qilinadi');
  }
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.get(
    `${API_BASE_URL}/orders/${orderId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

export const createOrder = async (orderData, token) => {
  if (!token) {
    throw new Error('Avtorizatsiya token mavjud emas');
  }
  
  const response = await axios.post(
    `${API_BASE_URL}/orders`,
    orderData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
};
