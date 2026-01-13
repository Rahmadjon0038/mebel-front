import axios from 'axios';

export const API_BASE_URL = 'http://192.168.0.64:5051/api';
export const AUTH_BASE_URL = `${API_BASE_URL}/auth`;

export const registerRequest = async (payload) => {
  const response = await axios.post(`${AUTH_BASE_URL}/register`, payload);
  return response.data;
};

export const loginRequest = async (payload) => {
  const response = await axios.post(`${AUTH_BASE_URL}/login`, payload);
  return response.data;
};

export const profileRequest = async (token) => {
  if (!token) {
    throw new Error('Token mavjud emas');
  }

  const response = await axios.get(`${AUTH_BASE_URL}/profile`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};

// Normalizes various backend auth payload shapes into a unified structure
export const normalizeAuthPayload = (payload) => {
  const data = payload?.data ?? payload ?? {};
  const token = data.token ?? data.accessToken ?? data.access_token ?? null;
  const user = data.user ?? data.profile ?? null;
  return { token, user };
};

export const extractErrorMessage = (error, fallback = 'So\'rov bajarilmadi') =>
  error?.response?.data?.message ?? error?.message ?? fallback;
