import { describe, it, expect } from 'vitest';
import { THEMES } from './themeStore';

describe('themeStore Theme Definitions', () => {
  it('contains the burgundy theme and replaces lime', () => {
    const burgundy = THEMES.find((t) => t.id === 'burgundy');
    expect(burgundy).toBeDefined();
    expect(burgundy.label).toBe('Burgundy');

    const lime = THEMES.find((t) => t.id === 'lime');
    expect(lime).toBeUndefined();
  });

  it('provides all mandatory CSS variables for the burgundy theme', () => {
    const burgundy = THEMES.find((t) => t.id === 'burgundy');
    expect(burgundy.vars.brand950).toBe('#280c17');
    expect(burgundy.vars.brand900).toBe('#3d1222');
    expect(burgundy.vars.brand800).toBe('#5c1a33');
    expect(burgundy.vars.brand500).toBe('#8c1d40');
    expect(burgundy.vars.brand300).toBe('#df8ba3');
    expect(burgundy.vars.brand50).toBe('#fdf4f6');
    expect(burgundy.vars.glow).toBe('#fda4ba');
    expect(burgundy.gradient).toContain('#3d1222');
  });

  it('contains exactly 10 distinct design system themes', () => {
    expect(THEMES).toHaveLength(10);
    const ids = THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(10);
  });
});

