import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { API_BASE_URL } from '../../shared/config/api.config';
import type { AuthToken } from '../domain/model/auth-token';
import type { User } from '../domain/model/user';
import { AuthGateway } from './auth.gateway';
import { AuthStore } from './auth.store';

type AuthSession = { user: User; token: AuthToken };

const createFakeUser = (): User => ({
  id: '10',
  firstName: 'Lucia',
  lastName: 'Ramos',
  name: 'Lucia Ramos',
  email: 'lucia.ramos@example.test',
  status: 'ACTIVE',
  role: {
    type: 'MANAGER',
    label: 'Gestor',
    permissions: [],
  },
  createdAt: '2026-02-01T09:00:00Z',
  updatedAt: '2026-05-01T09:00:00Z',
});

const createFakeToken = (): AuthToken => ({
  value: 'fake-session-token',
  expiresAt: '2026-12-31T23:59:59Z',
});

describe('AuthStore', () => {
  let store: AuthStore;
  let loginHandler: (email: string, password: string) => Observable<AuthSession>;

  beforeEach(() => {
    loginHandler = () => of({ user: createFakeUser(), token: createFakeToken() });

    const gatewayStub: AuthGateway = {
      login: (email: string, password: string) => loginHandler(email, password),
      currentUser: () => of(null),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: AuthGateway, useValue: gatewayStub }],
    });

    store = TestBed.inject(AuthStore);
  });

  it('should authenticate user, update session signals and reset loading on success', () => {
    const expectedUser = createFakeUser();
    const expectedToken = createFakeToken();
    const pending$ = new Subject<AuthSession>();
    loginHandler = () => pending$.asObservable();

    let emittedUser: User | null | undefined;

    store.login(expectedUser.email, 'fake-password').subscribe((user) => {
      emittedUser = user;
    });

    expect(store.loading()).toBe(true);
    expect(store.error()).toBe('');

    pending$.next({ user: expectedUser, token: expectedToken });
    pending$.complete();

    expect(emittedUser).toEqual(expectedUser);
    expect(store.user()).toEqual(expectedUser);
    expect(store.token()).toEqual(expectedToken);
    expect(store.authenticated()).toBe(true);
    expect(store.error()).toBe('');
    expect(store.loading()).toBe(false);
  });

  it('should set connectivity error message on HTTP 0', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 0,
            statusText: 'Unknown Error',
            url: `${API_BASE_URL}/auth/login`,
          }),
      );

    let emittedUser: User | null | undefined;
    store.login('user@example.test', 'fake-password').subscribe((user) => {
      emittedUser = user;
    });

    expect(emittedUser).toBeNull();
    expect(store.user()).toBeNull();
    expect(store.token()).toBeNull();
    expect(store.authenticated()).toBe(false);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBe(
      'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo nuevamente.',
    );
  });

  it('should set bad request error message on HTTP 400', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            statusText: 'Bad Request',
            url: `${API_BASE_URL}/auth/login`,
          }),
      );

    store.login('user@example.test', 'fake-password').subscribe();

    expect(store.error()).toBe('No se pudo procesar la solicitud de inicio de sesión.');
    expect(store.loading()).toBe(false);
  });

  it('should set invalid credentials message on HTTP 401 during authentication', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            url: `${API_BASE_URL}/auth/login`,
          }),
      );

    store.login('user@example.test', 'wrong-password').subscribe();

    expect(store.error()).toBe('Correo o contraseña inválidos.');
    expect(store.loading()).toBe(false);
  });

  it('should not attribute HTTP 401 during user profile retrieval to invalid credentials', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            url: `${API_BASE_URL}/users?email=user%40example.test`,
          }),
      );

    store.login('user@example.test', 'fake-password').subscribe();

    expect(store.error()).toBe('No se pudo iniciar sesión. Inténtalo nuevamente.');
    expect(store.loading()).toBe(false);
  });

  it('should set forbidden error message on HTTP 403', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            statusText: 'Forbidden',
            url: `${API_BASE_URL}/auth/login`,
          }),
      );

    store.login('user@example.test', 'fake-password').subscribe();

    expect(store.error()).toBe('No tienes autorización para acceder.');
    expect(store.loading()).toBe(false);
  });

  it('should set rate limit error message on HTTP 429', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 429,
            statusText: 'Too Many Requests',
            url: `${API_BASE_URL}/auth/login`,
          }),
      );

    store.login('user@example.test', 'fake-password').subscribe();

    expect(store.error()).toBe('Demasiados intentos. Inténtalo más tarde.');
    expect(store.loading()).toBe(false);
  });

  for (const status of [500, 503]) {
    it(`should set temporary server error message on HTTP ${status}`, () => {
      loginHandler = () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status,
              statusText: 'Server Error',
              url: `${API_BASE_URL}/auth/login`,
              error: { trace: 'internal-stack-trace' },
            }),
        );

      store.login('user@example.test', 'fake-password').subscribe();

      expect(store.error()).toBe(
        'El servidor presenta problemas temporales. Inténtalo más tarde.',
      );
      expect(store.loading()).toBe(false);
    });
  }

  it('should set generic error message on other HTTP errors without exposing internal details', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            statusText: 'Not Found',
            url: `${API_BASE_URL}/auth/login`,
            error: { detail: 'Application not found on backend' },
          }),
      );

    store.login('user@example.test', 'fake-password').subscribe();

    expect(store.error()).toBe('No se pudo iniciar sesión. Inténtalo nuevamente.');
    expect(store.loading()).toBe(false);
  });

  it('should set generic error message on unexpected non-HTTP errors', () => {
    loginHandler = () => throwError(() => new Error('Sensitive internal failure'));

    store.login('user@example.test', 'fake-password').subscribe();

    expect(store.error()).toBe('No se pudo iniciar sesión. Inténtalo nuevamente.');
    expect(store.loading()).toBe(false);
  });

  it('should reset loading state to false after an asynchronous request fails', () => {
    const pending$ = new Subject<AuthSession>();
    loginHandler = () => pending$.asObservable();

    let emittedUser: User | null | undefined;
    store.login('user@example.test', 'fake-password').subscribe((user) => {
      emittedUser = user;
    });

    expect(store.loading()).toBe(true);

    pending$.error(
      new HttpErrorResponse({
        status: 500,
        statusText: 'Internal Server Error',
        url: `${API_BASE_URL}/auth/login`,
      }),
    );

    expect(emittedUser).toBeNull();
    expect(store.loading()).toBe(false);
    expect(store.error()).toBe('El servidor presenta problemas temporales. Inténtalo más tarde.');
  });

  it('should clear previous error before starting a new login attempt', () => {
    loginHandler = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            statusText: 'Unauthorized',
            url: `${API_BASE_URL}/auth/login`,
          }),
      );

    store.login('user@example.test', 'wrong-password').subscribe();
    expect(store.error()).toBe('Correo o contraseña inválidos.');

    const pending$ = new Subject<AuthSession>();
    loginHandler = () => pending$.asObservable();

    store.login('user@example.test', 'fake-password').subscribe();
    expect(store.error()).toBe('');
    expect(store.loading()).toBe(true);

    pending$.next({ user: createFakeUser(), token: createFakeToken() });
    pending$.complete();

    expect(store.loading()).toBe(false);
    expect(store.authenticated()).toBe(true);
  });
  
  it('should set generic error on HTTP 401 without request URL', () => {
  loginHandler = () =>
    throwError(
      () =>
        new HttpErrorResponse({
          status: 401,
          statusText: 'Unauthorized',
        }),
    );

  store.login('user@example.test', 'fake-password').subscribe();

  expect(store.error()).toBe(
    'No se pudo iniciar sesión. Inténtalo nuevamente.',
  );

  expect(store.loading()).toBe(false);
});
});
