const API_URL = import.meta.env.VITE_APPS_SCRIPT_URL;

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function apiRequest<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  if (!API_URL) {
    throw new Error('VITE_APPS_SCRIPT_URL is missing. Configure your .env file.');
  }
  const token = sessionStorage.getItem('og_session_token') || '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token, payload })
    });

    if (!res.ok) throw new Error(`Network error (${res.status})`);
    const json: ApiEnvelope<T> = await res.json();

    if (!json.success) {
      if (json.message.startsWith('UNAUTHORIZED')) {
        sessionStorage.removeItem('og_session_token');
        sessionStorage.removeItem('og_user');
      }
      throw new Error(json.message || 'Action failed');
    }
    return json.data;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
