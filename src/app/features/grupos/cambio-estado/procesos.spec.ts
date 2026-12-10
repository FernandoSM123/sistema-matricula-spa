import { PERIODO_VIGENTE, RESULT_CON_OMITIDOS, RESULT_INICIO } from '../../../../testing/cambios-estado';
import {
  confirmText,
  executeLabel,
  omittedMessage,
  PROCESOS,
  procesoInfo,
  resultMessage,
  suggestProceso,
  toProceso,
} from './procesos';

describe('procesos (RF-61)', () => {
  it('son los cuatro, en el orden del flujo de RF-47, cada uno del destino del anterior', () => {
    expect(PROCESOS.map((p) => p.proceso)).toEqual(['Apertura', 'Cierre', 'Inicio', 'Finalizacion']);
    expect(PROCESOS.map((p) => [p.origen, p.destino])).toEqual([
      ['Planificado', 'Abierto'],
      ['Abierto', 'Cerrado'],
      ['Cerrado', 'EnCurso'],
      ['EnCurso', 'Finalizado'],
    ]);
    for (let i = 1; i < PROCESOS.length; i++) {
      expect(PROCESOS[i].origen).toBe(PROCESOS[i - 1].destino);
    }
  });

  it('cada proceso tiene su ruta en minúsculas, su etiqueta, su ícono y el rótulo de su fecha', () => {
    expect(PROCESOS.map((p) => p.path)).toEqual(['apertura', 'cierre', 'inicio', 'finalizacion']);
    expect(PROCESOS.map((p) => p.label)).toEqual([
      'Abrir matrícula',
      'Cerrar matrícula',
      'Iniciar clases',
      'Finalizar',
    ]);
    expect(PROCESOS.map((p) => p.icon)).toEqual(['lock-open', 'lock', 'play', 'flag']);
    expect(PROCESOS.map((p) => p.fecha)).toEqual([
      'Inicio de la matrícula',
      'Fin de la matrícula',
      'Inicio de clases',
      'Fin de clases',
    ]);
  });

  it('procesoInfo() devuelve la información de cada proceso', () => {
    expect(procesoInfo('Inicio').verb).toBe('Iniciar');
    expect(procesoInfo('Finalizacion').path).toBe('finalizacion');
  });

  describe('executeLabel()', () => {
    const apertura = procesoInfo('Apertura');
    const inicio = procesoInfo('Inicio');

    it('en plural y en singular', () => {
      expect(executeLabel(apertura, 12, 0)).toBe('Abrir 12 grupos');
      expect(executeLabel(apertura, 1, 0)).toBe('Abrir 1 grupo');
      expect(executeLabel(apertura, 0, 0)).toBe('Abrir 0 grupos');
      expect(executeLabel(procesoInfo('Cierre'), 8, 0)).toBe('Cerrar 8 grupos');
      expect(executeLabel(procesoInfo('Finalizacion'), 9, 0)).toBe('Finalizar 9 grupos');
    });

    it('en Iniciar clases, con los grupos a cancelar', () => {
      expect(executeLabel(inicio, 10, 3)).toBe('Iniciar 10 grupos y cancelar 3');
      expect(executeLabel(inicio, 1, 1)).toBe('Iniciar 1 grupo y cancelar 1');
      expect(executeLabel(inicio, 10, 0)).toBe('Iniciar 10 grupos');
    });

    it('en Iniciar clases, solo con grupos a cancelar', () => {
      expect(executeLabel(inicio, 0, 2)).toBe('Cancelar 2 grupos');
      expect(executeLabel(inicio, 0, 1)).toBe('Cancelar 1 grupo');
    });
  });

  describe('suggestProceso() (decisión 4)', () => {
    // 2026-III: matrícula del 2026-11-09 al 2026-11-28; clases del 2026-12-07 al 2027-03-26.
    const periodo = PERIODO_VIGENTE;

    it('Abrir matrícula hasta el último día de la matrícula, también antes de que empiece', () => {
      expect(suggestProceso(periodo, '2026-10-01')).toBe('Apertura');
      expect(suggestProceso(periodo, '2026-11-09')).toBe('Apertura');
      expect(suggestProceso(periodo, '2026-11-28')).toBe('Apertura');
    });

    it('Cerrar matrícula desde el día siguiente al fin de la matrícula', () => {
      expect(suggestProceso(periodo, '2026-11-29')).toBe('Cierre');
      expect(suggestProceso(periodo, '2026-12-06')).toBe('Cierre');
    });

    it('Iniciar clases desde el día de inicio de clases', () => {
      expect(suggestProceso(periodo, '2026-12-07')).toBe('Inicio');
      expect(suggestProceso(periodo, '2027-03-25')).toBe('Inicio');
    });

    it('Finalizar desde el día de fin de clases', () => {
      expect(suggestProceso(periodo, '2027-03-26')).toBe('Finalizacion');
      expect(suggestProceso(periodo, '2027-06-01')).toBe('Finalizacion');
    });
  });

  describe('toProceso()', () => {
    it('acepta la ruta de cada proceso, sin distinguir mayúsculas', () => {
      expect(toProceso('apertura')).toBe('Apertura');
      expect(toProceso('cierre')).toBe('Cierre');
      expect(toProceso('inicio')).toBe('Inicio');
      expect(toProceso('finalizacion')).toBe('Finalizacion');
      expect(toProceso('Finalizacion')).toBe('Finalizacion');
    });

    it('da null con un valor inválido o ausente', () => {
      for (const value of [null, undefined, '', ' ', 'otro', '1', 'finalización', ' apertura']) {
        expect(toProceso(value)).toBeNull();
      }
    });
  });

  describe('confirmText() (RUI-07)', () => {
    it('el periodo, la transición y que no se puede volver al estado anterior', () => {
      expect(confirmText(procesoInfo('Apertura'), '2026-III', 2, 0, null)).toEqual({
        title: '¿Abrir 2 grupos del periodo 2026-III?',
        message: '2 grupos pasan de Planificado a Abierto. No se puede volver a Planificado.',
      });
      expect(confirmText(procesoInfo('Finalizacion'), '2026-III', 1, 0, null).message).toBe(
        '1 grupo pasa de En curso a Finalizado. No se puede volver a En curso.',
      );
    });

    it('con grupos a cancelar y con aviso, los repite', () => {
      expect(
        confirmText(procesoInfo('Inicio'), '2026-III', 1, 2, 'Las clases del periodo 2026-III empiezan el 07/12/2026.'),
      ).toEqual({
        title: '¿Iniciar 1 grupo y cancelar 2 del periodo 2026-III?',
        message:
          '1 grupo pasa de Cerrado a En curso. 2 grupos sin matrículas activas pasan a Cancelado. ' +
          'No se puede volver a Cerrado. Aviso: Las clases del periodo 2026-III empiezan el 07/12/2026.',
      });
    });

    it('solo con grupos a cancelar', () => {
      expect(confirmText(procesoInfo('Inicio'), '2026-III', 0, 1, null)).toEqual({
        title: '¿Cancelar 1 grupo del periodo 2026-III?',
        message: '1 grupo sin matrículas activas pasa a Cancelado. No se puede volver a Cerrado.',
      });
    });
  });

  describe('resultMessage() y omittedMessage()', () => {
    const none = { cambiados: [], cancelados: [], omitidos: [] };
    const cambiado = { grupoId: 1, nrc: '1', estadoNuevo: 'Abierto' as const };

    it('los cambiados, en singular y en plural', () => {
      expect(resultMessage(procesoInfo('Apertura'), RESULT_CON_OMITIDOS)).toBe('Se abrió 1 grupo');
      expect(resultMessage(procesoInfo('Cierre'), { ...none, cambiados: [cambiado, cambiado] })).toBe(
        'Se cerraron 2 grupos',
      );
    });

    it('con cancelados, y solo cancelados', () => {
      expect(resultMessage(procesoInfo('Inicio'), RESULT_INICIO)).toBe('Se inició 1 grupo y se canceló 1');
      expect(resultMessage(procesoInfo('Inicio'), { ...RESULT_INICIO, cambiados: [] })).toBe('Se canceló 1 grupo');
    });

    it('si todos se omitieron', () => {
      expect(resultMessage(procesoInfo('Apertura'), { ...none, omitidos: RESULT_CON_OMITIDOS.omitidos })).toBe(
        'Ningún grupo cambió',
      );
    });

    it('la línea de los omitidos', () => {
      expect(omittedMessage(1)).toBe('1 grupo no cambió:');
      expect(omittedMessage(3)).toBe('3 grupos no cambiaron:');
    });
  });
});
