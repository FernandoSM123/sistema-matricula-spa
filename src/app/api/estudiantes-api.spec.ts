import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api-url';
import { EstudiantesApi } from './estudiantes-api';
import { SignUpRequest } from './models';

const API = 'http://api.prueba/api/v1';

describe('EstudiantesApi', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('signUp() envía el registro público y devuelve el mensaje de la API (RF-01)', async () => {
    const body: SignUpRequest = {
      cedula: '1-2345-6789',
      nombre: 'Ana',
      apellidos: 'Mora Solís',
      telefono: '8888-1234',
      correo: 'ana@prueba.test',
      fechaNacimiento: '2000-05-17',
      direccion: null,
      contrasena: 'Clave1234',
      confirmacion: 'Clave1234',
    };
    const response = firstValueFrom(TestBed.inject(EstudiantesApi).signUp(body));

    const request = TestBed.inject(HttpTestingController).expectOne(`${API}/estudiantes/registro`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({ mensaje: 'Registro completado.' }, { status: 201, statusText: 'Created' });

    await expect(response).resolves.toEqual({ mensaje: 'Registro completado.' });
  });
});
