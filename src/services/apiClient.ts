export function getApiBase(): string {
  return import.meta.env.VITE_API_URL ?? ""
}

const API_BASE = getApiBase()

function apiConnectionError(): Error {
  return new Error(
    "Cannot reach the API. Run npm run dev (web + API) locally, or ensure /api is routed to the Node server in production.",
  )
}

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    })
  } catch {
    throw apiConnectionError()
  }

  const contentType = res.headers.get("content-type") ?? ""

  if (!res.ok) {
    if (contentType.includes("text/html")) {
      throw apiConnectionError()
    }
    let message = res.statusText
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // ignore
    }
    throw new Error(message)
  }

  if (!contentType.includes("application/json")) {
    throw apiConnectionError()
  }

  return (await res.json()) as T
}

export type AuthUser = {
  email: string
  nickname: string
}

export const api = {
  me: () => request<{ user: AuthUser }>("/api/auth/me"),
  register: (email: string, nickname: string, password: string) =>
    request<{ user: AuthUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, nickname, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () =>
    request<{ ok: true }>("/api/auth/logout", { method: "POST" }),
  getData: () => request<{ data: unknown }>("/api/data"),
  putData: (data: unknown) =>
    request<{ ok: true }>("/api/data", {
      method: "PUT",
      body: JSON.stringify({ data }),
    }),
}