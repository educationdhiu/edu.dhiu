# Security Specification — Department of Educational Leadership & Management (DHIU)

## 1. Data Invariants

1. **Default-Deny Perimeter**: Any path outside the declared collections (`siteSettings`, `homeContent`, `posts`, `updates`, `gallery`, `faculty`, `messages`, `admins`, `auditLogs`) is unconditionally denied for all reads and writes.
2. **Firestore-Backed Admin RBAC**: Admin access is granted exclusively when `/admins/{request.auth.uid}` exists and has `active == true`. Superadmin privileges require `role == 'superadmin'` on that document. Custom Auth claims and hardcoded email bypasses are not used.
3. **Draft & Hidden Record Isolation**: Public visitors can only read `posts` with `status == 'published'`, `updates` with `status == 'published'`, and `faculty` profiles with `visible == true`. Draft posts, draft updates, and hidden faculty profiles are readable only by active admins.
4. **Public Interaction Constraints**: Public visitors may create `messages` only with valid bounded fields and `status == 'unread'`, and may increment `viewCount` by `+1` on published `posts` and `updates` without modifying any other field.
5. **Superadmin-Only Governance**: Only active superadmins may write `siteSettings`, manage `/admins/{uid}` documents, or read `/auditLogs`. Superadmins cannot demote, disable, or delete their own admin document.
6. **Admin Registry PII Isolation**: `/admins/{uid}` documents are never readable by the public or arbitrary signed-in users. A signed-in user may only `get` their own document (`request.auth.uid == uid`), and only active superadmins may list or read other admin documents.
7. **Singleton & Temporal Integrity**: `siteSettings` and `homeContent` only permit document ID `default`. `createdAt` must equal `request.time` on creation and remain strictly immutable on update. `updatedAt` must equal `request.time` on content edits.
8. **Volumetric & Schema Strictness**: Every string enforces `minLength`/`maxLength`, slugs enforce lowercase kebab-case regex, arrays enforce strict upper bounds, and ghost/shadow fields are rejected via `hasAll` + `hasOnly`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target Collection | Attack Vector | Expected Result |
|---|-------------------|---------------|-----------------|
| 1 | `/posts/post-1` | **Unauthenticated Create**: Anonymous visitor attempts to publish a journal post. | `PERMISSION_DENIED` |
| 2 | `/posts/post-1` | **Inactive Admin Write**: Signed-in user whose `/admins/{uid}` has `active: false` attempts write. | `PERMISSION_DENIED` |
| 3 | `/posts/post-1` | **Shadow Field Injection**: Active admin includes undeclared ghost field `isFeaturedOverride: true`. | `PERMISSION_DENIED` |
| 4 | `/posts/post-1` | **Value Poisoning**: Active admin sets `title` to a 500-char string (limit 200) or non-string type. | `PERMISSION_DENIED` |
| 5 | `/posts/draft-1` | **Draft Leak (Get/List)**: Public visitor queries `/posts` without `status == 'published'` or gets a `draft` doc. | `PERMISSION_DENIED` |
| 6 | `/posts/post-1` | **Immortal Field Tampering**: Active admin modifies `createdAt` on an existing post update. | `PERMISSION_DENIED` |
| 7 | `/posts/post-1` | **Client Timestamp Forgery**: Active admin sends a backdated `updatedAt` instead of `request.time`. | `PERMISSION_DENIED` |
| 8 | `/posts/..%2Fevil` | **Path ID Poisoning**: Document ID contains invalid characters or exceeds 128 characters. | `PERMISSION_DENIED` |
| 9 | `/faculty/fac-1` | **Array Exhaustion**: Active admin writes 25 items into `researchInterests` (limit 12). | `PERMISSION_DENIED` |
| 10 | `/admins/attacker` | **Self-Assigned Privilege Escalation**: Signed-in non-admin attempts to create `/admins/{ownUid}` with `role: 'superadmin'`. | `PERMISSION_DENIED` |
| 11 | `/admins/other-uid` | **PII Blanket Read**: Non-superadmin user attempts to read another administrator's record. | `PERMISSION_DENIED` |
| 12 | `/siteSettings/rogue` | **Singleton Bypass**: Active editor or superadmin attempts to create a document ID other than `default` in `siteSettings`. | `PERMISSION_DENIED` |
