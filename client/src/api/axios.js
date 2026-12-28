import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

/**
 * Shared Axios instance for all API calls.
 * Automatically attaches the saved JWT token to every outgoing request.
 */
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Request interceptor: runs BEFORE every API call
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("dsa_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Converts a stored image path (e.g., "/uploads/123.png" or a Google/Cloudinary URL)
 * into a full usable <img src="..." /> URL.
 */
export const getImageSrc = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${SERVER_URL}${path}`;
};

export default api;
