import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { jwtInterceptor } from './core/jwt-interceptor';

import { routes } from './app.routes';

// Brand-indigo preset so every PrimeNG component picks up Pen 2 Paper's palette by default.
const BrandPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#F2F2FA',
      100: '#E2E4F2',
      200: '#D2D4E2',
      300: '#AEB2D0',
      400: '#7A82B0',
      500: '#37417F',
      600: '#2C3468',
      700: '#232951',
      800: '#1A1F3D',
      900: '#14172E',
      950: '#0D0F1F',
    },
  },
  components: {
    button: {
      root: {
        borderRadius: '999px',
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
    provideAnimationsAsync(),
    providePrimeNG({ theme: { preset: BrandPreset, options: { darkModeSelector: false } } })
  ]
};
