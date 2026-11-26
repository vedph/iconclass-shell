import { Component, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatSlideToggle } from '@angular/material/slide-toggle';

import { IcoParseResult } from '@myrmidon/iconclass-api';
import { IconclassParser } from '@myrmidon/iconclass-parser';

@Component({
  selector: 'app-parser-demo',
  imports: [IconclassParser, MatButton, MatSlideToggle],
  templateUrl: './parser-demo.html',
  styleUrl: './parser-demo.scss',
})
export class ParserDemo {
  public readonly id = signal('');
  public readonly language = signal('en');
  public readonly wikidata = signal(false);
  public readonly last = signal<IcoParseResult | null>(null);

  public readonly samples = [
    '25F23(LION)(+12)',
    '11H(FRANCIS)59',
    '11H(wd:Q676555)59',
    '71H7131',
    '31A233:25F23(LION)',
    '71H79999',
  ];
}
