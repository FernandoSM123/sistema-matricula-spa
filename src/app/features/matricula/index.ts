// Lo que el área `matricula` comparte con otras áreas (§2.3, §2.4, decisión 1 de SPEC-15-matricula). Es
// lo único que pueden importar de ella; cada pieza se agrega en la tarea en que otra área la usa.
export { EnrollAction } from './enroll-action';
export type { EnrollTarget } from './enroll-action';
export { EnrollButton } from './enroll-button/enroll-button';
export { GrupoInscritos } from './grupo-inscritos/grupo-inscritos';
export { HorarioSection } from './horario-section/horario-section';
export type { HorarioSource } from './horario-section/horario-section';
export { MatriculaTable } from './matricula-table/matricula-table';
export { ProfesorGrupos } from './profesor-grupos/profesor-grupos';
export type { MatriculaTableActions } from './matricula-table/matricula-table';
export { WithdrawAction } from './withdraw-action';
export type { WithdrawContext, WithdrawTarget } from './withdraw-action';
export { toEnrollGrupo } from './enroll-button/enroll-state';
export type { EnrollGrupo } from './enroll-button/enroll-state';
export { ChangeGrupoDialog } from './change-grupo-dialog/change-grupo-dialog';
export type { ChangeGrupoDialogData } from './change-grupo-dialog/change-grupo-dialog';
export { EnrollDialog } from './enroll-dialog/enroll-dialog';
export type { EnrollDialogData, EnrollDialogResult } from './enroll-dialog/enroll-dialog';
