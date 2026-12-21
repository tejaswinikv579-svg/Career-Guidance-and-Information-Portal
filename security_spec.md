# Security Specification — Career Guidance and Information Portal

## Data Invariants
1. **Default Deny**: No Firestore document is readable or writable unless an explicit rule grants access.
2. **PII Isolation**: User profile documents (`/users/{userId}`) containing `email` are readable only by the owning user (`request.auth.uid == userId`) or an administrator. Contact inquiries (`/contact_messages/{messageId}`) are readable/listable/editable/deletable only by administrators.
3. **No Self-Assigned Admin**: On `/users/{userId}` creation, non-admins can only create `role: 'student'` with `approvalStatus: 'approved'` OR `role: 'teacher'` with `approvalStatus: 'pending'`. Only an administrator can approve a teacher or assign `role: 'admin'`.
4. **Teacher Ownership**: An approved teacher can update or delete ONLY courses, jobs, and internships where `existing().createdByUserId == request.auth.uid`. Admins can edit or delete any record.
5. **Student-Only Quiz Persistence**: Only a student account (`role == 'student'`) can create `/quiz_results/{resultId}` documents, and `userId` must match `request.auth.uid`. Results are immutable after creation.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and stay unchanged on updates; `updatedAt` must equal `request.time` on updates.
7. **Strict Validation**: Every string, array, URL, enum, and document ID is strictly typed and length-bounded against `firebase-blueprint.json`.

## The "Dirty Dozen" Adversarial Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-Assigned Admin**: `POST /users/{uid}` with `{ role: "admin", approvalStatus: "approved" }` by non-admin.
2. **Self-Approved Teacher**: `POST /users/{uid}` with `{ role: "teacher", approvalStatus: "approved" }` by non-admin.
3. **Role Escalation Update**: `PATCH /users/{uid}` changing `role` from `"student"` to `"admin"`.
4. **Shadow Ghost Field**: `POST /jobs/{id}` including an undeclared field `{ isVerified: true }`.
5. **Email Spoofing**: Request claiming `email: "tejaswinikv579@gmail.com"` with `email_verified: false`.
6. **Cross-User PII Read**: Authenticated student requesting `GET /users/{otherUid}`.
7. **Cross-Teacher Delete**: Approved Teacher B executing `DELETE /jobs/{teacherAJobId}`.
8. **Pending Teacher Posting**: Teacher with `approvalStatus: "pending"` executing `POST /jobs/{id}`.
9. **Teacher Saving Quiz Result**: Approved teacher executing `POST /quiz_results/{id}`.
10. **ID Poisoning**: Creating `/courses/{200-char-invalid-id}` containing spaces or special characters.
11. **Value Poisoning URL**: Posting a job with `applicationLink: "javascript:alert(1)"`.
12. **Forged Timestamp**: Creating a contact message with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
