# Account signup

The shared Open Account button opens a lazy-loaded, accessible signup dialog on every page. It collects a name, date of birth, email, international phone number, country of birth and country of residence. Phone numbers are normalized to E.164. Country choices and calling codes use libphonenumber-js.

## Connecting the account service

Copy `.env.example` to a local environment file or configure the public Vite variables in the deployment environment. Rebuild after changing them. These variables contain paths only and must never contain secrets.

- `VITE_SIGNUP_START_PATH` receives a JSON POST with `fullName`, `phone`, `countryOfBirth`, `countryOfResidence`, `email` and `dateOfBirth`. Return JSON `{"status":"code_sent"}` after issuing a code.
- `VITE_SIGNUP_VERIFY_PATH` receives a JSON POST with `code`. Use the same server-side session to verify the code and create the account, then return `{"status":"account_created"}`.
- `VITE_SIGNUP_GOOGLE_PATH` points to a same-origin server route that starts Google OAuth. Configure the OAuth client and callback on the server.

The client accepts same-origin paths and sends same-origin credentials. The server must validate all fields, enforce the applicable age and jurisdiction rules, protect against CSRF, rate-limit requests and verification attempts, expire codes and use secure HttpOnly session cookies. Configure email delivery, OAuth and privacy and consent requirements before enabling signup. Do not put secrets in Vite variables.

With routes unset, the dialog shows a clear availability message and sends no personal data. This repository does not implement account storage, email delivery or Google OAuth.

The signup form uses text-only section headings.
