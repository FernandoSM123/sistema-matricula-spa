import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { PeriodoResponse } from './models';

/** `/periodos`. Por ahora, solo el vigente; `catalogos` agrega el resto (RF-35 a RF-37). */
@Injectable({ providedIn: 'root' })
export class PeriodosApi {
  private readonly url = `${inject(API_URL)}/periodos`;

  /**
   * `GET /periodos/vigente` (RF-38), anónimo. Sin periodo vigente responde `404`, que no es un error
   * para la vista (RFF-07). Se llama desde un inicializador de campo del componente.
   */
  vigenteResource() {
    return httpResource<PeriodoResponse>(() => `${this.url}/vigente`);
  }
}
