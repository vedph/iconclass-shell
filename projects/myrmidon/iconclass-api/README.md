# @myrmidon/iconclass-api

Models, API service and notation helpers for the [Iconclass API](https://github.com/vedph/iconclass) (`/api/iconclass/*`). This library has no UI. All the other Iconclass libraries depend on it.

- [Setup](#setup)
- [IconclassService](#iconclassservice)
- [Models](#models)
- [Notation Helpers](#notation-helpers)
- [Errors](#errors)

## Setup

Install the package with its peer dependencies (`@angular/common`, `@angular/core`, `@myrmidon/ngx-tools`, `rxjs`), then provide `HttpClient`:

```ts
// app.config.ts
import { provideHttpClient, withFetch } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withFetch())],
};
```

### API Base URL

The service calls `<base URL>status`, `<base URL>parse` and so on. The base URL comes from the `ICONCLASS_API_BASE_URL` injection token. By default it is the `apiUrl` environment variable read by `EnvService` (from `env.js`), followed by `iconclass/`:

```js
// public/env.js, loaded by index.html with <script src="env.js"></script>
window.__env.apiUrl = 'http://localhost:5299/api/';
// → requests go to http://localhost:5299/api/iconclass/...
```

To use another URL, provide the token yourself. It must end with a slash:

```ts
import { ICONCLASS_API_BASE_URL } from '@myrmidon/iconclass-api';

providers: [{ provide: ICONCLASS_API_BASE_URL, useValue: 'https://example.org/api/iconclass/' }];
```

The API must allow your origin through CORS. For the Iconclass API, set its `AllowedOrigins` setting; it defaults to `http://localhost:4200`.

## IconclassService

`IconclassService` is a root singleton. Its methods return cold `Observable`s, so they fit `rxResource`:

```ts
private readonly _service = inject(IconclassService);

private readonly _parse = rxResource({
  params: () => ({ id: this.id(), language: this.language() }),
  stream: ({ params }) => this._service.parse(params.id, params.language),
});
```

| method                                   | endpoint        | returns                                       |
| ---------------------------------------- | --------------- | --------------------------------------------- |
| `getStatus()`                            | `GET status`    | `IconclassStatus`: whether the data are ready |
| `getLanguages()`                         | `GET languages` | `IcoLanguage[]`: the imported languages       |
| `getRoots(language?)`                    | `GET roots`     | `IcoLookupEntry[]`: the root classes (0-9)    |
| `parse(id, language?, wikidata = false)` | `GET parse`     | `IcoParseResult`                              |
| `lookup(request: IcoLookupRequest)`      | `GET lookup`    | `IcoLookupPage`: a page of `IcoLookupEntry`   |

Notes:

- Empty or null parameters are not sent, so the API applies its defaults (language `en`, page 1 of 20, hierarchical sort).
- Query values are encoded with `IconclassParameterCodec`, which encodes every reserved character. Angular's default codec leaves `+` unencoded, and servers decode it as a space. That would break every key, since keys start with `+`, as in `25F(+12)`. Use this codec if you call the API with your own `HttpParams`.
- `parse` always succeeds (`200`) for any identifier: whether it is valid is in the result.
- `lookup` fails with `400` when `request.id` is not a valid identifier.
- Every endpoint except `status` fails with `503` while the API is still creating its database.

### Lookup Request

| property                 | default     | meaning                                                                                                       |
| ------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------- |
| `id`                     | none        | the identifier built so far. Without it, the whole tree is searched (or the roots are returned, if no text)   |
| `text`                   | none        | any part of the label to find. It is matched ignoring case and diacritics, so `lowe` finds `Löwe`             |
| `type`                   | `Notation`  | `Notation` for notations below `id`, `Key` for the keys applicable to `id`                                    |
| `language`               | `en`        | the language of texts and matching. Missing texts fall back to English                                        |
| `directOnly`             | auto        | children only (`true`) or all descendants (`false`). If not set: children without text, descendants with text |
| `sort`                   | `Hierarchy` | `Hierarchy` (by distance, then tree order) or `Relevance` (best whole-word matches first; needs `text`)       |
| `expandRefs`             | `false`     | when nothing matches `text`, search the keywords the thesaurus links it to instead                            |
| `wikidata`               | `false`     | show the Wikidata labels of `wd:Q…` bracket values in texts                                                   |
| `pageNumber`, `pageSize` | 1, 20       | the page; the size can be up to 100                                                                           |

The `notation` of each returned entry is **the new identifier if the user picks that entry**. It replaces `id`; do not append it to `id`.

## Models

The enumerations are string unions, matching the JSON returned by the API:

- `IcoSegmentType`: `'Notation' | 'Placeholder' | 'Name' | 'Key'`.
- `IcoLookupType`: `'Notation' | 'Key'`.
- `IcoLookupSort`: `'Hierarchy' | 'Relevance'`.
- `IconclassState`: `'Initializing' | 'Seeding' | 'Ready' | 'Unavailable' | 'Failed'`.

| model               | content                                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IcoLanguage`       | `code` (BCP 47), `sourceCode` (the code used in the data files, e.g. `cz`), `name`                                                                                                             |
| `IcoParseResult`    | `input`, normalized `notation`, `language`, syntax `error`, `isValid`, full `text`, and `notations` (more than one for compounds joined by `:`)                                                |
| `IcoParsedNotation` | `notation`; `base`, `bracket` and `key` parts; `keyCode` (set when keys can be added); `isValid`, `error`, `text`, `hasChildren`; and `segments`, those of the longest valid part when invalid |
| `IcoSegment`        | `type`, `notation` (the ID up to this segment), `code`, `step`, `value`, `valueLabel`, `text`, `textLanguage`, `isVariant`, `isFreeValue`                                                      |
| `IcoLookupEntry`    | `notation` (the new ID), `code`, `type`, `value`, `text`, `textLanguage`, `distance`, `childCount`, `hasKeys`, `score` (relevance sort only), `expandedTerms` (when the thesaurus was used)    |
| `IcoLookupPage`     | `DataPage<IcoLookupEntry>`: `pageNumber`, `pageSize`, `pageCount`, `total`, `items`                                                                                                            |
| `IconclassStatus`   | `state`, `message`, `since`, and the imported data's `metadata`                                                                                                                                |

## Notation Helpers

These are pure functions with no Angular dependencies. They implement the rules a builder needs on the client side.

| helper                                     | purpose                                                                                                                                                                                                   |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ICO_PLACEHOLDER`                          | `(...)`, the bracket placeholder                                                                                                                                                                          |
| `ICO_MAX_NAME_LENGTH`                      | 100, the maximum length of a typed name                                                                                                                                                                   |
| `normalizeIconclassName(name)`             | trims the name and collapses internal whitespace into single spaces                                                                                                                                       |
| `getIconclassNameError(name)`              | validates a normalized name: it is required, at most 100 characters, has no `(` or `)`, and does not start with `+` (which would make it a key). Returns the error message or `null`                      |
| `fillIconclassPlaceholder(notation, name)` | replaces the last `(...)` with the normalized name: `11H(...)` + `MY SAINT` = `11H(MY SAINT)`, and `11H(...)59` gives `11H(MY SAINT)59`. Returns `null` if there is no placeholder or the name is invalid |
| `getIconclassBuildOptions(parsed)`         | tells which segments can be added to a parsed notation (see below)                                                                                                                                        |
| `getIconclassPlaceholderHint(text)`        | gets the name hint from a placeholder's text: `with NAME` from `saints (with NAME)`                                                                                                                       |

`getIconclassBuildOptions` returns `{ notation, key, name }`, all `false` for an invalid notation:

- `notation`: the node has children and the notation has no key. No notations can follow a key.
- `key`: the node has a key code. Keys can be refined further, e.g. `(+1)` → `(+12)`.
- `name`: the notation still contains a `(...)` placeholder.

## Errors

`getIconclassErrorMessage(error: unknown)` turns an error into a message for users:

- network failure (status 0): "The Iconclass service cannot be reached";
- `503`: the problem title and detail from the API, e.g. "Iconclass data not available (Seeding)";
- other HTTP errors: the problem detail or title;
- other errors: their message.

## Development

```bash
pnpm ng build @myrmidon/iconclass-api
pnpm ng test @myrmidon/iconclass-api --watch=false
```

Build this library first: the workspace resolves `@myrmidon/*` imports from `dist`.
