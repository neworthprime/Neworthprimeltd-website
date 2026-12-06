# Security Specification & Invariants

## 1. Data Invariants
- **Public Content vs Admin Writes**: `siteSettings/corporate` and `divisions/{divisionId}` are public corporate showcase content and may be read by visitors, while all `create`, `update`, and `delete` operations strictly require an authenticated, email-verified administrator (`boldambrose@gmail.com` or an existing record in `admins/{uid}`).
- **Inquiry PII Isolation**: `inquiries/{inquiryId}` accepts new submissions with `status == 'new'` and server timestamp `createdAt == request.time`, while `get`, `list`, `update`, and `delete` are strictly restricted to verified administrators.
- **No Unbounded Arrays or Shadow Fields**: Every write enforces `keys().hasAll(...)` and `keys().hasOnly(...)`, strict string length bounds, and array `.size()` limits.
- **ID Poisoning Guard**: All document IDs (`settingId`, `divisionId`, `inquiryId`, `userId`) must match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. Adversarial Payload Coverage
1. Unauthenticated write to `siteSettings/corporate` -> Rejected (`isAdmin()` fails).
2. Unverified email spoofing admin email -> Rejected (`email_verified == true` required).
3. Shadow field injection (`isAdmin: true`) on `inquiries` creation -> Rejected (`hasOnly`).
4. Inquiry created with pre-set `status: 'reviewed'` -> Rejected (`status == 'new'` required).
5. Oversized string (>2000 chars) in inquiry message -> Rejected (`size() <= 2000`).
6. Non-admin reading `inquiries/{id}` -> Rejected (`isAdmin()` required).
7. Non-admin listing `inquiries` -> Rejected (`isAdmin()` required).
8. Client-forged `createdAt` timestamp on inquiry -> Rejected (`createdAt == request.time`).
9. Non-admin self-creating `admins/{uid}` -> Rejected (`isAdmin()` required).
10. Invalid document ID containing `/` or `>128` chars -> Rejected (`isValidId()`).
11. Unbounded `capabilities` array (>12 entries) on division -> Rejected (`size() <= 12`).
12. `updatedBy` mismatched from `request.auth.uid` -> Rejected (`updatedBy == request.auth.uid`).
