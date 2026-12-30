import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://saferoute-ai-backend-03md.onrender.com/api/v1';
const TOKEN_KEY = 'saferoute_jwt_token';
const CACHE_PREFIX = 'saferoute_cache_';

export async function saveToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }
}

export async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return await AsyncStorage.getItem(TOKEN_KEY);
  }
}

export async function clearToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

export async function setOfflineCache<T>(key: string, data: T): Promise<void> {
  const payload = { data, cachedAt: new Date().toISOString() };
  await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
}

export async function getOfflineCache<T>(
  key: string
): Promise<{ data: T; cachedAt: string } | null> {
  const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  register: (email: string, full_name: string, password: string) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, full_name, password }),
    }),
  login: (email: string, password: string) =>
    request<{ access_token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => request<{ id: number; email: string; full_name: string; role: string }>('/auth/me'),
  getVehicles: () =>
    request<Array<{ id: number; category: string; label: string; is_default: boolean }>>('/vehicles'),
  addVehicle: (category: string, label: string, is_default = true) =>
    request('/vehicles', {
      method: 'POST',
      body: JSON.stringify({ category, label, is_default }),
    }),
  setDefaultVehicle: (vehicleId: number) =>
    request(`/vehicles/${vehicleId}/default`, { method: 'PATCH' }),
  deleteVehicle: (vehicleId: number) =>
    request(`/vehicles/${vehicleId}`, { method: 'DELETE' }),
  getJourneys: () => request<Array<any>>('/journeys'),
  startJourney: (payload: {
    vehicle_id?: number;
    origin_lat: number;
    origin_lon: number;
    dest_lat: number;
    dest_lon: number;
    selected_route_summary?: any;
  }) =>
    request<{ journey_id: number; started_at: string }>('/journeys/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  endJourney: (journeyId: number) =>
    request(`/journeys/${journeyId}/end`, { method: 'POST' }),
  planRoutes: (payload: {
    origin_lat: number;
    origin_lon: number;
    dest_lat: number;
    dest_lon: number;
    vehicle_category: string;
  }) =>
    request<any>('/routes/plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getReports: () => request<Array<any>>('/reports'),
  submitReport: (payload: {
    category: string;
    description?: string;
    road_name?: string;
    landmark?: string;
    address?: string;
    severity?: string;
    photo_urls?: string[];
    idempotency_key?: string;
    latitude: number;
    longitude: number;
  }) =>
    request('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyReports: () => request<Array<any>>('/reports/mine'),
  confirmReport: (reportId: number) =>
    request(`/reports/${reportId}/confirm`, { method: 'POST' }),
  dismissReport: (reportId: number) =>
    request(`/reports/${reportId}/dismiss`, { method: 'POST' }),
  uploadHazardPhoto: async (uri: string): Promise<{ object_key: string; signed_url: string }> => {
    const token = await getToken();
    const form = new FormData();
    form.append('file', {
      uri,
      name: 'hazard.jpg',
      type: 'image/jpeg',
    } as any);
    const res = await fetch(`${API_BASE_URL}/reports/upload-photo`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || `Photo upload failed (${res.status})`);
    }
    return res.json();
  },
};
