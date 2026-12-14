import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail } from "../mocks/mockData";

/** "rahul.k@test.com" -> "Rahul K" (used when a mock user logs in for the first time). */
function nameFromEmail(email) {
  return email
    .split("@")[0]
    .split(/[._-]/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(" ");
}

function mockAuthResponse(user) {
  return {
    token: `mock-token-${user.id}`,
    tokenType: "Bearer",
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/** POST /auth/register {name, email, password} */
export async function register({ name, email, password }) {
  if (USE_MOCK) {
    const normalized = email.trim().toLowerCase();
    if (db.users.some((u) => u.email === normalized)) {
      return fail(409, "An account with this email already exists.");
    }
    const user = {
      id: db.nextIds.user++,
      name: name.trim(),
      email: normalized,
      role: normalized.startsWith("admin") ? "ADMIN" : "CUSTOMER",
    };
    db.users.push(user);
    saveDb();
    return respond({ message: "Registration successful" });
  }
  const { data } = await api.post("/auth/register", { name, email, password });
  return data;
}

/**
 * POST /auth/login {email, password}
 * -> {token, tokenType, userId, name, email, role}
 * Mock mode: any email/password works; emails starting with "admin" are ADMIN.
 */
export async function login({ email, password }) {
  if (USE_MOCK) {
    const normalized = email.trim().toLowerCase();
    if (!password) return fail(400, "Password is required.");
    let user = db.users.find((u) => u.email === normalized);
    if (!user) {
      user = {
        id: db.nextIds.user++,
        name: nameFromEmail(normalized),
        email: normalized,
        role: normalized.startsWith("admin") ? "ADMIN" : "CUSTOMER",
      };
      db.users.push(user);
      saveDb();
    }
    return respond(mockAuthResponse(user));
  }
  const { data } = await api.post("/auth/login", { email, password });
  return data;
}
