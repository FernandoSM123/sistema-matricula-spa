import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { environment } from '../environments/environment';
import { API_URL } from './api/api-url';
import { routes } from './app.routes';
import { provideIcons } from './core/config/icons';
import { provideAppErrorHandler } from './core/config/app-error-handler';
import { provideLocale } from './core/config/locale';
import { errorInterceptor } from './core/http/error-interceptor';
import { REQUEST_TIMEOUT } from './core/http/slow-requests';
import { tokenInterceptor } from './core/http/token-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Ignora el aviso de ResizeObserver que dispara FullCalendar; el resto sigue a Angular (COR-SPA-05).
    provideAppErrorHandler(),
    // Los listados reciben sus parámetros de la URL como input() (§3.4).
    provideRouter(routes, withComponentInputBinding()),
    // El orden importa: errorInterceptor necesita ver el token que agrega tokenInterceptor (§4.2).
    provideHttpClient(withInterceptors([tokenInterceptor, errorInterceptor])),
    { provide: API_URL, useValue: environment.apiUrl }, // §3.1
    { provide: REQUEST_TIMEOUT, useValue: environment.requestTimeout }, // §3.1, SPEC-21-despliegue
    provideLocale(),
    provideIcons(),
  ],
};
