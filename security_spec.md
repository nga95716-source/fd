# Forge Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Ownership**: Every user profile (`/users/{userId}`) and every subcollection document (`workouts`, `liftSets`, `weightLogs`, `progressPhotos`, `meals`, `xpEvents`) may only be read, listed, created, updated, or deleted by the verified owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`).
2. **Master Gate**: No subcollection record can exist without its parent `/users/{userId}` document existing (verified via `existsAfter` on batch/single create and `exists` on get/update/delete).
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Schema & Bounds**: Unknown/ghost fields are rejected via `keys().hasOnly(...)` on create and `diff(existing()).affectedKeys().hasOnly(...)` on update. All strings enforce `.size()` limits, numbers enforce realistic physiological bounds, and arrays (`exercises`) are capped at `<= 15`.
5. **Terminal State Locking**: Once a `Workout` reaches `completed == true`, it cannot transition back or be mutated. `XpEvent` records are append-only/delete-blocked for audit integrity (except owner reset/cleanup if explicitly permitted—here `XpEvent` updates are strictly denied).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Profile Read**: User B attempts `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: User A with `email_verified: false` attempts `set(/users/userA)` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: User A creates `/users/userA` with `{ ...validProfile, isAdmin: true }` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Create**: User A creates `/users/userA/weightLogs/w1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: User A creates `/users/userA/meals/m1` with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: User A attempts to write `/users/userA/workouts/bad$id_with_spaces_or_200chars` -> `PERMISSION_DENIED`.
7. **Denial of Wallet String Flood**: User A writes a 50KB `note` field into `weightLogs` -> `PERMISSION_DENIED`.
8. **Unbounded Exercise Array**: User A writes a `Workout` with 25 exercises (`> 15`) -> `PERMISSION_DENIED`.
9. **Invalid Goal Enum**: User A updates `goalMode` to `"ExtremeBulk"` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: User A updates `createdAt` or `uid` on `/users/userA` -> `PERMISSION_DENIED`.
11. **Terminal Workout Mutation**: User A attempts to mutate a `Workout` after `completed == true` -> `PERMISSION_DENIED`.
12. **Blanket List Query**: User B queries `collection(db, 'users/userA/meals')` -> `PERMISSION_DENIED`.
