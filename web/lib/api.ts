export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("saferoute_token");
}

export function setToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("saferoute_token", token);
  }
}

export function clearToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("saferoute_token");
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `API Error (${res.status})`);
  }
  return res.json();
}

export const webApi = {
  login: (email: string, password: string) =>
    request<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, full_name: string, password: string) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, full_name, password }),
    }),
  getMe: () => request<{ id: number; email: string; full_name: string; role: string }>("/auth/me"),
  planRoutes: (payload: {
    origin_lat: number;
    origin_lon: number;
    dest_lat: number;
    dest_lon: number;
    vehicle_category: string;
  }) =>
    request<any>("/routes/plan", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getSegments: (limit = 50) => request<Array<any>>(`/roads/segments?limit=${limit}`),
  assessSegment: (id: number, vehicle: string) =>
    request<any>(`/roads/segments/${id}/assess?vehicle_category=${vehicle}`),
  getReports: (status?: string) =>
    request<Array<any>>(status ? `/reports?status_filter=${status}` : "/reports"),
  submitReport: (payload: {
    category: string;
    description?: string;
    latitude: number;
    longitude: number;
  }) =>
    request("/reports", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  verifyReport: (id: number, action: "verified" | "rejected" | "resolved", notes?: string) =>
    request(`/admin/reports/${id}/verify`, {
      method: "POST",
      body: JSON.stringify({ action, notes }),
    }),
  getModelInfo: () => request<any>("/ml/info"),
};
