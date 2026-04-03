import axios, { AxiosInstance, AxiosError } from "axios";

const apiClient: AxiosInstance = axios.create({
  baseURL: "",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // 10 seconds
});

// Request interceptor - Add JWT token to requests
apiClient.interceptors.request.use(
  (config) => {
    // Get token from localStorage (client-side only)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    // Handle 401 Unauthorized - redirect to login
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Convert relative image path to absolute URL path
 * @param imagePath - Relative path from backend (e.g., "uploads/trademarks/image.jpg")
 * @returns Absolute path starting with / (e.g., "/uploads/trademarks/image.jpg")
 */
export function getImageUrl(imagePath?: string | null): string | null {
  if (!imagePath) return null;
  
  // If already a full URL, return as is
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  
  // Ensure path starts with / to make it absolute from root
  // This prevents browser from resolving relative to current URL
  // e.g., "uploads/trademarks/image.jpg" -> "/uploads/trademarks/image.jpg"
  const absolutePath = imagePath.startsWith("/") ? imagePath : `/${imagePath}`;
  
  return absolutePath;
}

export default apiClient;
