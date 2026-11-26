# @myrmidon/iconclass-parser

An Iconclass identifier parser component. The user types an identifier, single or compound (joined by `:`), and gets all its segments with their labels in the selected language.

Peer dependencies: `@angular/common`, `@angular/core`, `@angular/forms`, `@angular/material`, `@myrmidon/iconclass-api`, `@myrmidon/iconclass-ui` and `rxjs`. See [@myrmidon/iconclass-api](../iconclass-api/README.md#setup) for setting up `HttpClient` and the API URL.

## IconclassParser

Selector: `iconclass-parser`.

The component is laid out from top to bottom:

1. **Toolbar**: the identifier textbox (with a clear button), the parse button (or press Enter), and a [language picker](../iconclass-ui/README.md#iconclasslanguagepicker).
2. **Result**:
   - for a compound identifier, the whole identifier with its full label;
   - for each notation, its highlighted notation and label, any error, and its [segment list](../iconclass-ui/README.md#iconclasssegmentlist) (read-only).

Behavior:

- Changing the language parses the identifier again.
- An invalid identifier shows its error and the segments of its longest valid part. For example, `71H79999` shows "Notation not found" with the segments of `71H7`.
- API errors, such as `503` while the API is seeding, appear as a message with a retry button.

| member     | kind            | default | meaning                                                                                                                            |
| ---------- | --------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | `model<string>` | `''`    | the identifier. Setting it from the parent fills the textbox and parses it immediately. It is updated whenever the user parses one |
| `language` | `model<string>` | `'en'`  | the language for texts                                                                                                             |
| `wikidata` | input           | `false` | show the Wikidata labels of `wd:Q…` values in texts, e.g. `11H(wd:Q676555)`                                                        |
| `parsed`   | output          |         | emits the `IcoParseResult` of each parse                                                                                           |
| `clear()`  | method          |         | clear the identifier and the result                                                                                                |
| `retry()`  | method          |         | parse the current identifier again                                                                                                 |

The identifier field is a Signal Form: it is required and can be at most 500 characters long.

## Usage

```ts
import { IconclassParser } from '@myrmidon/iconclass-parser';

@Component({
  imports: [IconclassParser],
  template: `
    <iconclass-parser
      [(id)]="id"
      [(language)]="language"
      [wikidata]="true"
      (parsed)="onParsed($event)"
    />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    iconclass-parser {
      flex: 1 1 auto;
      min-height: 0;
    }
  `,
})
export class MyPage {
  public readonly id = signal('25F23(LION)(+12)');
  public readonly language = signal('en');

  public onParsed(result: IcoParseResult): void {
    console.log(result.isValid, result.text);
  }
}
```

The component fills its container: the result area scrolls, and each segment table expands to the available space. Give the component a height or a flex size, as above.

## Development

```bash
pnpm ng build @myrmidon/iconclass-parser
pnpm ng test @myrmidon/iconclass-parser --watch=false
```

Build `@myrmidon/iconclass-api` and `@myrmidon/iconclass-ui` first.
