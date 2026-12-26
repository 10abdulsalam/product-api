import express from 'express';
import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const publicDirectory = resolve(dirname(fileURLToPath(import.meta.url)), 'public');

export function createApp() {
  const app = express();
  const products = new Map();

  app.use(express.json());
  app.use(express.static(publicDirectory));

  app.post('/api/products', (req, res) => {
    const productData = validateProduct(req.body);
    if (productData.error) {
      return res.status(400).json({ error: productData.error });
    }

    const product = { id: randomUUID(), ...productData.value };
    products.set(product.id, product);
    return res.status(201).location(`/api/products/${product.id}`).json(product);
  });

  app.get('/api/products', (_req, res) => {
    res.json([...products.values()]);
  });

  app.get('/api/products/:id', (req, res) => {
    const product = products.get(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.json(product);
  });

  app.put('/api/products/:id', (req, res) => {
    const productData = validateProduct(req.body);
    if (productData.error) {
      return res.status(400).json({ error: productData.error });
    }

    if (!products.has(req.params.id)) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = { id: req.params.id, ...productData.value };
    products.set(product.id, product);
    return res.json(product);
  });

  app.delete('/api/products/:id', (req, res) => {
    if (!products.delete(req.params.id)) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.status(204).end();
  });

  app.use((error, _req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must contain valid JSON' });
    }
    return next(error);
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  return app;
}

function validateProduct(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }
  if (typeof body.name !== 'string' || !body.name.trim()) {
    return { error: 'Name must be a non-empty string' };
  }
  if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
    return { error: 'Price must be a non-negative number' };
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    return { error: 'Description must be a string' };
  }

  return {
    value: {
      name: body.name.trim(),
      price: body.price,
      description: body.description ?? '',
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = process.env.PORT ?? 3000;
  createApp().listen(port, () => {
    console.log(`Product API listening on port ${port}`);
  });
}
