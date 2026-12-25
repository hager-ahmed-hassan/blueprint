import { Routes } from '@angular/router';

/** الأداة بقت موقع مستقل — أي لينك قديم لـ /generator يروح لها على طول. */
const GENERATOR_URL = 'https://hager-ahmed-hassan.github.io/blueprint-generator/';

const redirectToGenerator = (): boolean => {
  window.location.replace(GENERATOR_URL);
  return false;
};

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
    canActivate: [redirectToGenerator]
  },
  { path: '**', redirectTo: '' }
];
