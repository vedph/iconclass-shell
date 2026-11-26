import {
  fillIconclassPlaceholder,
  getIconclassBuildOptions,
  getIconclassNameError,
  getIconclassPlaceholderHint,
  normalizeIconclassName,
} from './iconclass-notation';
import { IcoParsedNotation } from './iconclass.models';

function parsed(p: Partial<IcoParsedNotation>): IcoParsedNotation {
  return {
    notation: '1',
    isValid: true,
    hasChildren: true,
    segments: [{ type: 'Notation', notation: '1', code: '1' }],
    ...p,
  };
}

describe('iconclass-notation', () => {
  it('normalizeIconclassName should trim and collapse spaces', () => {
    expect(normalizeIconclassName('  MY \t  SAINT ')).toBe('MY SAINT');
    expect(normalizeIconclassName(null)).toBe('');
  });

  it('getIconclassNameError should validate names', () => {
    expect(getIconclassNameError('FRANCIS')).toBeNull();
    expect(getIconclassNameError('wd:Q42')).toBeNull();
    expect(getIconclassNameError('   ')).not.toBeNull();
    expect(getIconclassNameError('A (B)')).not.toBeNull();
    expect(getIconclassNameError('A)')).not.toBeNull();
    expect(getIconclassNameError('+12')).not.toBeNull();
  });

  it('fillIconclassPlaceholder should replace the last placeholder', () => {
    expect(fillIconclassPlaceholder('11H(...)', ' MY  SAINT ')).toBe('11H(MY SAINT)');
    expect(fillIconclassPlaceholder('25F(+12(...))', 'X')).toBe('25F(+12(X))');
    expect(fillIconclassPlaceholder('11H', 'X')).toBeNull();
    expect(fillIconclassPlaceholder('11H(...)', '(X)')).toBeNull();
  });

  it('getIconclassBuildOptions should follow the notation state', () => {
    expect(getIconclassBuildOptions(null)).toEqual({ notation: false, key: false, name: false });
    expect(getIconclassBuildOptions(parsed({ keyCode: '11k' }))).toEqual({
      notation: true,
      key: true,
      name: false,
    });
    // no notations after a key
    expect(getIconclassBuildOptions(parsed({ key: '12', keyCode: '25Fk' })).notation).toBe(false);
    // placeholder
    expect(
      getIconclassBuildOptions(
        parsed({
          notation: '11H(...)',
          segments: [{ type: 'Placeholder', notation: '11H(...)', code: '11H(...)' }],
        }),
      ).name,
    ).toBe(true);
    // placeholder followed by other segments
    expect(
      getIconclassBuildOptions(
        parsed({
          notation: '11H(...)59',
          segments: [
            { type: 'Placeholder', notation: '11H(...)', code: '11H(...)' },
            { type: 'Notation', notation: '11H(...)59', code: '11H(...)59' },
          ],
        }),
      ).name,
    ).toBe(true);
    expect(fillIconclassPlaceholder('11H(...)59', 'MY SAINT')).toBe('11H(MY SAINT)59');
    expect(getIconclassBuildOptions(parsed({ isValid: false })).notation).toBe(false);
  });

  it('getIconclassPlaceholderHint should extract the hint', () => {
    expect(getIconclassPlaceholderHint('saints (with NAME)')).toBe('with NAME');
    expect(getIconclassPlaceholderHint('saints')).toBeNull();
  });
});
