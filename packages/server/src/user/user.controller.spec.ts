import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '@nestjs/passport';
import request = require('supertest');
import { UserController } from './user.controller';

describe('profile route guards', () => {
  it('requires a JWT guard on profile reads and avatar changes', () => {
    for (const method of ['getProfile', 'updateAvatar'] as const) {
      const guards = Reflect.getMetadata(GUARDS_METADATA, UserController.prototype[method]);
      expect(guards).toHaveLength(1);
      expect(guards[0].name).toBe(AuthGuard('jwt').name);
    }
  });
});

// Reuse the already running development server; never start a test application.
const httpSuite = process.env.SERVER_PORT && process.env.JWT_SECRET ? describe : describe.skip;
httpSuite('profile authentication on the existing development server', () => {
  const client = request(`http://localhost:${process.env.SERVER_PORT}/api/user`);

  it.each([
    ['get', '/profile'],
    ['post', '/profile/avatar'],
  ] as const)('rejects anonymous, invalid and expired sessions for %s %s', async (method, path) => {
    const expired = new JwtService().sign({ id: -1792281600 }, {
      secret: process.env.JWT_SECRET, expiresIn: -60,
    });
    for (const token of [undefined, 'invalid-session', expired]) {
      const operation = client[method](path);
      if (token) operation.set('Authorization', `Bearer ${token}`);
      const response = await operation;
      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ code: -1, data: null });
    }
  });
});
