# Security Specification & Invariants

## 1. Data Invariants
- **Public Content vs Admin Writes**: `siteSettings/corporate` and `divisions/{divisionId}` are public corporate showcase content and may be read by visitors, while all `create`, `update`, and `delete` operations strictly require an authenticated, email-verified administrator (`boldambrose@gmail.com` or an existing record in `admins/{uid}`).
- **Farm Activities Gallery**: `farmActivities/{postId}` is publicly readable showcase photography; creation, updates, and deletion strictly require an authenticated, email-verified administrator (`isAdmin()`), with strict payload bounds (`photoUrl <= 350000` chars).
- **Inquiry PII Isolation**: `inquiries/{inquiryId}` accepts new submissions with `status == 'new'` and server timestamp `createdAt == request.time`, while `get`, `list`, `update`, and `delete` are strictly restricted to verified administrators.
- **Staff Mail & Zero-Trust PII Separation**: `staffAccounts/{accountId}` holds personal Google SSO email bindings (`linkedGoogleEmail`) and is strictly readable only by `isAdmin()` or the exact matched verified Google user (`linkedGoogleEmail == request.auth.token.email`). Public-safe corporate directory listings live separately in `staffDirectory/{accountId}` (readable only to verified signed-in users).
- **Verified Mailbox Ownership & Mail Isolation**: `staffClaims/{userId}` can only be claimed by `request.auth.uid == userId` when `request.auth.token.email` matches an active `staffAccounts/{accountId}` record. `staffMessages/{messageId}` strictly limits `get`, `list`, and sender identity to `isAdmin()` or the verified sender/recipient matching `staffClaims/{uid}.mailboxEmail`, and restricts message updates exclusively to `['readByRecipient', 'starred']`.
- **No Unbounded Arrays or Shadow Fields**: Every write enforces `keys().hasAll(...)` and `keys().hasOnly(...)`, strict string length bounds, and array `.size()` limits.
- **ID Poisoning Guard**: All document IDs (`settingId`, `divisionId`, `inquiryId`, `userId`, `postId`, `accountId`, `messageId`) must match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. Adversarial Payload Coverage
1. Unauthenticated write to `siteSettings/corporate` -> Rejected (`isAdmin()` fails).
2. Unverified email spoofing admin email -> Rejected (`email_verified == true` required).
3. Shadow field injection (`isAdmin: true`) on `inquiries` creation -> Rejected (`hasOnly`).
4. Inquiry created with pre-set `status: 'reviewed'` -> Rejected (`status == 'new'` required).
5. Oversized string (>2000 chars) in inquiry message -> Rejected (`size() <= 2000`).
6. Non-admin reading `inquiries/{id}` -> Rejected (`isAdmin()` required).
7. Non-admin listing `inquiries` -> Rejected (`isAdmin()` required).
8. Client-forged `createdAt` timestamp on inquiry or staffMessage -> Rejected (`createdAt == request.time`).
9. Non-admin self-creating `admins/{uid}` -> Rejected (`isAdmin()` required).
10. Invalid document ID containing `/` or `>128` chars -> Rejected (`isValidId()`).
11. Unbounded `capabilities` array (>12 entries) on division -> Rejected (`size() <= 12`).
12. `updatedBy` mismatched from `request.auth.uid` -> Rejected (`updatedBy == request.auth.uid`).
13. Non-admin reading another employee's `linkedGoogleEmail` in `staffAccounts` -> Rejected (`linkedGoogleEmail == request.auth.token.email` or `isAdmin()` required).
14. User claiming a `@neworthprimeltd.com` mailbox in `staffClaims/{uid}` without matching `staffAccounts` binding -> Rejected.
15. Staff member attempting to send a `staffMessage` spoofing another official's `fromEmail` -> Rejected (`fromEmail == claim.mailboxEmail` required).
16. Staff member reading or listing `staffMessages` where they are neither sender nor recipient -> Rejected.
17. Recipient attempting to tamper with `body` or `subject` of a received `staffMessage` -> Rejected (`affectedKeys().hasOnly(['readByRecipient', 'starred'])`).
