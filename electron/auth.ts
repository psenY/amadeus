import crypto from 'node:crypto';
import type { AuthLoginResult, AuthStatus } from '../src/types/amadeus';

/**
 * Hardcoded, immutable Amadeus access credentials.
 * Steins;Gate 0 Viktor Chondria Security Protocol:
 * Credentials cannot be modified, reset, or registered at runtime.
 */
export const IMMUTABLE_CREDENTIALS = Object.freeze({
  username: 'Okabe' as const,
  password: '1.048596' as const,
});

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function constantTimeStringEqual(input: string, expected: string): boolean {
  const inputDigest = sha256Digest(input);
  const expectedDigest = sha256Digest(expected);
  const digestEqual = crypto.timingSafeEqual(inputDigest, expectedDigest);

  const inputBuf = Buffer.from(input, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (inputBuf.length !== expectedBuf.length) {
    return false;
  }
  return digestEqual && crypto.timingSafeEqual(inputBuf, expectedBuf);
}

/**
 * Constant-time exact credential verification.
 * Case-sensitive, no whitespace trimming, strictly matches Okabe / 1.048596.
 */
export function verifyCredentials(username: unknown, password: unknown): boolean {
  if (typeof username !== 'string' || typeof password !== 'string') {
    return false;
  }
  const userMatch = constantTimeStringEqual(username, IMMUTABLE_CREDENTIALS.username);
  const passMatch = constantTimeStringEqual(password, IMMUTABLE_CREDENTIALS.password);
  return userMatch && passMatch;
}

export class AuthSession {
  private authenticated = false;

  public login(username: string, password: string): AuthLoginResult {
    const valid = verifyCredentials(username, password);
    if (!valid) {
      this.authenticated = false;
      return {
        ok: false,
        authenticated: false,
        immutable: true,
        error: 'ACCESS DENIED — INVALID USER ID OR PASSWORD',
      };
    }

    this.authenticated = true;
    return {
      ok: true,
      authenticated: true,
      username: IMMUTABLE_CREDENTIALS.username,
      immutable: true,
    };
  }

  public logout(): AuthStatus {
    this.authenticated = false;
    return this.status();
  }

  public status(): AuthStatus {
    return {
      authenticated: this.authenticated,
      username: IMMUTABLE_CREDENTIALS.username,
      immutable: true,
    };
  }

  public isAuthenticated(): boolean {
    return this.authenticated;
  }

  public requireAuth(): void {
    if (!this.authenticated) {
      throw new Error('AMADEUS_AUTH_REQUIRED: Session not authenticated.');
    }
  }
}

export const authSession = new AuthSession();
