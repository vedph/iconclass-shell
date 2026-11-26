import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IcoSegment } from '@myrmidon/iconclass-api';

import { IconclassSegmentDeleteRequest, IconclassSegmentList } from './segment-list';

const SEGMENTS: IcoSegment[] = [
  { type: 'Notation', notation: '1', code: '1', step: '1', text: 'Religion', textLanguage: 'en' },
  { type: 'Notation', notation: '11', code: '11', step: '1', text: 'christliche Religion', textLanguage: 'de' },
  { type: 'Placeholder', notation: '11H(...)', code: '11H(...)', step: '(...)', text: 'saints', textLanguage: 'de' },
];

describe('IconclassSegmentList', () => {
  let fixture: ComponentFixture<IconclassSegmentList>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [IconclassSegmentList] }).compileComponents();
    fixture = TestBed.createComponent(IconclassSegmentList);
    fixture.componentRef.setInput('segments', SEGMENTS);
    fixture.componentRef.setInput('language', 'de');
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should render one row per segment, read-only by default', () => {
    expect(host.querySelectorAll('tr.mat-mdc-row').length).toBe(3);
    expect(host.querySelectorAll('button').length).toBe(0);
    // fallback language marked
    expect(host.querySelectorAll('.badge.lang').length).toBe(1);
  });

  it('should emit delete requests except for the root', async () => {
    fixture.componentRef.setInput('deletable', true);
    await fixture.whenStable();
    const buttons = host.querySelectorAll<HTMLButtonElement>('button');
    expect(buttons.length).toBe(2);

    let request: IconclassSegmentDeleteRequest | undefined;
    fixture.componentInstance.segmentDelete.subscribe((r) => (request = r));
    buttons[1].click();
    expect(request?.index).toBe(2);
    expect(request?.segment.notation).toBe('11H(...)');
  });
});
