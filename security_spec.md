# Security Specification — Bulanku Firestore Rules

## 1. Data Invariants
1. **Strict Private Ownership (PII & Health Data)**: Every document under `/users/{userId}` and `/users/{userId}/data/{stateId}` belongs exclusively to `request.auth.uid == userId`. No blanket reads and no cross-user access.
2. **Identity Integrity**: On create and update, `UserProfile.uid == request.auth.uid` and `UserCycleState.ownerId == request.auth.uid`, and both are immutable after creation.
3. **Key Strictness (Anti-Shadow-Field)**: `create` checks `hasAll` + `hasOnly`; `update` wraps every branch with `isValid[Entity]` and `affectedKeys().hasOnly(...)`.
4. **Bounded Payloads**: Strings enforce `size()` bounds matching `firebase-blueprint.json`, `periods` is bounded to `<= 60` entries, and `logs` map is bounded to `<= 400` keys.
5. **Temporal Integrity**: `createdAt == request.time` on create (immutable on update); `updatedAt == request.time` on every create/update.
6. **Master Gate on Subcollections**: Writes and reads under `/users/{userId}/data/{stateId}` require `exists(/databases/$(database)/documents/users/$(userId))` on create or strict owner match matching the parent path ID.
7. **Verified Account Gate**: All writes require `isSignedIn() && request.auth.token.email_verified == true`.
8. **Path Variable Hardening**: Single-doc operations validate `isValidId(userId)` and `isValidId(stateId)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-user profile read**: User B attempts `GET /users/userA`. Expected: `PERMISSION_DENIED`.
2. **Unauthenticated read/write**: Unauthenticated client attempts `GET /users/userA` or `SET /users/userA`. Expected: `PERMISSION_DENIED`.
3. **Identity spoofing on create**: User A creates `/users/userA` with `{ uid: "userB", ... }`. Expected: `PERMISSION_DENIED`.
4. **Shadow field injection**: User A creates `/users/userA` with `{ ..., role: "admin" }`. Expected: `PERMISSION_DENIED`.
5. **Owner UID mutation on update**: User A updates `/users/userA` changing `uid` to `"userB"`. Expected: `PERMISSION_DENIED`.
6. **CreatedAt tampering**: User A updates `/users/userA` changing `createdAt`. Expected: `PERMISSION_DENIED`.
7. **Client-spoofed updatedAt**: User A creates/updates `/users/userA` with `updatedAt: "2020-01-01"`. Expected: `PERMISSION_DENIED`.
8. **Oversized bio**: User A writes `bio` of 500 characters (`maxLength: 160`). Expected: `PERMISSION_DENIED`.
9. **Invalid cycleGoal enum**: User A writes `cycleGoal: "hacked"`. Expected: `PERMISSION_DENIED`.
10. **Cross-user cycle state write**: User B writes `/users/userA/data/state`. Expected: `PERMISSION_DENIED`.
11. **Unbounded periods array**: User A writes 200 items to `periods` (`size() <= 60`). Expected: `PERMISSION_DENIED`.
12. **Unverified email write**: User A with `email_verified: false` attempts to write `/users/userA`. Expected: `PERMISSION_DENIED`.
