// src/api/client.ts
const BASE_URL = '/api';

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = false, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (auth && tokenStore.access) {
    finalHeaders.Authorization = `Bearer ${tokenStore.access}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      detail = data.detail ?? detail;
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ---------- Типы ----------
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserOut {
  id: number;
  email: string;
  role: string;
}

export interface Ingredient {
  id: number;
  name: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface DishIngredient {
  ingredient_id: number;
  name: string;
  grams: number;
}

export interface Nutrition {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface Dish {
  id: number;
  name: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  category: string; // <-- ДОБАВИТЬ
  image_url: string | null;
  recipe_text: string;
  author_id: number | null;
  ingredients: DishIngredient[];
  nutrition: Nutrition;
}

export interface DishPayload {
  name: string;
  description: string;
  category: string; // <-- ДОБАВИТЬ
  image_url?: string | null;
  recipe_text: string;
  ingredients: { ingredient_id: number; grams: number }[];
}

// ---------- API ----------
export const api = {
  // AUTH
  register: (email: string, password: string) =>
    request<{ status: string; message: string; user_id: number }>('/auth/register', {
      method: 'POST',
      body: { email, password },
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  me: () => request<UserOut>('/auth/me', { auth: true }),

  // INGREDIENTS
  ingredients: (search?: string) => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<Ingredient[]>(`/ingredients${q}`);
  },

  // DISHES
  dishes: (limit = 50, offset = 0, search?: string, category?: string) => {
    let url = `/dishes?limit=${limit}&offset=${offset}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (category && category !== 'Все') url += `&category=${encodeURIComponent(category)}`; // <-- ДОБАВИТЬ
    return request<Dish[]>(url);
  },

  createDish: (payload: DishPayload) =>
    request<Dish>('/dishes', { method: 'POST', body: payload, auth: true }),

  myDishes: () => request<Dish[]>('/dishes/my', { auth: true }),

  updateDish: (id: number, payload: DishPayload) =>
    request<Dish>(`/dishes/${id}`, { method: 'PUT', body: payload, auth: true }),

  searchByIngredients: (ingredientIds: number[], maxMissing = 2) =>
    request<{ exact_matches: Dish[]; partial_matches: Dish[] }>(
      '/dishes/search-by-ingredients',
      {
        method: 'POST',
        body: { ingredient_ids: ingredientIds, max_missing: maxMissing },
      },
    ),

  // ADMIN
  adminGetDishes: () => request<Dish[]>('/admin/dishes', { auth: true }),
  
  adminDeleteDish: (id: number) => 
    request<{ deleted: number }>(`/admin/dishes/${id}`, { method: 'DELETE', auth: true }),
    // AI CHAT
  chatSuggest: (query: string) => 
    request<{ answer: string; similar_ingredients: { name: string; score: number }[] }>(
      '/chat/suggest', 
      { method: 'POST', body: { query } }
    ),
};