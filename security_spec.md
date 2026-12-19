# MAISONÉ Firestore Security Specification

## 1. Data Invariants
1. **Catalog Integrity**: Only verified administrators (`isAdmin()`) may create, update, or delete documents in `/products/{productId}`, `/categories/{categoryId}`, and `/coupons/{couponId}`.
2. **Identity & Anti-Privilege Escalation**: Users creating `/users/{userId}` must have `uid == request.auth.uid`, `role == 'customer'`, and may never mutate `role` or `uid` on update.
3. **PII Isolation**: Customer profiles (`/users/{userId}`) and orders (`/orders/{orderId}`) contain emails, phones, and addresses. Read and list operations are strictly gated to `resource.data.uid == request.auth.uid` (or `resource.data.userId == request.auth.uid`) or `isAdmin()`.
4. **Order Integrity**: Users may only create orders where `userId == request.auth.uid`, `total >= 0`, `items.size() >= 1 && items.size() <= 30`, and `orderStatus == 'confirmed'`. Only admins can change `orderStatus` or `paymentStatus`.
5. **Terminal State Locking**: Cancelled or delivered orders cannot be mutated by non-admins.
6. **Wishlist & Review Ownership**: Wishlist items at `/wishlists/{userId}/items/{productId}` require `request.auth.uid == userId` and `userId` immutability. Reviews require `userId == request.auth.uid` on creation and rating between 1 and 5.

## 2. The Dirty Dozen Adversarial Payloads
1. **Self-Admin Escalation on Register**: `POST /users/u1` with `{ uid: 'u1', role: 'admin', ... }` -> DENIED (`role == 'customer'` required).
2. **Role Mutation on Update**: `PATCH /users/u1` changing `role` from `'customer'` to `'admin'` -> DENIED (`affectedKeys().hasOnly(['displayName', 'phone', 'savedAddresses', 'updatedAt'])`).
3. **Cross-User Profile Read**: User `u2` reads `/users/u1` -> DENIED (`isOwner(userId) || isAdmin()`).
4. **Shadow Field Injection on Order**: `POST /orders/o1` with extra field `internalBypass: true` -> DENIED (`keys().hasOnly(...)`).
5. **Order Owner Spoofing**: User `u2` creates `/orders/o2` with `userId: 'u1'` -> DENIED (`incoming().userId == request.auth.uid`).
6. **Negative Total Fraud**: `POST /orders/o3` with `total: -500` -> DENIED (`data.total >= 0`).
7. **Non-Admin Order Status Tampering**: Customer updates `/orders/o1` `orderStatus` to `'delivered'` or `paymentStatus` to `'paid'` -> DENIED (`isAdmin()` required).
8. **Blanket Order Scraping**: Customer executes `list /orders` without `where('userId', '==', uid)` -> DENIED (`resource.data.userId == request.auth.uid || isAdmin()`).
9. **ID Poisoning (1.5KB Document ID)**: `PUT /products/<1500 chars>` -> DENIED (`isValidId(productId)` enforces `size <= 128 && ^[a-zA-Z0-9_\-]+$`).
10. **Non-Admin Product Price Tampering**: Customer updates `/products/p1` `price: 1` -> DENIED (`isAdmin()` required).
11. **Unverified Email Spoofing**: Request with `email == 'mabrat09827@gmail.com'` and `email_verified == false` -> DENIED (`email_verified == true` enforced).
12. **Fake Timestamp Injection**: `POST /orders/o4` with `createdAt` forged to past year -> DENIED (`createdAt == request.time`).
