import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtService } from '@nestjs/jwt';
import type { Repository } from 'typeorm';
import request = require('supertest');
import { LowCodeController } from './low-code.controller';
import { JwtStrategy } from '../utils/JwtStrategyTool';
import { User } from '../user/entities/user.entity';

jest.mock('../../config', () => ({ jwtConfig: { secret: '<secret>' } }));

describe('management route guards', () => {
  it('requires a JWT guard on every management operation', () => {
    for (const method of ['create', 'list', 'detail', 'saveDraft', 'editCheck', 'statistics', 'copy', 'rename', 'range', 'collection', 'remove', 'publish', 'generateAiDraft']) {
      const handler = LowCodeController.prototype[method];
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)?.length).toBe(1);
    }
  });

  it('rejects expired JWT claims after signature decoding', async () => {
    const strategy = new JwtStrategy({ findOne: jest.fn() } as unknown as Repository<User>);
    await expect(strategy.validate({ id: -1792281600, iat: 100, exp: 99 })).rejects.toThrow('登录已过期');
  });

  it.each(['missing', 'invalid', 'expired'] as const)('rejects a %s JWT before any user lookup', async kind => {
    const repository = { findOne: jest.fn() };
    const strategy = new JwtStrategy(repository as unknown as Repository<User>) as JwtStrategy & {
      authenticate(request: { headers: Record<string, string> }): void;
      fail: jest.Mock; error: jest.Mock; success: jest.Mock;
    };
    const token = kind === 'expired'
      ? new JwtService().sign({ id: -1792281600 }, { secret: '<secret>', expiresIn: -60 })
      : 'invalid-session';
    const rejected = new Promise<unknown>((resolve, reject) => {
      strategy.fail = jest.fn(resolve);
      strategy.error = jest.fn(reject);
      strategy.success = jest.fn(() => reject(new Error('Unexpected authenticated session')));
      strategy.authenticate({ headers: kind === 'missing' ? {} : { authorization: `Bearer ${token}` } });
    });
    await expect(rejected).resolves.toBeInstanceOf(Error);
    expect(repository.findOne).not.toHaveBeenCalled();
    expect(strategy.success).not.toHaveBeenCalled();
  });
});

// Reuse the already running development server; never start a test application.
const httpSuite = process.env.SERVER_PORT ? describe : describe.skip;
httpSuite('management authentication on the existing development server', () => {
  const routes = [
    ['post', '/questionnaires', {}],
    ['get', '/questionnaires', undefined],
    ['get', '/questionnaires/2147483647', undefined],
    ['put', '/questionnaires/2147483647/draft', {}],
    ['get', '/questionnaires/2147483647/edit-check', undefined],
    ['get', '/questionnaires/2147483647/statistics', undefined],
    ['post', '/questionnaires/2147483647/copy', {}],
    ['put', '/questionnaires/2147483647/name', { page_name: '不可写入' }],
    ['put', '/questionnaires/2147483647/range', { starts_at: null, ends_at: null }],
    ['put', '/questionnaires/2147483647/collection', { stopped: true }],
    ['put', '/questionnaires/2147483647/collection', { stopped: false }],
    ['delete', '/questionnaires/2147483647', undefined],
    ['post', '/questionnaires/2147483647/publish', {}],
    ['post', '/questionnaires/2147483647/ai-draft', { prompt: '生成问卷', questionCount: 2 }],
  ] as const;
  const client = request(`http://localhost:${process.env.SERVER_PORT}/api/low_code`);

  it.each(routes)('rejects anonymous and invalid sessions for %s %s (%j)', async (method, path, body) => {
    for (const token of [undefined, 'invalid-session']) {
      const operation = client[method](path);
      if (token) operation.set('Authorization', `Bearer ${token}`);
      if (body) operation.send(body);
      const response = await operation;
      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ code: -1, data: null });
    }
  });
});

const signedHttpSuite = process.env.SERVER_PORT && process.env.JWT_SECRET ? describe : describe.skip;
signedHttpSuite('expired management sessions on the existing development server', () => {
  const routes = [
    ['get', '/questionnaires/2147483647', undefined],
    ['put', '/questionnaires/2147483647/draft', {}],
    ['post', '/questionnaires/2147483647/copy', {}],
    ['post', '/questionnaires/2147483647/publish', {}],
    ['get', '/questionnaires/2147483647/statistics', undefined],
    ['post', '/questionnaires/2147483647/ai-draft', { prompt: '生成问卷', questionCount: 2 }],
  ] as const;
  const client = request(`http://localhost:${process.env.SERVER_PORT}/api/low_code`);

  it.each(routes)('rejects expired sessions for %s %s', async (method, path, body) => {
    const expired = new JwtService().sign({ id: -1792281600 }, {
      secret: process.env.JWT_SECRET, expiresIn: -60,
    });
    const response = await client[method](path).set('Authorization', `Bearer ${expired}`).send(body);
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ code: -1, data: null });
  });
});
