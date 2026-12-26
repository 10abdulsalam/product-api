# Product API

A REST API built with Express.js. Products are stored in memory and are reset
whenever the server restarts.

## Run

```sh
npm install
npm start
```

The server listens on port `3000` by default. Set `PORT` to use a different
port.

Open [http://localhost:3000](http://localhost:3000) for the product management
dashboard. Use it to add, edit, search, refresh, and delete products; the
dashboard connects to the API running in the same Express server. Prices in
the dashboard are displayed in USD.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/products` | Create a product |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products/:id` | Get a product |
| `PUT` | `/api/products/:id` | Replace a product |
| `DELETE` | `/api/products/:id` | Delete a product |

Send JSON with a non-empty `name` and a non-negative numeric `price`.
`description` is optional and defaults to an empty string. A successful create
returns `201 Created`; deletes return `204 No Content`. Invalid request bodies
return `400`, and requests for missing products return `404`.

## Test

```sh
npm test
```
