# Auth0 setup for HomeSpace

HomeSpace uses Auth0 Universal Login for sign-in. The React project panel requests Auth0 access tokens, the API validates them locally, and PostgreSQL stores HomeSpace users and permissions. The Auth0 tenant resources are provisioned; this guide records their settings and how to test the integration with Postman.

## 1. Provisioned Auth0 application and API

Provisioned Auth0 resources:

1. **HomeSpace Web** is a Single Page Application (SPA), client ID `b8dVOC354oSNCTHQ44G0r3PHTyzJ6Ooi`.
2. **HomeSpace API** uses identifier `https://api.homespace.local`, RS256 signing, and no token scopes. HomeSpace checks project access in PostgreSQL.
3. The SPA uses Authorization Code with PKCE. The implicit grant is disabled. Refresh-token rotation is enabled with a 30-day maximum lifetime and 7-day inactivity lifetime.
4. In Auth0 Dashboard, verify that the **Username-Password-Authentication** database connection is enabled for HomeSpace Web. Auth0 Universal Login hosts email/password login; HomeSpace never receives or stores passwords. Google has not been configured.
5. The API's Auth0 values in `.env` are:

   ```dotenv
   AUTH0_DOMAIN=dev-be3grv7vzasue26y.us.auth0.com
   AUTH0_CLIENT_ID=b8dVOC354oSNCTHQ44G0r3PHTyzJ6Ooi
   AUTH0_AUDIENCE=https://api.homespace.local
   ```

   `AUTH0_CLIENT_ID` is public configuration. A SPA must not use a client secret. These same domain, client ID, and audience values are what Developer A needs for the frontend configuration.

The API derives its issuer as `https://<AUTH0_DOMAIN>/` and its JWKS URL as `https://<AUTH0_DOMAIN>/.well-known/jwks.json`. It requires the access token's issuer, audience, RS256 signature, and `azp` client ID to match the configured values.

## 2. Add local callback URLs

The HomeSpace Web SPA is configured with these local URLs:

- Allowed Callback URLs: `http://localhost:5173`, `http://localhost:5173/`, `https://oauth.pstmn.io/v1/callback`
- Allowed Logout URLs: `http://localhost:5173`, `http://localhost:5173/`
- Allowed Web Origins: `http://localhost:5173`

Add deployed app URLs after a hosting target is chosen. Auth0 enabled `skip_non_verifiable_callback_uri_confirmation_prompt` because the local callback uses localhost.

## 3. Optional: enable Google sign-in

Google sign-in is optional. It requires a Google OAuth client owned by the project team:

1. In Google Cloud Console, create an OAuth client for a web application and configure its consent screen.
2. In Auth0, open **Authentication → Social → Create Connection → Google OAuth2** and enter the Google client ID and client secret. Keep the secret in Auth0; it is not a HomeSpace environment variable and must not be placed in the React app.
3. Add Auth0's Google callback URL, `https://<AUTH0_DOMAIN>/login/callback`, to the Google OAuth client's authorized redirect URIs.
4. Enable the Google connection for **HomeSpace Web**.

HomeSpace receives an Auth0-issued token for either login method. The backend identity mapping works the same way for both. A user's Google identity and email/password identity are not merged automatically; any account-linking feature must verify both identities explicitly.

## 4. Client contract

The React client should use Auth0's Authorization Code Flow with PKCE and:

- `domain`: `dev-be3grv7vzasue26y.us.auth0.com`.
- `clientId`: `b8dVOC354oSNCTHQ44G0r3PHTyzJ6Ooi`.
- `authorizationParams.audience`: `https://api.homespace.local`.
- `authorizationParams.redirect_uri`: `window.location.origin` in local development.
- `authorizationParams.scope`: include `openid profile email offline_access` when using refresh tokens.
- Enable the SDK's refresh-token support and use in-memory token caching.

Send the resulting **access token** as `Authorization: Bearer <token>` to the API. Do not send an ID token as the API credential. A SPA must not use a client secret. The API validates the JWT locally using Auth0's cached signing keys; it does not call Auth0 for each request. The API then resolves the token's `(issuer, subject)` pair to HomeSpace's internal user UUID.

## 5. Manual login and API test with Postman

In Postman, open a request's **Authorization** tab and configure **OAuth 2.0** with these values:

- Grant Type: **Authorization Code (With PKCE)**, using the **S256** code challenge method.
- Callback URL: `https://oauth.pstmn.io/v1/callback`.
- Auth URL: `https://<AUTH0_DOMAIN>/authorize`.
- Access Token URL: `https://<AUTH0_DOMAIN>/oauth/token`.
- Client ID: the **HomeSpace Web** SPA client ID. Leave Client Secret empty.
- Code Challenge Method: **SHA-256** (S256).
- Scope: `openid profile email`.
- Add `audience` as an authorization request parameter, with the **HomeSpace API** identifier as its value.

Click **Get New Access Token**. Postman opens Auth0 Universal Login; sign in with a test account, then use the returned access token. Its `azp` claim must match `AUTH0_CLIENT_ID` in the API environment.

With the API running, `GET http://localhost:3001/health` should return `200` without a token. An unauthenticated `GET http://localhost:3001/projects` should return `401`. With the Postman token attached as a Bearer token, `GET /projects` should return `200` (an empty list for a new user). That first authenticated request also creates the HomeSpace internal user and links the Auth0 identity. You can then `POST /projects` to create a project. A second test user without membership should receive `404` when trying to read that project's ID.

## What remains before sign-in testing

The React sign-in controls are in the Projects panel. The Username-Password-Authentication connection must be enabled for the SPA before testing. Google login is optional and remains unconfigured. Add production frontend callback, logout, and web-origin URLs when the hosting domain is known. Do not commit `.env`, Auth0 secrets, or Google client secrets.
