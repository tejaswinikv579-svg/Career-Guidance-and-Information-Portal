/**
 * Password hashing utility using Web Crypto SHA-256 with a per-user random salt.
 * Plain-text passwords are never stored in localStorage.
 */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** Generate a cryptographically random 16-byte hex salt for each user account. */
export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    throw new Error('Secure random generator is unavailable in this browser.');
  }
  return bytesToHex(bytes);
}

/** Hash `salt:password` using Web Crypto SHA-256 and return a lowercase hex digest. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API is unavailable. Please use a modern browser.');
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${password}`);
  const digestBuffer = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digestBuffer));
}

/** Verify a candidate password against a stored salt + SHA-256 hex digest. */
export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  const candidateHash = await hashPassword(password, salt);
  if (candidateHash.length !== expectedHash.length) {
    return false;
  }
  // Compare every character so verification time does not short-circuit on mismatch.
  let diff = 0;
  for (let i = 0; i < candidateHash.length; i += 1) {
    diff |= candidateHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}
