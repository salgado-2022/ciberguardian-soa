import request from 'supertest';
import path from 'node:path';
import type { Express } from 'express';

// Resolver ruta a las claves RSA desde la raíz del workspace
const keysDir = path.resolve(process.cwd(), '../../keys');

// Configurar variables de entorno ANTES de importar módulos del servicio
process.env.JWT_PRIVATE_KEY_PATH = path.join(keysDir, 'private.pem');
process.env.JWT_PUBLIC_KEY_PATH = path.join(keysDir, 'public.pem');
process.env.DATABASE_URL = ':memory:';
process.env.AUTH_SERVICE_PORT = '3000';

import { createApp } from '../../server.js';
import { closeDatabase } from '../../infrastructure/persistence/database.js';
import { JwtService } from '../../application/services/jwt.service.js';
import { User } from '@ciberguardian/domain';

let app: Express;
let jwtService: JwtService;

beforeAll(() => {
  app = createApp();
  jwtService = new JwtService();
});

afterAll(() => {
  closeDatabase();
});

// ─── POST /api/v1/auth/register ───

describe('POST /api/v1/auth/register', () => {
  it('registra un usuario y retorna 201 con tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'nuevo@example.com', password: 'password123', name: 'María López' });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'nuevo@example.com', name: 'María López' });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    // No debe exponer passwordHash
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('retorna 409 si el email ya existe', async () => {
    // El usuario ya fue creado en el test anterior
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'nuevo@example.com', password: 'password123', name: 'Otro Nombre' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('retorna 400 con detalles de validación si el email es inválido', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'no-es-email', password: 'password123', name: 'Juan' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Los datos enviados no son válidos');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
      ]),
    );
  });

  it('retorna 400 si la contraseña tiene menos de 8 caracteres', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'test2@example.com', password: '1234567', name: 'Juan' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'password' }),
      ]),
    );
  });
});

// ─── POST /api/v1/auth/login ───

describe('POST /api/v1/auth/login', () => {
  it('autentica correctamente con credenciales válidas', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nuevo@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: 'nuevo@example.com', name: 'María López' });
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('retorna 401 si el usuario no existe', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'noexiste@example.com', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('retorna 401 si la contraseña es incorrecta', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nuevo@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

// ─── POST /api/v1/auth/refresh ───

describe('POST /api/v1/auth/refresh', () => {
  it('emite nuevo par de tokens con refresh token válido', async () => {
    // Primero hacer login para obtener un refresh token real
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nuevo@example.com', password: 'password123' });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: loginRes.body.refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('retorna 401 si el refresh token es inválido', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: 'token-invalido' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_REFRESH_TOKEN');
  });

  it('retorna 400 si no se envía refreshToken', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

// ─── DELETE /api/v1/auth/me ───

describe('DELETE /api/v1/auth/me', () => {
  it('elimina la cuenta del usuario autenticado y retorna 204', async () => {
    // Registrar un usuario para eliminar
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'eliminar@example.com', password: 'password123', name: 'Para Eliminar' });

    const token = regRes.body.accessToken;

    const res = await request(app)
      .delete('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);

    // Verificar que el usuario ya no puede hacer login
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'eliminar@example.com', password: 'password123' });

    expect(loginRes.status).toBe(401);
  });

  it('retorna 401 si no se envía token', async () => {
    const res = await request(app)
      .delete('/api/v1/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.body.error.message).toBe('Token de autenticación inválido o ausente.');
  });

  it('retorna 401 si el token es inválido', async () => {
    const res = await request(app)
      .delete('/api/v1/auth/me')
      .set('Authorization', 'Bearer token-invalido');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('retorna 401 si el header Authorization no tiene formato Bearer', async () => {
    const res = await request(app)
      .delete('/api/v1/auth/me')
      .set('Authorization', 'Basic some-credentials');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
