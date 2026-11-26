import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  debounce,
  FormField,
  form,
  maxLength,
} from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import {
  MatFormField,
  MatLabel,
  MatPrefix,
  MatSuffix,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatProgressBar } from '@angular/material/progress-bar';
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
import { MatButtonToggle } from '@angular/material/button-toggle';
import { MatTooltip } from '@angular/material/tooltip';

import {
  getIconclassErrorMessage,
  IcoLookupEntry,
  IcoLookupPage,
  IcoLookupRequest,
  IcoLookupSort,
  IcoLookupType,
  IconclassService,
} from '@myrmidon/iconclass-api';
import { getIconclassSegmentTypeInfo } from '@myrmidon/iconclass-ui';

const MAX_TEXT_LENGTH = 100;

/**
 * Wait for the specified time, unless aborted.
 */
function wait(ms: number, abort: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (ms <= 0) {
      resolve();
      return;
    }
    const handle = setTimeout(resolve, ms);
    // a superseded wait just never resolves
    abort.addEventListener('abort', () => clearTimeout(handle), {
      once: true,
    });
  });
}

/**
 * A paged browser of the notations or keys which can be appended to an
 * Iconclass identifier. With no text, the direct children are listed;
 * typing a portion of their label (debounced) searches all the descendants.
 */
@Component({
  selector: 'iconclass-lookup-browser',
  imports: [
    FormField,
    MatButtonToggle,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatFormField,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatNoDataRow,
    MatPaginator,
    MatPrefix,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatSuffix,
    MatTable,
    MatTooltip,
  ],
  templateUrl: './lookup-browser.html',
  styleUrl: './lookup-browser.scss',
})
export class IconclassLookupBrowser {
  private readonly _service = inject(IconclassService);

  /**
   * The identifier built so far, which defines the lookup context.
   */
  public readonly id = input.required<string>();

  /**
   * The type of entries to look up.
   */
  public readonly type = input<IcoLookupType>('Notation');

  /**
   * The language for texts and matching.
   */
  public readonly language = input('en');

  /**
   * The initial sort order (the user can toggle relevance).
   */
  public readonly sort = input<IcoLookupSort>('Hierarchy');

  /**
   * True to extend the search via the keyword thesaurus when nothing is
   * found.
   */
  public readonly expandRefs = input(false);

  /**
   * True to show the Wikidata labels of `wd:Q...` values.
   */
  public readonly wikidata = input(false);

  /**
   * The initial page size.
   */
  public readonly pageSize = input(20);

  /**
   * The page sizes the user can choose from.
   */
  public readonly pageSizeOptions = input<number[]>([10, 20, 50]);

  /**
   * The debounce time for typing, in milliseconds.
   */
  public readonly debounceMs = input(300);

  /**
   * True to disable picking.
   */
  public readonly disabled = input(false);

  /**
   * Emitted when the user picks an entry. The entry's notation is the new
   * identifier.
   */
  public readonly entryPick = output<IcoLookupEntry>();

  private readonly _input = viewChild<ElementRef<HTMLInputElement>>('search');

  // the text is reset whenever the context changes
  private readonly _model = linkedSignal({
    source: () => ({ id: this.id(), type: this.type() }),
    computation: () => ({ text: '' }),
  });

  public readonly form = form(this._model, (p) => {
    maxLength(p.text, MAX_TEXT_LENGTH, { message: 'The text is too long' });
    debounce(p.text, (_, abort) => wait(this.debounceMs(), abort));
  });

  public readonly relevance = linkedSignal(() => this.sort() === 'Relevance');

  public readonly currentPageSize = linkedSignal(() => this.pageSize());

  private readonly _text = computed(() =>
    this._model().text.trim().substring(0, MAX_TEXT_LENGTH),
  );

  // back to page 1 whenever the query changes
  public readonly pageNumber = linkedSignal({
    source: () => ({
      id: this.id(),
      type: this.type(),
      language: this.language(),
      text: this._text(),
      relevance: this.relevance(),
      pageSize: this.currentPageSize(),
    }),
    computation: () => 1,
  });

  private readonly _request = computed<IcoLookupRequest>(() => ({
    id: this.id(),
    type: this.type(),
    text: this._text() || undefined,
    language: this.language(),
    sort: this.relevance() ? 'Relevance' : 'Hierarchy',
    expandRefs: this.expandRefs(),
    wikidata: this.wikidata(),
    pageNumber: this.pageNumber(),
    pageSize: this.currentPageSize(),
  }));

  private readonly _lookup = rxResource({
    params: () => this._request(),
    stream: ({ params }) => this._service.lookup(params),
  });

  public readonly busy = this._lookup.isLoading;

  public readonly error = computed(() =>
    this._lookup.error() ? getIconclassErrorMessage(this._lookup.error()) : null,
  );

  // keep showing the last page while loading the next one
  public readonly page = linkedSignal<
    { value: IcoLookupPage | undefined; error: boolean },
    IcoLookupPage | undefined
  >({
    source: () => ({
      value: this._lookup.hasValue() ? this._lookup.value() : undefined,
      error: !!this._lookup.error(),
    }),
    computation: (s, previous) =>
      s.error ? undefined : (s.value ?? previous?.value),
  });

  public readonly items = computed(() => this.page()?.items ?? []);

  public readonly expandedTerms = computed(
    () => this.items()[0]?.expandedTerms ?? null,
  );

  public readonly columns = ['pick', 'label', 'notation'];

  public readonly typeInfo = getIconclassSegmentTypeInfo;

  constructor() {
    afterNextRender(() => this._input()?.nativeElement.focus());
  }

  /**
   * Clear the text.
   */
  public clear(): void {
    this._model.set({ text: '' });
    this._input()?.nativeElement.focus();
  }

  /**
   * Focus the search textbox.
   */
  public focus(): void {
    this._input()?.nativeElement.focus();
  }

  public onPage(event: PageEvent): void {
    if (event.pageSize !== this.currentPageSize()) {
      this.currentPageSize.set(event.pageSize);
    } else {
      this.pageNumber.set(event.pageIndex + 1);
    }
  }

  public pick(entry: IcoLookupEntry): void {
    if (!this.disabled() && !this.busy()) {
      this.entryPick.emit(entry);
    }
  }

  public retry(): void {
    this._lookup.reload();
  }
}
