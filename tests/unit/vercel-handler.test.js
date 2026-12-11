import { describe, expect, it, vi } from 'vitest';
import { vercelHandler } from '../../api/_lib/vercel-handler.js';

function responseMock() {
  return {
    headers: {},
    statusCode: 0,
    setHeader(name, value) { this.headers[name] = value; },
    end: vi.fn(),
  };
}

describe('vercelHandler', () => {
  it('adapts Node request and writes Web Response to Vercel response', async () => {
    const handler = vi.fn(async (request) => new Response(JSON.stringify({ method: request.method, url: request.url }), { status: 200, headers: { 'content-type': 'application/json' } }));
    const res = responseMock();
    await vercelHandler(handler)({ method: 'GET', url: '/api/auth/session', headers: { host: 'localhost:3000' }, async *[Symbol.asyncIterator]() {} }, res);
    expect(handler).toHaveBeenCalledOnce();
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.end).toHaveBeenCalledWith(expect.any(Buffer));
    expect(JSON.parse(res.end.mock.calls[0][0].toString())).toMatchObject({ method: 'GET', url: 'http://localhost:3000/api/auth/session' });
  });

  it('preserves JSON request body for POST', async () => {
    const handler = vi.fn(async (request) => new Response(await request.text(), { status: 201 }));
    const req = {
      method: 'POST', url: '/api/exams/answer',
      headers: { host: 'localhost:3000', 'content-type': 'application/json' },
      async *[Symbol.asyncIterator]() { yield Buffer.from('{"answer":"A"}'); },
    };
    const res = responseMock();
    await vercelHandler(handler)(req, res);
    expect(res.statusCode).toBe(201);
    expect(res.end.mock.calls[0][0].toString()).toBe('{"answer":"A"}');
  });

  it('uses the body parsed by the Vercel runtime when the stream was already consumed', async () => {
    const handler = vi.fn(async (request) => new Response(await request.text(), { status: 201 }));
    const req = {
      method: 'POST', url: '/api/exams/answer',
      headers: { host: 'localhost:3000', 'content-type': 'application/json' },
      body: { attemptId: 'attempt-1', optionId: 'a' },
      async *[Symbol.asyncIterator]() {},
    };
    const res = responseMock();
    await vercelHandler(handler)(req, res);
    expect(res.statusCode).toBe(201);
    expect(res.end.mock.calls[0][0].toString()).toBe('{"attemptId":"attempt-1","optionId":"a"}');
  });
});
