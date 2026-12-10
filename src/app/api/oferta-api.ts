import { httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from './api-url';
import { Modalidad, OfertaAcademicaResponse } from './models';
import { ListParams, Page, toParams } from './pagination';

/** Filtros de la oferta académica (RFF-07), con los nombres de la API. Sin inactivos: solo grupos `Abierto`. */
export interface OfertaFilters extends Omit<ListParams, 'incluirInactivos' | 'estado'> {
  modalidad?: Modalidad;
}

/** `GET /oferta-academica`: anónimo (RF-50). */
@Injectable({ providedIn: 'root' })
export class OfertaApi {
  private readonly url = `${inject(API_URL)}/oferta-academica`;

  /**
   * Los grupos `Abierto` del periodo vigente, paginados. Sin periodo vigente, una página vacía.
   * Se llama desde un inicializador de campo del componente.
   */
  listResource(filters: () => OfertaFilters) {
    return httpResource<Page<OfertaAcademicaResponse>>(() => ({ url: this.url, params: toParams(filters()) }));
  }
}
