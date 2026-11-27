import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ESTUDIANTE_PROFILE } from '../../testing/session';
import { API_URL } from './api-url';
import { ProfileApi } from './profile-api';

const API = 'http://api.prueba/api/v1';

describe('ProfileApi', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: API }],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('profileResource() pide GET /me y entrega el perfil (RF-13)', async () => {
    const api = TestBed.inject(ProfileApi);
    const resource = runInInjectionContext(TestBed.inject(Injector), () => api.profileResource());
    TestBed.tick();

    const request = TestBed.inject(HttpTestingController).expectOne(`${API}/me`);
    expect(request.request.method).toBe('GET');
    request.flush(ESTUDIANTE_PROFILE);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(resource.value()).toEqual(ESTUDIANTE_PROFILE);
  });
});
