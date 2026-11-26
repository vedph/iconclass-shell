import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import { IcoParseResult, IconclassService } from '@myrmidon/iconclass-api';

import { IconclassParser } from './parser';

class FakeIconclassService {
  public calls: { id: string; language?: string }[] = [];

  public getLanguages(): Observable<unknown> {
    return of([
      { code: 'en', sourceCode: 'en', name: 'English' },
      { code: 'it', sourceCode: 'it', name: 'Italian' },
    ]);
  }

  public parse(id: string, language = 'en'): Observable<IcoParseResult> {
    this.calls.push({ id, language });
    const parts = id.split(':');
    return of({
      input: id,
      notation: id,
      language,
      isValid: true,
      text: id,
      notations: parts.map((p) => ({
        notation: p,
        isValid: true,
        hasChildren: false,
        text: p,
        segments: [{ type: 'Notation' as const, notation: p, code: p, step: p, text: p }],
      })),
    });
  }
}

describe('IconclassParser', () => {
  let fixture: ComponentFixture<IconclassParser>;
  let service: FakeIconclassService;
  let host: HTMLElement;

  beforeEach(async () => {
    service = new FakeIconclassService();
    await TestBed.configureTestingModule({
      imports: [IconclassParser],
      providers: [{ provide: IconclassService, useValue: service }],
    }).compileComponents();
    fixture = TestBed.createComponent(IconclassParser);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should parse an ID set by the parent, and again on language change', async () => {
    fixture.componentRef.setInput('id', '1:2');
    await fixture.whenStable();
    expect(service.calls).toEqual([{ id: '1:2', language: 'en' }]);
    expect(host.querySelectorAll('iconclass-segment-list').length).toBe(2);
    expect(host.querySelector('input')!.value).toBe('1:2');

    fixture.componentInstance.language.set('it');
    await fixture.whenStable();
    expect(service.calls.at(-1)).toEqual({ id: '1:2', language: 'it' });
  });

  it('should parse the typed ID on submit', async () => {
    let parsed: IcoParseResult | undefined;
    fixture.componentInstance.parsed.subscribe((r) => (parsed = r));
    const input = host.querySelector('input')!;
    input.value = ' 71H7 ';
    input.dispatchEvent(new Event('input'));
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(fixture.componentInstance.id()).toBe('71H7');
    expect(parsed?.notation).toBe('71H7');
  });
});
