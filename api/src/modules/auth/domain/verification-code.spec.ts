import { checkCode, generateCode, hashCode, MAX_ATTEMPTS, resendWaitSeconds } from './verification-code';

const NOW = new Date('2026-12-01T12:00:00Z');
const stored = (overrides: Partial<{ codeHash: string; expiresAt: Date; attempts: number }> = {}) => ({
  codeHash: hashCode('user-1', '048213'),
  expiresAt: new Date(NOW.getTime() + 60_000),
  attempts: 0,
  ...overrides,
});

describe('generateCode', () => {
  it('always returns 6 digits, keeping leading zeros', () => {
    expect(generateCode(() => 42)).toBe('000042');
    expect(generateCode(() => 999_999)).toBe('999999');
    expect(generateCode()).toMatch(/^\d{6}$/);
  });
});

describe('hashCode', () => {
  it('never stores the code in clear and differs between users', () => {
    expect(hashCode('user-1', '048213')).not.toContain('048213');
    expect(hashCode('user-1', '048213')).not.toBe(hashCode('user-2', '048213'));
  });
});

describe('checkCode', () => {
  it('accepts the right code before expiry', () => {
    expect(checkCode(stored(), 'user-1', '048213', NOW)).toBe('ok');
  });

  it('rejects a wrong code', () => {
    expect(checkCode(stored(), 'user-1', '111111', NOW)).toBe('wrong');
  });

  it('rejects the right code once expired', () => {
    expect(checkCode(stored({ expiresAt: new Date(NOW.getTime() - 1) }), 'user-1', '048213', NOW)).toBe('expired');
  });

  it('locks the code after the maximum number of wrong attempts, even with the right code', () => {
    expect(checkCode(stored({ attempts: MAX_ATTEMPTS }), 'user-1', '048213', NOW)).toBe('locked');
  });
});

describe('resendWaitSeconds', () => {
  it('asks to wait during the cooldown and allows a resend after it', () => {
    expect(resendWaitSeconds(new Date(NOW.getTime() - 15_000), NOW)).toBe(45);
    expect(resendWaitSeconds(new Date(NOW.getTime() - 60_000), NOW)).toBe(0);
  });
});
