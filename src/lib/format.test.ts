import { describe, expect, it } from 'vitest';
import { countryNames } from './constants';
import { hostname, plural, readableOn, usd } from './format';

describe('format helpers', () => {
  it('extracts a clean hostname', () => {
    expect(hostname('https://www.smile.example/about?x=1')).toBe('smile.example');
    expect(hostname('not a url')).toBe('not a url');
  });

  it('pluralizes', () => {
    expect(plural(1, 'lead')).toBe('1 lead');
    expect(plural(2, 'lead')).toBe('2 leads');
    expect(plural(3, 'business', 'businesses')).toBe('3 businesses');
  });

  it('formats money with enough precision for per-request costs', () => {
    expect(usd(0.035)).toBe('$0.035');
    expect(usd(12)).toBe('$12.00');
  });

  it('picks a readable text colour for the brand colour (contrast)', () => {
    expect(readableOn('#ffffff')).toBe('#18181b');
    expect(readableOn('#000000')).toBe('#ffffff');
    expect(readableOn('#4f46e5')).toBe('#ffffff');
    expect(readableOn('#fde047')).toBe('#18181b');
    expect(readableOn('nope')).toBe('#ffffff');
  });
});

describe('countryNames', () => {
  it('lists real countries alphabetically with no duplicates', () => {
    const names = countryNames();
    expect(names).toContain('Pakistan');
    expect(names).toContain('United Kingdom');
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort((a, b) => a.localeCompare(b))).toEqual(names);
    expect(names.length).toBeGreaterThan(150);
  });
});
