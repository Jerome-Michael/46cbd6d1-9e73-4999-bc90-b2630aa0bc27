# Authentication

To authenticate a request, include a bearer token in the Authorization header.

```
Authorization: Bearer <token>
```

We support OAuth2 and JWT. Tokens expire after 24 hours and can be refreshed
via the `/auth/refresh` endpoint.

## Rate limits

Authenticated users get 1000 requests per minute. Unauthenticated requests are
capped at 10 per minute per IP.