import { COLLECTION_NAME_ADMIN, getPocketBase } from "./_pocketbase";

export const authWithPassword = (username: string, password: string) => {
  return getPocketBase().collection(COLLECTION_NAME_ADMIN).authWithPassword(username, password);
};

export const getAuthStore = () => {
  return getPocketBase().authStore;
};

export const save = (data: { email: string } | { password: string; passwordConfirm: string }) => {
  return getPocketBase()
    .collection(COLLECTION_NAME_ADMIN)
    .update(getAuthStore().record?.id || "", data);
};

type RegisterPayload = {
  email: string;
  password: string;
  passwordConfirm: string;
};

type RegisterResponse = {
  code: number;
  msg?: string;
  data?: {
    id: string;
    email: string;
  };
};

export const register = async (payload: RegisterPayload) => {
  const response = await fetch("/api/public/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  let body: RegisterResponse | undefined;
  try {
    body = (await response.json()) as RegisterResponse;
  } catch {
    body = undefined;
  }

  if (!response.ok) {
    throw body || new Error("Registration failed");
  }

  if (!body || body.code !== 0) {
    throw body || new Error("Registration failed");
  }

  return body.data;
};
