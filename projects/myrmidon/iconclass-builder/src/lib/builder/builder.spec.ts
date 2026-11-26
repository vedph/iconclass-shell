import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import { DialogService } from '@myrmidon/ngx-mat-tools';
import {
  IcoLookupEntry,
  IcoLookupPage,
  IcoParsedNotation,
  IcoParseResult,
  IconclassService,
} from '@myrmidon/iconclass-api';

import { IconclassBuilder, IconclassBuilderResult } from './builder';

function entry(notation: string, text: string, childCount = 1): IcoLookupEntry {
  return {
    notation,
    code: notation,
    type: 'Notation',
    text,
    textLanguage: 'en',
    distance: 1,
    childCount,
    hasKeys: false,
  };
}

const NOTATIONS: Record<string, IcoParsedNotation> = {
  '1': {
    notation: '1',
    isValid: true,
    hasChildren: true,
    text: 'Religion',
    segments: [{ type: 'Notation', notation: '1', code: '1', step: '1', text: 'Religion' }],
  },
  '11': {
    notation: '11',
    isValid: true,
    hasChildren: true,
    keyCode: '11k',
    text: 'Christian religion',
    segments: [
      { type: 'Notation', notation: '1', code: '1', step: '1', text: 'Religion' },
      { type: 'Notation', notation: '11', code: '11', step: '1', text: 'Christian religion' },
    ],
  },
  '11H(...)': {
    notation: '11H(...)',
    isValid: true,
    hasChildren: true,
    text: 'saints (with NAME)',
    segments: [
      { type: 'Notation', notation: '1', code: '1', step: '1', text: 'Religion' },
      { type: 'Placeholder', notation: '11H(...)', code: '11H(...)', step: '(...)', text: 'saints (with NAME)' },
    ],
  },
};

class FakeIconclassService {
  public parsed: string[] = [];

  public getLanguages(): Observable<unknown> {
    return of([{ code: 'en', sourceCode: 'en', name: 'English' }]);
  }

  public getRoots(): Observable<IcoLookupEntry[]> {
    return of([entry('1', 'Religion'), entry('2', 'Nature')]);
  }

  public parse(id: string, language = 'en'): Observable<IcoParseResult> {
    this.parsed.push(id);
    const n = NOTATIONS[id] ?? {
      notation: id,
      isValid: true,
      hasChildren: false,
      text: id,
      segments: [...NOTATIONS['11'].segments, { type: 'Name', notation: id, code: id, text: id }],
    };
    return of({ input: id, notation: id, language, isValid: true, text: n.text, notations: [n] });
  }

  public lookup(): Observable<IcoLookupPage> {
    return of({ pageNumber: 1, pageSize: 20, pageCount: 1, total: 1, items: [entry('11', 'Christian religion')] });
  }
}

describe('IconclassBuilder', () => {
  let fixture: ComponentFixture<IconclassBuilder>;
  let builder: IconclassBuilder;
  let service: FakeIconclassService;

  beforeEach(async () => {
    service = new FakeIconclassService();
    await TestBed.configureTestingModule({
      imports: [IconclassBuilder],
      providers: [
        { provide: IconclassService, useValue: service },
        { provide: DialogService, useValue: { confirm: () => of(true) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(IconclassBuilder);
    builder = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should start from the first root', () => {
    expect(builder.id()).toBe('1');
    expect(builder.started()).toBe(false);
    expect(builder.options()).toEqual({ notation: true, key: false, name: false });
  });

  it('should append a picked entry and lock root and language', async () => {
    builder.startAdding('Notation');
    builder.onPick(entry('11', 'Christian religion'));
    await fixture.whenStable();
    expect(builder.id()).toBe('11');
    expect(builder.started()).toBe(true);
    expect(builder.shown()?.segments.length).toBe(2);
    expect(builder.canAdd('Key')).toBe(true);
    // keyword editing still possible: editor stays open
    expect(builder.editing()).toBe('Notation');
  });

  it('should switch to the name editor after picking a placeholder', async () => {
    builder.onPick({ ...entry('11H(...)', 'saints (with NAME)'), type: 'Placeholder' });
    await fixture.whenStable();
    expect(builder.editing()).toBe('Name');
    expect(builder.canAdd('Name')).toBe(true);

    builder.onNameAccept('  MY   SAINT ');
    await fixture.whenStable();
    expect(builder.id()).toBe('11H(MY SAINT)');
    expect(builder.editing()).toBeNull();
  });

  it('should delete a segment with the segments after it', async () => {
    builder.id.set('11');
    await fixture.whenStable();
    builder.onSegmentDelete({ index: 1, segment: NOTATIONS['11'].segments[1] });
    await fixture.whenStable();
    expect(builder.id()).toBe('1');
  });

  it('should reset to the root and emit accepted IDs', async () => {
    let result: IconclassBuilderResult | undefined;
    builder.idAccept.subscribe((r) => (result = r));
    builder.id.set('11');
    await fixture.whenStable();
    builder.accept();
    expect(result?.id).toBe('11');
    expect(result?.text).toBe('Christian religion');

    builder.reset();
    await fixture.whenStable();
    expect(builder.id()).toBe('1');
  });

  it('should handle shortcuts', async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', altKey: true, shiftKey: true }));
    expect(builder.editing()).toBe('Notation');
    // keys not available for root 1
    builder.editing.set(null);
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK', altKey: true, shiftKey: true }));
    expect(builder.editing()).toBeNull();
  });
});
