import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';

import { DialogService } from '@myrmidon/ngx-mat-tools';
import {
  fillIconclassPlaceholder,
  getIconclassBuildOptions,
  getIconclassErrorMessage,
  IcoLookupEntry,
  IcoLookupSort,
  IcoParsedNotation,
  IconclassBuildOptions,
  IconclassService,
} from '@myrmidon/iconclass-api';
import {
  IconclassLanguagePicker,
  IconclassNotationView,
  IconclassSegmentDeleteRequest,
  IconclassSegmentList,
} from '@myrmidon/iconclass-ui';

import { IconclassLookupBrowser } from '../lookup-browser/lookup-browser';
import { IconclassNameEditor } from '../name-editor/name-editor';

/**
 * The type of segment being added in the builder: a notation (keyword),
 * a key, or a name filling a placeholder.
 */
export type IconclassBuilderMode = 'Notation' | 'Key' | 'Name';

/**
 * The identifier built by the builder.
 */
export interface IconclassBuilderResult {
  /** The identifier. */
  id: string;
  /** The full label of the identifier. */
  text?: string | null;
  /** The language of the label. */
  language: string;
  /** The parsed identifier, with its segments. */
  parsed: IcoParsedNotation;
}

interface ModeInfo {
  label: string;
  icon: string;
  /** KeyboardEvent.code of the shortcut, with Alt+Shift. */
  code: string;
  shortcut: string;
}

const MODES: Readonly<Record<IconclassBuilderMode, ModeInfo>> = {
  Notation: {
    label: 'keyword',
    icon: 'add_circle',
    code: 'KeyW',
    shortcut: 'Alt+Shift+W',
  },
  Key: { label: 'key', icon: 'key', code: 'KeyK', shortcut: 'Alt+Shift+K' },
  Name: {
    label: 'named entity',
    icon: 'badge',
    code: 'KeyN',
    shortcut: 'Alt+Shift+N',
  },
};

const OPTION_OF_MODE: Readonly<
  Record<IconclassBuilderMode, keyof IconclassBuildOptions>
> = {
  Notation: 'notation',
  Key: 'key',
  Name: 'name',
};

/**
 * Iconclass identifier builder. Users start from a root class, and add
 * segments one at a time by looking up keywords (notations) and keys in the
 * current context, or by filling placeholders with names.
 */
