const API_BASE = "/api";

export interface DigimonEntry {
  id: number;
  name: string;
  rarity: string;
  phase: string;
  attribute: string;
  type: string;
  description: string;
  hasImage: boolean;
  isActive: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  imageScale?: number;
}

export interface LoginResponse {
  token: string;
  user: { id: number; username: string; isAdmin: boolean; role: string };
}

let authToken: string | null = localStorage.getItem("dm_token");

export function getToken() { return authToken; }

export function setToken(t: string | null) {
  authToken = t;
  if (t) localStorage.setItem("dm_token", t);
  else localStorage.removeItem("dm_token");
}

function headers() {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken) h["Authorization"] = `Bearer ${authToken}`;
  return h;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Erro desconhecido" }));
    throw new Error(err.error || "Login falhou");
  }
  return res.json();
}

export async function fetchDigimons(): Promise<DigimonEntry[]> {
  const res = await fetch(`${API_BASE}/digimons/custom`, { headers: headers() });
  if (!res.ok) throw new Error("Falha ao carregar Digimons");
  const data = await res.json();
  return Array.isArray(data) ? data : (data.digimons ?? []);
}

export async function updateDigimon(
  id: number,
  payload: {
    description?: string;
    imageBase64?: string;
    imageMimeType?: string;
    imageScale?: number;
    isActive?: boolean;
  }
): Promise<DigimonEntry> {
  const res = await fetch(`${API_BASE}/digimons/${id}`, {
    method: "PUT",
    headers: headers(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Erro ao salvar" }));
    throw new Error(err.error || "Falha ao atualizar Digimon");
  }
  return res.json();
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const RARITY_COLORS: Record<string, string> = {
  BABY: "#a0aec0",
  TRAINING: "#68d391",
  ROOKIE: "#63b3ed",
  CHAMPION: "#fbd38d",
  ULTIMATE: "#f687b3",
  MEGA: "#d53f8c",
  ULTRA: "#e9d8fd",
  SUPER_ULTIMATE: "#fc8181",
  EGG: "#bee3f8",
  EXTRA: "#fefcbf",
};
