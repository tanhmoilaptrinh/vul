import apiClient from "@/lib/api-client";
import {
  Trademark,
  TrademarkSearchParams,
  TrademarkListResponse,
  TrademarkRegisterFormData,
  DocumentUploadResponse,
} from "@/lib/types";

export const trademarksApi = {
  // Search trademarks (public)
  search: async (params: TrademarkSearchParams): Promise<TrademarkListResponse> => {
    const response = await apiClient.get("/api/trademarks", { params });
    return response.data;
  },

  // Get trademark by ID (public)
  getById: async (id: number): Promise<Trademark> => {
    const response = await apiClient.get(`/api/trademarks/${id}`);
    return response.data;
  },

  // Register new trademark (client)
  register: async (data: TrademarkRegisterFormData): Promise<Trademark> => {
    const formData = new FormData();
    
    formData.append("mark_name", data.mark_name);
    formData.append("owner_name", data.owner_name);
    formData.append("owner_contact", data.owner_contact);
    if (data.owner_phone) formData.append("owner_phone", data.owner_phone);
    formData.append("class_number", data.class_number);
    formData.append("description", data.description);
    formData.append("image_source", data.image_source);
    
    if (data.image_source === "url" && data.image_url) {
      formData.append("image_url", data.image_url);
    } else if (data.image_source === "file" && data.image_file) {
      formData.append("image_file", data.image_file);
    }

    const response = await apiClient.post("/api/trademarks/register", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  // Get application details
  getApplication: async (id: number): Promise<Trademark> => {
    const response = await apiClient.get(`/api/trademarks/applications/${id}`);
    return response.data;
  },

  // Update trademark (editor)
  update: async (id: number, data: Partial<Trademark>): Promise<Trademark> => {
    const response = await apiClient.put(`/api/trademarks/${id}`, data);
    return response.data;
  },

  // Upload image (editor)
  uploadImage: async (id: number, file: File): Promise<Trademark> => {
    const formData = new FormData();
    formData.append("image_source", "file");
    formData.append("image_file", file);

    const response = await apiClient.post(
      `/api/trademarks/${id}/upload-image`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  // Upload documents (owner, editor, admin)
  uploadDocuments: async (id: number, files: File[]): Promise<DocumentUploadResponse> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("documents", file);
    });

    const response = await apiClient.post(
      `/api/trademarks/${id}/upload-documents`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },
};
