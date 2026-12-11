import { initials } from './initials';

describe('initials', () => {
  it('uses the first and last words and preserves accents', () => {
    expect(initials('  Álvaro José Núñez  ')).toBe('ÁN');
  });

  it('takes up to two letters from a single name', () => {
    expect(initials('Luz')).toBe('LU');
    expect(initials('A')).toBe('A');
  });

  it('returns an empty string for blank input', () => {
    expect(initials('   ')).toBe('');
  });
});