@Component({
  selector: 'iconclass-builder',
  imports: [
    IconclassLanguagePicker,
    IconclassLookupBrowser,
    IconclassNameEditor,
    IconclassNotationView,
    IconclassSegmentList,
    MatButton,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatLabel,
    MatOption,
    MatProgressBar,
    MatSelect,
    MatTooltip,
  ],
  templateUrl: './builder.html',
  styleUrl: './builder.scss',
  host: {
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class IconclassBuilder {
  private readonly _service = inject(IconclassService);
  private readonly _dialog = inject(DialogService);

  /**
   * The identifier being built. Set it to start from an existing
   * identifier; it is updated at each change. When empty, the builder
   * starts from the first root class.
   */
  public readonly id = model<string>('');

  /**
   * The language for texts and lookup. It can be changed only before
   * adding segments to the root class.
   */
  public readonly language = model('en');

  /**
   * The initial lookup sort order.
   */
  public readonly sort = input<IcoLookupSort>('Hierarchy');

  /**
   * True to extend lookups via the keyword thesaurus when nothing is found.
   */
  public readonly expandRefs = input(false);

  /**
   * True to show the Wikidata labels of `wd:Q...` values.
   */
  public readonly wikidata = input(false);

  /**
   * The initial page size of lookup results.
   */
  public readonly pageSize = input(20);

  /**
   * The debounce time for typing in lookups, in milliseconds.
   */
  public readonly debounceMs = input(300);

  /**
   * True to show the accept button, which emits `idAccept`.
   */
  public readonly hasAccept = input(false);

  /**
   * True to enable keyboard shortcuts (Alt+Shift+W/K/N) for adding
   * segments. They are listened to at the document level.
   */
  public readonly shortcuts = input(true);

  /**
   * Emitted when the user accepts the built identifier.
   */
  public readonly idAccept = output<IconclassBuilderResult>();

  /**
   * The type of segment being added, or null when not editing.
   */
  public readonly editing = signal<IconclassBuilderMode | null>(null);

  public readonly modes = MODES;

  public readonly modeKeys: readonly IconclassBuilderMode[] = [
    'Notation',
    'Key',
    'Name',
  ];

  // roots
  private readonly _roots = rxResource({
    params: () => ({ language: this.language() }),
    stream: ({ params }) => this._service.getRoots(params.language),
  });

  public readonly roots = computed(() =>
    this._roots.hasValue() ? this._roots.value() : [],
  );

  // parse the current ID
  private readonly _parse = rxResource({
    params: () => {
      const id = this.id();
      return id
        ? { id, language: this.language(), wikidata: this.wikidata() }
        : undefined;
    },
    stream: ({ params }) =>
      this._service.parse(params.id, params.language, params.wikidata),
  });

  /**
   * The parse result of the current identifier, null while parsing it.
   */
  private readonly _result = computed(() => {
    if (!this._parse.hasValue()) {
      return null;
    }
    const result = this._parse.value();
    return result.input === this.id() ? result : null;
  });

  /**
   * The parsed current identifier, null while parsing it.
   */
  public readonly parsed = computed(
    () => this._result()?.notations.at(-1) ?? null,
  );

  /**
   * The parsed notation to display: the last one is kept while parsing the
   * next one, to avoid flickering.
   */
  public readonly shown = linkedSignal<
    { parsed: IcoParsedNotation | null; error: boolean },
    IcoParsedNotation | null
  >({
    source: () => ({ parsed: this.parsed(), error: !!this._parse.error() }),
    computation: (s, previous) =>
      s.parsed ?? (s.error ? null : (previous?.value ?? null)),
  });

  public readonly busy = computed(
    () => this._parse.isLoading() || this._roots.isLoading(),
  );

  public readonly error = computed(() => {
    const error = this._parse.error() ?? this._roots.error();
    if (error) {
      return getIconclassErrorMessage(error);
    }
    const result = this._result();
    if (result && result.notations.length > 1) {
      return 'Compound identifiers cannot be edited in the builder';
    }
    return result?.error ?? this.parsed()?.error ?? null;
  });

  /**
   * The root class of the identifier being built.
   */
  public readonly root = computed(() => this.id().charAt(0) || null);

  /**
   * True when segments were added to the root class.
   */
  public readonly started = computed(() => this.id().length > 1);

  /**
   * The segments which can be added to the current identifier.
   */
  public readonly options = computed<IconclassBuildOptions>(() =>
    this.error()
      ? { notation: false, key: false, name: false }
      : getIconclassBuildOptions(this.parsed()),
  );

  public readonly placeholderText = computed(
    () =>
      this.parsed()
        ?.segments.filter((s) => s.type === 'Placeholder')
        .at(-1)?.text ?? null,
  );

  constructor() {
    // start from the first root when no ID is set
    effect(() => {
      const roots = this.roots();
      if (roots.length && !untracked(this.id)) {
        this.id.set(roots[0].notation);
      }
    });

    // close or switch the editor when the new ID does not allow it
    effect(() => {
      // wait for the current ID to be parsed
      if (this.busy() || (!this.parsed() && !this.error())) {
        return;
      }
      const options = this.options();
      const mode = untracked(this.editing);
      if (mode && !options[OPTION_OF_MODE[mode]]) {
        this.editing.set(options.name ? 'Name' : null);
      }
    });
  }

  public canAdd(mode: IconclassBuilderMode): boolean {
    return this.options()[OPTION_OF_MODE[mode]];
  }

  /**
   * Start adding a segment of the specified type, if possible.
   * @param mode The type of segment.
   */
  public startAdding(mode: IconclassBuilderMode): void {
    if (this.canAdd(mode) && !this.busy()) {
      this.editing.set(mode);
    }
  }

  /**
   * Toggle the editor panel.
   */
  public toggleEditor(): void {
    if (this.editing()) {
      this.editing.set(null);
      return;
    }
    const mode = this.modeKeys.find((m) => this.canAdd(m));
    if (mode) {
      this.editing.set(mode);
    }
  }

  public onRootChange(notation: string): void {
    if (!this.started()) {
      this.id.set(notation);
    }
  }

  public onPick(entry: IcoLookupEntry): void {
    this.id.set(entry.notation);
    if (entry.type === 'Placeholder') {
      this.editing.set('Name');
    }
  }

  public onNameAccept(name: string): void {
    const id = fillIconclassPlaceholder(this.id(), name);
    if (id) {
      this.id.set(id);
      this.editing.set(null);
    }
  }

  /**
   * Reset the builder to the root class, after confirmation.
   */
  public reset(): void {
    const root = this.root();
    if (!root) {
      return;
    }
    this._dialog
      .confirm('Reset', `Restart building from the root class ${root}?`)
      .subscribe((yes) => {
        if (yes) {
          this.editing.set(null);
          this.id.set(root);
        }
      });
  }

  public onSegmentDelete(request: IconclassSegmentDeleteRequest): void {
    const segments = this.shown()?.segments ?? [];
    const previous = segments[request.index - 1];
    if (!previous) {
      return;
    }
    this._dialog
      .confirm(
        'Delete Segment',
        `Delete ${request.segment.notation} and all the segments after it?`,
      )
      .subscribe((yes) => {
        if (yes) {
          this.editing.set(null);
          this.id.set(previous.notation);
        }
      });
  }

  public accept(): void {
    const parsed = this.parsed();
    if (parsed?.isValid && !this.error()) {
      this.idAccept.emit({
        id: parsed.notation,
        text: parsed.text,
        language: this.language(),
        parsed,
      });
    }
  }

  public retry(): void {
    if (this._roots.error()) {
      this._roots.reload();
    }
    this._parse.reload();
  }

  public onKeydown(event: KeyboardEvent): void {
    if (
      !this.shortcuts() ||
      !event.altKey ||
      !event.shiftKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }
    const mode = this.modeKeys.find((m) => MODES[m].code === event.code);
    if (mode) {
      event.preventDefault();
      this.startAdding(mode);
    }
  }
}
