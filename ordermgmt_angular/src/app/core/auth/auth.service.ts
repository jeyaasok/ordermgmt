import { Injectable } from '@angular/core';
import { catchError, map, Observable, of, switchMap } from 'rxjs';
import { ApiService } from '../services/api.service';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  user_type?: number | null;
  role_id?: number | null;
  is_admin?: boolean;
  permissions?: string[];
}

export interface AuthNavigationItem {
  key: string;
  label: string;
  path: string;
  requiredCapability?: string;
}

export interface AuthCapabilities {
  routePermissions: Record<string, string[]>;
  navigation: AuthNavigationItem[];
  version?: number;
}

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  success: boolean;
  message?: string;
  user?: AuthUser;
  token: string;
  capabilities?: AuthCapabilities;
}

interface SessionData {
  user: AuthUser | null;
  token: string;
  capabilities: AuthCapabilities | null;
}

interface MeResponse {
  success: boolean;
  user?: AuthUser;
  capabilities?: AuthCapabilities;
}

interface CapabilitiesResponse {
  success: boolean;
  capabilities?: AuthCapabilities;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessionStorageKey = 'ordermgmt_session';
  private sessionValidated = false;

  constructor(private readonly api: ApiService) {}

  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.api.post<LoginResponse>('auth/login', payload).pipe(
      switchMap((res) => {
        if (!res.success || !res.token) {
          return of(res);
        }

        this.setSession({
          user: res.user ?? null,
          token: res.token,
          capabilities: res.capabilities ?? null
        });
        this.sessionValidated = true;

        if (res.capabilities) {
          return of(res);
        }

        return this.fetchCapabilities().pipe(map(() => res));
      })
    );
  }

  validateSession(): Observable<boolean> {
    const session = this.getSession();
    if (!session?.token) {
      this.sessionValidated = false;
      return of(false);
    }

    if (this.sessionValidated) {
      return of(true);
    }

    return this.api.get<MeResponse>('auth/me').pipe(
      switchMap((response) => {
        if (!response.success) {
          this.logout();
          return of(false);
        }

        this.setSession({
          token: session.token,
          user: response.user ?? session.user,
          capabilities: response.capabilities ?? session.capabilities
        });
        this.sessionValidated = true;

        if (response.capabilities ?? session.capabilities) {
          return of(true);
        }

        return this.fetchCapabilities().pipe(map(() => true));
      }),
      catchError(() => {
        this.logout();
        return of(false);
      })
    );
  }

  isAuthenticated(): boolean {
    return !!this.getSession()?.token;
  }

  getToken(): string | null {
    return this.getSession()?.token ?? null;
  }

  getCurrentUser(): AuthUser | null {
    return this.getSession()?.user ?? null;
  }

  getNavigationItems(): AuthNavigationItem[] {
    return this.getSession()?.capabilities?.navigation ?? [];
  }

  hasCapability(capability: string): boolean {
    const normalizedCapability = this.normalizePermission(capability);
    if (!normalizedCapability) {
      return false;
    }

    const user = this.getCurrentUser();
    if (!user) {
      return false;
    }

    if (user.is_admin || user.permissions?.includes('*')) {
      return true;
    }

    const routePermissions = this.getSession()?.capabilities?.routePermissions ?? {};
    const required = routePermissions[normalizedCapability] ?? [];

    if (required.length === 0) {
      return false;
    }

    return required.some((permission) => this.hasPermission(permission));
  }

  hasPermission(permission: string): boolean {
    const user = this.getCurrentUser();
    if (!user) {
      return false;
    }

    if (user.is_admin || user.permissions?.includes('*')) {
      return true;
    }

    const target = this.normalizePermission(permission);
    if (!target) {
      return false;
    }

    const permissions = (user.permissions ?? []).map((value) => this.normalizePermission(value));
    return permissions.includes(target);
  }

  logout(): void {
    localStorage.removeItem(this.sessionStorageKey);
    this.sessionValidated = false;
  }

  logoutFromServer(): Observable<{ success: boolean; message?: string }> {
    return this.api.post<{ success: boolean; message?: string }>('auth/logout', {});
  }

  private setSession(data: SessionData): void {
    localStorage.setItem(this.sessionStorageKey, JSON.stringify(data));
  }

  private getSession(): SessionData | null {
    const value = localStorage.getItem(this.sessionStorageKey);
    if (!value) {
      return null;
    }

    try {
      return JSON.parse(value) as SessionData;
    } catch {
      localStorage.removeItem(this.sessionStorageKey);
      return null;
    }
  }

  private fetchCapabilities(): Observable<AuthCapabilities | null> {
    return this.api.get<CapabilitiesResponse>('auth/capabilities').pipe(
      map((response) => {
        if (!response.success || !response.capabilities) {
          return null;
        }

        const session = this.getSession();
        if (!session) {
          return null;
        }

        this.setSession({
          ...session,
          capabilities: response.capabilities
        });

        return response.capabilities;
      }),
      catchError(() => of(null))
    );
  }

  private normalizePermission(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
