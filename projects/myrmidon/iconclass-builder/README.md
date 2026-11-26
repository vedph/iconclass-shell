# @myrmidon/iconclass-builder

An assisted, interactive Iconclass identifier builder. Users start from a root class. They then add segments one at a time: they look up keywords (notations) and keys in the context of the identifier built so far, and fill placeholders with names.

- [How Building Works](#how-building-works)
- [IconclassBuilder](#iconclassbuilder)
- [IconclassLookupBrowser](#iconclasslookupbrowser)
- [IconclassNameEditor](#iconclassnameeditor)
- [Usage](#usage)
- [Theming](#theming)

Peer dependencies: `@angular/cdk`, `@angular/common`, `@angular/core`, `@angular/forms`, `@angular/material`, `@myrmidon/iconclass-api`, `@myrmidon/iconclass-ui`, `@myrmidon/ngx-mat-tools` (for confirmation dialogs) and `rxjs`. See [@myrmidon/iconclass-api](../iconclass-api/README.md#setup) for setting up `HttpClient` and the API URL.

## How Building Works

The builder holds a single value: the **identifier being built** (`id`). Everything else is derived from it.

- Each change of `id` is parsed by the API. The parse result provides the full label, the segment list, and what can be added next.
- Picking a lookup entry sets `id` to the entry's `notation`, which is the complete new identifier. A single pick can therefore add several segments. For example, searching "bath" under `7` and picking `71H7` adds `71`, `71H` and `71H7`.
- Deleting a segment sets `id` back to the notation of the segment before it.
- A **named entity** does not add a segment after the others: it **fills the placeholder**. `11H(...)` plus `MY SAINT` gives `11H(MY SAINT)`, and `11H(...)59` gives `11H(MY SAINT)59`.

What can be added depends on the parsed identifier (see `getIconclassBuildOptions` in [@myrmidon/iconclass-api](../iconclass-api/README.md#notation-helpers)):

| segment      | available when                                      | lookup                                                            |
| ------------ | --------------------------------------------------- | ----------------------------------------------------------------- |
| keyword      | the node has children and the identifier has no key | notations below `id`                                              |
| key          | the node has a key code                             | keys of `id`. A key can be refined further, e.g. `(+1)` → `(+12)` |
| named entity | the identifier contains a `(...)` placeholder       | none: the user types the name                                     |

The root class is always present, so there is always at least one segment. Once segments are added to it, the root and language selectors are locked until the user resets.

## IconclassBuilder

Selector: `iconclass-builder`.

The component is laid out from top to bottom:

1. **Toolbar**:
   - a reset button, which asks for confirmation;
   - the root class selector;
   - the add keyword, add key and add named entity buttons;
   - the optional accept button;
   - the [language picker](../iconclass-ui/README.md#iconclasslanguagepicker), at the right edge.
2. **The identifier being built**, highlighted, with its full label.
3. **The segment list**, with a delete button for each segment except the root. Deleting asks for confirmation.
4. **The editor panel**, which expands when the user adds a segment. Its title names the segment type and the current identifier. It contains:
   - for keywords and keys, the [lookup browser](#iconclasslookupbrowser);
   - for named entities, the [name editor](#iconclassnameeditor).

After a pick:

- the editor stays open while further segments of the same type can be added, and the lookup now lists the children of the new identifier;
- after picking a placeholder, it switches to the name editor;
- otherwise it closes.

### API

| member              | kind                  | default       | meaning                                                                                                                     |
| ------------------- | --------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `id`                | `model<string>`       | `''`          | the identifier being built. Set it to start from an existing identifier. When empty, the builder starts from the first root |
| `language`          | `model<string>`       | `'en'`        | the language for texts and lookups                                                                                          |
| `sort`              | input `IcoLookupSort` | `'Hierarchy'` | the initial lookup sort. Users can toggle relevance in the lookup                                                           |
| `expandRefs`        | input                 | `false`       | when a text matches nothing, search the keywords the thesaurus links it to instead                                          |
| `wikidata`          | input                 | `false`       | show the Wikidata labels of `wd:Q…` values in texts                                                                         |
| `pageSize`          | input                 | `20`          | the initial page size of lookup results                                                                                     |
| `debounceMs`        | input                 | `300`         | how long to wait after the user stops typing before looking up, in ms                                                       |
| `hasAccept`         | input                 | `false`       | show the accept button. Use it when the builder serves to get an identifier, e.g. in a dialog                               |
| `shortcuts`         | input                 | `true`        | enable the keyboard shortcuts                                                                                               |
| `idAccept`          | output                |               | emits `IconclassBuilderResult` when the user clicks accept                                                                  |
| `editing`           | signal                | `null`        | the type of segment being added: `'Notation'`, `'Key'`, `'Name'` or `null`                                                  |
| `startAdding(mode)` | method                |               | open the editor for the specified type of segment, if it can be added                                                       |
| `reset()`           | method                |               | ask for confirmation, then go back to the root class                                                                        |
| `accept()`          | method                |               | emit `idAccept` if the identifier is valid                                                                                  |

`IconclassBuilderResult` contains:

- `id`: the normalized identifier;
- `text`: its full label;
- `language`: the language of that label;
- `parsed`: the `IcoParsedNotation`, with its segments.

Setting `id` from the parent re-parses it at once. If that identifier is invalid, the builder shows the error and the segments of its longest valid part, and no segments can be added until the user deletes segments or resets. Compound identifiers (with `:`) cannot be edited in the builder.

### Keyboard Shortcuts

| shortcut      | action           |
| ------------- | ---------------- |
| `Alt+Shift+W` | add keyword      |
| `Alt+Shift+K` | add key          |
| `Alt+Shift+N` | add named entity |

Plain `Alt` combinations are avoided because browsers use some of them, such as `Alt+D` and `Alt+E`. The shortcuts are listened to on the whole document, so that they work wherever the focus is. If a page hosts more than one builder, enable them on one builder only. The add buttons declare them in `aria-keyshortcuts`.

## IconclassLookupBrowser

Selector: `iconclass-lookup-browser`.

A paged browser of the notations or keys that can be added to an identifier. The builder uses it, but it works on its own too.

- With no text, it lists the direct children of `id`, so users can browse without typing.
- Typing any part of a label searches all the descendants, after the debounce time. Previous requests are canceled, so results are never stale.
- The text is cleared and the paging restarts from page 1 whenever `id` or `type` changes.
- The relevance toggle sorts by relevance instead of by hierarchy, and shows each entry's score.
- When the thesaurus expansion was used, a notice lists the terms that were searched instead.
- Each row has a pick button, the label (with badges for placeholders, the number of children, and whether keys apply), and the resulting ID. Double-clicking a row picks it too.

| member                          | kind                  | default        | meaning                                                         |
| ------------------------------- | --------------------- | -------------- | --------------------------------------------------------------- |
| `id`                            | input (required)      |                | the identifier that defines the lookup context                  |
| `type`                          | input `IcoLookupType` | `'Notation'`   | look up notations or keys                                       |
| `language`                      | input                 | `'en'`         | the language for texts and matching                             |
| `sort`                          | input `IcoLookupSort` | `'Hierarchy'`  | the initial sort                                                |
| `expandRefs`                    | input                 | `false`        | use the thesaurus when nothing is found                         |
| `wikidata`                      | input                 | `false`        | show Wikidata labels                                            |
| `pageSize`                      | input                 | `20`           | the initial page size                                           |
| `pageSizeOptions`               | input                 | `[10, 20, 50]` | the page sizes users can choose                                 |
| `debounceMs`                    | input                 | `300`          | the typing debounce, in ms                                      |
| `disabled`                      | input                 | `false`        | disable picking                                                 |
| `entryPick`                     | output                |                | emits the picked `IcoLookupEntry`. Its `notation` is the new ID |
| `clear()`, `focus()`, `retry()` | methods               |                | clear the text, focus the textbox, reload the page              |

The search textbox gets the focus when the component is rendered.

## IconclassNameEditor

Selector: `iconclass-name-editor`.

A textbox for the name that fills a placeholder, with cancel and accept buttons. Enter accepts.

- The label is the hint found in the placeholder's text, e.g. `with NAME`, or `col NOME` in Italian.
- Below the field, a preview shows the resulting identifier.
- The name is trimmed and its internal whitespace is collapsed. It is invalid if it is empty, longer than 100 characters, contains `(` or `)`, or starts with `+`.
- A Wikidata ID like `wd:Q42` is a valid name. With `wikidata` enabled, its label is shown in texts.

| member            | kind   | meaning                                                         |
| ----------------- | ------ | --------------------------------------------------------------- |
| `notation`        | input  | the notation with the placeholder to fill, used for the preview |
| `placeholderText` | input  | the placeholder's text, used for the hint                       |
| `nameAccept`      | output | emits the normalized name                                       |
| `editorCancel`    | output | emitted when the user cancels                                   |

To build the new identifier from the accepted name, use `fillIconclassPlaceholder(notation, name)` from `@myrmidon/iconclass-api`.

## Usage

As a page:

```ts
import { IconclassBuilder, IconclassBuilderResult } from '@myrmidon/iconclass-builder';

@Component({
  imports: [IconclassBuilder],
  template: `<iconclass-builder [(id)]="id" [(language)]="language" [expandRefs]="true" />`,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    iconclass-builder {
      flex: 1 1 auto;
      min-height: 0;
    }
  `,
})
export class BuilderPage {
  public readonly id = signal('');
  public readonly language = signal('en');
}
```

As a picker in a dialog. Show the accept button and close the dialog with the result:

```ts
@Component({
  imports: [IconclassBuilder, MatDialogContent],
  template: `
    <mat-dialog-content class="content">
      <iconclass-builder [id]="data.id ?? ''" [hasAccept]="true" (idAccept)="ref.close($event)" />
    </mat-dialog-content>
  `,
  styles: `
    .content {
      height: 80vh;
      display: flex;
      flex-direction: column;
    }
    iconclass-builder {
      flex: 1 1 auto;
      min-height: 0;
    }
  `,
})
export class IconclassPickerDialog {
  public readonly ref = inject(MatDialogRef<IconclassPickerDialog, IconclassBuilderResult>);
  public readonly data = inject<{ id?: string }>(MAT_DIALOG_DATA);
}
```

The builder fills its container. The segment list and the editor panel share the height, and their tables scroll. Give the component a height or a flex size. The toolbar wraps on narrow screens.

## Theming

The component uses only Material 3 system tokens (`--mat-sys-*`). In addition to the properties listed in [@myrmidon/iconclass-ui](../iconclass-ui/README.md#theming), you can override:

| property                       | default                           | used by                               |
| ------------------------------ | --------------------------------- | ------------------------------------- |
| `--iconclass-root-field-width` | `260px`                           | the root class selector               |
| `--iconclass-current-bg`       | `--mat-sys-surface-container`     | the box of the identifier being built |
| `--iconclass-editor-bg`        | `--mat-sys-surface-container-low` | the editor panel                      |

## Development

```bash
pnpm ng build @myrmidon/iconclass-builder
pnpm ng test @myrmidon/iconclass-builder --watch=false
```

Build `@myrmidon/iconclass-api` and `@myrmidon/iconclass-ui` first. The tests use a fake `IconclassService` and an auto-confirming `DialogService`, so they need no API.
