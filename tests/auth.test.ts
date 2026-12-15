import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as authModule from '../electron/auth';
import { AuthSession, IMMUTABLE_CREDENTIALS, verifyCredentials } from '../electron/auth';

describe('Amadeus Immutable Authentication (electron/auth.ts)', () => {
  it('accepts exact Okabe / 1.048596 credentials', () => {
    expect(verifyCredentials('Okabe', '1.048596')).toBe(true);

    const session = new AuthSession();
    expect(session.isAuthenticated()).toBe(false);
    expect(session.status()).toEqual({
      authenticated: false,
      username: 'Okabe',
      immutable: true,
    });

    const result = session.login('Okabe', '1.048596');
    expect(result).toEqual({
      ok: true,
      authenticated: true,
      username: 'Okabe',
      immutable: true,
    });
    expect(session.isAuthenticated()).toBe(true);
    expect(() => session.requireAuth()).not.toThrow();
  });

  it('rejects wrong passwords, wrong case, whitespace, empty, and non-string inputs', () => {
    const invalidPairs: Array<[unknown, unknown]> = [
      ['Okabe', '1.048597'],
      ['Okabe', '1.04859'],
      ['Okabe', '0.000000'],
      ['Okabe', '1048596'],
      ['okabe', '1.048596'],
      ['OKABE', '1.048596'],
      ['oKabe', '1.048596'],
      [' Okabe', '1.048596'],
      ['Okabe ', '1.048596'],
      ['Okabe', ' 1.048596'],
      ['Okabe', '1.048596 '],
      ['Okabe\n', '1.048596'],
      ['Okabe', '1.048596\n'],
      ['', ''],
      ['Okabe', ''],
      ['', '1.048596'],
      ['Kurisu', '1.048596'],
      [null, '1.048596'],
      ['Okabe', undefined],
      [12345, 1.048596],
    ];

    for (const [user, pass] of invalidPairs) {
      expect(verifyCredentials(user, pass)).toBe(false);
    }

    const session = new AuthSession();
    const denied = session.login('okabe', '1.048596');
    expect(denied.ok).toBe(false);
    expect(denied.authenticated).toBe(false);
    expect(denied.immutable).toBe(true);
    expect(denied.error).toContain('ACCESS DENIED');
    expect(() => session.requireAuth()).toThrow(/AMADEUS_AUTH_REQUIRED/);
  });

  it('clears session on logout and on subsequent invalid login attempt', () => {
    const session = new AuthSession();
    expect(session.login('Okabe', '1.048596').ok).toBe(true);
    expect(session.isAuthenticated()).toBe(true);

    const afterBadLogin = session.login('Okabe', 'wrong');
    expect(afterBadLogin.ok).toBe(false);
    expect(session.isAuthenticated()).toBe(false);

    expect(session.login('Okabe', '1.048596').ok).toBe(true);
    const loggedOut = session.logout();
    expect(loggedOut).toEqual({
      authenticated: false,
      username: 'Okabe',
      immutable: true,
    });
    expect(() => session.requireAuth()).toThrow(/AMADEUS_AUTH_REQUIRED/);
  });

  it('freezes IMMUTABLE_CREDENTIALS so runtime mutation fails', () => {
    expect(Object.isFrozen(IMMUTABLE_CREDENTIALS)).toBe(true);
    expect(IMMUTABLE_CREDENTIALS.username).toBe('Okabe');
    expect(IMMUTABLE_CREDENTIALS.password).toBe('1.048596');

    expect(() => {
      (IMMUTABLE_CREDENTIALS as { username: string }).username = 'Daru';
    }).toThrow(TypeError);
    expect(() => {
      (IMMUTABLE_CREDENTIALS as { password: string }).password = '0.000000';
    }).toThrow(TypeError);

    expect(IMMUTABLE_CREDENTIALS.username).toBe('Okabe');
    expect(IMMUTABLE_CREDENTIALS.password).toBe('1.048596');
  });

  it('exposes ZERO credential-modification APIs and protects all sensitive IPC handlers', () => {
    const forbiddenPattern = /(register|signup|change|reset|update|set|modify|create).*(pass|user|cred|account)/i;

    const moduleExports = Object.keys(authModule);
    for (const key of moduleExports) {
      expect(key).not.toMatch(forbiddenPattern);
    }

    const sessionMethods = Object.getOwnPropertyNames(AuthSession.prototype);
    expect(sessionMethods.sort()).toEqual([
      'constructor',
      'isAuthenticated',
      'login',
      'logout',
      'requireAuth',
      'status',
    ]);

    const preloadSrc = fs.readFileSync(path.resolve(__dirname, '../electron/preload.ts'), 'utf8');
    const authIpcChannels = Array.from(preloadSrc.matchAll(/['"](auth:[^'"]+)['"]/g)).map((m) => m[1]);
    expect(Array.from(new Set(authIpcChannels)).sort()).toEqual([
      'auth:login',
      'auth:logout',
      'auth:status',
    ]);

    const mainSrc = fs.readFileSync(path.resolve(__dirname, '../electron/main.ts'), 'utf8');
    const mainAuthChannels = Array.from(mainSrc.matchAll(/ipcMain\.handle\(\s*['"](auth:[^'"]+)['"]/g)).map(
      (m) => m[1],
    );
    expect(Array.from(new Set(mainAuthChannels)).sort()).toEqual([
      'auth:login',
      'auth:logout',
      'auth:status',
    ]);

    // Verify every protected IPC namespace handler calls authSession.requireAuth()
    const protectedPrefixes = ['llm:', 'tts:', 'asr:', 'store:', 'alarm:', 'assets:'];
    const handleRegex = /ipcMain\.handle\(\s*['"]([^'"]+)['"][\s\S]*?\{([\s\S]*?)\n  \}\);/g;
    let matchedProtected = 0;
    for (const match of mainSrc.matchAll(handleRegex)) {
      const channel = match[1];
      const body = match[2];
      if (protectedPrefixes.some((prefix) => channel.startsWith(prefix))) {
        matchedProtected += 1;
        expect(body, `IPC handler ${channel} must enforce authSession.requireAuth()`).toContain(
          'authSession.requireAuth()',
        );
      }
    }
    expect(matchedProtected).toBeGreaterThanOrEqual(20);
  });
});
