// OpsPilot Centralized API Service Layer with Automatic Token Refresh

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export interface AuthResponse {
  access: string;
  refresh: string;
  user: {
    id: number;
    username: string;
    email: string;
    role: 'ADMIN' | 'OPERATOR' | 'VIEWER';
  };
}

class ApiClient {
  private refreshingPromise: Promise<boolean> | null = null;

  private getHeaders(): HeadersInit {
    const token = localStorage.getItem('opspilot_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async tryRefreshToken(): Promise<boolean> {
    if (this.refreshingPromise) return this.refreshingPromise;

    const refresh = localStorage.getItem('opspilot_refresh');
    if (!refresh) return false;

    this.refreshingPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data.access) {
          localStorage.setItem('opspilot_token', data.access);
          if (data.refresh) {
            localStorage.setItem('opspilot_refresh', data.refresh);
          }
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        this.refreshingPromise = null;
      }
    })();

    return this.refreshingPromise;
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    endpoint: string,
    body?: unknown,
    retry = true
  ): Promise<T> {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: this.getHeaders(),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const isAuthEndpoint =
      endpoint.startsWith('/auth/token') || endpoint.startsWith('/auth/register');

    if (res.status === 401 && retry && !isAuthEndpoint) {
      const refreshed = await this.tryRefreshToken();
      if (refreshed) {
        return this.request<T>(method, endpoint, body, false);
      }
      localStorage.removeItem('opspilot_token');
      localStorage.removeItem('opspilot_refresh');
      window.dispatchEvent(new Event('opspilot:unauthorized'));
      throw new Error('Session expired. Please sign in again.');
    }

    if (!res.ok && res.status !== 204) {
      const errData = await res.json().catch(() => ({}));
      const firstFieldError =
        typeof errData === 'object' && errData !== null
          ? Object.values(errData).flat().find((v) => typeof v === 'string')
          : undefined;
      const msg =
        errData.detail ||
        errData.message ||
        firstFieldError ||
        `API ${method} ${endpoint} failed (${res.status})`;
      throw new Error(String(msg));
    }

    if (res.status === 204) {
      return {} as T;
    }
    return res.json();
  }

  get<T>(endpoint: string): Promise<T> {
    return this.request<T>('GET', endpoint);
  }

  post<T>(endpoint: string, body: unknown): Promise<T> {
    return this.request<T>('POST', endpoint, body);
  }

  patch<T>(endpoint: string, body: unknown): Promise<T> {
    return this.request<T>('PATCH', endpoint, body);
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>('DELETE', endpoint);
  }
}

export const api = new ApiClient();
