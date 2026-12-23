import { createServer } from 'node:http';
import request = require('supertest');
import type { RequestHandler } from 'express';

describe('HTTP response compression', () => {
  it('compresses a large response when the client accepts gzip', async () => {
    const use = jest.fn();
    const app = {
      use,
      enableCors: jest.fn(),
      useGlobalInterceptors: jest.fn(),
      useGlobalFilters: jest.fn(),
      useGlobalPipes: jest.fn(),
      setGlobalPrefix: jest.fn(),
      listen: jest.fn(),
    };
    jest.doMock('@nestjs/core', () => ({ NestFactory: { create: jest.fn().mockResolvedValue(app) } }));
    jest.doMock('./app.module', () => ({ AppModule: class AppModule {} }));
    jest.doMock('../config', () => ({ SERVER_PORT: 3000 }));
    jest.isolateModules(() => { require('./main'); });
    await Promise.resolve();
    const middleware = use.mock.calls[0][0] as RequestHandler;
    const server = createServer((req, res) => middleware(req as any, res as any, () => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ data: '答卷'.repeat(1000) }));
    }));

    const response = await request(server).get('/statistics').set('Accept-Encoding', 'gzip');

    expect(response.headers['content-encoding']).toBe('gzip');
    expect(response.body.data).toBe('答卷'.repeat(1000));
    await new Promise<void>(resolve => server.close(() => resolve()));
  });
});
