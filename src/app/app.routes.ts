import { Routes } from '@angular/router';
import { Home } from './home/home';

export const routes: Routes = [
  // home
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: Home, title: 'Iconclass Shell' },
  // demos
  {
    path: 'demo/builder',
    loadComponent: () => import('./builder-demo/builder-demo').then((m) => m.BuilderDemo),
    title: 'Iconclass Builder',
  },
  {
    path: 'demo/parser',
    loadComponent: () => import('./parser-demo/parser-demo').then((m) => m.ParserDemo),
    title: 'Iconclass Parser',
  },
  // fallback
  { path: '**', component: Home },
];
