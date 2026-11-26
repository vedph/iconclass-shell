import { Component, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormField, FormRoot, form, max, min, required } from '@angular/forms/signals';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatTooltip } from '@angular/material/tooltip';

import { IcoLookupSort } from '@myrmidon/iconclass-api';
import { IconclassBuilder, IconclassBuilderResult } from '@myrmidon/iconclass-builder';

interface BuilderSettings {
  hasAccept: boolean;
  sort: IcoLookupSort;
  expandRefs: boolean;
  wikidata: boolean;
  shortcuts: boolean;
  pageSize: number;
  debounceMs: number;
}

@Component({
  selector: 'app-builder-demo',
  imports: [
    FormField,
    FormRoot,
    IconclassBuilder,
    JsonPipe,
    MatButton,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSlideToggle,
    MatTooltip,
  ],
  templateUrl: './builder-demo.html',
  styleUrl: './builder-demo.scss',
})
export class BuilderDemo {
  /**
   * The ID being built (two-way bound to the builder).
   */
  public readonly id = signal('');

  public readonly language = signal('en');

  public readonly accepted = signal<IconclassBuilderResult | null>(null);

  public readonly settingsOpen = signal(true);

  public readonly settings = signal<BuilderSettings>({
    hasAccept: true,
    sort: 'Hierarchy',
    expandRefs: true,
    wikidata: false,
    shortcuts: true,
    pageSize: 20,
    debounceMs: 300,
  });

  public readonly settingsForm = form(this.settings, (p) => {
    min(p.debounceMs, 0);
    max(p.debounceMs, 2000);
  });

  // start from an existing ID
  private readonly _start = signal({ id: '' });
  public readonly startForm = form(this._start, (p) => required(p.id), {
    submission: {
      action: async (f) => {
        this.id.set(f.id().value().trim());
        return undefined;
      },
    },
  });

  public readonly samples = ['71H7131', '25F23(LION)(+12)', '11H(...)', '11H(wd:Q676555)59'];

  public setSample(id: string): void {
    this._start.set({ id });
  }

  public onAccept(result: IconclassBuilderResult): void {
    this.accepted.set(result);
  }
}
