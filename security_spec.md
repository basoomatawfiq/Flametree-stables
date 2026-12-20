# Flame Tree Stables — Firestore Security Specification

## 1. Data Invariants
- Booking enquiries (`bookings`) and contact enquiries (`inquiries`) contain PII (`email`, `phone`, `fullName`) and MUST be write-only for unauthenticated/public visitors. Only verified admins may `get`, `list`, `update`, or `delete`.
- Newly created bookings MUST enter at `status == "new"` with `createdAt == request.time`.
- Admin privileges require `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped owner email (`basoomatawfiq1427@gmail.com`) or existence of `/admins/$(request.auth.uid)`.
- Public collections (`horses`, `activities`, `lessons`, `events`, `gallery`, `testimonials`, `articles`) enforce `resource.data.visible == true` (or `published == true`) directly inside `allow list` and `allow get` rules for non-admins.
- `auditLogs` are append-only by verified admins; updates and deletes are denied.
- Document IDs are validated with `isValidId(id)` (`<= 128`, `^[a-zA-Z0-9_\-]+$`) on single-document operations.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Booking create with `status: "confirmed"` (state bypass) → DENIED.
2. Booking create with extra ghost field `isAdmin: true` → DENIED.
3. Booking create with client-forged `createdAt` timestamp → DENIED.
4. Booking create with invalid email format (`not-an-email`) → DENIED.
5. Booking create with 50KB `notes` string (resource exhaustion) → DENIED.
6. Unauthenticated `list` on `/bookings` (PII scrape) → DENIED.
7. Non-admin authenticated `get` on `/bookings/{id}` (PII leak) → DENIED.
8. Spoofed admin email with `email_verified: false` → DENIED.
9. Self-escalation write to `/admins/{myUid}` with `role: "owner"` → DENIED.
10. Horse update by non-admin user → DENIED.
11. Public `list` on `/horses` without `where("visible", "==", true)` → DENIED for non-admins.
12. Delete or overwrite of `/auditLogs/{logId}` → DENIED even for admins.
