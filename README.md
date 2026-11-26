# Iconclass Shell

Angular libraries for parsing and building [Iconclass](https://iconclass.org) identifiers, and a demo shell app for them. The libraries consume the Iconclass API, which serves the Iconclass data in all the imported languages.

## Projects

| project                                                                      | content                                                                                                        |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [@myrmidon/iconclass-api](projects/myrmidon/iconclass-api/README.md)         | models, the API service, and notation helpers (validating names, filling placeholders, what can be added next) |
| [@myrmidon/iconclass-ui](projects/myrmidon/iconclass-ui/README.md)           | shared components: segment list, language picker, notation view                                                |
| [@myrmidon/iconclass-parser](projects/myrmidon/iconclass-parser/README.md)   | the parser component                                                                                           |
| [@myrmidon/iconclass-builder](projects/myrmidon/iconclass-builder/README.md) | the builder component, with its lookup browser and name editor                                                 |
| `iconclass-shell` (`src/`)                                                   | the demo app: one page for the builder and one for the parser, each with its settings                          |

The dependencies between the libraries are:

```txt
iconclass-api  ←  iconclass-ui  ←  iconclass-parser
                               ←  iconclass-builder (also uses @myrmidon/ngx-mat-tools)
```

All the components are standalone, `OnPush`, zoneless and signal-based. They load data through `rxResource` and use Signal Forms. They use only Material 3 system tokens, so they follow both light and dark themes. Data components fill the space available to them.

## Builder

The builder assists users in building an Iconclass identifier by looking up the Iconclass database.

1. Users pick one of the root classes (0-9) and a language. The root is always the first segment.
2. They add segments one at a time:
   - **keywords** (notations): they type any part of a label and, after a short debounce, get a paged list of the matching entries below the current identifier. With no text, the list shows the direct children, so users can also browse;
   - **keys**: they are looked up the same way, among the keys that apply to the current identifier;
   - **named entities**: they fill a `(...)` placeholder with a name, e.g. `11H(...)` → `11H(MY SAINT)`, or with a Wikidata ID such as `wd:Q676555`.
3. Each pick replaces the identifier with the picked entry's notation. The segment list, the full label and the available actions all follow from parsing the new identifier.
4. Users can delete a segment with the segments after it, or reset to the root class. Both ask for confirmation.

The builder can start from an existing identifier. An optional accept button emits the built identifier, so the builder can serve as a picker, e.g. in a dialog. See the [builder README](projects/myrmidon/iconclass-builder/README.md).

## Parser

The parser splits an identifier, single or compound (joined by `:`), into its segments, and lists them with their labels in the selected language. For an invalid identifier, it shows the error and the segments of its longest valid part. See the [parser README](projects/myrmidon/iconclass-parser/README.md).

## Running the Demo

1. Start the Iconclass API. By default the shell expects it at `http://localhost:5299/api/`. See the API's `DEVELOPER.md` for importing the data. The API's CORS policy allows `http://localhost:4200` by default.
2. Build the libraries, then serve the app:

   ```bash
   pnpm install
   pnpm build:libs
   pnpm start
   ```

3. Open `http://localhost:4200`, then use the **builder** and **parser** links in the toolbar.

The app reads its settings at runtime from [public/env.js](public/env.js), so you can change them without rebuilding:

| variable   | meaning                                                          |
| ---------- | ---------------------------------------------------------------- |
| `apiUrl`   | the API base URL. The Iconclass endpoints are under `iconclass/` |
| `version`  | the version shown in the footer                                  |
| `branding` | the toolbar color: `production` (default), `staging` or `dev`    |

## Development

The workspace resolves the `@myrmidon/iconclass-*` imports from `dist` (see `tsconfig.json`). Build the libraries in dependency order whenever you change them, as `pnpm build:libs` does: api, ui, parser, builder.

| command                                                       | action                            |
| ------------------------------------------------------------- | --------------------------------- |
| `pnpm build:libs`                                             | build all the libraries, in order |
| `pnpm build:api`, `build:ui`, `build:parser`, `build:builder` | build a single library            |
| `pnpm build`                                                  | build the app                     |
| `pnpm ng test <project> --watch=false`                        | run a project's tests (Vitest)    |

To publish a library, build it, then run `npm publish` from its folder under `dist/myrmidon/`.
