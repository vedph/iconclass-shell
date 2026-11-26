import { Component, computed, effect, inject, input, model } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';

import { getIconclassErrorMessage, IconclassService } from '@myrmidon/iconclass-api';

/**
 * A selector for the languages available in the Iconclass data, as got
 * from the API (they depend on which languages were imported). When the
 * selected language is not available, it is replaced with English, or with
 * the first available language.
 */
@Component({
  selector: 'iconclass-language-picker',
  imports: [MatFormField, MatHint, MatLabel, MatOption, MatSelect],
  template: `
    <mat-form-field subscriptSizing="dynamic" appearance="outline">
      <mat-label>{{ label() }}</mat-label>
      <mat-select
        [value]="language()"
        (valueChange)="language.set($event)"
        [disabled]="disabled() || !languages().length"
      >
        @for (l of languages(); track l.code) {
          <mat-option [value]="l.code">{{ l.name }}</mat-option>
        }
      </mat-select>
      @if (error(); as e) {
        <mat-hint class="error" role="alert">{{ e }}</mat-hint>
      }
    </mat-form-field>
  `,
  styles: `
    :host {
      display: inline-block;
    }
    mat-form-field {
      width: var(--iconclass-language-picker-width, 160px);
    }
    .error {
      color: var(--mat-sys-error);
    }
  `,
})
export class IconclassLanguagePicker {
  private readonly _service = inject(IconclassService);

  /**
   * The selected language code.
   */
  public readonly language = model('en');

  /**
   * True to disable the selector.
   */
  public readonly disabled = input(false);

  /**
   * The label of the selector.
   */
  public readonly label = input('Language');

  private readonly _languages = rxResource({
    stream: () => this._service.getLanguages(),
  });

  public readonly languages = computed(() =>
    this._languages.hasValue()
      ? [...this._languages.value()].sort((a, b) => a.name.localeCompare(b.name))
      : [],
  );

  public readonly error = computed(() =>
    this._languages.error() ? getIconclassErrorMessage(this._languages.error()) : null,
  );

  constructor() {
    // ensure that the selected language is available
    effect(() => {
      const languages = this.languages();
      const current = this.language();
      if (!languages.length || languages.some((l) => l.code === current)) {
        return;
      }
      this.language.set(languages.find((l) => l.code === 'en')?.code ?? languages[0].code);
    });
  }

  /**
   * Reload the languages (e.g. once the API data become ready).
   */
  public reload(): void {
    this._languages.reload();
  }
}
