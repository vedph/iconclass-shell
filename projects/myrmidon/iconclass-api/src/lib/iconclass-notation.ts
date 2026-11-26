import { IcoParsedNotation, IcoSegment } from './iconclass.models';

/**
 * The bracket placeholder, to be replaced by a name.
 */
export const ICO_PLACEHOLDER = '(...)';

/**
 * The maximum length of a name typed by users.
 */
export const ICO_MAX_NAME_LENGTH = 100;

/**
 * Normalize the specified name: trim it at both ends and collapse internal
 * whitespaces into a single space.
 * @param name The name.
 * @returns The normalized name (empty if none).
 */
export function normalizeIconclassName(name: string | null | undefined): string {
  return (name ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Get the error in the specified name, if any. The name is normalized
 * before validation.
 * @param name The name.
 * @returns The error message, or null if the name is valid.
 */
export function getIconclassNameError(
  name: string | null | undefined,
): string | null {
  const n = normalizeIconclassName(name);
  if (!n) {
    return 'The name is required';
  }
  if (n.length > ICO_MAX_NAME_LENGTH) {
    return `The name cannot be longer than ${ICO_MAX_NAME_LENGTH} characters`;
  }
  if (/[()]/.test(n)) {
    return 'The name cannot contain brackets';
  }
  // a bracket starting with + is a key in the Iconclass grammar
  if (n.startsWith('+')) {
    return 'The name cannot start with +';
  }
  return null;
}

/**
 * Fill the last placeholder of the specified notation with the specified
 * name, e.g. `11H(...)` + `MY SAINT` = `11H(MY SAINT)`.
 * @param notation The notation ending with a placeholder.
 * @param name The name; it will be normalized.
 * @returns The new notation, or null if the notation has no placeholder
 * or the name is not valid.
 */
export function fillIconclassPlaceholder(
  notation: string,
  name: string,
): string | null {
  const i = notation.lastIndexOf(ICO_PLACEHOLDER);
  if (i === -1 || getIconclassNameError(name)) {
    return null;
  }
  return (
    notation.substring(0, i) +
    '(' +
    normalizeIconclassName(name) +
    ')' +
    notation.substring(i + ICO_PLACEHOLDER.length)
  );
}

/**
 * The segments which can be added to a notation being built.
 */
export interface IconclassBuildOptions {
  /** True if notations (keywords) can be added. */
  notation: boolean;
  /** True if keys can be added. */
  key: boolean;
  /** True if the placeholder can be filled with a name. */
  name: boolean;
}

/**
 * Get the segments which can be added to the specified parsed notation.
 * @param parsed The parsed notation.
 * @returns Options.
 */
export function getIconclassBuildOptions(
  parsed: IcoParsedNotation | null | undefined,
): IconclassBuildOptions {
  if (!parsed?.isValid) {
    return { notation: false, key: false, name: false };
  }
  return {
    // no notations can follow a key
    notation: parsed.hasChildren && !parsed.key,
    key: !!parsed.keyCode,
    // a placeholder is still to be filled (it may be followed by other
    // segments, e.g. 11H(...)59)
    name:
      parsed.notation.includes(ICO_PLACEHOLDER) &&
      parsed.segments.some((s: IcoSegment) => s.type === 'Placeholder'),
  };
}

/**
 * Get the hint for the name to fill a placeholder, from the placeholder's
 * text, e.g. `NAME` from `saints (with NAME)`.
 * @param text The placeholder text.
 * @returns The hint, or null.
 */
export function getIconclassPlaceholderHint(
  text: string | null | undefined,
): string | null {
  const m = /\(([^()]+)\)\s*$/.exec(text ?? '');
  return m ? m[1].trim() : null;
}
