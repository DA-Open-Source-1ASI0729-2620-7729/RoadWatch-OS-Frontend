import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of } from 'rxjs';
import { AuthGateway } from './auth.gateway';
import { AuthToken } from '../domain/model/auth-token';
import { User } from '../domain/model/user';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly gateway = inject(AuthGateway);
  private readonly sessionKey = 'roadwatch-session';

  readonly user = signal<User | null>(null);
  readonly token = signal<AuthToken | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly authenticated = computed(() => !!this.user() && !!this.token());

  constructor() {
    this.restoreSession();
  }

  login(email: string, password: string): Observable<User | null> {
    this.loading.set(true);
    this.error.set('');
    return this.gateway.login(email, password).pipe(
      map((session) => {
        this.user.set(session.user);
        this.token.set(session.token);
        this.saveSession(session.user, session.token);
        return session.user;
      }),
      catchError((error: unknown) => {
        this.error.set(this.resolveLoginError(error));
        return of(null);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  logout(): void {
    this.user.set(null);
    this.token.set(null);
    if (typeof localStorage !== 'undefined') localStorage.removeItem(this.sessionKey);
  }

  private restoreSession(): void {
    if (typeof localStorage === 'undefined') return;

    try {
      const storedSession = localStorage.getItem(this.sessionKey);
      if (!storedSession) return;

      const session = JSON.parse(storedSession) as { user: User; token: AuthToken };
      if (!session.user || !session.token) return;

      this.user.set(session.user);
      this.token.set(session.token);
    } catch {
      localStorage.removeItem(this.sessionKey);
    }
  }

  private saveSession(user: User, token: AuthToken): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(this.sessionKey, JSON.stringify({ user, token }));
  }

  private resolveLoginError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No se pudo iniciar sesión. Inténtalo nuevamente.';
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.';
    }

    if (error.status === 400) {
      return 'No se pudo procesar la solicitud de inicio de sesión.';
    }

    if (error.status === 401) {
      return this.isAuthenticationRequest(error.url)
        ? 'Correo o contraseña inválidos.'
        : 'No se pudo iniciar sesión. Inténtalo nuevamente.';
    }

    if (error.status === 403) {
      return 'No tienes autorización para acceder.';
    }

    if (error.status === 429) {
      return 'Demasiados intentos. Inténtalo más tarde.';
    }

    if (error.status >= 500 && error.status <= 599) {
      return 'El servidor presenta problemas temporales. Inténtalo más tarde.';
    }

    return 'No se pudo iniciar sesión. Inténtalo nuevamente.';
  }

  private isAuthenticationRequest(url: string | null): boolean {
    if (!url) return false;
    return url.split(/[?#]/)[0].endsWith('/auth/login');
  }
}
