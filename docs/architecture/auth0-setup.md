# Auth0 setup for HomeSpace

This guide configures the external Auth0 tenant that the backend expects. Auth0 setup happens in the Auth0 Dashboard; it is separate from the HomeSpace code. The API implementation is already ready to validate Auth0 access tokens once the tenant values are supplied.

## 1. Create the Auth0 application and API

In the Auth0 Dashboard:

1. Create an application named **HomeSpace Web** with application type **Single Page Application**. This is the client the future React/Vite app will use.
2. Create an API named **HomeSpace API**. Use an identifier such as `https://api.homespace.local` and set the signing algorithm to **RS256**.
3. Enable the **Username-Password-Authentication** database connection for the HomeSpace Web application. This gives users email/password login through Auth0.
4. Copy the Auth0 tenant domain, the HomeSpace Web client ID, and the HomeSpace API identifier into `.env`:

   ```dotenv
   AUTH0_DOMAIN=your-tenant.region.auth0.com
   AUTH0_CLIENT_ID=your-spa-client-id
   AUTH0_AUDIENCE=https://api.homespace.local
   ```

   Use the actual tenant domain, client ID, and API identifier shown in the Dashboard. `AUTH0_CLIENT_ID` is public configuration; do not put an Auth0 client secret in the SPA.

The API derives its issuer as `https://<AUTH0_DOMAIN>/` and its JWKS URL as `https://<AUTH0_DOMAIN>/.well-known/jwks.json`. It requires the access token's issuer, audience, RS256 signature, and `azp` client ID to match the configured values.

## 2. Add local callback URLs

In the **HomeSpace Web** application settings, set these local URLs:

- Allowed Callback URLs: `http://localhost:5173`
- Allowed Logout URLs: `http://localhost:5173`
- Allowed Web Origins: `http://localhost:5173`

If using Postman to obtain a test access token before the web app exists, also add `https://oauth.pstmn.io/v1/callback` to Allowed Callback URLs. Add deployed app URLs after a hosting target is chosen.

## 3. Optional: enable Google sign-in

Google sign-in is optional. It requires a Google OAuth client owned by the project team:

1. In Google Cloud Console, create an OAuth client for a web application and configure its consent screen.
2. In Auth0, open **Authentication → Social → Create Connection → Google OAuth2** and enter the Google client ID and client secret. Keep the secret in Auth0; it is not a HomeSpace environment variable and must not be placed in the React app.
3. Add Auth0's Google callback URL, `https://<AUTH0_DOMAIN>/login/callback`, to the Google OAuth client's authorized redirect URIs.
4. Enable the Google connection for **HomeSpace Web**.

HomeSpace receives an Auth0-issued token for either login method. The backend identity mapping works the same way for both. A user's Google identity and email/password identity are not merged automatically; any account-linking feature must verify both identities explicitly.

## 4. Frontend contract for Developer A

The React app should use the Auth0 React SDK with:

- `domain`: the Auth0 tenant domain.
- `clientId`: the HomeSpace Web client ID.
- `authorizationParams.audience`: the HomeSpace API identifier.
- `authorizationParams.redirect_uri`: `window.location.origin` in local development.

Use Authorization Code Flow with PKCE. Send the resulting **access token** as `Authorization: Bearer <token>` to the API. Do not send an ID token as the API credential. The SPA must not use a client secret.

## 5. Manual API token test

In Postman, configure OAuth 2.0 Authorization Code with PKCE using the HomeSpace Web client ID, Auth0 `/authorize` and `/oauth/token` endpoints, and the HomeSpace API audience. Sign in as a test user and use the returned access token for protected HomeSpace API calls. The token's `azp` must be the same client ID configured as `AUTH0_CLIENT_ID` in the API environment.

An unauthenticated `GET http://localhost:3001/projects` should return `401`. With a valid token, `POST /projects` should create a project. A second test user without membership should receive `404` when trying to read that project's ID.

## What still needs account access

The Auth0 tenant, SPA, API, and optional Google connection must be created in an account the project team controls. This repository contains placeholders only. Do not commit `.env`, Auth0 secrets, or Google client secrets.
