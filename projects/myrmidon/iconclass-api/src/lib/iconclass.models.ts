import { DataPage } from '@myrmidon/ngx-tools';

/**
 * The type of a segment of a parsed notation, or of a lookup entry.
 * - `Notation`: a regular notation node (e.g. `71H7`).
 * - `Placeholder`: a bracket placeholder (e.g. `11H(...)`), to be filled
 * with a name.
 * - `Name`: a bracket value (official, e.g. `25F23(LION)`, or free, e.g.
 * `11H(MY SAINT)`).
 * - `Key`: a structural key (e.g. `(+12)`).
 */
export type IcoSegmentType = 'Notation' | 'Placeholder' | 'Name' | 'Key';

/**
 * The type of entries to look up: notations (the builder's "keywords") or
 * keys.
 */
export type IcoLookupType = 'Notation' | 'Key';

/**
 * The lookup sort order: hierarchical (by distance, then tree order) or by
 * relevance (best whole-word matches first; requires a text).
 */
export type IcoLookupSort = 'Hierarchy' | 'Relevance';

/**
 * The state of the Iconclass data in the API.
 */
export type IconclassState =
  | 'Initializing'
  | 'Seeding'
  | 'Ready'
  | 'Unavailable'
  | 'Failed';

/**
 * A language available in the Iconclass data.
 */
export interface IcoLanguage {
  /** The BCP 47 code (e.g. `cs`). */
  code: string;
  /** The code used in the source data files (e.g. `cz`). */
  sourceCode: string;
  /** The English name of the language. */
  name: string;
}

/**
 * A segment of a parsed notation, i.e. one step of its breadcrumb.
 */
export interface IcoSegment {
  /** The segment type. */
  type: IcoSegmentType;
  /** The identifier up to and including this segment. */
  notation: string;
  /**
   * The data entry the segment was resolved from (the template for free
   * values, e.g. `11H(...)`, or e.g. `25Fk12` for keys).
   */
  code: string;
  /**
   * What this segment adds to the previous one; null for variant steps
   * (doubled letters).
   */
  step?: string | null;
  /** The bracket value or key suffix. */
  value?: string | null;
  /** The Wikidata label of the value, when requested and available. */
  valueLabel?: string | null;
  /** The text. */
  text?: string | null;
  /** The language the text comes from (it may be a fallback). */
  textLanguage?: string | null;
  /** True for a variant step (doubled letter). */
  isVariant?: boolean;
  /** True when the bracket value is not an official one. */
  isFreeValue?: boolean;
}

/**
 * A single parsed notation.
 */
export interface IcoParsedNotation {
  /** The normalized notation. */
  notation: string;
  /** The notation without its key. */
  base?: string | null;
  /** The bracket value, if any. */
  bracket?: string | null;
  /** The key suffix, if any (e.g. `12`). */
  key?: string | null;
  /** The key code of the notation's node, when keys can be applied. */
  keyCode?: string | null;
  /** True if the notation is valid. */
  isValid: boolean;
  /** The error message, when not valid. */
  error?: string | null;
  /** The full text. */
  text?: string | null;
  /** True if the notation's node has children. */
  hasChildren: boolean;
  /**
   * The segments (for invalid notations, those of its longest valid part).
   */
  segments: IcoSegment[];
}

/**
 * The result of parsing an identifier, single or compound.
 */
export interface IcoParseResult {
  /** The input identifier. */
  input: string;
  /** The normalized identifier. */
  notation?: string | null;
  /** The language used for texts. */
  language: string;
  /** The syntax error, if any. */
  error?: string | null;
  /** The parsed notations (more than 1 for compounds). */
  notations: IcoParsedNotation[];
  /** True if the identifier is valid. */
  isValid: boolean;
  /** The full text. */
  text?: string | null;
}

/**
 * An entry returned by a lookup.
 */
export interface IcoLookupEntry {
  /**
   * The new identifier resulting from picking this entry: it replaces the
   * current identifier.
   */
  notation: string;
  /** The data entry code. */
  code: string;
  /** The entry type. */
  type: IcoSegmentType;
  /** The key suffix or bracket value. */
  value?: string | null;
  /** The text. */
  text?: string | null;
  /** The language the text comes from. */
  textLanguage?: string | null;
  /** The distance from the current identifier. */
  distance: number;
  /** The number of children. */
  childCount: number;
  /** True if keys can be applied to the entry. */
  hasKeys: boolean;
  /** The relevance score (0-1), with relevance sort. */
  score?: number | null;
  /**
   * The thesaurus terms which were searched instead of the typed text,
   * when expansion happened.
   */
  expandedTerms?: string[] | null;
}

/**
 * A lookup request.
 */
export interface IcoLookupRequest {
  /** The identifier built so far. */
  id?: string;
  /** The portion of label typed by the user. */
  text?: string;
  /** The type of entries to look up (default: Notation). */
  type?: IcoLookupType;
  /** The language (default: en). */
  language?: string;
  /**
   * True for direct children only, false for all descendants; when not
   * set, children are returned without text, all descendants with text.
   */
  directOnly?: boolean;
  /** The sort order (default: Hierarchy). */
  sort?: IcoLookupSort;
  /** True to extend the search via the keyword thesaurus. */
  expandRefs?: boolean;
  /** True to show Wikidata labels for `wd:Q...` values. */
  wikidata?: boolean;
  /** The page number (1-N). */
  pageNumber?: number;
  /** The page size (1-100). */
  pageSize?: number;
}

/**
 * A page of lookup entries.
 */
export type IcoLookupPage = DataPage<IcoLookupEntry>;

/**
 * The status of the Iconclass data in the API.
 */
export interface IconclassStatus {
  /** The state. */
  state: IconclassState;
  /** The state message. */
  message?: string | null;
  /** The time of the last state change (UTC). */
  since: string;
  /** The metadata of the imported data. */
  metadata?: Record<string, string> | null;
}
