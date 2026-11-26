# @myrmidon/iconclass-ui

Components shared by the Iconclass parser and builder. You can also use them on their own, e.g. to show the breadcrumb of a stored identifier.

- [IconclassSegmentList](#iconclasssegmentlist)
- [IconclassLanguagePicker](#iconclasslanguagepicker)
- [IconclassNotationView](#iconclassnotationview)
- [Segment Type Information](#segment-type-information)
- [Theming](#theming)

All the components are standalone, `OnPush` and signal-based. They work without zone.js.

Peer dependencies: `@angular/cdk`, `@angular/common`, `@angular/core`, `@angular/material`, `@myrmidon/iconclass-api` and `rxjs`. The components use Material Symbols icons: load the `Material Symbols Outlined` font in your `index.html`.

## IconclassSegmentList

Selector: `iconclass-segment-list`.

A table of the segments of a parsed notation, i.e. its breadcrumb. It has these columns:

- **type**: notation, placeholder, name or key. It also flags free (non-official) values and variant steps (doubled letters).
- **step**: what the segment adds to the previous one.
- **code**: the data entry the segment was resolved from. Its tooltip shows the segment's full notation.
- **label**: the text. A Wikidata label appears next to its ID when available. Texts that fell back to another language are flagged.

Optionally, each row has a delete button. Deleting a segment means deleting it **with all the segments after it**.

| input               | type                    | default | meaning                                                                   |
| ------------------- | ----------------------- | ------- | ------------------------------------------------------------------------- |
| `segments`          | `readonly IcoSegment[]` | `[]`    | the segments, usually `IcoParsedNotation.segments`                        |
| `deletable`         | `boolean`               | `false` | show a delete button in each row                                          |
| `minDeletableIndex` | `number`                | `1`     | the first row that can be deleted. The default keeps the root class       |
| `language`          | `string`                | none    | the requested language. When set, texts from another language are flagged |
| `disabled`          | `boolean`               | `false` | disable the delete buttons, e.g. while busy                               |

| output          | payload                         | meaning                                                                        |
| --------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| `segmentDelete` | `IconclassSegmentDeleteRequest` | the user clicked delete: `{ index, segment }`. The parent confirms and deletes |

To delete segment `index`, set the identifier back to `segments[index - 1].notation`:

```html
<iconclass-segment-list
  [segments]="parsed()?.segments ?? []"
  [language]="language()"
  [deletable]="true"
  (segmentDelete)="id.set(parsed()!.segments[$event.index - 1].notation)"
/>
```

The component fills its container, and its table scrolls with a sticky header. Give it a height or a flex size.

## IconclassLanguagePicker

Selector: `iconclass-language-picker`.

A Material select listing the languages actually imported in the Iconclass database, from `GET languages`. When the selected language is not available, it switches to English, or to the first available language if there is no English.

| member     | kind            | default      | meaning                                                      |
| ---------- | --------------- | ------------ | ------------------------------------------------------------ |
| `language` | `model<string>` | `'en'`       | the selected language code; supports `[(language)]`          |
| `disabled` | input           | `false`      | disable the selector                                         |
| `label`    | input           | `'Language'` | the field label                                              |
| `reload()` | method          |              | reload the languages, e.g. once the API has finished seeding |

```html
<iconclass-language-picker [(language)]="language" [disabled]="started()" />
```

If the languages cannot be loaded, a message is shown under the field. This happens, for example, with `503` while the API is still seeding.

## IconclassNotationView

Selector: `iconclass-notation-view`.

A highlighted notation followed by its full label, with an optional button to copy the notation.

| input         | type             | default         | meaning                                  |
| ------------- | ---------------- | --------------- | ---------------------------------------- |
| `notation`    | `string \| null` | none            | the notation                             |
| `text`        | `string \| null` | none            | its full label                           |
| `invalid`     | `boolean`        | `false`         | highlight the notation with error colors |
| `copyable`    | `boolean`        | `true`          | show the copy-to-clipboard button        |
| `placeholder` | `string`         | `'No notation'` | the text shown when there is no notation |

```html
<iconclass-notation-view [notation]="n.notation" [text]="n.text" [invalid]="!n.isValid" />
```

## Segment Type Information

For your own displays of segment or lookup entry types:

- `ICONCLASS_SEGMENT_TYPES`: a map from `IcoSegmentType` to `{ label, icon }`, where `icon` is a Material Symbols name. For example, `Key` maps to `{ label: 'key', icon: 'key' }`.
- `getIconclassSegmentTypeInfo(type)`: the same lookup, with a fallback for unknown types.

## Theming

The components use only Material 3 system tokens (`--mat-sys-*`), so they follow your light or dark theme. You can override these custom properties:

| property                            | default                                  | used by                           |
| ----------------------------------- | ---------------------------------------- | --------------------------------- |
| `--iconclass-mono-font`             | `"Roboto Mono", ui-monospace, monospace` | notations, steps and codes        |
| `--iconclass-table-bg`              | `--mat-sys-surface`                      | segment list background           |
| `--iconclass-notation-bg`           | `--mat-sys-primary-container`            | the notation in the notation view |
| `--iconclass-notation-color`        | `--mat-sys-on-primary-container`         | the notation in the notation view |
| `--iconclass-language-picker-width` | `160px`                                  | language picker width             |

## Development

```bash
pnpm ng build @myrmidon/iconclass-ui
pnpm ng test @myrmidon/iconclass-ui --watch=false
```

Build `@myrmidon/iconclass-api` first.
