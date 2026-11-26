import { Component, computed, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatNoDataRow,
  MatRow,
  MatRowDef,
  MatTable,
} from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';

import { IcoSegment } from '@myrmidon/iconclass-api';

import { getIconclassSegmentTypeInfo } from '../segment-type-info';

/**
 * A request to delete a segment, with all the segments after it.
 */
export interface IconclassSegmentDeleteRequest {
  /** The index of the segment. */
  index: number;
  /** The segment. */
  segment: IcoSegment;
}

/**
 * A table listing the segments of a parsed Iconclass notation. Segments can
 * optionally be deleted (e.g. in a builder); deleting a segment means
 * deleting it with all the segments after it, so that the notation goes
 * back to the previous segment.
 */
@Component({
  selector: 'iconclass-segment-list',
  imports: [
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatIcon,
    MatIconButton,
    MatNoDataRow,
    MatRow,
    MatRowDef,
    MatTable,
    MatTooltip,
  ],
  templateUrl: './segment-list.html',
  styleUrl: './segment-list.scss',
})
export class IconclassSegmentList {
  /**
   * The segments to display.
   */
  public readonly segments = input<readonly IcoSegment[]>([]);

  /**
   * True to show the delete button for each segment.
   */
  public readonly deletable = input(false);

  /**
   * The index of the first segment which can be deleted. The default is 1,
   * because the first segment is the root class.
   */
  public readonly minDeletableIndex = input(1);

  /**
   * The language requested for texts. When set, texts got from another
   * (fallback) language are marked.
   */
  public readonly language = input<string>();

  /**
   * True to disable the delete buttons (e.g. while busy).
   */
  public readonly disabled = input(false);

  /**
   * Emitted when the user requests to delete a segment, with all the
   * segments after it. The parent is in charge of confirming and deleting.
   */
  public readonly segmentDelete = output<IconclassSegmentDeleteRequest>();

  public readonly columns = computed(() =>
    this.deletable()
      ? ['actions', 'type', 'step', 'code', 'label']
      : ['type', 'step', 'code', 'label'],
  );

  public readonly typeInfo = getIconclassSegmentTypeInfo;

  public isFallback(segment: IcoSegment): boolean {
    const lang = this.language();
    return (
      !!lang && !!segment.textLanguage && segment.textLanguage !== lang
    );
  }

  public onDelete(index: number, segment: IcoSegment): void {
    this.segmentDelete.emit({ index, segment });
  }
}
