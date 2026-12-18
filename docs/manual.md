# Manual del Sistema de Matrícula

Este manual explica qué hace el Sistema de Matrícula, quién lo usa y qué puede hacer cada persona en cada parte del sistema. Está pensado para cualquier persona que quiera conocerlo, sin conocimientos técnicos. Cómo instalarlo y cómo está construido se explica en los repositorios del sistema, enlazados en la [introducción](#1-introducción).

## Contenido

1. [Introducción](#1-introducción)
2. [Conceptos](#2-conceptos)
3. [Roles](#3-roles)
4. [Visitante](#4-visitante)
5. [Estudiante](#5-estudiante)
6. [Profesor](#6-profesor)
7. [Administrador](#7-administrador)
8. [Lo común a todos los roles](#8-lo-común-a-todos-los-roles)
9. [Preguntas frecuentes](#9-preguntas-frecuentes)

## 1. Introducción

### 1.1. Qué es el sistema

El Sistema de Matrícula gestiona la matrícula de un instituto que ofrece cursos libres de computación. El instituto ofrece varios cursos y, de cada uno, abre en cada periodo los grupos que necesita según la demanda, cada uno con su profesor, su horario, su aula y su cupo.

El sistema reúne en un solo lugar a los estudiantes, los profesores, los cursos, los periodos, las aulas y los grupos, y se encarga de la matrícula:
- **Los estudiantes** consultan la oferta, se matriculan, cambian de grupo o se retiran, y ven su horario.
- **Los profesores** consultan sus grupos, su horario y los estudiantes de cada grupo.
- **Los administradores** registran los cursos, los periodos, las aulas, los grupos y las personas, abren y cierran los grupos, y pueden matricular, retirar o cambiar de grupo a cualquier estudiante.

Cada persona ve solo la información y las acciones que le corresponden.

### 1.2. Qué resuelve

- **Aplica las reglas del instituto sin que nadie tenga que revisarlas a mano:** no deja matricular un grupo sin cupo o que no esté abierto, ni fuera de las fechas del periodo.
- **Evita los choques de horario:** un estudiante no puede matricular dos grupos que coinciden en el horario, un profesor no puede tener dos grupos a la misma hora y un aula no puede recibir dos grupos a la vez.
- **Cuida las cuentas:** nadie conoce la contraseña de otra persona, ni siquiera un administrador. Cuando un administrador crea una cuenta, el sistema envía una contraseña temporal al correo de la persona, y esta define la suya al entrar por primera vez.
- **Deja constancia de los cambios:** registra quién cambió cada dato, cuándo y qué cambió.

### 1.3. Cómo está compuesto

El sistema tiene dos partes, que funcionan como un solo producto:
- **La aplicación web**, que se usa desde el navegador, en una computadora o en un celular. Es lo que ve cada persona: las pantallas, los menús y los formularios.
- **El servidor**, que guarda los datos, aplica todas las reglas, envía los correos (como las contraseñas temporales) y registra los cambios.

Cada parte tiene su propio repositorio, con su documentación técnica:
- La aplicación web: [sistema-matricula-spa](https://github.com/FernandoSM123/sistema-matricula-spa).
- El servidor: [sistema-matricula-api](https://github.com/FernandoSM123/sistema-matricula-api).

### 1.4. Qué no incluye

El sistema se ocupa solo de la matrícula. No lleva calificaciones, prerrequisitos entre cursos, lista de espera para los grupos llenos, pagos, asistencia ni certificados, y no tiene estadísticas ni reportes para exportar o imprimir.

## 2. Conceptos

Los términos que se usan en el sistema y en este manual:

| Término | Qué es |
|---|---|
| **Curso** | Lo que el instituto enseña, por ejemplo "Excel intermedio". Tiene un código, una duración en horas, un costo y un nivel (básico, intermedio o avanzado). Un curso no se matricula directamente: se matricula uno de sus grupos. |
| **Periodo** | El lapso en que se imparten los grupos, por ejemplo un cuatrimestre. Tiene sus fechas de matrícula (cuándo empieza y cuándo termina), sus fechas de clases y una fecha límite para retirarse o cambiar de grupo. |
| **Periodo vigente** | El periodo en curso: el que ya abrió su matrícula y todavía no terminó sus clases. Es el que el sistema muestra primero en la oferta y en los listados. |
| **Aula** | El lugar donde se imparte un grupo presencial. Tiene un código y una capacidad, que es el máximo de estudiantes que recibe. |
| **Grupo** | Una apertura de un curso en un periodo, con su profesor, su horario, su aula y su cupo. Se identifica con un número único, el **NRC**. Su modalidad puede ser presencial, virtual (sin aula) o híbrida. |
| **Horario** | Los días y horas en que se reúne un grupo. Un grupo puede tener varios bloques, por ejemplo lunes y miércoles de 6:00 p. m. a 8:00 p. m. Dos bloques **chocan** si son el mismo día y uno empieza antes de que termine el otro. |
| **Cupo** | La cantidad máxima de estudiantes de un grupo. No puede superar la capacidad de su aula. Los **cupos disponibles** son los que quedan libres. |
| **Matrícula** | La inscripción de un estudiante en un grupo. Está **activa** mientras el estudiante sigue en el grupo, y pasa a **retirada** si se retira, si cambia de grupo o si el grupo se cancela. Al retirarse, el cupo queda libre para otra persona. |
| **Oferta académica** | Los grupos abiertos del periodo vigente, con sus cupos disponibles. Es lo que se puede matricular. |
| **Contraseña temporal** | Una contraseña que genera el sistema y envía al correo de la persona cuando un administrador le crea la cuenta o le reenvía una, o cuando la persona olvidó la suya. Vence a las 72 horas (o a la hora, si es por olvido). |
| **Cambio obligatorio** | Al entrar con una contraseña temporal, la persona debe definir su propia contraseña antes de usar el sistema. |
| **Desactivar** | Marcar un registro como inactivo sin borrarlo: deja de usarse, pero conserva su historial y se puede reactivar. Una cuenta desactivada no puede entrar al sistema. |
| **Eliminar** | Borrar un registro para siempre. Solo se permite si no tiene datos relacionados; si los tiene, se desactiva. |

### 2.1. Los estados de un grupo

Un grupo avanza por estos estados, siempre en este orden y siempre por decisión de un administrador: el sistema no cambia ningún estado solo por las fechas del periodo.

| Estado | Qué significa | ¿El estudiante puede matricular? |
|---|---|:---:|
| **Planificado** | El grupo se está preparando: el administrador define su horario, su profesor y su aula. Todavía no aparece en la oferta. | No |
| **Abierto** | El grupo aparece en la oferta y acepta matrículas, retiros y cambios de grupo, dentro de las fechas del periodo. | Sí |
| **Cerrado** | Terminó la matrícula. El grupo conserva sus estudiantes y espera el inicio de clases. | No |
| **En curso** | El grupo está recibiendo clases. | No |
| **Finalizado** | El grupo terminó sus clases. | No |
| **Cancelado** | El grupo no se impartirá. Puede cancelarse en cualquier momento antes de finalizar, y todas sus matrículas activas pasan a retiradas. | No |

El estudiante solo puede matricular, retirarse o cambiar de grupo mientras el grupo está **Abierto** y dentro de las fechas del periodo. El administrador puede hacerlo por un estudiante también en un grupo Planificado, Cerrado o En curso, y fuera de esas fechas, por ejemplo para corregir un error. Ni siquiera él puede hacerlo en un grupo Finalizado o Cancelado, y para él también rigen el cupo y los choques de horario.

## 3. Roles

Cada persona entra al sistema con una cuenta, y cada cuenta tiene un solo rol, que no cambia. El rol define qué ve la persona en el menú y qué puede hacer. Si una persona cumple dos papeles, por ejemplo un profesor que también es administrador, tiene una cuenta para cada uno, con correos distintos.

| Rol | Quién es | Cómo obtiene su cuenta | Página de inicio | Menú |
|---|---|---|---|---|
| **Visitante** | Cualquier persona que no ha iniciado sesión | No tiene cuenta | **Oferta académica** | Oferta académica · Iniciar sesión · Registrarse |
| **Estudiante** | Una persona registrada en el instituto para llevar cursos | Se registra por su cuenta, o la registra un administrador | **Mis matrículas**, con las del periodo vigente | Mis matrículas · Mi horario · Oferta académica · Cursos |
| **Profesor** | Un docente del instituto | Solo la crea un administrador | **Mis grupos**, con los del periodo vigente | Mis grupos · Mi horario · Oferta académica · Cursos · Aulas |
| **Administrador** | El personal administrativo del instituto | Solo la crea otro administrador. El primero, el **propietario** del sistema, se crea al instalarlo | **Grupos**, con los del periodo vigente | **Académico:** Grupos · Cambios de estado · Cursos · Periodos · Aulas · Oferta académica<br>**Personas:** Estudiantes · Profesores · Administradores<br>**Sistema:** Auditoría · Errores |

Además, cualquier persona con sesión tiene el **menú de la cuenta**, con su nombre y su rol: **Mi perfil**, **Cambiar contraseña** y **Cerrar sesión** (ver [Lo común a todos los roles](#8-lo-común-a-todos-los-roles)).

El menú solo muestra lo que el rol puede usar. Si alguien abre la dirección de una pantalla de otro rol, el sistema le indica que no tiene permiso y le ofrece volver a su página de inicio.

Las secciones siguientes recorren cada rol, del que menos hace al que más. Cuando un rol usa una parte del sistema que ya se explicó para otro, solo se describe lo que cambia.

## 4. Visitante

El visitante es cualquier persona que abre el sistema sin haber iniciado sesión. Puede consultar la oferta académica, crear su cuenta de estudiante, iniciar sesión y pedir una contraseña temporal si olvidó la suya. Cualquier otra pantalla le pide iniciar sesión primero.

### 4.1. Oferta académica

Es la página de inicio del visitante. Muestra los grupos **abiertos** del periodo vigente, que son los que se pueden matricular en ese momento.

- **Arriba,** el nombre del periodo vigente y sus fechas de matrícula, para saber hasta cuándo se puede matricular.
- **De cada grupo:** el curso (código y nombre), el NRC, el profesor, la modalidad, el aula (si es presencial o híbrido), el horario y los cupos disponibles de su cupo total, por ejemplo "12 de 25". Un grupo lleno se sigue mostrando, marcado como **Sin cupo**.
- **Para buscar:** un cuadro de texto que busca por el nombre o el código del curso, o por el NRC, y un filtro por modalidad. La lista se muestra por páginas.
- **Para matricular:** cada grupo ofrece **Inicie sesión para matricular**, que lleva al inicio de sesión y, después de entrar, vuelve a la oferta. Para matricular hace falta una cuenta de estudiante (ver [Estudiante](#5-estudiante)).

Si no hay un periodo vigente o ningún grupo está abierto, la oferta dice "No hay oferta disponible en este momento".

### 4.2. Registrarse como estudiante

Desde **Registrarse**, en el menú o en la oferta, una persona crea su propia cuenta de estudiante. El registro siempre crea una cuenta de estudiante: las cuentas de profesor y de administrador solo las crea un administrador.

- **Pide:** cédula, nombre, apellidos, teléfono, correo y contraseña (dos veces). La fecha de nacimiento y la dirección son opcionales.
- **La contraseña** debe tener al menos 8 caracteres, una letra mayúscula y un número. La define la misma persona, así que no recibe una contraseña temporal.
- **Al terminar** con **Crear cuenta**, el sistema lleva al inicio de sesión con el correo ya escrito. El registro no inicia la sesión: la persona entra con su correo y su contraseña.
- **Si la cédula o el correo ya están registrados,** el sistema no crea otra cuenta. Ofrece **Iniciar sesión** o **Recuperar contraseña**, por si la persona ya tenía cuenta, o contactar a la administración.

Para evitar abusos, el sistema acepta una cantidad limitada de registros seguidos desde un mismo lugar. Si se pasa, indica cuánto esperar antes de intentarlo de nuevo.

### 4.3. Iniciar sesión

Desde **Iniciar sesión**, la persona entra con su correo y su contraseña. El sistema reconoce su rol y la lleva a su página de inicio (ver [Roles](#3-roles)) o, si venía de otra pantalla, de vuelta a esa pantalla.

- **Si el correo o la contraseña no son correctos,** el sistema muestra un solo mensaje, sin decir cuál de los dos falló, para no revelar qué correos están registrados.
- **Si la cuenta está desactivada,** indica que debe contactar a la administración.
- **Si se hacen demasiados intentos seguidos,** pide esperar e indica cuánto.
- **Si entra con una contraseña temporal,** pasa directamente al [cambio obligatorio](#45-el-cambio-obligatorio-de-la-contraseña).

La pantalla también ofrece **¿Olvidó su contraseña?** y **¿No tiene cuenta? Regístrese**.

### 4.4. Olvidó su contraseña

Desde **¿Olvidó su contraseña?**, en el inicio de sesión, la persona escribe su correo y elige **Enviar contraseña temporal**.

- **El sistema envía una contraseña temporal** a ese correo, si pertenece a una cuenta activa. Por seguridad, siempre muestra el mismo mensaje, exista o no el correo.
- **La temporal vence en 1 hora.** Al entrar con ella, la persona debe definir una contraseña nueva.
- **La contraseña actual sigue funcionando** mientras tanto: pedir una temporal no la anula. Si la persona la recuerda y entra con ella, la temporal deja de servir.
- **Cada cuenta tiene una sola temporal vigente:** si la persona pide otra, la anterior deja de servir.

### 4.5. El cambio obligatorio de la contraseña

Quien entra con una contraseña temporal (porque un administrador le creó la cuenta o le reenvió una, o porque olvidó la suya) ve **Defina su contraseña** antes que cualquier otra pantalla. Mientras no la defina, solo puede hacer eso o cerrar sesión.

- **Pide** la contraseña nueva y su confirmación, con las mismas reglas del registro: al menos 8 caracteres, una letra mayúscula y un número.
- **La nueva debe ser distinta** de la temporal y de la que tenía antes.
- **Al elegir Guardar contraseña,** la persona sigue a su página de inicio, y el sistema le envía un correo avisando que su contraseña cambió. Ese aviso se envía cada vez que cambia la contraseña de una cuenta.

Una sesión iniciada con una contraseña temporal dura poco (unos 15 minutos). Si se vence antes de definir la nueva, hay que volver a entrar con la temporal, mientras esta no haya vencido.

## 5. Estudiante

*Pendiente.*

## 6. Profesor

*Pendiente.*

## 7. Administrador

### 7.1. Académico

*Pendiente.*

### 7.2. Personas y sistema

*Pendiente.*

## 8. Lo común a todos los roles

*Pendiente.*

## 9. Preguntas frecuentes

*Pendiente.*
