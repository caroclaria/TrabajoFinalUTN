# Sistema de Gestión y Trazabilidad Dietoterápica

Informe del Trabajo Final Integrador — Tecnicatura Universitaria en Programación a Distancia (UTN)

Integrantes: Claria, Carolina; Diaz, Natalia.
Tutor: Juan Ignacio Schiavonni
Repositorio: [completar con la dirección de GitHub]
Sistema en línea: [completar con la dirección de Vercel]

## 1. Introducción

El Sanatorio "Unidos por la Salud (UxS)" gestiona hoy la alimentación de sus pacientes internados con registros manuales, y eso genera dos problemas conocidos: es difícil saber en cada momento qué régimen corresponde a cada cama, y existe el riesgo de que un paciente reciba un alimento que le provoca una alergia o que rechaza. Este trabajo propone una plataforma web que digitaliza ese circuito, desde la admisión del paciente y la asignación de su cama hasta el registro clínico nutricional, la planificación de menús, la detección de incompatibilidades y la planilla de cocina.

## 2. Objetivos y alcance

El objetivo general es construir una aplicación web, utilizable en un contexto real, que centralice la información dietoterápica del sanatorio y reduzca los errores en la entrega de alimentos. De manera específica, el sistema debe permitir el acceso diferenciado por rol, mostrar el estado de las camas del sanatorio, mantener una historia clínica nutricional con registros que no puedan alterarse, y, detectar incompatibilidades alimentarias y apoyar la producción de cocina.

## 3. Requerimientos implementados

El primer requerimiento (RF01) cubre la gestión de usuarios y la autenticación. Existen tres roles: administrador, nutricionista y cocina. El administrador da de alta a los demás usuarios y a los profesionales, y cada nutricionista tiene un perfil con nombre, apellido y matrícula, que se usa después para firmar sus registros. El segundo (RF02) es el mapa de camas: cada cama pertenece a un piso y a un sector, tiene un estado (disponible, ocupada, en mantenimiento o bloqueada) y puede tener asignado un paciente. El tercero (RF03) es la historia clínica nutricional, que reúne los datos del paciente, su diagnóstico de base y una línea de evoluciones firmadas que, una vez guardadas, no pueden modificarse ni eliminarse.

El cuarto (RF04) permite registrar las preferencias alimentarias de cada paciente (aceptado, rechazo, alergia o intolerancia) y mantener un catálogo de alimentos, platos e ingredientes con sus cantidades. Los menús son cíclicos: hay diez listas, una por día del ciclo, y para cada lista existe un menú por régimen (general, líquido, blando, blando con pollo, hiposódico, blando masticatorio, diabético, celíaco e individual) y por turno. Cada menú se compone de platos ordenados como entrada, principal y postre, y cada plato se desagrega en sus ingredientes. El régimen indicado se guarda en el paciente.

El quinto (RF05) es el motor de detección de conflictos. Para un paciente y un menú, cruza los alimentos de cada plato con las preferencias del paciente que no sean "aceptado". Cada conflicto tiene una severidad (la alergia es crítica, la intolerancia es alta y el rechazo es baja), el menú recibe la severidad del peor conflicto, y para cada plato conflictivo el sistema sugiere reemplazos: platos del mismo régimen, turno y categoría, que no estén ya en el menú y que no contengan ningún alimento problemático.

El sexto (RF06) es el módulo de cocina. La planilla lista todas las camas del sanatorio, también las vacías, con el régimen del paciente que la ocupa, sus alertas alimentarias ordenadas de la más grave a la menos grave y una observación libre para cocina y camareros. La planilla solo expone cama, nombre, régimen y alertas, y no el diagnóstico ni las evoluciones, y puede descargarse en PDF.

## 4. Arquitectura

La aplicación sigue una arquitectura cliente-servidor en tres niveles. El navegador ejecuta el frontend, una aplicación de una sola página escrita en React con TypeScript, que se comunica con el backend mediante una API REST que intercambia datos en formato JSON. El backend está hecho en Java con Spring Boot, y guarda la información en una base de datos relacional PostgreSQL alojada en Neon.

```mermaid
flowchart LR
    N[Navegador<br/>React + TypeScript] -->|HTTPS + JSON<br/>token JWT| B[API REST<br/>Spring Boot]
    B -->|JPA / Hibernate| D[(PostgreSQL<br/>Neon)]
```

Dentro del backend, el código se organiza en capas con responsabilidades separadas. Los controladores reciben las solicitudes HTTP y devuelven las respuestas; los servicios contienen las reglas de negocio; los repositorios, basados en Spring Data JPA, se ocupan del acceso a la base; y las entidades representan las tablas. Entre el cliente y las entidades se interponen objetos de transferencia de datos (DTOs), con una convención de tres variantes por recurso (de creación, de edición y de respuesta). Esta separación evita exponer datos internos, como las contraseñas, y permite controlar con precisión qué campos acepta cada operación.

