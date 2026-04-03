import apiClient from "@/lib/api-client";
import {
  LoginResponse,
  RegisterFormData,
  ForgotPasswordFormData,
  VerifyOTPFormData,
  User,
} from "@/lib/types";

export const authApi = {
  // Register new user
  register: async (data: RegisterFormData): Promise<User> => {
    const response = await apiClient.post("/api/auth/register", data);
    return response.data;
  },

  // Login
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const formData = new URLSearchParams();
    formData.append("username", email);
    formData.append("password", password);

    const response = await apiClient.post("/api/auth/login", formData, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    return response.data;
  },

  // Get current user
  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get("/api/auth/me");
    return response.data;
  },

  forgotPassword: async (formData: ForgotPasswordFormData): Promise<{ status?: string }> => {
    const response = await apiClient.post("/api/auth/forgot-password", formData);
    return response.data;
  },

  verifyOTP: async (formData: VerifyOTPFormData): Promise<{ status?: string }> => {
    const response = await apiClient.post("/api/auth/verify-otp", formData);
    return response.data;
  },

};
