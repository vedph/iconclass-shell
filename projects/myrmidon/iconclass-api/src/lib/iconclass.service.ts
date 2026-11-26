import { InjectionToken, Service, inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpParameterCodec,
  HttpParams,
} from '@angular/common/http';
import { Observable } from 'rxjs';

import { EnvService } from '@myrmidon/ngx-tools';

import {
  IcoLanguage,
  IcoLookupEntry,
  IcoLookupPage,
  IcoLookupRequest,
  IcoParseResult,
  IconclassStatus,
} from './iconclass.models';

/**
 * The base URL of the Iconclass API endpoints, ending with a slash, e.g.
 * `http://localhost:5299/api/iconclass/`. By default it is the `apiUrl`
 * environment variable (from `env.js`) followed by `iconclass/`.
 */
export const ICONCLASS_API_BASE_URL = new InjectionToken<string>(
  'ICONCLASS_API_BASE_URL',
  {
    providedIn: 'root',
    factory: () => {
      let url = inject(EnvService).get('apiUrl', '') ?? '';
      if (url && !url.endsWith('/')) {
        url += '/';
      }
      return `${url}iconclass/`;
    },
  },
);

/**
 * A strict query parameter codec. Angular's default codec does not encode
 * `+`, which servers decode as a space, while `+` introduces Iconclass keys
 * (e.g. `25F(+12)`).
 */
export class IconclassParameterCodec implements HttpParameterCodec {
  public encodeKey(key: string): string {
    return encodeURIComponent(key);
  }
  public encodeValue(value: string): string {
    return encodeURIComponent(value);
  }
  public decodeKey(key: string): string {
    return decodeURIComponent(key);
  }
  public decodeValue(value: string): string {
    return decodeURIComponent(value);
  }
}

const CODEC = new IconclassParameterCodec();

/**
 * Get a user-friendly message for the specified error got from the
 * Iconclass API.
 * @param error The error.
 * @returns The message.
 */
export function getIconclassErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    // problem details from the API
    const problem = error.error as
      | { title?: string; detail?: string }
      | null
      | undefined;
    switch (error.status) {
      case 0:
        return 'The Iconclass service cannot be reached';
      case 503:
        return (
          [problem?.title, problem?.detail].filter((s) => !!s).join(': ') ||
          'The Iconclass data are not yet available'
        );
      default:
        return (
          problem?.detail ||
          problem?.title ||
          error.message ||
          `Error ${error.status}`
        );
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/**
 * Iconclass API consumer service.
 */
@Service()
export class IconclassService {
  private readonly _http = inject(HttpClient);
  private readonly _baseUrl = inject(ICONCLASS_API_BASE_URL);

  private static setParam(
    params: HttpParams,
    name: string,
    value: string | number | boolean | null | undefined,
  ): HttpParams {
    return value === undefined || value === null || value === ''
      ? params
      : params.set(name, value);
  }

  /**
   * Get the status of the Iconclass data.
   * @returns Status.
   */
  public getStatus(): Observable<IconclassStatus> {
    return this._http.get<IconclassStatus>(`${this._baseUrl}status`);
  }

  /**
   * Get the languages available in the Iconclass data.
   * @returns Languages.
   */
  public getLanguages(): Observable<IcoLanguage[]> {
    return this._http.get<IcoLanguage[]>(`${this._baseUrl}languages`);
  }

  /**
   * Get the root classes.
   * @param language The language for texts.
   * @returns Root entries.
   */
  public getRoots(language?: string): Observable<IcoLookupEntry[]> {
    const params = IconclassService.setParam(
      new HttpParams({ encoder: CODEC }),
      'language',
      language,
    );
    return this._http.get<IcoLookupEntry[]>(`${this._baseUrl}roots`, {
      params,
    });
  }

  /**
   * Parse the specified identifier.
   * @param id The identifier (single or compound).
   * @param language The language for texts.
   * @param wikidata True to show Wikidata labels for `wd:Q...` values.
   * @returns Parse result.
   */
  public parse(
    id: string,
    language?: string,
    wikidata = false,
  ): Observable<IcoParseResult> {
    let params = new HttpParams({ encoder: CODEC }).set('id', id);
    params = IconclassService.setParam(params, 'language', language);
    if (wikidata) {
      params = params.set('wikidata', true);
    }
    return this._http.get<IcoParseResult>(`${this._baseUrl}parse`, {
      params,
    });
  }

  /**
   * Look up the notations or keys which can be appended to the identifier
   * being built.
   * @param request The request.
   * @returns Page of entries.
   */
  public lookup(request: IcoLookupRequest): Observable<IcoLookupPage> {
    let params = new HttpParams({ encoder: CODEC });
    params = IconclassService.setParam(params, 'id', request.id);
    params = IconclassService.setParam(params, 'text', request.text?.trim());
    params = IconclassService.setParam(params, 'type', request.type);
    params = IconclassService.setParam(params, 'language', request.language);
    params = IconclassService.setParam(
      params,
      'directOnly',
      request.directOnly,
    );
    params = IconclassService.setParam(params, 'sort', request.sort);
    if (request.expandRefs) {
      params = params.set('expandRefs', true);
    }
    if (request.wikidata) {
      params = params.set('wikidata', true);
    }
    params = IconclassService.setParam(
      params,
      'pageNumber',
      request.pageNumber,
    );
    params = IconclassService.setParam(params, 'pageSize', request.pageSize);
    return this._http.get<IcoLookupPage>(`${this._baseUrl}lookup`, {
      params,
    });
  }
}
