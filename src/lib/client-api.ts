export class ClientApiError extends Error {
  readonly code: string;
  readonly details?: { path: string; message: string }[];

  constructor(
    code: string,
    message: string,
    details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = "ClientApiError";
    this.code = code;
    this.details = details;
  }
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = payload?.error;
    throw new ClientApiError(
      error?.code ?? "REQUEST_FAILED",
      error?.message ?? "请求失败，请稍后重试",
      error?.details,
    );
  }

  return payload?.data as T;
}

export function postJson<T>(url: string, body: unknown): Promise<T> {
  return request<T>(url, { method: "POST", body: JSON.stringify(body) });
}

export function patchJson<T>(url: string, body: unknown): Promise<T> {
  return request<T>(url, { method: "PATCH", body: JSON.stringify(body) });
}
