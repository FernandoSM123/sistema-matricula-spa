import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { ProfileResponse } from './models';

/**
 * La consulta de `GET /me` para las vistas (`V-06`, `V-08`). Está separada de `MeApi`, que tiene las
 * acciones de `/me`, porque `MeApi` está en la carga inicial y `httpResource` le sumaría 2,5 kB;
 * esta clase solo la usan vistas diferidas (§3.3, T1 de `acceso`).
 */
@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private readonly url = `${inject(API_URL)}/me`;

  /** `GET /me` (RF-13). Se llama desde un inicializador de campo del componente (contexto de inyección). */
  profileResource() {
    return httpResource<ProfileResponse>(() => this.url);
  }
}
