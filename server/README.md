# ScholarStream - Backend API

Express.js backend server for the ScholarStream scholarship platform. Provides RESTful APIs for scholarship management, user authentication, applications, reviews, and payments.

**API Base URL:** `http://localhost:3000` (development)

## 📋 Quick Links

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [Deployment](#deployment)

## 🚀 Features

### Core Functionality

- **User Management**: Registration, login, profile updates
- **Scholarship CRUD**: Create, read, update, delete scholarships
- **Applications**: Submit and track scholarship applications
- **Review System**: Community reviews and ratings
- **Wishlist Management**: Save scholarships
- **Admin Dashboard**: Analytics and user management
- **Payment Processing**: Stripe integration
- **Role-Based Access**: Student, Provider, Moderator, and Admin roles; role checks are enforced by the API
- **JWT Authentication**: Secure token-based auth

### Advanced Features

- **Email Verification**: Firebase email authentication
- **Guarded MongoDB updates**: Prevent duplicate paid-status transitions
- **Error Handling**: Comprehensive error responses
- **CORS Configuration**: Secure cross-origin requests
- **Pagination**: Efficient data retrieval

## 🛠️ Tech Stack

- **Runtime**: Node.js 22+
- **Framework**: Express.js 5.1.0
- **Database**: MongoDB (Atlas or local)
- **Authentication**: Firebase Admin SDK
- **Persistence**: MongoDB native driver for existing API routes; Mongoose models define the four core entity schemas
- **Payments**: Stripe API
- **Middleware**: CORS, dotenv
- **Port**: 3000 (configurable)

## 🚀 Getting Started

### Prerequisites

- Node.js 22+ and npm
- MongoDB account (Atlas recommended)
- Firebase project setup
- Stripe account
- Git

### Installation

1. **Clone repository:**

   ```bash
   cd backend
   npm install
   ```

2. **Create `.env` file:**

   ```env
   PORT=3000
   CLIENT_DOMAIN=http://localhost:5173
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/scholarships
   FB_SERVICE_KEY=<base64-encoded Firebase service-account JSON>
   STRIPE_SECRET_KEY=sk_test_yourconfigurationkey...
   STRIPE_WEBHOOK_SECRET=whsec_your_webhook_signing_secret
   NODE_ENV=development
   ```

3. **Start server:**
   ```bash
   npm run dev   # Development with Node.js built-in watch mode (Node 22+)
   npm start     # Production
   ```

Server runs on `http://localhost:3000`

## 📝 Environment Variables

| Variable            | Required | Example                                        |
| ------------------- | -------- | ---------------------------------------------- |
| `PORT`              | No       | 3000                                           |
| `CLIENT_DOMAIN`     | Yes      | http://localhost:5173                          |
| `MONGODB_URI`       | Yes      | mongodb+srv://user:pass@cluster.mongodb.net/db |
| `FB_SERVICE_KEY`    | Yes       | Base64-encoded Firebase service-account JSON  |
| `STRIPE_SECRET_KEY` | Yes      | sk*test*...                                    |
| `STRIPE_WEBHOOK_SECRET` | Required for Stripe webhook updates | `whsec_...` |
| `NODE_ENV`          | No       | development \| production                      |

## 🔗 API Endpoints

### Authentication

Authentication is handled by Firebase in the client. The backend does not expose `/auth/register`, `/auth/login`, or `/auth/verify` routes; protected endpoints verify Firebase ID tokens with Firebase Admin.

| Endpoint       | Method | Auth          | Description                                      |
| -------------- | ------ | ------------- | ------------------------------------------------ |
| `/users`       | POST   | Firebase user | Create or update the authenticated user's record |
| `/user/role`   | GET    | Firebase user | Get the authenticated user's role                |

### Scholarships

| Endpoint            | Method | Auth  | Description            |
| ------------------- | ------ | ----- | ---------------------- |
| `/scholarships`     | GET    | No    | Get all scholarships   |
| `/scholarships/:id` | GET    | No    | Get single scholarship |
| `/top/scholarships` | GET    | No    | Get top 6 scholarships |
| `/admin/scholarships` | GET  | Admin | Get scholarships for management |
| `/scholarships`     | POST   | Admin | Create scholarship     |
| `/scholarships/:id` | PUT    | Admin | Update scholarship     |
| `/scholarships/:id` | DELETE | Admin | Delete scholarship     |
| `/recommendations/:category` | GET | No | Get scholarships in a category; optionally exclude an ID |
| `/recommendations/by-scholarship/:id` | GET | No | Get recommendations based on a scholarship |

### Applications

| Endpoint                  | Method | Auth      | Description             |
| ------------------------- | ------ | --------- | ----------------------- |
| `/moderator/applications` | GET    | Moderator | Review submitted applications |
| `/my-applications/:email` | GET    | Student   | Get user's applications |
| `/save-application`       | POST   | Student   | Create an unpaid application using the verified user's identity |
| `/update-free-application` | POST  | Student   | Complete an application only when its scholarship fee is zero |
| `/applications/:id`       | PUT    | Student   | Update own pending application |
| `/applications/:id`       | DELETE | Student   | Cancel own pending unpaid application |

Application edits accept only text values for `contactNumber` (up to 50 characters), `address` (up to 500 characters), and `additionalInfo` (up to 2000 characters). The server ignores client-supplied status and timestamp fields; empty strings can be used to clear an optional field.

Students may edit or cancel only applications that remain pending and unpaid; paid applications retain their submitted details.

Moderators can move an application to `processing` or `completed` only after payment is recorded. Unpaid applications remain payable by the student and cannot be advanced to those statuses.

Paid application status changes and rejection are conditional on the current status being `pending` or `processing`; unpaid applications cannot be processed, completed, or rejected, and completed or rejected applications cannot be reopened or changed. Moderators may still complete a paid pending application directly, matching the existing dashboard controls.

The backend creates unique MongoDB indexes on `(scholarshipId, userEmail)` in `applications` and `reviews`, and `(userEmail, scholarshipId)` in `wishlist`, to prevent duplicate submissions during concurrent requests. If legacy duplicate records exist in these collections, index creation will fail rather than deleting or changing data; resolve those records deliberately before starting the updated backend.

An application's `applicationFees` value is its fee snapshot. Stripe Checkout and free-application completion use this saved value, so later scholarship fee edits do not change an existing application's payable amount.

### Reviews

| Endpoint                  | Method | Auth        | Description                 |
| ------------------------- | ------ | ----------- | --------------------------- |
| `/reviews/:scholarshipId` | GET    | No          | Get reviews for scholarship |
| `/reviews`                | POST   | Student     | Submit review               |
| `/reviews/:id`            | PUT    | Student     | Update own review           |
| `/reviews/:id`            | DELETE | Student     | Delete own review           |

Review submissions require a completed, paid application, an integer rating from 1 to 5, and a non-empty comment of at most 2000 characters. Creating a review, editing its rating, or deleting a review recomputes the scholarship's `avgRating`, `totalReviews`, and `lastReviewDate` from persisted reviews. Removing the last review resets the average and count to zero and the date to `null`. Moderators can also remove reviews through `/moderator/reviews/:id`. Public scholarship review responses allowlist only the display name, image, rating, review date, and comment; internal fields such as reviewer email and application ID are not returned.

Reviewer display name and image on new reviews come from the authenticated user's stored profile (with verified-token name/email fallback), not from review submission fields.

Scholarship create/update requests cannot set `_id` or the review aggregate fields; those values are managed by MongoDB and persisted review records.

Scholarship monetary fields accept non-negative values with at most two decimal places, matching Stripe's USD cent precision.

Admin scholarship deletion is blocked with HTTP 409 while any application, review, or wishlist entry references the scholarship, preserving historical and payment-related records.

### Wishlist

| Endpoint                   | Method | Auth    | Description          |
| -------------------------- | ------ | ------- | -------------------- |
| `/wishlist/:email`         | GET    | Student | Get own wishlist  |
| `/wishlist`                | POST   | Student | Add a scholarship to own wishlist; user identity comes from the verified token |
| `/wishlist/:email/:scholarshipId` | DELETE | Student | Remove from own wishlist |

### Users

| Endpoint             | Method | Auth    | Description      |
| -------------------- | ------ | ------- | ---------------- |
| `/users`              | POST   | Firebase user | Create or update the authenticated user's account |
| `/user/role`          | GET    | Firebase user | Get the authenticated user's role |
| `/user-role/:email`   | GET    | Firebase user | Get own role only |
| `/admin/users`        | GET    | Admin         | Get users for administration |
| `/users/:id/role`     | PATCH  | Admin         | Assign student, provider, moderator, or admin role |
| `/users/:id`          | DELETE | Admin         | Delete a user |

User-management endpoints validate MongoDB IDs and return `404` when the target user does not exist. Administrators cannot delete their own account or remove their own admin role through these endpoints.

Administrators may assign any supported role, including `provider`. Provider scholarship routes require a verified Firebase token and the stored provider role:

| Endpoint | Method | Auth | Description |
| --- | --- | --- | --- |
| `/provider/scholarships` | GET | Provider | List scholarships owned by the authenticated Firebase UID |
| `/provider/scholarships` | POST | Provider | Create a scholarship for the authenticated provider |
| `/provider/scholarships/:id` | DELETE | Provider | Delete an owned scholarship only when no dependent records exist |

The last administrator account cannot be demoted or deleted.

Admin user deletion is blocked with HTTP 409 when applications, reviews, wishlist entries, or scholarships posted by the account still reference its email. This preserves linked application and payment history.

If the database role lookup fails, role-protected endpoints return a generic `500` response and do not proceed with the request.

### Contact

The current application does not provide a contact page or contact-submission/contact-management endpoints.

### Payments

| Endpoint                   | Method | Auth    | Description           |
| -------------------------- | ------ | ------- | --------------------- |
| `/create-checkout-session` | POST   | Student | Create a Stripe session using the server-side scholarship fee |
| `/payment-success`         | POST    | Student | Verify and record an owned, paid Stripe session |
| `/stripe-webhook`          | POST   | Stripe signature | Verify Stripe events and record paid checkout sessions |

Scholarship creation requires `applicationFees`; `applicationFees`, `serviceCharge`, and `tuitionFees`, when supplied, must be non-negative finite numbers. Numeric strings are normalized to numbers before persistence.

Public scholarship list, detail, and recommendation responses omit the administrator's `postedUserEmail` field. The admin scholarship-management endpoint retains it.

Public scholarship search accepts positive integer page values, limits page size to at most 100, validates sort fields and direction, and treats search text as a literal substring (maximum 100 characters).

The backend derives the applicant email and checkout amount from verified server-side data; client-supplied identity and fee values are not authoritative. Checkout creation uses an application-scoped Stripe idempotency key so repeated requests for the same application reuse the same Stripe session. Paid application records retain the Stripe session/payment-intent references, amount, currency, and paid timestamp. The webhook requires `STRIPE_WEBHOOK_SECRET` and a Stripe endpoint configured to send `checkout.session.completed` and `checkout.session.async_payment_succeeded` events. For local test-mode payments, run `stripe listen --forward-to localhost:3000/stripe-webhook` and set the printed signing secret as `STRIPE_WEBHOOK_SECRET`. Verified paid events also upsert an idempotent record in the separate `payments` collection, keyed by Stripe Checkout Session ID.

Run the backend unit tests with `npm test`. The 78-test suite exercises payment ownership/status/amount/idempotency, provider assignment, Mongoose schema validation, webhook handler cases, review-stat synchronization, and scholarship fee validation without requiring credentials or a live database.

## 📊 Database Schema

### Collections

The Mongoose schema definitions for the four core collections are in [`models/index.js`](models/index.js). Existing Express routes continue using the MongoDB native driver; the models document and locally validate the persisted shapes rather than replacing every route's data-access code.

**users**

```javascript
{
  _id: ObjectId,
  email: String, // unique
  name: String,
  role: String, // student, provider, moderator, admin
  image: String,
  createdAt: Date,
  last_loggedIn: Date
}
```

**scholarships**

```javascript
{
  _id: ObjectId,
  scholarshipName: String,
  universityName: String,
  universityImage: String,
  universityCountry: String,
  universityCity: String,
  universityWorldRank: Number,
  subjectCategory: String,
  scholarshipCategory: String,
  degree: String,
  tuitionFees: Number,
  applicationFees: Number,
  serviceCharge: Number,
  applicationDeadline: String,
  scholarshipPostDate: String,
  postedUserEmail: String,
  providerUid: String,
  applicationData: Date,
  avgRating: Number,
  totalReviews: Number,
  lastReviewDate: Date
}
```

**applications**

```javascript
{
  _id: ObjectId,
  scholarshipId: ObjectId,
  userId: String,
  userEmail: String,
  userName: String,
  universityName: String,
  universityAddress: String,
  subjectCategory: String,
  scholarshipCategory: String,
  degree: String,
  applicationFees: Number,
  serviceCharge: Number,
  applicationStatus: String, // pending, processing, completed, rejected
  paymentStatus: String, // unpaid, paid
  stripeSessionId: String, // recorded for verified Stripe payments
  stripePaymentIntentId: String,
  paidAmount: Number,
  paidCurrency: String,
  paidAt: Date,
  applicationDate: Date,
  feedback: String,
  contactNumber: String,
  address: String,
  additionalInfo: String,
  updatedAt: Date
}
```

**payments**

```javascript
{
  _id: ObjectId,
  applicationId: ObjectId,
  scholarshipId: ObjectId,
  userEmail: String,
  userId: String,
  stripeSessionId: String, // unique, idempotency key
  stripePaymentIntentId: String,
  amount: Number,
  currency: String,
  status: String, // paid, refunded
  paidAt: Date
}
```

**reviews**

```javascript
{
  _id: ObjectId,
  scholarshipId: ObjectId,
  applicationId: ObjectId,
  userName: String,
  userEmail: String,
  userImage: String,
  ratingPoint: Number,
  reviewComment: String,
  status: String,
  reviewDate: Date,
  helpfulCount: Number,
  reportCount: Number,
  createdAt: Date,
  updatedAt: Date
}
```

Review documents also store university/scholarship display details for existing UI use. This review-field inventory reflects current native-driver writes; Review and Wishlist are existing collections, but are not part of the four core Mongoose model definitions.

**wishlist**

```javascript
{
  _id: ObjectId,
  userEmail: String,
  scholarshipId: ObjectId,
  createdAt: Date,
  updatedAt: Date,
  scholarshipDetails: Object
}
```

**users**

```javascript
{
  _id: ObjectId,
  name: String,
  email: String,
  image: String,
  role: String, // student, moderator, admin
  createdAt: String,
  last_loggedIn: String
}
```

## 🔐 Authentication & Authorization

### Firebase ID Token Flow

1. User registers/logs in via Firebase
2. Frontend gets a Firebase ID token
3. Frontend sends token in Authorization header
4. Backend verifies token via Firebase Admin SDK
5. Routes use role middleware to authorize

### Role-Based Access

- **Student**: Apply, review, manage wishlist
- **Moderator**: Review applications, provide feedback, and remove reviews
- **Admin**: Full access, manage users & scholarships

## 📦 Dependencies

```json
{
  "express": "^5.1.0",
  "mongodb": "^6.5.0",
  "firebase-admin": "^12.0.0",
  "stripe": "^14.13.0",
  "cors": "^2.8.5",
  "dotenv": "^16.4.5"
}
```

## 🌍 Deployment

### To Vercel

1. **Connect GitHub** to Vercel
2. **Select backend folder**
3. **Set environment variables** in Vercel dashboard
4. **Deploy** - automatic on push to main

### To Render/Railway

1. Create account on platform
2. Connect GitHub repository
3. Set environment variables
4. Deploy from `backend` directory

### To AWS/Azure

1. Create Node.js app instance
2. Connect MongoDB
3. Set environment variables
4. Deploy via Git or CLI

## 🐛 Error Handling

All errors return consistent format:

```javascript
{
  success: false,
  message: "Error description",
  error: {} // Optional details
}
```

**Common Status Codes:**

- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Server Error

## 📝 Logging & Debugging

### Production Cleanup

- All debug console.logs removed
- Error logging via error handlers
- Request logging middleware available

### Development

```env
NODE_ENV=development  # Shows detailed errors
```

## 🚀 Performance Optimization

- MongoDB indexing on frequently queried fields
- Pagination for large datasets
- Query optimization with projections
- Connection pooling via MongoDB driver

## 🐛 Troubleshooting

### MongoDB Connection Failed

- Verify MONGODB_URI in `.env`
- Check IP whitelist in MongoDB Atlas
- Ensure credentials are correct

### Firebase Auth Error

- Verify FB_SERVICE_KEY JSON format
- Check Firebase project ID matches
- Verify email is registered in Firebase

### Stripe Payment Failed

- Verify STRIPE*SECRET_KEY format (sk_test* or sk*live*)
- Check Stripe account has payment permission
- Verify test cards: 4242 4242 4242 4242

### CORS Issues

- Update CLIENT_DOMAIN in `.env`
- For Netlify frontend, use production URL
- Verify origin header matches CLIENT_DOMAIN

## 📞 Support

- API Documentation: Available in frontend README
- Issues: Check error responses with status codes
- Debugging: Enable development mode in `.env`

## 📄 License

Educational project for assignment purposes.
