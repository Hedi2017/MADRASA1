# Security Specification & Threat Model

## Data Invariants
1. A user document `/users/{userId}` can only be read, created, or updated by the verified user matching `userId`. Role is locked to `'school_admin'` and cannot be escalated.
2. A school tenant `/schools/{schoolId}` can only be read, created, or updated by its verified `ownerId` (`request.auth.uid == schoolId`).
3. Every subcollection record (`students`, `teachers`, `receipts`, `notifications`, `exams`, `grades`, `expenses`) under `/schools/{schoolId}/...` must reference a valid existing parent school owned by `request.auth.uid`, and must match `ownerId == request.auth.uid` and `schoolId == schoolId`.
4. All `list` queries on subcollections enforce `resource.data.ownerId == request.auth.uid && resource.data.schoolId == schoolId` without `get()`/`exists()` calls.
5. `createdAt` and `updatedAt` timestamps must equal `request.time` on create, and `createdAt` is immutable on update while `updatedAt == request.time`.
6. Once a receipt reaches terminal status `'CONFIRMED'`, its `status` and `amount` cannot be altered.

## Dirty Dozen Adversarial Payloads
1. **Unverified Email Write**: Creating `/schools/uid1` with `request.auth.token.email_verified == false` -> DENIED.
2. **Self-Assigned Admin Role**: Creating `/users/uid1` with `role: 'superadmin'` -> DENIED.
3. **Cross-Tenant Read**: User `uid2` reading `/schools/uid1/students/std1` -> DENIED.
4. **Shadow Field Injection**: Creating `/schools/uid1` with extra ghost key `isPremium: true` -> DENIED (`keys().hasOnly(...)`).
5. **ID Poisoning**: Writing to `/schools/uid1/students/<200-char-junk-id>` -> DENIED (`isValidId`).
6. **Payload Exhaustion (1MB String)**: Setting `schoolName` to 5,000 characters -> DENIED (`.size() <= 120`).
7. **Owner Spoofing on Create**: User `uid2` creating `/schools/uid1/students/s1` with `ownerId: 'uid1'` -> DENIED (`data.ownerId == request.auth.uid`).
8. **Immutable Field Tampering**: Updating `/schools/uid1/students/s1` to change `createdAt` or `schoolId` -> DENIED.
9. **Client Timestamp Spoofing**: Creating `/schools/uid1/receipts/r1` with client-forged `createdAt` != `request.time` -> DENIED.
10. **Terminal Receipt Mutation**: Updating a `'CONFIRMED'` receipt in `/schools/uid1/receipts/r1` to change `status` to `'PENDING'` -> DENIED.
11. **Unbounded Array Injection**: Writing `classGroups` with 50 elements or non-string element `[123]` -> DENIED.
12. **Blanket List Query Scraping**: User `uid2` calling `list` on `/schools/uid1/students` without `where('ownerId', '==', 'uid2')` -> DENIED.
