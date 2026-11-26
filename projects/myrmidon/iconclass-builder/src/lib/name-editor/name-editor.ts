import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
  MatFormField,
  MatHint,
  MatLabel,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';

import {
  fillIconclassPlaceholder,
  getIconclassNameError,
  getIconclassPlaceholderHint,
  normalizeIconclassName,
} from '@myrmidon/iconclass-api';

/**
 * An editor for the name filling an Iconclass placeholder, e.g. `MY SAINT`
 * for `11H(...)`. The name is trimmed and its whitespaces are normalized;
 * it cannot contain brackets, nor start with `+`.
 */
@Component({
  selector: 'iconclass-name-editor',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatFormField,
    MatHint,
    MatIcon,
    MatInput,
    MatLabel,
  ],
  template: `
    <form [formRoot]="form" class="name-form" aria-label="Name">
      <mat-form-field class="name-field" appearance="outline" subscriptSizing="dynamic">
        <mat-label>{{ hint() ?? 'name' }}</mat-label>
        <input
          #nameInput
          matInput
          [formField]="form.name"
          autocomplete="off"
          spellcheck="false"
          [attr.aria-describedby]="'iconclass-name-preview'"
        />
        @if (form.name().touched() && form.name().invalid()) {
          <mat-hint class="error" role="alert">{{ form.name().errors()[0].message }}</mat-hint>
        } @else {
          <mat-hint>Type a name, or a Wikidata ID like wd:Q42</mat-hint>
        }
      </mat-form-field>
      <div class="buttons">
        <button type="button" mat-button (click)="editorCancel.emit()">
          <mat-icon>close</mat-icon>
          cancel
        </button>
        <button type="submit" mat-flat-button [disabled]="form.name().invalid()">
          <mat-icon>check</mat-icon>
          accept
        </button>
      </div>
    </form>
    <div id="iconclass-name-preview" class="preview" aria-live="polite">
      @if (preview(); as p) {
        result: <code>{{ p }}</code>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      padding: 8px 0;
    }
    .name-form {
      display: flex;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 8px;
    }
    .name-field {
      flex: 1 1 280px;
      min-width: 200px;
    }
    .buttons {
      display: flex;
      gap: 8px;
      padding-top: 8px;
    }
    .preview {
      min-height: 1.5em;
      margin-top: 8px;
      color: var(--mat-sys-on-surface-variant);
    }
    .preview code {
      color: var(--mat-sys-primary);
      font-family: var(--iconclass-mono-font, "Roboto Mono", ui-monospace, monospace);
    }
    mat-hint.error {
      color: var(--mat-sys-error);
    }
  `,
})
export class IconclassNameEditor {
  /**
   * The notation ending with the placeholder to fill, e.g. `11H(...)`, used
   * to preview the result.
   */
  public readonly notation = input<string>();

  /**
   * The text of the placeholder, e.g. `saints (with NAME)`, used to get
   * a hint for the name.
   */
  public readonly placeholderText = input<string | null>();

  /**
   * Emitted with the normalized name when the user accepts it.
   */
  public readonly nameAccept = output<string>();

  /**
   * Emitted when the user cancels editing.
   */
  public readonly editorCancel = output<void>();

  private readonly _input = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  private readonly _model = signal({ name: '' });

  public readonly form = form(
    this._model,
    (p) => {
      validate(p.name, ({ value }) => {
        const error = getIconclassNameError(value());
        return error ? { kind: 'iconclassName', message: error } : undefined;
      });
    },
    {
      submission: {
        action: async (f) => {
          this.nameAccept.emit(normalizeIconclassName(f.name().value()));
          return undefined;
        },
      },
    },
  );

  public readonly hint = computed(() =>
    getIconclassPlaceholderHint(this.placeholderText()),
  );

  public readonly preview = computed(() => {
    const notation = this.notation();
    return notation
      ? fillIconclassPlaceholder(notation, this._model().name)
      : null;
  });

  constructor() {
    afterNextRender(() => this._input()?.nativeElement.focus());
  }
}
