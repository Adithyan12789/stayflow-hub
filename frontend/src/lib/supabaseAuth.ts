const TOKEN_KEY = "stayflow-supabase-access-token";

type SupabaseAuthResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id: string };
  msg?: string;
  message?: string;
  error_description?: string;
  error?: string;
};

function getConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return { url: url.replace(/\/$/, ""), key };
}

async function request(path: string, body: Record<string, unknown>): Promise<SupabaseAuthResponse> {
  const { url, key } = getConfig();
  const response = await fetch(`${url}/auth/v1/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify(body),
  });
  const data = await response.json() as SupabaseAuthResponse;
  if (!response.ok) throw new Error(data.msg ?? data.message ?? data.error_description ?? data.error ?? "Authentication failed");
  return data;
}

export async function supabaseLogin(email: string, password: string) {
  const data = await request("token?grant_type=password", { email, password });
  if (!data.access_token) throw new Error("Supabase did not return an access token.");
  saveSession(data);
}

export async function supabaseSignup(email: string, password: string, name: string) {
  const data = await request("signup", { email, password, data: { name } });
  if (data.access_token) saveSession(data);
  return { needsEmailConfirmation: !data.access_token };
}

function saveSession(data: SupabaseAuthResponse) {
  localStorage.setItem(TOKEN_KEY, JSON.stringify({
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  }));
}

export async function getSupabaseAccessToken() {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as { accessToken?: string; refreshToken?: string; expiresAt?: number };
    if (session.accessToken && (session.expiresAt ?? 0) > Date.now() + 60_000) return session.accessToken;
    if (!session.refreshToken) { clearSupabaseSession(); return null; }
    const data = await request("token?grant_type=refresh_token", { refresh_token: session.refreshToken });
    if (!data.access_token) { clearSupabaseSession(); return null; }
    saveSession(data);
    return data.access_token;
  } catch {
    clearSupabaseSession();
    return null;
  }
}

export function clearSupabaseSession() {
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}

export async function supabaseLogout() {
  const token = await getSupabaseAccessToken();
  try {
    if (token) {
      const { url, key } = getConfig();
      await fetch(`${url}/auth/v1/logout`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${token}` } });
    }
  } finally { clearSupabaseSession(); }
}
