<div align="center">

# ScholarStream

**Scholarship discovery, application, payment, review, and administration platform**


Live demo:https://scholarship-management-portal-flax.vercel.app/
</div>

---

## Table of Contents

- [Overview](#overview)
- [Live Deployment Status](#live-deployment-status)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [User Roles](#user-roles)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [API Overview](#api-overview)
- [Authentication and Authorization](#authentication-and-authorization)
- [Database and Data Integrity](#database-and-data-integrity)
- [Payment Integration](#payment-integration)
- [Testing and Quality](#testing-and-quality)
- [Deployment](#deployment)
- [Postman](#postman)
- [Security](#security)
- [Current Limitations](#current-limitations)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

ScholarStream is a full-stack MERN-style platform for discovering scholarships, submitting applications, tracking status, managing wishlists and reviews, processing application fees, and administering the platform.

The repository contains an existing React/Vite application and Express/MongoDB API. The implementation also includes Firebase ID-token authentication, database-backed role authorization, Mongoose entity definitions, Stripe Checkout/webhook handling, deployment configuration, automated tests, and academic documentation.

---

## Live Deployment Status

| Service | URL | Status |
|---|---|---|
| Frontend | https://scholarships-store.netlify.app/ | Legacy page responded with HTTP `200`; current source/API integration is not verified |
| Backend | Not configured | No public API URL has been verified |
| Frontend (local) | `http://localhost:5173` | Starts with `npm run dev` in `client/` |
| Backend (local) | `http://localhost:5000` | Starts with `npm run dev` in `backend/` |

> [!IMPORTANT]
> The legacy Netlify URL proves only that a page was served. It does not prove current code deployment, Firebase login, MongoDB persistence, Stripe payment, or API integration.

---

## Features

### Discovery

- Public scholarship browsing
- Keyword search and category filtering
- Degree, country, city, and sorting options
- Top scholarships and scholarship recommendations
- Scholarship detail pages
- Public rating and review display

### Applications

- Student application submission
- Duplicate application prevention
- Fee snapshot at application time
- Pending, processing, completed, and rejected states
- Paid/unpaid payment state
- Owner-only edit and cancellation rules
- Paid application protection

### Reviews and Wishlist

- Scholarship wishlist
- Completed paid-application review eligibility
- One review per student per scholarship
- Rating range validation
- Automatic average-rating and review-count recalculation
- Student review management
- Moderator review moderation

### Role Workspaces

| Role | Workspace capabilities |
|---|---|
| Student | Wishlist, applications, reviews, checkout, profile |
| Provider | Create and manage owned scholarships |
| Moderator | Review applications, feedback, status, rejection, review moderation |
| Admin | Manage scholarships, users, roles, and analytics |

### Platform Controls

- Firebase Authentication
- Firebase Admin server-side token verification
- MongoDB role and ownership authorization
- Stripe Checkout and webhook verification
- Unique database indexes
- Loading, empty, error, and success UI states
- Responsive desktop and mobile layouts

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 7, React Router, TanStack Query |
| UI | Tailwind CSS 4, DaisyUI 5, Framer Motion |
| Forms | React Hook Form |
| HTTP | Axios |
| Authentication | Firebase Web SDK, Firebase Admin SDK |
| Charts | Recharts |
| Backend | Node.js 22+, Express 5 |
| Database | MongoDB, MongoDB native driver |
| Data schemas | Mongoose 9 |
| Payments | Stripe SDK |
| Testing | Node.js built-in test runner |
| Deployment | Render and Vercel |

---

## Architecture

```mermaid
flowchart LR
    Browser[React/Vite SPA]
    Firebase[Firebase Authentication]
    API[Express REST API]
    Mongo[(MongoDB)]
    Stripe[Stripe Checkout]
    StripeWebhook[Stripe Webhook]

    Browser -->|Sign in| Firebase
    Browser -->|ID token + HTTP| API
    API -->|Verify token| Firebase
    API -->|Read/write| Mongo
    Browser -->|Create Checkout| API
    API -->|Create Session| Stripe
    Stripe -->|Redirect| Browser
    StripeWebhook -->|Signed event| API
    API -->|Update payment/application| Mongo
```

### Request Lifecycle

1. The client authenticates through Firebase.
2. Firebase issues an ID token.
3. The axios authentication interceptor adds the bearer token.
4. `verifyJWT` verifies the token through Firebase Admin.
5. The backend loads the user's stored MongoDB role.
6. Middleware verifies the required role.
7. Ownership checks protect student and provider records.
8. MongoDB or Stripe operations are executed.

> The frontend route guards improve navigation and UX. They are not an authorization boundary.

---

## User Roles

### Public Visitor

- Browse scholarships
- Search and filter
- Open scholarship details
- Read public reviews
- View recommendations

### Student

- Save wishlist items
- Submit applications
- Track application state
- Edit/cancel pending unpaid applications
- Start payment checkout
- Submit and manage eligible reviews

### Provider

- Create scholarships
- List owned scholarships
- Delete owned scholarships with no dependent records
- Use Firebase UID and database email/UID ownership checks

### Moderator

- View all applications
- Provide feedback
- Process or complete applications
- Reject applications
- View and remove reviews

### Admin

- Create, update, and manage scholarships
- View all users
- Assign `student`, `provider`, `moderator`, or `admin`
- Delete eligible users
- View analytics
- Preserve the last administrator account

---

## Repository Structure

```text
ScholarStream/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── firebase/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── providers/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── assets/
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── backend/
│   ├── docs/
│   │   ├── postman/
│   │   └── scholarstream-er-diagram.md
│   ├── models/
│   ├── test/
│   ├── index.js
│   ├── authorization.js
│   ├── application.js
│   ├── admin-user.js
│   ├── payment.js
│   ├── stripe-webhook.js
│   ├── review.js
│   ├── scholarship.js
│   ├── wishlist.js
│   ├── .env.example
│   └── package.json
├── project-evidence/
├── submission-pdf/
├── scripts/
├── render.yaml
├── DEPLOYMENT-GUIDE.md
├── runtime-validation-report.md
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js `22+`
- npm `10+`
- MongoDB or MongoDB Atlas
- Firebase project
- Stripe test account for payment testing
- Git

### 1. Clone and enter the repository

```bash
git clone <repository-url>
cd <repository-directory>
```

### 2. Configure and start the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Backend health URL:

```text
http://localhost:5000/
```

### 3. Configure and start the frontend

Open a second terminal:

```powershell
cd client
npm install
Copy-Item .env.example .env.local
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

---

## Environment Configuration

> [!WARNING]
> Never commit MongoDB passwords, Firebase service-account JSON, Stripe keys, bearer tokens, or webhook secrets.

### Backend

Create `backend/.env`:

```env
PORT=5000
CLIENT_DOMAIN=http://localhost:5173
MONGODB_URI=mongodb+srv://username:password@cluster/database
FB_SERVICE_KEY=base64-encoded-firebase-service-account-json
STRIPE_SECRET_KEY=sk_test_your_test_key
STRIPE_WEBHOOK_SECRET=whsec_your_test_signing_secret
NODE_ENV=development
```

| Variable | Required | Description |
|---|:---:|---|
| `PORT` | No | Express listening port |
| `CLIENT_DOMAIN` | Yes | Exact browser origin for CORS |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `FB_SERVICE_KEY` | Yes | Base64-encoded Firebase Admin service-account JSON |
| `STRIPE_SECRET_KEY` | Payment only | Stripe test secret key |
| `STRIPE_WEBHOOK_SECRET` | Webhooks | Stripe signing secret |
| `NODE_ENV` | No | Runtime environment |

`FB_SERVICE_KEY` must contain Base64-encoded service-account JSON. It must not be written as raw JSON in the environment file.

### Frontend

Create `client/.env.local`:

```env
VITE_API_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_IMGBB_API_KEY=
```

Restart Vite after changing `VITE_*` variables.

---

## API Overview

| Area | Methods and endpoints |
|---|---|
| Health | `GET /` |
| Public scholarships | `GET /scholarships`, `GET /scholarships/:id`, `GET /top/scholarships`, `GET /api/scholarships/filters` |
| Recommendations | `GET /recommendations/:category`, `GET /recommendations/by-scholarship/:id` |
| Reviews | `GET /reviews/:scholarshipId`, `POST /reviews`, `PUT /reviews/:id`, `DELETE /reviews/:id` |
| Users | `POST /users`, `GET /user/role`, `GET /user-role/:email` |
| Admin users | `GET /admin/users`, `PATCH /users/:id/role`, `DELETE /users/:id` |
| Admin scholarships | `POST /scholarships`, `GET /admin/scholarships`, `PUT /scholarships/:id`, `DELETE /scholarships/:id` |
| Provider scholarships | `GET /provider/scholarships`, `POST /provider/scholarships`, `DELETE /provider/scholarships/:id` |
| Applications | `POST /save-application`, `POST /update-free-application`, `GET /my-applications/:email`, `GET /application-details/:id`, `PUT /applications/:id`, `DELETE /applications/:id` |
| Wishlist | `POST /wishlist`, `GET /wishlist/:email`, `DELETE /wishlist/:email/:scholarshipId` |
| Moderator | `GET /moderator/applications`, `PUT /moderator/applications/:id/feedback`, `PUT /moderator/applications/:id/status`, `PUT /moderator/applications/:id/reject`, `GET /moderator/review`, `DELETE /moderator/reviews/:id` |
| Payment | `POST /create-checkout-session`, `POST /payment-success`, `POST /stripe-webhook` |
| Analytics | `GET /analytics` |

The backend does not provide separate `/auth/register`, `/auth/login`, or `/auth/verify` REST routes. Authentication is handled by Firebase in the client and Firebase Admin in protected API routes.

---

## Authentication and Authorization

### Authentication Flow

1. A user registers or signs in with Firebase.
2. The client obtains an ID token.
3. Axios adds `Authorization: Bearer <token>`.
4. `verifyJWT` validates the token with Firebase Admin.
5. The verified email and UID are added to the request.

### Authorization Flow

1. The backend loads the user's record from MongoDB.
2. The stored role is compared with the route requirement.
3. The owner email or Firebase UID is checked for owned resources.
4. The operation continues only after validation succeeds.

| Result | HTTP status |
|---|---:|
| Missing/invalid bearer token | `401` |
| Valid token, wrong database role | `403` |
| Invalid user or resource ID | `400` |
| Resource not found | `404` |
| Integrity conflict | `409` |

---

## Database and Data Integrity

### Core Collections

- `users`
- `scholarships`
- `applications`
- `reviews`
- `wishlist`
- `payments`

### Core Relationships

- User → Applications
- Scholarship → Applications
- Application → Payment
- Provider User → Scholarships
- User → Reviews
- Scholarship → Reviews
- User → Wishlist
- Scholarship → Wishlist

### Integrity Controls

- Unique `(scholarshipId, userEmail)` applications
- Unique `(scholarshipId, userEmail)` reviews
- Unique `(userEmail, scholarshipId)` wishlist entries
- Unique Stripe Checkout Session IDs
- Application fee snapshots
- Paid application edit/delete restrictions
- Scholarship deletion reference checks
- Last-administrator protection
- Protected user deletion against dependent records

Mongoose schemas are available in [backend/models/index.js](backend/models/index.js). The live API routes preserve existing MongoDB native-driver behavior rather than performing a risky whole-route migration.

See [ER Diagram](backend/docs/scholarstream-er-diagram.md) and [ER SVG](project-evidence/scholarstream-er-diagram.svg).

---

## Payment Integration

### Flow

1. A Student submits an application.
2. The server stores the application fee.
3. Checkout is requested.
4. The server verifies owner, status, fee, and paid state.
5. Stripe creates or reuses a Checkout Session.
6. Stripe redirects the browser.
7. The success handler or signed webhook processes the paid session.
8. Application and payment records are updated.

### Webhook Security

The `/stripe-webhook` route:

- Requires raw JSON
- Requires `STRIPE_WEBHOOK_SECRET`
- Requires `Stripe-Signature`
- Calls `stripe.webhooks.constructEvent`
- Processes relevant paid Checkout Session events
- Uses Stripe Session ID as the payment ledger key
- Prevents duplicate payment ledger rows during replay

> [!CAUTION]
> Do not claim live payment success without a verified Stripe test-mode checkout and webhook/event. Never store card details in MongoDB or application source.

---

## Testing and Quality

### Backend

```powershell
cd backend
npm test
npm run build
npm audit
npm audit --omit=dev
```

The test suite includes authorization, application validation, Mongoose schemas, payment ledger/idempotency, Stripe webhook handling, review calculations, scholarship rules, user management, and wishlist behavior.

### Frontend

```powershell
cd client
npm run lint
npm run build
```

### Recorded Verification

| Check | Result |
|---|---|
| Backend tests | `78 passed`, `0 failed` |
| Backend syntax/build | Passed |
| Frontend lint | Passed |
| Frontend production build | Passed |
| Public scholarship API | HTTP `200` |
| Anonymous protected user write | HTTP `401` |
| MongoDB startup | Connected successfully |
| Firebase Admin 14 startup | Passed |
| Full npm audit | `0 vulnerabilities` |
| Production npm audit | `0 vulnerabilities` |

The following remain unverified through live credentials:

- Firebase signup/login persistence
- Authenticated application write
- Stripe test checkout
- Signed Stripe webhook delivery
- Complete public deployment

See [runtime-validation-report.md](runtime-validation-report.md).

---

## Deployment

### Recommended Hosting

| Component | Platform |
|---|---|
| React/Vite client | Vercel |
| Express API | Render |

Configuration files:

- [render.yaml](render.yaml)
- [client/vercel.json](client/vercel.json)
- [Deployment Guide](DEPLOYMENT-GUIDE.md)

### Render Checklist

1. Create a Blueprint from `render.yaml`.
2. Set `MONGODB_URI`.
3. Set Base64 `FB_SERVICE_KEY`.
4. Set Stripe test keys.
5. Set `STRIPE_WEBHOOK_SECRET`.
6. Set `CLIENT_DOMAIN` to the final Vercel origin.
7. Configure the `/stripe-webhook` endpoint in Stripe.

### Vercel Checklist

1. Set project root to `client`.
2. Set build command to `npm run build`.
3. Set output directory to `dist`.
4. Add all `VITE_*` variables.
5. Set `VITE_API_URL` to the public API origin.
6. Add the Vercel origin to authorized Firebase domains.

---

## Postman

- [API Collection](backend/docs/postman/ScholarStream-MVP.postman_collection.json)
- [Local Environment](backend/docs/postman/ScholarStream-local.postman_environment.json)

Import the collection and environment locally. Add Firebase and Stripe test credentials only in a private, local environment. Never commit bearer tokens or webhook secrets.

---

## Security

- Firebase ID tokens are verified server-side.
- Database roles are loaded from MongoDB.
- Frontend role state is not trusted for authorization.
- Provider and Student resources enforce ownership.
- Stripe signatures are verified before payment processing.
- Webhook replay is protected by unique Session IDs.
- MongoDB indexes prevent duplicate application, review, wishlist, and payment records.
- Card information is never stored.
- CORS is restricted by configured frontend origin.
- Sensitive values belong only in environment variables.

A clean npm audit indicates dependency status only. It is not a security certification or penetration-test result.

---

## Current Limitations

- Live Firebase signup/login persistence is not verified.
- Authenticated application write persistence is not verified.
- Stripe test checkout and webhook delivery are not verified.
- A complete public frontend/API deployment is not verified.
- The legacy Netlify URL is not proof of integrated deployment.
- The frontend build retains non-blocking CSS and bundle-size warnings.
- The existing API uses the MongoDB native driver while Mongoose schemas document core entities.
- The frontend wishlist menu is not consistently reconciled across all role menus.
- Personal academic title-page fields remain intentionally unfilled.

These limitations should be stated honestly in academic and Viva presentations.

---

## Documentation

- [Project Proposal](PROJECT-PROPOSAL.md)
- [Project Report](PROJECT-REPORT.md)
- [Academic Evaluation](ACADEMIC-EVALUATION-REPORT.md)
- [Runtime Validation](runtime-validation-report.md)
- [Deployment Guide](DEPLOYMENT-GUIDE.md)
- [Dependency Status](DEPENDENCY-SECURITY-STATUS.md)
- [Bengali Viva Script](VIVA-PRESENTATION-SCRIPT-BN.md)
- [English Viva Guide](VIVA-AND-PRESENTATION-GUIDE.md)
- [Submission Checklist](SUBMISSION-QUICK-CHECKLIST.md)
- [PDF Submission Files](submission-pdf/)

---

## Contributing

1. Create a focused branch.
2. Keep changes consistent with existing MERN architecture.
3. Add tests for new behavior.
4. Run backend tests and frontend lint/build.
5. Do not commit secrets or generated private environment files.
6. Update relevant documentation with implementation changes.

---

## License

This project is for academic use. No public software license is declared in the repository.
