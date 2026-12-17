# CompetitorIQ Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: All unmatched paths deny read and write.
2. **Strict Owner Isolation & PII Protection**: Every collection resides under `/users/{userId}/...` and strictly enforces `request.auth.uid == userId` and `request.auth.token.email_verified == true` for writes.
3. **Path & ID Hardening**: All document IDs (`userId`, `competitorId`, `eventId`, `predictionId`, `messageId`) must pass `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, 1-128 chars).
4. **Relational Integrity**: Every `IntelligenceEvent` must reference an existing `CompetitorProfile` under `/users/{userId}/competitors/$(incoming().competitorId)` via `exists()` (or `existsAfter()` during atomic batch seeding).
5. **Temporal & Immutable Guarantees**: `createdAt` must equal `request.time` on creation and remain immutable on updates; `userId` is immutable.
6. **Zero-Trust Validation Blueprints**: Every `create` validates exact `keys().hasAll(...) && keys().hasOnly(...)`; every `update` validates `isValid[Entity](incoming())` and restricts `affectedKeys().hasOnly(...)`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1/competitors/c1`.
2. Cross-tenant list query by User B on `/users/userA/events`.
3. Shadow field injection (`{ ..., adminOverride: true }`) on `/users/u1/competitors/c1`.
4. Unverified email write (`email_verified: false`) on `/users/u1/events/e1`.
5. Identity spoofing (`userId: "otherUser"`) inside `/users/u1/predictions/p1`.
6. Orphaned event creation referencing a non-existent `competitorId`.
7. Oversized text payload (`detail` > 600 chars or `text` > 2000 chars).
8. Invalid enum (`category: "hacked"`, `kind: "arbitrary"`).
9. Negative/out-of-range confidence (`confidence: 250`).
10. ID poisoning with path traversal characters (`../bad`).
11. Backdated `createdAt` timestamp not equal to `request.time`.
12. Mutating immutable `userId` or `createdAt` on competitor update.
