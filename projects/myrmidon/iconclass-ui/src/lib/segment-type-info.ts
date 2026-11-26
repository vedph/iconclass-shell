import { IcoSegmentType } from '@myrmidon/iconclass-api';

/**
 * Display information about a segment type.
 */
export interface IconclassSegmentTypeInfo {
  /** The label. */
  label: string;
  /** The Material Symbols icon name. */
  icon: string;
}

/**
 * Display information for each segment type.
 */
export const ICONCLASS_SEGMENT_TYPES: Readonly<
  Record<IcoSegmentType, IconclassSegmentTypeInfo>
> = {
  Notation: { label: 'notation', icon: 'account_tree' },
  Placeholder: { label: 'placeholder', icon: 'edit_note' },
  Name: { label: 'name', icon: 'label' },
  Key: { label: 'key', icon: 'key' },
};

/**
 * Get the display information for the specified segment type.
 * @param type The type.
 * @returns Information.
 */
export function getIconclassSegmentTypeInfo(
  type: IcoSegmentType | null | undefined,
): IconclassSegmentTypeInfo {
  return (
    (type && ICONCLASS_SEGMENT_TYPES[type]) || {
      label: type ?? '',
      icon: 'help',
    }
  );
}
