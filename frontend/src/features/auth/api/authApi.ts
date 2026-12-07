import { apiClient } from "../../../api/client";
import type { AuthUser, RegisterRequest } from "../../../types/authTypes";
import { getCsrfToken } from "../../../api/csrf";

/**
 * Communicates with and knows which authentication endpoint to call.
 * @returns API response data
 */

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<AuthUser>("/api/auth/me");
  return response.data; // of type AuthUser
}

// Login
export async function login(email: string, password: string): Promise<void> {
  // Retrieve CSRF tocken
  const csrf = await getCsrfToken();

  // Prepare credentials using form-encoded data (spring security feature)
  const credentials = new URLSearchParams({
    username: email,
    password: password,
  });

  // Send login request & preserve session
  await apiClient.post("/api/auth/login", credentials, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      [csrf.headerName]: csrf.token,
    },
  });
}

// Logout
export async function logout(): Promise<void> {
  // Get a fresh CSRF token BEFORE LOGOUT since Spring Security clears the previous token following successful authentication
  // (Logout changes server-side state, so it requires CSRF protection)
  const csrf = await getCsrfToken();

  await apiClient.post("/api/auth/logout", null, {
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });
}

// Registration
export async function register(request: RegisterRequest): Promise<void> {
  const csrf = await getCsrfToken();

  await apiClient.post("/api/auth/register", request, {
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
  });
}
