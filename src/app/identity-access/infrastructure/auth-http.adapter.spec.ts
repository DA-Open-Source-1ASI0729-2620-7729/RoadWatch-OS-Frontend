import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../shared/config/api.config';
import { AuthGateway } from '../application/auth.gateway';
import type { AuthToken } from '../domain/model/auth-token';
import type { RoleType } from '../domain/model/role-type';
import type { User } from '../domain/model/user';
import { AuthHttpAdapter } from './auth-http.adapter';

interface MockAuthResponse {
  token: string;
  expiresAt: string;
}

interface MockUserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  status: User['status'];
  roles: RoleType[];
  createdAt: string;
  updatedAt: string;
}

const createAuthResponse = (overrides: Partial<MockAuthResponse> = {}): MockAuthResponse => ({
  token: 'fake-jwt-token-value',
  expiresAt: '2026-12-31T23:59:59Z',
  ...overrides,
});

const createUserResponse = (overrides: Partial<MockUserResponse> = {}): MockUserResponse => ({
  id: 42,
  firstName: 'Ana',
  lastName: 'Torres',
  email: 'ana.torres@example.test',
  status: 'ACTIVE',
  roles: ['ENVIRONMENTAL_OFFICER'],
  createdAt: '2026-01-10T08:00:00Z',
  updatedAt: '2026-05-15T14:30:00Z',
  ...overrides,
});

describe('AuthHttpAdapter', () => {
  let adapter: AuthHttpAdapter;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    adapter = TestBed.inject(AuthHttpAdapter);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should instantiate AuthHttpAdapter as an AuthGateway', () => {
    expect(adapter).toBeTruthy();
    expect(adapter).toBeInstanceOf(AuthGateway);
  });

  it('should send POST /auth/login with credentials, then GET /users with email and map User and AuthToken', () => {
    const email = 'ana.torres@example.test';
    const password = 'fake-password-123';
    const authResponse = createAuthResponse();
    const userResponse = createUserResponse({ email });

    let session: { user: User; token: AuthToken } | undefined;

    adapter.login(email, password).subscribe((result) => {
      session = result;
    });

    const loginReq = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    expect(loginReq.request.method).toBe('POST');
    expect(loginReq.request.body).toEqual({ email, password });

    loginReq.flush(authResponse);

    const userReq = httpTesting.expectOne((req) => req.url === `${API_BASE_URL}/users`);
    expect(userReq.request.method).toBe('GET');
    expect(userReq.request.params.get('email')).toBe(email);

    userReq.flush(userResponse);

    expect(session).toEqual({
      user: {
        id: '42',
        firstName: 'Ana',
        lastName: 'Torres',
        name: 'Ana Torres',
        email,
        status: 'ACTIVE',
        role: {
          type: 'ENVIRONMENTAL_OFFICER',
          label: 'Responsable ambiental',
          permissions: [],
        },
        createdAt: '2026-01-10T08:00:00Z',
        updatedAt: '2026-05-15T14:30:00Z',
      },
      token: {
        value: 'fake-jwt-token-value',
        expiresAt: '2026-12-31T23:59:59Z',
      },
    });
  });

  const roleCases: ReadonlyArray<{ type: RoleType; expectedLabel: string }> = [
    { type: 'ADMIN', expectedLabel: 'Administrador' },
    { type: 'MANAGER', expectedLabel: 'Gestor' },
    { type: 'ENVIRONMENTAL_OFFICER', expectedLabel: 'Responsable ambiental' },
    { type: 'AUDITOR', expectedLabel: 'Auditor' },
  ];

  for (const { type, expectedLabel } of roleCases) {
    it(`should map role ${type} to label "${expectedLabel}"`, () => {
      const email = 'role.check@example.test';
      let mappedUser: User | undefined;

      adapter.login(email, 'fake-password').subscribe(({ user }) => {
        mappedUser = user;
      });

      const loginReq = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
      loginReq.flush(createAuthResponse());

      const userReq = httpTesting.expectOne((req) => req.url === `${API_BASE_URL}/users`);
      userReq.flush(createUserResponse({ email, roles: [type] }));

      expect(mappedUser?.role).toEqual({
        type,
        label: expectedLabel,
        permissions: [],
      });
    });
  }

  it('should map role to null when user response has no roles', () => {
    const email = 'no.roles@example.test';
    let mappedUser: User | undefined;

    adapter.login(email, 'fake-password').subscribe(({ user }) => {
      mappedUser = user;
    });

    const loginReq = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    loginReq.flush(createAuthResponse());

    const userReq = httpTesting.expectOne((req) => req.url === `${API_BASE_URL}/users`);
    userReq.flush(createUserResponse({ email, roles: [] }));

    expect(mappedUser?.role).toBeNull();
  });

  it('should propagate HTTP 401 error during login and not request /users', () => {
    let receivedError: HttpErrorResponse | undefined;
    let nextCalled = false;

    adapter.login('invalid@example.test', 'wrong-password').subscribe({
      next: () => {
        nextCalled = true;
      },
      error: (err: unknown) => {
        receivedError = err as HttpErrorResponse;
      },
    });

    const loginReq = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    expect(loginReq.request.method).toBe('POST');

    loginReq.flush(
      { message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' },
    );

    httpTesting.expectNone((req) => req.url === `${API_BASE_URL}/users`);

    expect(nextCalled).toBe(false);
    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
    expect(receivedError?.status).toBe(401);
  });

  it('should propagate HTTP 500 error during login and not request /users', () => {
    let receivedError: HttpErrorResponse | undefined;
    let nextCalled = false;

    adapter.login('server.error@example.test', 'fake-password').subscribe({
      next: () => {
        nextCalled = true;
      },
      error: (err: unknown) => {
        receivedError = err as HttpErrorResponse;
      },
    });

    const loginReq = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    loginReq.flush(
      { message: 'Internal Server Error' },
      { status: 500, statusText: 'Internal Server Error' },
    );

    httpTesting.expectNone((req) => req.url === `${API_BASE_URL}/users`);

    expect(nextCalled).toBe(false);
    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
    expect(receivedError?.status).toBe(500);
  });

  it('should propagate HTTP 500 error when fetching user profile after login', () => {
    const email = 'profile.error@example.test';
    let receivedError: HttpErrorResponse | undefined;
    let nextCalled = false;

    adapter.login(email, 'fake-password').subscribe({
      next: () => {
        nextCalled = true;
      },
      error: (err: unknown) => {
        receivedError = err as HttpErrorResponse;
      },
    });

    const loginReq = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    loginReq.flush(createAuthResponse());

    const userReq = httpTesting.expectOne((req) => req.url === `${API_BASE_URL}/users`);
    userReq.flush(
      { message: 'Internal Server Error' },
      { status: 500, statusText: 'Internal Server Error' },
    );

    expect(nextCalled).toBe(false);
    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
    expect(receivedError?.status).toBe(500);
  });

  it('should emit null and complete without HTTP requests when calling currentUser()', () => {
    let result: User | null | undefined;
    let completed = false;

    adapter.currentUser().subscribe({
      next: (user) => {
        result = user;
      },
      complete: () => {
        completed = true;
      },
    });

    expect(result).toBeNull();
    expect(completed).toBe(true);
  });
});
