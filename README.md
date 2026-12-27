# Void Lookup

A phone number lookup dashboard for authorized users. It turns a JSON lookup response into a structured record, with masking, field policy and access checks applied on the server.

The default mock provider uses fictional records. An optional Dimpiiix adapter is available for authorized use.

## Disclaimer

**Void Lookup is for educational purposes only.** Use the fictional demo records for practice. Only look up numbers you have permission to check.

Do not use this project for unauthorized searches, harassment, stalking, fraud, or collecting or sharing personal information without permission. Never rely on a lookup to verify someone's identity.

You are responsible for your use of this software and for complying with applicable laws. The developers do not authorize illegal use and disclaim liability for harm caused by misuse to the extent permitted by law.

## Run it locally

Needs Node.js 22.12 or newer.

```bash
npm install
npm run setup
npm run dev
```

`npm run setup` creates `backend/.env` and `frontend/.env` with random secrets. Open the address Vite prints. There is no sign-in.

### Turning sign-in on

The demo runs with `AUTH_MODE=open`. The API refuses to start in this mode with real data. Set `AUTH_MODE=login` in `backend/.env` to require accounts. The demo accounts use `DEMO_PASSWORD` from the same file:

| Account | What it can do |
|---|---|
| `analyst` | Look up all demo records, with full details |
| `viewer` | Look up some demo records, without father's name, alternate number or street address |
| `guest` | Sign in only. Shows the "no access" state |

Demo numbers (+91):

| Number | Result |
|---|---|
| 90000 00001 | One complete record |
| 90000 00002 | Two records (a third is hidden by entitlement) |
| 90000 00003 | Missing values |
| 90000 00004 | Nested additional fields |
| 90000 00005 | Sensitive and unsafe values, filtered |
| 90000 00006 | No records |
| 90000 00007 | Timeout |
| 90000 00008 | Data source is rate limiting |
| 90000 00009 | Data source error |
| 90000 00010 | Unexpected response structure |
| 90000 00011 | A record nobody may see, reported as "no records" |

## Commands

| Command | Does |
|---|---|
| `npm run dev` | API and frontend with live reload |
| `npm test` | All tests |
| `npm run typecheck` | Type checks both apps |
| `npm run build` | Production build of both apps |
| `npm start -w backend` | Runs the built API (run from the project root) |
| `npm run -s hash-password -w backend` | Hashes a password for `USERS_JSON` |

## Structure

```
backend/
  src/config/       environment, field policy, role permissions
  src/middleware/   sessions, permissions, validation, rate limits, errors
  src/providers/    provider interface, registry, mock provider
  src/services/     lookup, normalization, sessions, users, audit log
  src/routes/ types/ utils/
  tests/
frontend/
  src/components/   SearchBar, ResultCard, InformationField, AdditionalInformation, ...
  src/hooks/ services/ types/ utils/
  tests/
```

## How a lookup works

1. The number is sent in a POST body, never in a URL.
2. The API checks the session and lookup permission (when sign-in is on), the per-minute limit, the number itself and the daily limit on different numbers.
3. The provider returns raw JSON.
4. Records are dropped unless their `access_group` is one of the user's groups. A record without a group is visible to nobody.
5. Each record is normalized: markup is stripped, phone numbers and emails are masked, and Aadhaar values are replaced with "on file, restricted".
6. The browser receives only the finished, permitted fields.

Credits, channels and links in the response are dropped before step 6.

## Additional Information

Unknown fields are hidden by default. To approve one, set it in the backend environment and restart. The frontend needs no change.

```
APPROVED_EXTRA_FIELDS=sim_slot,service_plan.discount,coverage,coverage.*
```

Approving an object does not approve what is inside it. List each child, or use `parent.*`. `recordId` and `record_id` count as the same field.

Keys that contain a sensitive word (such as Aadhaar, PAN, date of birth, bank, password, location) stay blocked even when listed. The word list is in `backend/src/config/fieldPolicy.ts`.

## Adding a real provider

Before enabling a real provider, confirm in writing that:

- the data owner permits this use, and the source collected the data lawfully
- you have the provider's documentation, terms and a contract for the fields you will show
- you have a legal basis for each type of lookup, and a process for access and deletion requests (in India, see the Digital Personal Data Protection Act)
- the provider can tell you who may view each record, so you can set `access_group`

Do not connect sources that resell leaked or scraped subscriber or Aadhaar data.

### Dimpiiix adapter

The backend supports PROVIDER=dimpiiix for +91 national numbers. Configure DIMPIIIX_API_KEY in backend/.env along with AUTH_MODE=login and USERS_JSON. Restart the backend after changing these values. Keep the mock provider active until access and response format are verified.

The browser sends a POST to Void Lookup. The upstream API receives the number and key in a GET query string, which may appear in upstream logs. The adapter expects a JSON result field with access_group on each record. Ungrouped records remain hidden. The adapter tests use simulated responses.

### Other providers

1. Implement `LookupProvider` from `backend/src/providers/types.ts`. Pass the `signal` to `fetch`. Read credentials from the environment.
2. Return `{ status, result: [...] }` with an `access_group` on each record.
3. Register it in `backend/src/providers/index.ts` and set `PROVIDER`.
4. Set `AUTH_MODE=login` and `USERS_JSON`. Demo accounts do not work with a real provider.
5. Review every new field before adding it to `APPROVED_EXTRA_FIELDS`.

## Deployment

### Backend (any Node.js host)

- Install: `npm ci`
- Build: `npm run build -w backend`
- Start: `npm start -w backend`
- Health check: `/api/health`

Set the variables from `backend/.env.example` in the host's settings. In production:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production`. Turns on HTTPS-only access and secure cookies |
| `TRUST_PROXY` | Number of proxies in front of the app, usually `1`. If wrong, HTTPS checks and rate limits misbehave |
| `ALLOWED_ORIGINS` | The frontend address, for example `https://app.example.com` |
| `AUDIT_HMAC_KEY` | A random secret of 32 or more characters |

### Frontend (Vercel)

- Root directory: `frontend`, with "Include files outside the root directory" on
- Variable: `VITE_API_BASE_URL`, for example `https://api.example.com`

Put both apps under one domain, such as `app.example.com` and `api.example.com`. On unrelated domains the sign-in cookie is third-party and many browsers block it, even with `COOKIE_SAMESITE=none`.

### Before running more than one API instance

Sessions, rate limits and daily quotas are kept in memory. They reset on restart and are not shared between instances. Move them to a shared store such as Redis first.

## Security notes

- With sign-in on, sessions use an HttpOnly cookie. Results are never written to browser storage.
- Audit logs hold the account, time, outcome and a keyed hash of the number, not the number itself.
- Error responses use fixed text, so provider messages cannot leak.
- Filtering inside free text covers common Indian formats (Aadhaar, PAN, voter ID, phone, email). It is a safety net, not a replacement for reviewing fields.
