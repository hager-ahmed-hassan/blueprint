import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then(module => module.HomeComponent)
  },
  {
    path: 'blueprints/:id',
    loadComponent: () =>
      import('./pages/blueprint/blueprint-page.component').then(module => module.BlueprintPageComponent)
  },
  {
    path: 'generator',
    loadComponent: () =>
      import('./pages/generator/generator-page.component').then(module => module.GeneratorPageComponent)
  },
  { path: '**', redirectTo: '' }
];
