import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IconclassNameEditor } from './name-editor';

describe('IconclassNameEditor', () => {
  let fixture: ComponentFixture<IconclassNameEditor>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [IconclassNameEditor] }).compileComponents();
    fixture = TestBed.createComponent(IconclassNameEditor);
    fixture.componentRef.setInput('notation', '11H(...)');
    fixture.componentRef.setInput('placeholderText', 'saints (with NAME)');
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  async function type(value: string): Promise<void> {
    const input = host.querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('should show the hint and preview the normalized result', async () => {
    expect(host.querySelector('mat-label')?.textContent).toContain('with NAME');
    await type('  MY   SAINT ');
    expect(host.querySelector('.preview code')?.textContent).toBe('11H(MY SAINT)');
  });

  it('should emit the normalized name on submit', async () => {
    let name: string | undefined;
    fixture.componentInstance.nameAccept.subscribe((n) => (name = n));
    await type('  MY   SAINT ');
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(name).toBe('MY SAINT');
  });

  it('should reject brackets', async () => {
    let name: string | undefined;
    fixture.componentInstance.nameAccept.subscribe((n) => (name = n));
    await type('A (B)');
    expect(fixture.componentInstance.form.name().invalid()).toBe(true);
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(name).toBeUndefined();
  });
});
