import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../app.js';

async function startServer(t) {
  const server = createApp().listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('supports the complete product CRUD lifecycle', async (t) => {
  const baseUrl = await startServer(t);
  const createdResponse = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Notebook', price: 4.5 }),
  });

  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.match(created.id, /^[\da-f-]{36}$/);
  assert.deepEqual(created, {
    id: created.id,
    name: 'Notebook',
    price: 4.5,
    description: '',
  });
  assert.equal(createdResponse.headers.get('location'), `/api/products/${created.id}`);

  const getResponse = await fetch(`${baseUrl}/api/products/${created.id}`);
  assert.equal(getResponse.status, 200);
  assert.deepEqual(await getResponse.json(), created);

  const listResponse = await fetch(`${baseUrl}/api/products`);
  assert.equal(listResponse.status, 200);
  assert.deepEqual(await listResponse.json(), [created]);

  const updateResponse = await fetch(`${baseUrl}/api/products/${created.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Updated notebook', price: 5, description: 'Ruled' }),
  });
  assert.equal(updateResponse.status, 200);
  assert.deepEqual(await updateResponse.json(), {
    id: created.id,
    name: 'Updated notebook',
    price: 5,
    description: 'Ruled',
  });

  const deleteResponse = await fetch(`${baseUrl}/api/products/${created.id}`, {
    method: 'DELETE',
  });
  assert.equal(deleteResponse.status, 204);
  assert.equal(await deleteResponse.text(), '');

  const deletedResponse = await fetch(`${baseUrl}/api/products/${created.id}`);
  assert.equal(deletedResponse.status, 404);
});

test('rejects invalid and malformed product request bodies', async (t) => {
  const baseUrl = await startServer(t);

  for (const body of [
    { name: '  ', price: 1 },
    { name: 'Notebook', price: -1 },
    { name: 'Notebook', price: 1, description: 42 },
    [],
  ]) {
    const response = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 400);
    assert.equal(typeof (await response.json()).error, 'string');
  }

  const malformedResponse = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"name":',
  });
  assert.equal(malformedResponse.status, 400);
  assert.deepEqual(await malformedResponse.json(), {
    error: 'Request body must contain valid JSON',
  });
});

test('returns 404 for missing products and unknown routes', async (t) => {
  const baseUrl = await startServer(t);
  const missingId = 'missing-product';

  for (const [url, options] of [
    [`${baseUrl}/api/products/${missingId}`, {}],
    [`${baseUrl}/api/products/${missingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Notebook', price: 1 }),
    }],
    [`${baseUrl}/api/products/${missingId}`, { method: 'DELETE' }],
    [`${baseUrl}/not-a-route`, {}],
  ]) {
    const response = await fetch(url, options);
    assert.equal(response.status, 404);
    assert.equal(typeof (await response.json()).error, 'string');
  }
});

test('serves the product management interface', async (t) => {
  const baseUrl = await startServer(t);
  const response = await fetch(`${baseUrl}/`);

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(await response.text(), /Products · Studio/);

  const stylesheet = await fetch(`${baseUrl}/styles.css`);
  assert.equal(stylesheet.status, 200);
  assert.match(stylesheet.headers.get('content-type'), /text\/css/);

  const clientScript = await fetch(`${baseUrl}/app.js`);
  assert.equal(clientScript.status, 200);
  assert.match(clientScript.headers.get('content-type'), /javascript/);
});
