import { type Page } from '@playwright/test';
import {
  cancelE2eGrupos,
  createCurso,
  createGrupoAbierto,
  type Curso,
  e2eProfesorId,
  getPeriodoVigente,
} from './support/api-data';
import { expect, test } from './support/fixtures';
import { chooseOption } from './support/form-checks';
import { readSessions } from './support/session';

/**
 * `V-01` Oferta académica (RFF-07, RUI-10, RUI-11) como visitante. Los grupos los prepara la prueba por la
 * API: un curso propio con 11 grupos abiertos del profesor de las pruebas, uno más que la página de 10, y
 * los cancela al terminar para que no queden en la oferta.
 */
const GRUPOS = 11;

let token: string;
let profesorId: number;
let curso: Curso;

test.beforeAll(async () => {
  token = readSessions().Administrador.accessToken;
  profesorId = await e2eProfesorId(token);
  await cancelE2eGrupos(token, profesorId);
  const periodo = await getPeriodoVigente();
  curso = await createCurso(token);
  for (let i = 0; i < GRUPOS; i++) {
    // Bloques contiguos del domingo: no se traslapan entre sí (RN-14).
    await createGrupoAbierto(token, {
      cursoId: curso.id,
      periodoId: periodo.id,
      profesorId,
      horario: { dia: 'Domingo', horaInicio: hour(6 + i), horaFin: hour(7 + i) },
    });
  }
});

test.afterAll(async () => {
  await cancelE2eGrupos(token, profesorId);
});

function hour(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}

/** Las filas de los grupos del curso de la prueba. */
function rows(page: Page) {
  return page.getByRole('table', { name: 'Oferta académica' }).getByRole('row').filter({ hasText: curso.codigo });
}

async function search(page: Page, text: string): Promise<void> {
  await page.getByRole('searchbox', { name: 'Buscar' }).fill(text);
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
}

test('el filtro y la página quedan en la URL, y se conservan al recargar y al volver atrás', async ({ page }) => {
  await page.goto('/oferta');
  await expect(page.getByRole('heading', { level: 1, name: 'Oferta académica' })).toBeVisible();

  await search(page, curso.codigo);
  await expect(page).toHaveURL(new RegExp(`search=${curso.codigo}`));
  await expect(rows(page)).toHaveCount(GRUPOS);

  await chooseOption(page, 'Modalidad', 'Virtual');
  await expect(page).toHaveURL(/modalidad=Virtual/);
  await expect(rows(page)).toHaveCount(GRUPOS);

  await chooseOption(page, 'Filas por página', '10');
  await expect(page).toHaveURL(/pageSize=10/);
  await expect(rows(page)).toHaveCount(10);
  await expect(page.getByText(`1–10 de ${GRUPOS}`)).toBeVisible();

  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByText(`11–11 de ${GRUPOS}`)).toBeVisible();

  await page.reload();
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByText(`11–11 de ${GRUPOS}`)).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Buscar' })).toHaveValue(curso.codigo);
  await expect(page.getByRole('combobox', { name: 'Modalidad' })).toHaveText('Virtual');

  await page.goBack();
  await expect(page).not.toHaveURL(/page=2/);
  await expect(page).toHaveURL(/pageSize=10/);
  await expect(rows(page)).toHaveCount(10);

  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(page).not.toHaveURL(/search=|modalidad=/);
  await expect(page.getByRole('searchbox', { name: 'Buscar' })).toHaveValue('');
});

test('"Inicie sesión para matricular" lleva a V-02 y guarda la oferta con su filtro para volver', async ({ page }) => {
  await page.goto(`/oferta?search=${curso.codigo}`);
  await expect(rows(page)).toHaveCount(GRUPOS);

  await rows(page).first().getByRole('link', { name: 'Inicie sesión para matricular' }).click();
  await expect(page).toHaveURL(`/iniciar-sesion?volver=${encodeURIComponent(`/oferta?search=${curso.codigo}`)}`);
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
});
