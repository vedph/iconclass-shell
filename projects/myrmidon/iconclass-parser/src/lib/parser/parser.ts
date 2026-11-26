import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  FormRoot,
  form,
  maxLength,
  required,
} from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import {
  MatFormField,
  MatHint,
  MatLabel,
  MatSuffix,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatTooltip } from '@angular/material/tooltip';
import { tap } from 'rxjs';

import {
  getIconclassErrorMessage,
  IconclassService,
  IcoParseResult,
} from '@myrmidon/iconclass-api';
import {
  IconclassLanguagePicker,
  IconclassNotationView,
  IconclassSegmentList,
} from '@myrmidon/iconclass-ui';

interface ParseRequest {
  id: string;
  language: string;
  wikidata: boolean;
}

/**
 * Iconclass identifier parser: the user enters an identifier (single or
 * compound), and gets its segments with their texts in the selected
 * language. Changing the language parses the identifier again.
 */
@Component({
  selector: 'iconclass-parser',
  imports: [
    FormField,
    FormRoot,
    IconclassLanguagePicker,
    IconclassNotationView,
    IconclassSegmentList,
    MatFormField,
    MatHint,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatProgressBar,
    MatSuffix,
    MatTooltip,
  ],
  templateUrl: './parser.html',
  styleUrl: './parser.scss',
})
export class IconclassParser {
  private readonly _service = inject(IconclassService);

  /**
   * The identifier to parse. Setting it from the parent parses it at once;
   * it is updated whenever the user parses an identifier.
   */
  public readonly id = model<string>('');

  /**
   * The language for texts.
   */
  public readonly language = model('en');

  /**
   * True to show the Wikidata labels of `wd:Q...` values in texts.
   */
  public readonly wikidata = input(false);

  /**
   * Emitted when an identifier has been parsed.
   */
  public readonly parsed = output<IcoParseResult>();

  private readonly _model = signal({ id: '' });

  public readonly form = form(
    this._model,
    (p) => {
      required(p.id, { message: 'Enter an identifier' });
      maxLength(p.id, 500, { message: 'The identifier is too long' });
    },
    {
      submission: {
        action: async (f) => {
          this.id.set(f.id().value().trim());
          return undefined;
        },
      },
    },
  );

  private readonly _request = computed<ParseRequest | undefined>(() => {
    const id = this.id().trim();
    return id
      ? { id, language: this.language(), wikidata: this.wikidata() }
      : undefined;
  });

  private readonly _parse = rxResource({
    params: () => this._request(),
    stream: ({ params }) =>
      this._service
        .parse(params.id, params.language, params.wikidata)
        .pipe(tap((r) => this.parsed.emit(r))),
  });

  public readonly busy = this._parse.isLoading;

  public readonly result = computed(() =>
    this._parse.hasValue() ? this._parse.value() : undefined,
  );

  public readonly error = computed(() =>
    this._parse.error() ? getIconclassErrorMessage(this._parse.error()) : null,
  );

  constructor() {
    // sync the textbox with the ID set by the parent
    effect(() => {
      const id = this.id();
      untracked(() => {
        if (this._model().id.trim() !== id.trim()) {
          this._model.set({ id });
        }
      });
    });
  }

  /**
   * Clear the identifier and the result.
   */
  public clear(): void {
    this._model.set({ id: '' });
    this.id.set('');
  }

  /**
   * Parse the current identifier again.
   */
  public retry(): void {
    this._parse.reload();
  }
}
