import { apiClient } from "./client";
import type { CsrfResponse } from "../types/authTypes";

export async function getCsrfToken(): Promise<CsrfResponse> {
  const response = await apiClient.get<CsrfResponse>("/api/auth/csrf");

  return response.data;
}
