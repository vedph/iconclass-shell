import { Component, input } from '@angular/core';
import { CdkCopyToClipboard } from '@angular/cdk/clipboard';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

/**
 * A highlighted Iconclass notation followed by its full label.
 */
@Component({
  selector: 'iconclass-notation-view',
  imports: [CdkCopyToClipboard, MatIcon, MatIconButton, MatTooltip],
  template: `
    @if (notation()) {
      <div class="notation-row">
        <code class="notation" [class.invalid]="invalid()">{{ notation() }}</code>
        @if (copyable()) {
          <button
            type="button"
            mat-icon-button
            [cdkCopyToClipboard]="notation()!"
            matTooltip="Copy the notation"
            aria-label="Copy the notation"
          >
            <mat-icon>content_copy</mat-icon>
          </button>
        }
        @if (text()) {
          <span class="text">{{ text() }}</span>
        }
      </div>
    } @else {
      <span class="placeholder">{{ placeholder() }}</span>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .notation-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
    }
    .notation {
      padding: 4px 12px;
      border-radius: var(--mat-sys-corner-small);
      background-color: var(--iconclass-notation-bg, var(--mat-sys-primary-container));
      color: var(--iconclass-notation-color, var(--mat-sys-on-primary-container));
      font-family: var(--iconclass-mono-font, "Roboto Mono", ui-monospace, monospace);
      font-size: 1.15em;
      font-weight: 500;
      word-break: break-all;
    }
    .notation.invalid {
      background-color: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .text {
      font: var(--mat-sys-body-large);
      color: var(--mat-sys-on-surface);
      min-width: 0;
    }
    .placeholder {
      color: var(--mat-sys-on-surface-variant);
      font-style: italic;
    }
  `,
})
export class IconclassNotationView {
  /**
   * The notation.
   */
  public readonly notation = input<string | null>();

  /**
   * The full label of the notation.
   */
  public readonly text = input<string | null>();

  /**
   * True to highlight the notation as invalid.
   */
  public readonly invalid = input(false);

  /**
   * True to show a button to copy the notation.
   */
  public readonly copyable = input(true);

  /**
   * The text to show when there is no notation.
   */
  public readonly placeholder = input('No notation');
}
