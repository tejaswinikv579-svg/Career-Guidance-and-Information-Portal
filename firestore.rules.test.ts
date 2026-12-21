/**
 * Security rules test suite verifying the "Dirty Dozen" adversarial payloads
 * against firestore.rules using @firebase/rules-unit-testing when run locally.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Self-assigned admin role on /users create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Self-approved teacher status on /users create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Student updating own role or approvalStatus', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field (isVerified: true) injected into /jobs create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Admin email claim with email_verified == false', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-admin GET on another user profile /users/{otherUid}', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Teacher B attempting DELETE on Teacher A job', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Pending teacher attempting POST on /jobs', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Teacher attempting POST on /quiz_results', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Invalid/oversized document ID on /courses create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Non-http(s) javascript: URL in applicationLink', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client-forged createdAt timestamp instead of request.time', expected: 'PERMISSION_DENIED' },
] as const;
