# ScholarStream Data Model

The diagram documents the existing MongoDB collections and the additional payment ledger introduced for verified Stripe payment events.

![ScholarStream entity relationship diagram](../../project-evidence/scholarstream-er-diagram.svg)

```mermaid
erDiagram
    USER ||--o{ APPLICATION : submits
    SCHOLARSHIP ||--o{ APPLICATION : receives
    APPLICATION ||--o| PAYMENT : paid_by
    USER ||--o{ SCHOLARSHIP : provider_owns
    SCHOLARSHIP ||--o{ REVIEW : receives
    USER ||--o{ REVIEW : writes
    USER ||--o{ WISHLIST : saves
    SCHOLARSHIP ||--o{ WISHLIST : listed_in

    USER {
        ObjectId _id PK
        string email UK
        string name
        string role
        string image
    }
    SCHOLARSHIP {
        ObjectId _id PK
        string scholarshipName
        string universityName
        string postedUserEmail FK
        string providerUid FK
        number applicationFees
    }
    APPLICATION {
        ObjectId _id PK
        ObjectId scholarshipId FK
        string userEmail FK
        string applicationStatus
        string paymentStatus
        number applicationFees
        string stripeSessionId
    }
    PAYMENT {
        ObjectId _id PK
        ObjectId applicationId FK
        ObjectId scholarshipId FK
        string userEmail FK
        string stripeSessionId UK
        string stripePaymentIntentId
        number amount
        string currency
        string status
    }
    REVIEW {
        ObjectId _id PK
        ObjectId scholarshipId FK
        string userEmail FK
        number ratingPoint
    }
    WISHLIST {
        ObjectId _id PK
        ObjectId scholarshipId FK
        string userEmail FK
    }
```

## Relationship and integrity notes

- MongoDB documents use ObjectId references for scholarship/application links and Firebase email/UID for user identity.
- Existing unique constraints prevent multiple applications, reviews, or wishlist rows for the same user/scholarship pair.
- Payments are uniquely keyed by Stripe Checkout Session ID; webhook replay uses an upsert to keep one ledger record.
- Existing records are preserved in the native MongoDB collections. Mongoose schemas in `models/index.js` describe and validate the same collections; the current Express API continues to use the MongoDB native driver to avoid an unverified wholesale data-layer migration.
- Review and wishlist collections are present in the implementation even though the four requested core entities were User, Scholarship, Application, and Payment.
