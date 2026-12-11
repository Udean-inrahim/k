export function vercelHandler(handler) {
  return async function handleVercelRequest(req, res) {
    try {
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) value.forEach((item) => headers.append(name, item));
        else if (value !== undefined) headers.set(name, value);
      }
      const protocol = req.headers['x-forwarded-proto'] || 'http';
      const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
      const url = new URL(req.url || '/', `${protocol}://${host}`);
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await readBody(req);
      const request = new Request(url, {
        method: req.method,
        headers,
        body,
      });
      const response = await handler(request);
      res.statusCode = response.status;
      for (const [name, value] of response.headers.entries()) res.setHeader(name, value);
      if (req.method === 'HEAD') return res.end();
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Permintaan gagal diproses.' }));
    }
  };
}

async function readBody(req) {
  try {
    const body = req.body;
    if (body !== undefined) {
      if (Buffer.isBuffer(body) || typeof body === 'string') return body;
      if (body && typeof body === 'object') return JSON.stringify(body);
    }
  } catch {
    return undefined;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return chunks.length ? Buffer.concat(chunks) : undefined;
}
