import api from "./api";

import type {
  User,
  LoginRequest,
  RegisterRequest,
} from "../types/auth";

async function csrfHeaders() {
  const response = await api.get("/auth/csrf");

  const { headerName, token } = response.data;

  return {
    [headerName]: token,
  };
}

export async function register(
  data: RegisterRequest
) {
  const response = await api.post(
    "/auth/register",
    data,
    { headers: await csrfHeaders() }
  );

  return response.data;
}

export async function login(
  data: LoginRequest
): Promise<User> {
  const response = await api.post<User>(
    "/auth/login",
    data,
    { headers: await csrfHeaders() }
  );

  return response.data;
}

export async function getCurrentUser(): Promise<User> {
  const response = await api.get<User>("/auth/me");

  return response.data;
}

export async function logout() {
  await api.post(
    "/auth/logout",
    {},
    { headers: await csrfHeaders() }
  );
}