En el frontend, un único cliente HTTP concentra todas las llamadas a la API: agrega el token a cada pedido, traduce los errores del servidor a mensajes legibles y cierra la sesión cuando el token vence. Sobre esa base hay un proveedor de autenticación, rutas protegidas según el rol del usuario y las pantallas de cada módulo, con Tailwind CSS para los estilos.

## 5. Modelo de datos

La base es relacional (el esquema completo está en `docs/esquema_bd.sql`). Los usuarios se guardan en una tabla común, y los nutricionistas, que son un tipo particular de usuario, tienen una tabla propia con su nombre, apellido y matrícula, relacionada por la misma clave (herencia de tablas unidas en JPA). Cada paciente tiene exactamente una historia clínica, y cada historia clínica acumula sus evoluciones, que registran la nota, la fecha y hora, y el nutricionista que la firmó. La cama referencia al paciente que la ocupa mediante una columna con restricción de unicidad, lo que garantiza a nivel de la base que un paciente no puede estar en dos camas a la vez.

```mermaid
erDiagram
    USUARIO ||--o| NUTRICIONISTA : "es un"
    NUTRICIONISTA ||--o{ EVOLUCION : firma
    PACIENTE ||--|| HISTORIA_CLINICA : tiene
    HISTORIA_CLINICA ||--o{ EVOLUCION : contiene
    PACIENTE |o--o| CAMA : ocupa
    USUARIO {
        bigint id PK
        varchar username
        varchar password
        varchar rol
        boolean activo
    }
    NUTRICIONISTA {
        bigint usuario_id PK
        varchar nombre
        varchar apellido
        varchar matricula
    }
    PACIENTE {
        bigint id PK
        varchar nombre
        varchar apellido
        text diagnostico_base
        date fecha_ingreso
        date fecha_alta
    }
    EVOLUCION {
        bigint id PK
        timestamp fecha_hora
        text nota
    }
    CAMA {
        bigint id PK
        varchar numero
        int piso
        varchar sector
        varchar estado
    }
```

Los estados de las camas, los sectores y los roles se almacenan como texto con una restricción de valores permitidos, en lugar de tipos enumerados propios de PostgreSQL, para que el esquema se mantenga simple y compatible con la forma en que JPA mapea los enumerados. Los módulos de preferencias y menús agregan las tablas de alimento, preferencia alimentaria (única por paciente y alimento), plato, ingrediente de plato (con cantidad y unidad), menú (única por lista, régimen y turno) y la relación entre menús y platos, que es de muchos a muchos para que un plato pueda repetirse en varios menús. El régimen no es una tabla sino un valor fijo, igual que el turno. Las tablas se crean ejecutando ese script a mano; la aplicación solo valida que las entidades coincidan con ellas.

## 6. Seguridad

La autenticación se resuelve con tokens JWT firmados con el algoritmo HS256. Cuando una persona inicia sesión con su usuario y contraseña, el servidor comprueba las credenciales (las contraseñas se guardan cifradas con BCrypt, nunca en texto plano) y devuelve un token que incluye el nombre de usuario, el rol y una fecha de vencimiento de sesenta minutos. El frontend envía ese token en cada pedido, y Spring Security lo valida antes de dejar pasar la solicitud.

La autorización se define por rol y por ruta. El administrador gestiona usuarios y camas; los nutricionistas pueden asignar pacientes a camas, cambiar su estado, dar de alta pacientes y cargar evoluciones; y el personal de cocina solo puede ver la planilla de cocina y consultar los menús, sin acceso a datos clínicos. Los nutricionistas y administradores modifican el catálogo de alimentos, platos y menús, y cualquier usuario autenticado puede consultarlo. El cierre de la autorización se repite en el frontend, donde las rutas y los botones se ocultan según el rol, pero la protección real está en el backend, que rechaza cualquier pedido no autorizado aunque se hiciera por fuera de la interfaz. El acceso desde el navegador está limitado además por CORS a las direcciones del frontend autorizadas.

## 7. Decisiones de diseño relevantes

La asignación de camas debe ser segura frente al uso simultáneo, porque dos personas podrían intentar ocupar la misma cama a la vez. Para resolverlo, cada operación de asignación, liberación o cambio de estado se ejecuta dentro de una transacción y lee la cama con un bloqueo pesimista de fila (`SELECT ... FOR UPDATE`). Si dos pedidos coinciden, el segundo espera a que termine el primero y, al leer la cama, ya la encuentra ocupada, con lo cual el sistema responde con un conflicto en lugar de asignarla dos veces. La restricción de unicidad en la base actúa como segunda barrera. Por la misma razón, el estado "ocupada" nunca se establece manualmente: solo cambia como consecuencia de asignar un paciente, y así el estado de la cama y la presencia de un paciente no pueden contradecirse. El alta médica de un paciente registra la fecha y libera la cama dentro de la misma transacción.

