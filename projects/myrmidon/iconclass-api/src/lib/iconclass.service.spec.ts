import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { ICONCLASS_API_BASE_URL, IconclassService } from './iconclass.service';

describe('IconclassService', () => {
  let service: IconclassService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ICONCLASS_API_BASE_URL, useValue: 'http://test/api/iconclass/' },
      ],
    });
    service = TestBed.inject(IconclassService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('parse should encode + in keys', () => {
    service.parse('25F23(LION)(+12)', 'en').subscribe();
    const req = http.expectOne((r) => r.url === 'http://test/api/iconclass/parse');
    expect(req.request.urlWithParams).toContain('id=25F23(LION)(%2B12)');
    expect(req.request.urlWithParams).not.toContain('wikidata');
    req.flush({});
  });

  it('lookup should omit empty params and send options', () => {
    service
      .lookup({
        id: '71H',
        text: '  ',
        type: 'Key',
        sort: 'Relevance',
        expandRefs: true,
        pageNumber: 2,
        pageSize: 10,
      })
      .subscribe();
    const req = http.expectOne((r) => r.url === 'http://test/api/iconclass/lookup');
    const p = req.request.params;
    expect(p.get('id')).toBe('71H');
    expect(p.has('text')).toBe(false);
    expect(p.get('type')).toBe('Key');
    expect(p.get('sort')).toBe('Relevance');
    expect(p.get('expandRefs')).toBe('true');
    expect(p.has('wikidata')).toBe(false);
    expect(p.get('pageNumber')).toBe('2');
    req.flush({ pageNumber: 2, pageSize: 10, pageCount: 0, total: 0, items: [] });
  });
});
