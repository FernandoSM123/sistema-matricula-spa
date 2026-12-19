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

El estudiante es una persona registrada en el instituto para llevar cursos. Consulta la oferta, se matricula, se retira o cambia de grupo, y ve sus matrículas y su horario. Solo ve su propia información: nunca la de otros estudiantes.

### 5.1. Mis matrículas

Es la página de inicio del estudiante. Arriba muestra el periodo vigente, con sus fechas de matrícula y su fecha límite de retiro. Tiene dos pestañas:
- **Actuales:** los cursos que lleva en el periodo vigente.
- **Historial:** todas sus matrículas, activas y retiradas, de cualquier periodo. Se puede filtrar por periodo y por estado, y buscar por curso o NRC.

De cada matrícula muestra el curso, el NRC, el periodo, el profesor, la modalidad, el estado del grupo, la fecha en que se matriculó y si está activa o retirada. En una retirada, también la fecha y el motivo: retiro voluntario, cambio de grupo o cancelación del grupo.

En cada matrícula activa, el botón de **Acciones** ofrece **Ver grupo**, **Cambiar de grupo** y **Retirarme**. Si todavía no tiene matrículas, la pantalla ofrece **Ver la oferta académica**.

### 5.2. Matricular un grupo

El estudiante matricula desde la **Oferta académica**, que con sesión muestra **Matricular** en cada grupo con cupo. También puede hacerlo desde los grupos de un curso o desde el detalle de un grupo abierto.

1. Elige **Matricular** en el grupo.
2. El sistema muestra un resumen del grupo (curso, NRC, profesor, modalidad, aula, horario y cupos disponibles) y pide confirmar.
3. Al confirmar, la matrícula queda activa y aparece en **Mis matrículas** y en **Mi horario**.

En la oferta, los grupos en los que ya está matriculado aparecen como **Ya matriculado**, sin el botón.

El sistema no permite la matrícula, y explica el motivo, si:
- el grupo no está abierto o ya no tiene cupo;
- el periodo no está en sus fechas de matrícula;
- ya tiene una matrícula activa en otro grupo del mismo curso en ese periodo;
- el horario del grupo choca con el de otro grupo que ya tiene matriculado (el mensaje indica con cuál);
- su cuenta está desactivada.

Si otra persona tomó el último cupo al mismo tiempo, el sistema lo indica y ofrece **Intentar de nuevo**, con los cupos actualizados.

### 5.3. Cambiar de grupo

Desde una matrícula activa, **Cambiar de grupo** pasa al estudiante a otro grupo del mismo curso y periodo, por ejemplo para cambiar de horario.

- La pantalla muestra el grupo actual y los otros grupos abiertos del mismo curso y periodo, con sus horarios y cupos disponibles.
- El cambio se hace completo o no se hace: si el grupo nuevo no cumple las reglas (cupo, choque de horario, estado), el estudiante conserva su matrícula actual.
- Al cambiar, la matrícula anterior queda retirada con el motivo "Cambio de grupo", y la nueva, activa.
- Se puede cambiar de grupo hasta la fecha límite de retiro del periodo, aunque ya haya terminado la matrícula, mientras el grupo actual siga abierto.

### 5.4. Retirarse de un grupo

Desde una matrícula activa, **Retirarme** cancela la matrícula.

- El sistema pide confirmar, y aclara que el cupo queda libre y que, para volver, tendría que matricularse de nuevo, si todavía hay cupo y está en fechas de matrícula.
- La matrícula queda retirada, con la fecha y el motivo "Retiro voluntario", y sigue en el **Historial**.
- Solo se puede hasta la fecha límite de retiro del periodo y mientras el grupo esté abierto.

### 5.5. Mi horario

Muestra el horario semanal del estudiante: los grupos en los que tiene una matrícula activa, en una grilla con los días como columnas y las horas como filas. Cada bloque indica el NRC, el curso, el aula y el profesor, y abre el detalle del grupo.

