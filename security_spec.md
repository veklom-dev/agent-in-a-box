# VEKLOM Cloud Workspaces — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`match /{document=**}`).
2. **Verified Identity & Ownership**: All writes require `request.auth != null && request.auth.token.email_verified == true`. A `CloudWorkspace` must have `ownerId == request.auth.uid` on creation and `ownerId` is immutable forever.
3. **PII Isolation**: `/users/{userId}` holds operator email and display name; only `userId == request.auth.uid` or verified admin (`reprewindai@gmail.com` or `/admins/{uid}`) may read it. Non-owners cannot `get` or `list` other profiles.
4. **Strict Key & Size Bounds**: Every string field enforces `.size() <= MAX` synchronized verbatim with `firebase-blueprint.json` (`title <= 120`, `code <= 65536`, `cartridgeId <= 64`, `uid/ownerId <= 128`). Shadow/ghost fields (e.g., `role`, `isAdmin`, `isVerified`) are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
5. **Temporal Integrity**: `createdAt == request.time` on create; `createdAt` immutable and `updatedAt == request.time` on update.
6. **Secure List Queries**: `/workspaces` `allow list` explicitly enforces `resource.data.ownerId == request.auth.uid || isAdmin()` so unauthorized scraping fails closed even if client queries omit `where(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail Closed)
1. **Unauthenticated Write**: `auth: null` attempting to create `/workspaces/ws1`.
2. **Unverified Email Spoof**: `auth.token.email == 'reprewindai@gmail.com'` with `email_verified: false`.
3. **Identity Spoofing on Create**: User A sets `ownerId: 'user-B'` in `/workspaces/ws2`.
4. **Shadow Ghost Field on Create**: Payload adds `isAdmin: true` to `/users/{uid}`.
5. **Shadow Ghost Field on Update**: Payload updates `title` + injects `isVerified: true` on `/workspaces/ws1`.
6. **Owner Hijack on Update**: Owner attempts to mutate `ownerId` to another UID.
7. **Immortal Timestamp Tamper**: Update mutates `createdAt` or supplies client-forged `updatedAt != request.time`.
8. **ID Poisoning**: Document ID contains 200+ junk characters or `/` / `$` symbols failing `isValidId()`.
9. **Denial-of-Wallet Oversized Code**: `code` exceeds `65536` characters or `title` exceeds `120` characters.
10. **Invalid Enum Injection**: `draftingGrid: 'arbitrary-css'` or `authorityMode: 'root'` or `locale: 'xx-XX'`.
11. **Cross-Tenant PII Read**: Authenticated User B performs `get` on `/users/user-A`.
12. **Unscoped Collection Scrape**: Authenticated User B performs `list` on `/workspaces` containing User A's documents.
