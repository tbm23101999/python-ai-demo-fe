import axios from "axios";

import { api } from "@/api/client";

export const login = async (email: string, password: string) => {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      detail: "Login failed",
    }));

    throw new Error(
      typeof error.detail === "string" ? error.detail : "Login failed",
    );
  }

  return response.json();
};

export const logout = async () => {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Logout failed");
  }

  return response.json();
};

export const register = async (email: string, password: string) => {
  try {
    const response = await api.post("/auth/register", {
      email,
      password,
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const detail = error.response?.data?.detail;

      if (typeof detail === "string") {
        throw new Error(detail);
      }
    }

    throw new Error("Registration failed");
  }
};