La inmutabilidad de las evoluciones se garantiza en capas. La API no ofrece ninguna operación de edición ni de borrado sobre ellas, la entidad está marcada como inmutable para el mapeador (Hibernate nunca genera una actualización sobre esa tabla) y, de forma opcional, un disparador en PostgreSQL rechaza cualquier modificación hecha directamente sobre la base. La firma de cada evolución no se recibe en el pedido: el servidor toma el nombre de usuario del token ya validado y busca a ese nutricionista, y también es el servidor quien asigna la fecha y la hora, de modo que nadie puede firmar a nombre de otro profesional ni alterar la marca temporal.

Otras decisiones menores tienen su motivo. No existe la operación de eliminar pacientes, porque una historia clínica es un registro legal. Los errores de negocio se devuelven con códigos HTTP precisos (404 si no existe el recurso, 400 si el pedido es inválido, 409 si choca con el estado actual de los datos), y el frontend los muestra como mensajes claros. Por último, el servidor fija la zona horaria de Argentina, porque los servicios en la nube trabajan por defecto en UTC y las horas de las evoluciones saldrían desfasadas.

## 8. Interfaz de usuario

La pantalla principal es el mapa de camas, organizado por piso y sector, donde cada cama se muestra con un color según su estado (verde disponible, rojo ocupada, ámbar en mantenimiento y gris bloqueada), con contadores por estado y filtros. Al seleccionar una cama se abre una ventana para asignar o liberar un paciente y cambiar su estado; el administrador, además, puede crear, editar o eliminar camas. La sección de pacientes ofrece un listado con búsqueda y la ficha de cada uno, que reúne los datos filiatorios, la cama actual y la línea de tiempo de evoluciones, con el formulario de firma visible solo para nutricionistas. El administrador dispone además de una pantalla para gestionar usuarios y profesionales. La pantalla de menús muestra qué lista del ciclo corresponde a cada fecha y los platos de cada régimen y turno; la de matching evalúa un menú contra las preferencias de un paciente y muestra los conflictos y los reemplazos sugeridos; y la de cocina presenta la planilla por piso y sector y permite descargarla en PDF. En la ficha del paciente se cargan sus preferencias, el régimen y la observación para cocina. _Insertar aquí capturas de pantalla antes de entregar._

## 9. Pruebas

Las reglas de negocio de los módulos descriptos están cubiertas por pruebas unitarias del backend, escritas con JUnit y Mockito, que reemplazan los repositorios por objetos simulados y por eso no requieren conexión a la base. Las pruebas de camas verifican que solo se pueda asignar un paciente a una cama disponible, que no se pueda asignar un paciente con alta o que ya tenga otra cama, que el estado ocupada no se establezca a mano y que la liberación devuelva la cama a disponible. Las de evoluciones comprueban que la firma y la fecha las ponga el servidor, que no se puedan cargar evoluciones a pacientes con alta y que la entidad y la API no ofrezcan ninguna forma de modificar un registro. Las de pacientes verifican que se cree la historia clínica junto con el paciente y que el alta libere la cama. Se ejecutan con `./mvnw test`. Además, el flujo completo se probó manualmente recorriendo la aplicación con cada uno de los tres roles. Los módulos de preferencias, menús, matching y cocina tienen sus propias pruebas: la del matching verifica que una alergia genere un conflicto crítico, que lo aceptado no genere alertas, que los reemplazos sugeridos no contengan alimentos prohibidos y sean de la misma categoría, y que sin régimen indicado se informe un conflicto; las del catálogo comprueban que no se puedan eliminar alimentos o platos en uso; y las de cocina verifican que la planilla incluya las camas vacías y ordene las alertas por gravedad, y que la observación se recorte, se pueda vaciar y se rechace en pacientes con alta.

## 10. Despliegue

El sistema está publicado en tres servicios en la nube: la base de datos en Neon, el backend en Render, empaquetado en un contenedor Docker, y el frontend en Vercel. Las variables de entorno necesarias (conexión a la base, clave de firma de los tokens, usuario administrador inicial y orígenes permitidos) se describen en el README. Las credenciales no forman parte del repositorio: se configuran como variables de entorno en cada servicio. El backend se publica con el `Dockerfile` de `backend/tpfinal`, que compila con Maven y ejecuta el jar con un JRE liviano. La base de producción se arma ejecutando en orden `esquema_bd.sql` y `seed_menus.sql`. Direcciones públicas: _completar con la de Vercel y la de Render_.

## 11. Conclusiones y trabajo futuro

El sistema cubre los seis requerimientos funcionales de la propuesta y está publicado en la nube. Como equipo aprendimos a dividir un sistema en módulos con una arquitectura común, a resolver la concurrencia con transacciones y bloqueos, y a desplegar una aplicación con tres servicios independientes, lo que incluyó resolver problemas reales como la configuración de CORS y la sincronización del esquema de la base. Algunas líneas de mejora son revocar los tokens de usuarios desactivados antes de su vencimiento (hoy una sesión sigue válida hasta que expira), incorporar un registro de auditoría de los accesos a las historias clínicas, y sumar pruebas de integración contra una base de datos real.