- Empieza en el periodo vigente, y tiene un selector para ver otro periodo. Si no hay un periodo vigente, pide elegir uno.
- En el celular, el horario se muestra como una lista agrupada por día.

### 5.6. Cursos y oferta académica

- **Oferta académica:** la misma que ve el visitante (ver [Oferta académica](#41-oferta-académica)), con **Matricular** en lugar de **Inicie sesión para matricular**.
- **Cursos:** el catálogo de cursos activos del instituto, con su código, nombre, nivel, duración en horas y costo. Se puede buscar por nombre o código y filtrar por nivel. El detalle de un curso muestra su descripción y sus grupos abiertos, con **Matricular** en los que tienen cupo.
- **Detalle de un grupo:** el estudiante puede abrir los grupos abiertos y aquellos en los que tiene o tuvo una matrícula. Muestra su curso, profesor, periodo, modalidad, aula, estado, horario y cupos.

### 5.7. Sus datos

En **Mi perfil**, el estudiante consulta sus datos y, con **Editar mis datos de contacto**, puede cambiar su teléfono y su dirección. Los demás datos, como el nombre, la cédula o el correo, solo los cambia un administrador. El menú de la cuenta se explica en [Lo común a todos los roles](#8-lo-común-a-todos-los-roles).

## 6. Profesor

El profesor es un docente del instituto. Su cuenta la crea un administrador, y entra la primera vez con una contraseña temporal que recibe por correo (ver [El cambio obligatorio de la contraseña](#45-el-cambio-obligatorio-de-la-contraseña)). Consulta sus grupos, su horario y los estudiantes de cada grupo. No modifica datos: los grupos, los horarios y las matrículas los gestiona un administrador.

### 6.1. Mis grupos

Es la página de inicio del profesor. Lista los grupos que tiene asignados, con su NRC, curso, periodo, modalidad, aula, horario, cupos ocupados de su cupo total y estado.

- **Empieza en el periodo vigente.** El filtro de periodo permite ver otro, o **Todos los periodos** para ver los grupos que impartió antes.
- **Ver grupo**, en el botón de **Acciones**, abre el detalle del grupo.
- **Ver mi horario** lleva a su horario semanal.

### 6.2. El detalle de sus grupos y sus estudiantes

El detalle de un grupo muestra su curso, profesor, periodo, modalidad, aula, estado, horario y cupos (total, ocupados y disponibles). El profesor solo puede abrir los grupos que imparte.

Debajo, **Estudiantes inscritos** lista a los estudiantes del grupo, con su cédula, nombre, apellidos, correo y la fecha en que se matricularon.
- Empieza con las matrículas **activas**. El filtro permite ver las **retiradas**, con la fecha y el motivo del retiro.
- Se puede buscar por nombre, apellidos o cédula.
- El profesor solo consulta: no puede matricular ni retirar estudiantes.

### 6.3. Mi horario

Funciona como el del estudiante (ver [Mi horario](#55-mi-horario)), con los grupos que imparte el profesor. Cada bloque indica el NRC, el curso y el aula.

### 6.4. Cursos, aulas y oferta académica

- **Oferta académica:** la misma que ve el visitante (ver [Oferta académica](#41-oferta-académica)), solo para consultar.
- **Cursos:** el mismo catálogo que ve el estudiante (ver [Cursos y oferta académica](#56-cursos-y-oferta-académica)). En el detalle de un curso ve sus grupos abiertos, sin **Matricular**.
- **Aulas:** el catálogo de aulas activas, con su código, ubicación y capacidad. Se puede buscar por código o ubicación, y el detalle de un aula muestra sus datos. La ocupación de un aula (qué grupos la usan y a qué hora) solo la ve el administrador.

## 7. Administrador

El administrador es el personal administrativo del instituto, y tiene control total del sistema. Registra los cursos, los periodos, las aulas y los grupos, decide cuándo se abre y se cierra cada grupo, registra a las personas y puede matricular, retirar o cambiar de grupo a cualquier estudiante. También consulta la auditoría y los errores del sistema.

Su menú tiene tres partes: **Académico**, que se explica en esta sección, y **Personas** y **Sistema**, en la [siguiente](#72-personas-y-sistema).

**Cómo funcionan los listados del administrador.** Todos los listados (grupos, cursos, aulas, periodos y personas) siguen la misma forma:
- Arriba, la búsqueda y los filtros; el botón para registrar uno nuevo, como **Registrar curso**.
- En cada fila, el botón de **Acciones**, con las acciones que permite ese registro: **Ver detalle**, **Editar**, **Desactivar** o **Reactivar**, y **Eliminar**, siempre al final.
- En los de cursos, aulas y personas, el filtro **Estado** (Activos, Inactivos o Todos) permite ver también los registros desactivados.

**Desactivar o eliminar.** Lo normal es **desactivar** un registro que ya no se usa: deja de ofrecerse para lo nuevo, pero conserva su historial y se puede reactivar. **Eliminar** lo borra para siempre, y solo se permite si no tiene datos relacionados, por ejemplo un curso registrado por error que nunca tuvo grupos. Si no se puede eliminar, el sistema lo explica y ofrece desactivarlo. Las dos acciones piden confirmación.

### 7.1. Académico

#### Grupos

Es la página de inicio del administrador. Lista los grupos, con su NRC, curso, profesor, periodo, modalidad, aula, cupos ocupados de su cupo total y estado.
- **Empieza en el periodo vigente** (o en todos, si no hay uno vigente). Se puede filtrar por periodo, curso, profesor, estado y modalidad, y buscar por NRC.
- **Registrar grupo** abre el formulario de un grupo nuevo.

**Registrar o editar un grupo.** El formulario pide el NRC (único en todo el sistema), el curso, el profesor, el periodo, la modalidad, el aula y el cupo.
- El curso, el profesor, el periodo y el aula se eligen de listas con búsqueda. Solo se ofrecen los cursos, profesores y aulas activos.
- El aula solo se pide en modalidad presencial o híbrida; un grupo virtual no tiene aula.
- Junto al cupo se muestra la capacidad del aula elegida: el cupo no puede superarla.
- El sistema no acepta un profesor o un aula que ya tienen otro grupo a la misma hora en el periodo.
- Un grupo nuevo nace **Planificado**, y necesita al menos un horario para poder abrirse.

Lo que se puede editar depende del estado del grupo:

| Estado | Qué se puede editar |
|---|---|
| Planificado | Todo |
| Abierto, Cerrado o En curso | El profesor, el aula, la modalidad y el cupo. El cupo no puede bajar de los cupos ya ocupados |
| Finalizado o Cancelado | Nada |

**El detalle de un grupo** muestra sus datos, su estado, sus horarios y sus cupos (total, ocupados y disponibles), y la lista de **Estudiantes inscritos**. Desde ahí el administrador:
- **Agrega horarios:** un bloque con el día, la hora de inicio y la hora de fin. Se pueden agregar en cualquier estado salvo Finalizado y Cancelado, y quitar solo mientras el grupo está Planificado. El sistema no acepta un bloque que choque con otro del mismo grupo, con otro grupo del profesor o del aula, o con otros grupos de los estudiantes ya matriculados, y dice con cuál choca.
- **Cambia el estado,** un paso a la vez: **Abrir grupo** (si tiene horarios), **Cerrar grupo**, **Iniciar clases** y **Finalizar grupo**. Cada cambio pide confirmación, porque no se puede volver al estado anterior.
- **Cancela el grupo** (**Cancelar grupo**), en cualquier estado antes de finalizar. La confirmación indica cuántas matrículas activas se retirarán, porque todas pasan a retiradas con el motivo "Cancelación del grupo". No se puede deshacer.
- **Elimina el grupo,** solo si nunca tuvo matrículas, por ejemplo si se creó por error. Si tuvo, el sistema ofrece cancelarlo en su lugar.
- **Retira a un estudiante** o abre su detalle desde **Estudiantes inscritos** (ver [Estudiantes](#estudiantes)).

#### Cambios de estado

Cambia de estado, de una sola vez, los grupos de un periodo, en lugar de hacerlo uno por uno. Se llega desde el menú o desde **Cambiar estados** en un periodo.

1. **Se elige el periodo y el proceso.** Hay cuatro procesos, uno por cada paso del ciclo de un grupo:

   | Proceso | Qué hace |
   |---|---|
   | **Abrir matrícula** | Los grupos Planificados pasan a Abiertos. Los que no tienen horarios no cambian |
   | **Cerrar matrícula** | Los grupos Abiertos pasan a Cerrados |
   | **Iniciar clases** | Los grupos Cerrados pasan a En curso. Los que no tienen estudiantes matriculados se cancelan |
   | **Finalizar** | Los grupos En curso pasan a Finalizados |

   El sistema sugiere el proceso que corresponde a las fechas del periodo, pero se puede elegir cualquiera.
2. **Se revisa la vista previa:** los grupos que cambiarán, los que se cancelarán y los que no pueden cambiar, con el motivo. Si todavía no llegó la fecha del periodo que corresponde al proceso (por ejemplo, el inicio de clases), el sistema lo avisa, pero permite ejecutarlo igual.
3. **Se quitan los grupos que no se quieran incluir:** todos empiezan marcados, y cada uno tiene su casilla.
4. **Se ejecuta.** El botón dice qué hará, por ejemplo "Abrir 12 grupos", y pide confirmación. El sistema vuelve a revisar cada grupo: si alguno cambió mientras tanto, lo omite e indica el motivo. Al terminar, muestra un resumen de los que cambiaron, los que se cancelaron y los omitidos.

Nada cambia de estado por sí solo: aunque lleguen las fechas del periodo, los grupos solo cambian cuando un administrador lo hace, uno por uno o con este proceso.

#### Cursos

El listado de cursos es el mismo que ven los demás roles (ver [Cursos y oferta académica](#56-cursos-y-oferta-académica)), con el filtro **Estado**, **Registrar curso** y las acciones de cada curso.
- **Registrar o editar un curso:** el código (único, se guarda en mayúsculas), el nombre, la descripción (opcional), la duración en horas, el costo (en colones) y el nivel. Si el código pertenece a un curso desactivado, el sistema ofrece reactivarlo en lugar de crear otro.
- **El detalle de un curso** muestra sus datos y todos sus grupos, de cualquier estado, con filtros por periodo y estado.
- **No se puede desactivar** un curso que tiene grupos Planificados, Abiertos, Cerrados o En curso: primero hay que cancelarlos o esperar a que finalicen. El detalle muestra cuáles son.

#### Periodos

Lista los periodos, del más reciente al más antiguo, con sus fechas de clases, de matrícula y la fecha límite de retiro. El periodo vigente aparece marcado como **Vigente**.
- **Registrar o editar un periodo:** el nombre (único) y cinco fechas: el inicio y el fin de la matrícula, el inicio y el fin de clases, y la fecha límite de retiro. Las fechas deben ser coherentes: cada fin después de su inicio, la matrícula no puede terminar después del fin de clases (sí después del inicio, para permitir la matrícula tardía), y la fecha límite de retiro debe caer entre el inicio de la matrícula y el fin de clases.
- **Acciones de cada periodo:** **Editar**, **Ver grupos** (los grupos de ese periodo), **Cambiar estados** (ver [Cambios de estado](#cambios-de-estado)) y **Eliminar**.
- **Los periodos no se desactivan:** los pasados se conservan como historial. Solo se puede eliminar un periodo sin grupos.

#### Aulas

El listado de aulas es el mismo que ve el profesor (ver [Cursos, aulas y oferta académica](#64-cursos-aulas-y-oferta-académica)), con el filtro **Estado**, **Registrar aula** y las acciones de cada aula.
- **Registrar o editar un aula:** el código (único, se guarda en mayúsculas), la ubicación (opcional) y la capacidad. La capacidad no puede quedar por debajo del cupo de los grupos del aula. Como en los cursos, un código desactivado ofrece reactivar el aula.
- **El detalle de un aula** agrega la **Ocupación:** el horario semanal del aula en el periodo elegido, con los grupos que la usan (NRC, curso y profesor).
- **No se puede desactivar** un aula con grupos Planificados, Abiertos, Cerrados o En curso: primero hay que pasar esos grupos a otra aula o cancelarlos.

#### Oferta académica

El administrador ve la misma oferta que los demás roles, solo para consultar. Para matricular a un estudiante, lo hace desde el detalle del estudiante (ver [Estudiantes](#estudiantes)).

### 7.2. Personas y sistema

#### Lo común a estudiantes, profesores y administradores

Las tres listas de personas (**Estudiantes**, **Profesores** y **Administradores**) funcionan igual:
- **El listado** muestra la cédula, el nombre, el correo, el teléfono y el estado (en profesores, también la especialidad). Se puede buscar por nombre, apellidos, cédula o correo, y el filtro **Estado** empieza en los activos.
- **Registrar** (**Registrar estudiante**, **Registrar profesor** o **Registrar administrador**) pide la cédula, el nombre, los apellidos, el teléfono y el correo. El formulario no pide contraseña: el sistema crea la cuenta y envía una contraseña temporal al correo de la persona, que vence en 72 horas. Al entrar con ella, la persona define la suya (ver [El cambio obligatorio de la contraseña](#45-el-cambio-obligatorio-de-la-contraseña)). Nadie, ni siquiera el administrador, ve esa contraseña.
- **La cédula no se repite** dentro de cada tipo de persona, y **el correo no se repite** en todo el sistema. Si la cédula pertenece a una persona desactivada, el sistema ofrece **Reactivar** esa persona, con sus datos anteriores, en lugar de crear otra.
- **El detalle** muestra los datos personales, el correo, el estado, la fecha de creación de la cuenta y el último ingreso.

Desde el detalle de una persona, el administrador puede:
- **Editar** los datos. Si cambia el correo, el sistema advierte que la persona entrará con el correo nuevo y que las contraseñas temporales le llegarán ahí.
- **Reenviar temporal,** si la persona no recibió la suya, la perdió o se le venció. La nueva vence en 72 horas y reemplaza a cualquier otra pendiente. Conviene revisar antes que el correo esté bien escrito.
- **Desactivar** la cuenta, cuando la persona deja el instituto: no podrá iniciar sesión, sus sesiones abiertas se cierran y su historial se conserva. Se puede **Reactivar** después.
- **Eliminar** a un estudiante o a un profesor, solo si nunca tuvo matrículas o grupos, por ejemplo si se registró por error. También se borra su cuenta. Los administradores nunca se eliminan: se desactivan.
- **Ver historial de cambios** del registro (ver [Auditoría](#auditoría)).

Si una cuenta se creó pero el correo con la temporal no salió, el detalle lo avisa y ofrece reenviarla. El sistema también limita la cantidad de correos que envía al día, en total y a una misma persona: si se alcanzó el límite, lo indica, y la temporal se reenvía al día siguiente.

#### Estudiantes

Además de lo común, el detalle de un estudiante muestra la fecha de nacimiento, la dirección y la fecha de registro, y dos secciones:
- **Matrículas:** todas las del estudiante, con los mismos filtros de su **Historial** (ver [Mis matrículas](#51-mis-matrículas)). Desde aquí el administrador matricula al estudiante con **Matricular**, y retira o cambia de grupo cada matrícula activa.
- **Horario:** el horario semanal del estudiante, como lo ve él mismo.

**Matricular a un estudiante.** El administrador elige el grupo con un buscador por NRC o curso, que empieza en el periodo vigente y permite elegir otro, y ve el mismo resumen del grupo que el estudiante. A diferencia del estudiante, puede matricular, retirar o cambiar de grupo en un grupo que no está abierto (salvo Finalizado o Cancelado) y fuera de las fechas del periodo, por ejemplo para corregir un error (ver [Los estados de un grupo](#21-los-estados-de-un-grupo)). El cupo, los choques de horario y el curso repetido sí se le aplican.

**No se puede desactivar** a un estudiante con matrículas activas en el periodo vigente: primero hay que retirarlas. El sistema lo explica con un enlace a sus matrículas.

#### Profesores

Además de lo común, el profesor tiene la especialidad y la fecha de contratación (opcionales). Su detalle muestra dos secciones:
- **Grupos:** los grupos que imparte, como en su propia vista **Mis grupos** (ver [Mis grupos](#61-mis-grupos)).
- **Horario:** su horario semanal.

**No se puede desactivar** a un profesor con grupos Planificados, Abiertos, Cerrados o En curso: primero hay que asignarlos a otro profesor o cancelarlos. El sistema lo explica con un enlace a sus grupos.

#### Administradores

- **Siempre debe quedar al menos un administrador activo:** el sistema no permite desactivar al último.
- **Un administrador puede desactivarse a sí mismo;** la confirmación advierte que su sesión terminará.
- **Un administrador edita sus propios datos** desde **Mi perfil**, con **Editar mis datos**.

#### Cuentas protegidas

Algunas cuentas llevan una marca junto al nombre, y en su detalle una nota en lugar de las acciones:
- **Propietario:** la cuenta del administrador inicial, que se crea al instalar el sistema. Solo él mismo puede modificarla, desactivarla, reactivarla o reenviarse una temporal. Los demás administradores la ven con la nota "Esta es la cuenta del propietario del sistema: solo la puede modificar él mismo".
- **Demo:** las cuentas de demostración, una por rol, que el instituto puede activar para mostrar el sistema a otras personas. Nadie puede modificarlas, desactivarlas ni cambiar su contraseña, ni siquiera desde la propia cuenta. Al cerrar sesión, una cuenta de demostración cierra solo esa sesión, para no sacar a otras personas que la estén usando.

#### Auditoría

El sistema registra automáticamente cada cambio de datos: cada creación, modificación y eliminación, quién la hizo y cuándo. Los registros no se pueden modificar ni borrar. **Auditoría** los muestra, del más reciente al más antiguo.

- **De cada cambio:** la fecha y hora, la acción (creación, modificación o eliminación), el registro afectado (por ejemplo, un grupo o un estudiante), el autor (con el correo y el rol que tenía en ese momento) y la operación. Un cambio que ocurrió sin una sesión, como un registro público, aparece con el autor **Sistema**.
- **Al expandir un cambio,** se ven sus valores: en una modificación, cada dato con su valor anterior y el nuevo; en una creación o eliminación, los valores del registro. Las contraseñas nunca se muestran: aparecen como "Valor protegido".
- **Filtros:** el tipo de registro y su número, la acción, un rango de fechas, la operación y el correo del autor. Elegir el autor o la operación de una fila filtra por ese valor.
- **Desde un registro:** los detalles de las personas, los cursos, las aulas y los grupos ofrecen **Ver historial de cambios**, que abre la auditoría de ese registro.

Una **operación** agrupa los cambios que se hicieron juntos, por ejemplo un cambio de grupo (que retira una matrícula y crea otra) o un cambio de estado en lote.

#### Errores

**Errores** registra los fallos inesperados del sistema y los correos que no se pudieron enviar, para que el administrador los investigue.
- **De cada error:** la fecha y hora, el origen (una solicitud o un correo), la descripción, el tipo de error, lo que se estaba haciendo y el rol de la persona que lo encontró.
- **Filtros:** un rango de fechas, el origen, el código del error y una búsqueda por texto.
- **El código del error:** cuando una persona encuentra un error inesperado, el mensaje le ofrece **Copiar código**. Si lo envía a la administración, el administrador lo busca en el filtro **Código de error** y encuentra exactamente ese error.
- **El detalle** muestra todos los datos y el detalle técnico, con un botón para copiarlo, y **Ver cambios de esta operación**, que abre la auditoría de esa operación.

Los errores se conservan 90 días y después se borran solos. No se pueden marcar como revisados ni eliminar a mano.

## 8. Lo común a todos los roles

### 8.1. El menú de la cuenta

Cualquier persona con sesión tiene, arriba a la derecha, el menú de su cuenta, con su nombre y su rol:
- **Mi perfil:** los datos de la cuenta (el correo, el rol, la fecha de creación, el último ingreso y el último cambio de contraseña) y los datos personales. Lo que cada rol puede cambiar ahí:
  - el estudiante, su teléfono y su dirección (ver [Sus datos](#57-sus-datos));
  - el profesor, nada: sus datos los cambia un administrador;
  - el administrador, todos sus datos, con **Editar mis datos**.
- **Cambiar contraseña:** pide la contraseña actual, la nueva y su confirmación. La nueva sigue las mismas reglas del registro (al menos 8 caracteres, una mayúscula y un número) y debe ser distinta de la actual. Al cambiarla, el sistema envía un correo de aviso y cierra las sesiones abiertas en otros dispositivos.
- **Modo oscuro:** el interruptor entre el modo claro y el oscuro (ver [Modo claro y oscuro](#82-modo-claro-y-oscuro)).
- **Cerrar sesión:** termina la sesión en todos los dispositivos donde la cuenta estaba abierta, y vuelve a la oferta académica.

En una cuenta de demostración, **Mi perfil** no ofrece cambios y el menú no tiene **Cambiar contraseña** (ver [Cuentas protegidas](#cuentas-protegidas)).

### 8.2. Modo claro y oscuro

Todas las pantallas se pueden ver en modo claro o en modo oscuro. Con sesión, se cambia con el interruptor **Modo oscuro** del menú de la cuenta; sin sesión, con el botón del sol o la luna de la barra superior. La elección se recuerda en ese navegador para las próximas visitas. Si nunca se eligió, el sistema usa la preferencia del dispositivo.

### 8.3. La sesión

- **Una sesión dura hasta 8 horas** desde que se inicia. Mientras tanto, el sistema la mantiene activa sin pedir de nuevo la contraseña.
- **Termina antes** si la persona cierra sesión (en cualquier dispositivo), cambia su contraseña o un administrador desactiva su cuenta.
- **Cuando termina,** el sistema avisa "Su sesión terminó. Inicie sesión de nuevo." y, al volver a entrar, regresa a la pantalla donde estaba. Lo que se estaba escribiendo en un formulario se pierde.
- **Cada pestaña del navegador tiene su propia sesión:** una pestaña nueva empieza sin sesión.

### 8.4. Listados

Todos los listados (la oferta, los grupos, las matrículas, las personas y los demás) funcionan igual:
- **Por páginas,** de 20 filas por defecto (o 10 o 50), con el rango y el total, por ejemplo "21–40 de 134".
- **Con búsqueda y filtros** arriba, y un botón para quitarlos. Si un filtro no encuentra nada, el listado lo dice y ofrece quitar los filtros.
- **La dirección de la página guarda la búsqueda, los filtros y la página:** se puede guardar o compartir, y el botón de volver del navegador regresa al listado como estaba.
- **En el celular,** cada fila se muestra como una tarjeta.

### 8.5. Formularios y confirmaciones

- **Los campos obligatorios** llevan un asterisco (*). El formulario avisa de un dato incompleto o mal escrito antes de enviarlo, junto al campo.
- **Si el sistema rechaza un dato** (por ejemplo, un correo ya registrado), lo explica sin borrar lo escrito.
- **Si se sale de un formulario con cambios sin guardar,** el sistema pregunta "¿Descartar los cambios?".
- **Las acciones importantes piden confirmación** en una ventana que explica sus consecuencias. El botón de confirmar repite la acción, por ejemplo **Desactivar estudiante**, nunca un simple "Aceptar". Las que no se pueden deshacer, como cancelar un grupo, lo advierten.

### 8.6. Mensajes de error

- **Cuando una regla impide una acción,** el sistema explica el motivo con un mensaje claro, por ejemplo que el grupo no tiene cupo o con qué grupo choca un horario.
- **Si no hay conexión,** dice "No se pudo conectar con el servidor. Revise su conexión e intente de nuevo." y ofrece reintentar.
- **Si ocurre un error inesperado,** muestra un mensaje con un código y el botón **Copiar código**. Ese código permite a la administración encontrar el error exacto (ver [Errores](#errores)).
- **Si se abre una pantalla de otro rol,** dice "No tiene permiso para ver esta página"; si la dirección no existe, "No encontramos esta página". Las dos ofrecen volver a la página de inicio.

### 8.7. El aviso del servidor

Si el servidor tarda más de unos segundos en responder, aparece arriba de la pantalla el aviso "El servidor está tardando en responder. Si estuvo inactivo, puede tardar hasta un minuto.", que se quita solo cuando llega la respuesta. Ocurre sobre todo con la primera visita después de un rato sin uso, mientras el servidor se activa.

### 8.8. El pie de página

Todas las pantallas terminan con el nombre del sistema, el del instituto, el año y la versión del sistema. La versión sirve para indicarla al reportar un problema.

## 9. Preguntas frecuentes

**¿Por qué el sistema me pide iniciar sesión otra vez?**
La sesión terminó: pasaron 8 horas desde que entró, cerró sesión en otro dispositivo, cambió su contraseña o su cuenta se desactivó. Vuelva a entrar y el sistema lo llevará a la pantalla donde estaba (ver [La sesión](#83-la-sesión)).

**Olvidé mi contraseña. ¿Qué hago?**
En el inicio de sesión, elija **¿Olvidó su contraseña?** y escriba su correo. Recibirá una contraseña temporal que vence en 1 hora (ver [Olvidó su contraseña](#44-olvidó-su-contraseña)).

**Mi contraseña temporal venció. ¿Qué hago?**
Pida otra con **¿Olvidó su contraseña?**, o pídale a la administración que le reenvíe una. La nueva reemplaza a la anterior.

**No me llegó el correo con la contraseña temporal.**
Revise la carpeta de correo no deseado. Si no está, la administración puede revisar que su correo esté bien escrito y reenviarle la temporal. El sistema envía una cantidad limitada de correos al día a una misma persona: si se alcanzó, habrá que esperar al día siguiente.

**¿Por qué no puedo matricular un grupo?**
El grupo debe estar abierto, tener cupo y estar dentro de las fechas de matrícula del periodo. Tampoco se puede matricular dos grupos del mismo curso en un periodo, ni dos grupos cuyos horarios choquen. El mensaje del sistema dice cuál de estas reglas impidió la matrícula (ver [Matricular un grupo](#52-matricular-un-grupo)).

**No veo el botón Matricular en un grupo.**
El grupo no tiene cupo, no está abierto o usted ya está matriculado en él (en ese caso aparece **Ya matriculado**).

**Ya pasó la fecha límite de retiro y necesito retirarme o cambiar de grupo.**
Después de esa fecha, el estudiante ya no puede hacerlo por su cuenta. Contacte a la administración: un administrador puede hacerlo por usted.

**¿Puedo cambiar mi nombre o mi correo?**
El estudiante solo puede cambiar su teléfono y su dirección; el profesor, ninguno de sus datos. Los demás cambios los hace la administración. El administrador sí puede cambiar todos sus datos.

**Soy profesor y también administrador. ¿Uso la misma cuenta?**
No. Cada cuenta tiene un solo rol, así que necesita una cuenta para cada rol, cada una con un correo distinto.

**Apareció un error inesperado. ¿Qué hago?**
Intente de nuevo más tarde. Si se repite, elija **Copiar código** y envíe ese código a la administración, junto con lo que estaba haciendo y la versión que aparece en el pie de página.

**El sistema tarda mucho en cargar.**
Si el servidor estuvo un rato sin uso, la primera carga puede tardar hasta un minuto mientras se activa. El sistema lo avisa arriba de la pantalla (ver [El aviso del servidor](#87-el-aviso-del-servidor)).
