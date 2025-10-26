// src/api/axiosClient.js
import axios from "axios";
import { jwtDecode } from "jwt-decode"; // ✅ correct import for jwt-decode v4+

// 🧠 Global variables to prevent multiple simultaneous refreshes
let isRefreshing = false;
let failedQueue = [];

// Helper to process queued API calls once token refresh is complete
const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

// 🌍 Create the axios instance
const kyloAPI = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // keep true — supports cookie-based auth if added later
});

// ------------------------------------------------------
// 🧩 Request Interceptor — Attach token & refresh if expired
// ------------------------------------------------------
kyloAPI.interceptors.request.use(async (config) => {
  const access = localStorage.getItem("access");
  const refresh = localStorage.getItem("refresh");

  if (access) {
    try {
      const { exp } = jwtDecode(access);
      const isExpired = Date.now() >= exp * 1000;

      // ⏱️ If token expired, refresh before sending request
      if (isExpired && refresh) {
        const res = await axios.post(
          `${kyloAPI.defaults.baseURL}/auth/token/refresh/`,
          { refresh }
        );
        const newAccess = res.data.access;
        localStorage.setItem("access", newAccess);
        config.headers.Authorization = `Bearer ${newAccess}`;
      } else {
        config.headers.Authorization = `Bearer ${access}`;
      }
    } catch (err) {
      console.warn("JWT decode failed or token invalid:", err);
      localStorage.clear();
      window.location.href = "/login";
    }
  }
  return config;
});

// ------------------------------------------------------
// ⚡ Response Interceptor — Handle 401 and token refresh queue
// ------------------------------------------------------
kyloAPI.interceptors.response.use(
  (response) => response, // pass through successful responses
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401 once per request
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If a refresh is already happening, queue the request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return kyloAPI(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem("refresh");
      if (!refreshToken) {
        localStorage.clear();
        window.location.href = "/login";
        return Promise.reject(error);
      }

      try {
        const res = await axios.post(
          `${kyloAPI.defaults.baseURL}/auth/token/refresh/`,
          { refresh: refreshToken }
        );

        const newAccess = res.data.access;
        localStorage.setItem("access", newAccess);
        kyloAPI.defaults.headers.Authorization = `Bearer ${newAccess}`;
        processQueue(null, newAccess);
        return kyloAPI(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.clear();
        window.location.href = "/login";
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default kyloAPI;
