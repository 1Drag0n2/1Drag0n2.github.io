---
title: "TwoMillion — Evaluación de seguridad y cadena de compromiso"
description: "Informe técnico de laboratorio sobre enumeración web, control de acceso roto en API, inyección de comandos, exposición de credenciales y escalada local mediante CVE-2023-0386."
date: 2026-12-26
section: writeups
tags: [htb, twomillion, linux, api-security, broken-access-control, command-injection, cve-2023-0386, privilege-escalation]
machineUrl: "https://www.hackthebox.com/machines/TwoMillion"
draft: true
---

# Informe técnico de evaluación de seguridad

| Campo | Valor |
|---|---|
| Identificador | HACKL0G-HTB-002M |
| Activo evaluado | TwoMillion |
| Plataforma | Hack The Box |
| Tipo de evaluación | Laboratorio controlado / caja retirada |
| Sistema operativo | Linux |
| Dificultad publicada | Easy |
| Fecha de documentación | 26 de diciembre de 2026 |
| Fecha de ejecución | **Pendiente de completar con la fecha real** |
| Estado del informe | Borrador técnico — pendiente de validación y evidencias |
| Autor | HackL0g.io |

> **Clasificación:** material educativo de laboratorio. Este documento describe técnicas ejecutadas exclusivamente contra la máquina TwoMillion de Hack The Box dentro de su entorno autorizado. No debe interpretarse como una evaluación de un sistema de producción.

## 1. Declaración de uso y limitaciones

Este informe documenta una evaluación puntual sobre un objetivo de laboratorio. Los resultados representan el estado observado durante la ejecución y no deben extrapolarse a otros activos, versiones o entornos.

Las direcciones IP, nombres de usuario, cookies de sesión, tokens, contraseñas y flags deben tratarse como datos sensibles. En esta publicación se utilizan marcadores para los valores específicos de la sesión y no se publican flags ni secretos recuperados.

La ruta técnica descrita se basa en el comportamiento conocido de la máquina. Para esta primera versión se incluyen algunas **capturas ilustrativas de terceros**, tomadas del write-up público de Moiz Bootwala (ziomsec), enlazado en Referencias. No son evidencias obtenidas por el autor de HackL0g.io ni demuestran una ejecución propia. Se usan como apoyo visual y se atribuyen en cada figura. Se excluyen las capturas que exponen cookies de sesión, contraseñas, claves privadas o flags. Las evidencias originales del operador siguen pendientes y deberán sustituir estas imágenes en una futura revisión.

## 2. Resumen ejecutivo

La evaluación de TwoMillion permite recorrer una cadena de compromiso que comienza en la superficie web y termina con la obtención de privilegios de superusuario en el sistema Linux.

La aplicación reproduce una versión antigua de la plataforma Hack The Box. La fase inicial consiste en analizar el mecanismo de invitación y registrar una cuenta. Tras autenticarse, la enumeración de la API revela una operación administrativa que acepta modificaciones de atributos de usuario sin aplicar una autorización adecuada. El abuso de esta debilidad permite elevar el rol de la cuenta.

El acceso administrativo habilita una segunda debilidad: el parámetro `username` del endpoint de generación de VPN se incorpora a una operación del sistema sin neutralizar correctamente los metacaracteres. Esto permite ejecutar comandos en el contexto del proceso web y obtener acceso inicial al host.

Durante la enumeración local se identifica un archivo de configuración `.env` con credenciales de base de datos. La reutilización de esas credenciales permite cambiar al usuario local `admin`. Finalmente, la información del sistema y un mensaje disponible en el buzón local apuntan a una versión vulnerable del kernel Linux. La explotación de **CVE-2023-0386**, relacionada con OverlayFS y FUSE, permite elevar privilegios hasta `root`.

### 2.1 Cadena de ataque resumida

1. Enumeración de servicios expuestos y reconocimiento de la aplicación web.
2. Análisis del JavaScript del flujo de invitación y generación de un código válido.
3. Registro de una cuenta y autenticación en la aplicación.
4. Enumeración de endpoints de la API y abuso de asignación masiva para obtener rol administrativo.
5. Inyección de comandos en el endpoint administrativo de generación de VPN.
6. Acceso inicial al sistema como el usuario del servicio web.
7. Descubrimiento de credenciales en `.env` y reutilización para acceder como `admin`.
8. Identificación y explotación local de CVE-2023-0386 para obtener `root`.

### 2.2 Resumen de hallazgos

| ID | Hallazgo | Severidad cualitativa |
|---|---|---|
| HTB-2M-001 | Control de acceso roto / asignación masiva en API | Alta |
| HTB-2M-002 | Inyección de comandos en endpoint administrativo | Crítica |
| HTB-2M-003 | Exposición de secretos y reutilización de credenciales | Alta |
| HTB-2M-004 | Escalada local de privilegios — CVE-2023-0386 | Alta |

**Nota sobre severidad:** las categorías anteriores expresan el impacto observado en el escenario de laboratorio. No se asigna una puntuación CVSS propia a los hallazgos de la aplicación porque requeriría confirmar el contexto de despliegue, precondiciones y vector completo. Para CVE-2023-0386 se referencia la puntuación CVSS 3.1 de NVD: 7.8 (High).

## 3. Alcance y reglas de ejecución

### 3.1 Activo en alcance

| Elemento | Valor |
|---|---|
| Máquina | TwoMillion |
| Hostname utilizado | `2million.htb` |
| IP asignada | `<TARGET_IP>` |
| Interfaz de acceso | VPN de Hack The Box |
| Servicios de interés | TCP/22 y TCP/80, sujetos a validación con el escaneo de la sesión |

### 3.2 Fuera de alcance

- Cualquier sistema que no sea la instancia asignada de TwoMillion.
- Denegación de servicio, pruebas destructivas o persistencia.
- Ataques contra la infraestructura de Hack The Box o contra otros usuarios.
- Reutilización de las técnicas contra sistemas sin autorización expresa.

### 3.3 Supuestos y restricciones

- El operador dispone de una instancia activa y autorizada de la máquina.
- Los valores `<TARGET_IP>` y `<VPN_IP>` deben sustituirse por los datos de la sesión.
- Las pruebas deben detenerse si el objetivo no coincide con la máquina asignada.
- Las credenciales y flags se omiten del documento público.

## 4. Metodología

La evaluación se organiza en fases inspiradas en prácticas de pruebas de seguridad y en una secuencia de trabajo reproducible:

| Fase | Objetivo | Actividades |
|---|---|---|
| 1. Planificación | Delimitar el objetivo | Confirmar máquina, conectividad y alcance |
| 2. Reconocimiento | Identificar superficie expuesta | Escaneo TCP, detección de servicios y revisión web |
| 3. Enumeración | Comprender funcionalidades y controles | Análisis de JavaScript, rutas y API |
| 4. Validación | Confirmar debilidades | Pruebas controladas de autorización e inyección |
| 5. Acceso y escalada | Determinar el impacto | Enumeración local, revisión de configuración y kernel |
| 6. Informe | Comunicar resultados | Evidencias, riesgo, impacto y remediación |

La metodología prioriza la validación manual de los resultados del escáner. Una respuesta inesperada de una API o una versión potencialmente vulnerable no se considera confirmación suficiente hasta que exista evidencia reproducible.

## 5. Reconocimiento y enumeración

### 5.1 Descubrimiento de puertos

Se inicia con un escaneo TCP completo para identificar los puertos accesibles del objetivo:

```bash
nmap -Pn -p- --open -sS --min-rate 2000 -oN evidence/01-full-port-scan.txt <TARGET_IP>
```

A continuación, se realiza detección de versiones y scripts predeterminados sobre los puertos identificados:

```bash
nmap -Pn -sC -sV -p 22,80 -oN evidence/02-service-enum.txt <TARGET_IP>
```

**Resultado esperado según el escenario público:** servicios SSH y HTTP expuestos. Los banners y versiones exactos deben copiarse desde el resultado real de la sesión, no desde fuentes secundarias.

![Captura de Nmap publicada en el write-up de ziomsec](https://cdn.ziomsec.com/twomillion/1.webp)\n\n<sub>Figura de referencia externa. Fuente: [Moiz Bootwala — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/). No corresponde a una ejecución del autor de este informe.</sub>\n\n**Evidencia propia pendiente:** insertar captura o extracto saneado de `01-full-port-scan.txt` y `02-service-enum.txt`.

### 5.2 Resolución del nombre virtual

Si la aplicación redirige al nombre virtual de la máquina, se añade la asociación local:

```bash
echo "<TARGET_IP> 2million.htb" | sudo tee -a /etc/hosts
```

Se valida el acceso HTTP y se revisan manualmente las páginas disponibles, especialmente el flujo de inicio de sesión e invitación.

### 5.3 Análisis del mecanismo de invitación

La página de invitación carga lógica JavaScript asociada a la generación y validación del código. La revisión del archivo `inviteapi.min.js` permite identificar las funciones que interactúan con la API.

Se consulta el endpoint de ayuda:

```bash
curl -i -s -X POST http://2million.htb/api/v1/invite/how/to/generate
```

En el escenario de la máquina, la respuesta indica que el mensaje está codificado con ROT13 y señala el endpoint de generación. La transformación ROT13 permite recuperar la instrucción y continuar con la petición:

```bash
curl -i -s -X POST http://2million.htb/api/v1/invite/generate
```

El valor devuelto en `data.code` está codificado en Base64. Se decodifica localmente y se utiliza en el formulario de registro:

```bash
printf '%s' '<BASE64_INVITE_CODE>' | base64 -d
```

**Observación:** el mecanismo de invitación forma parte del reto de laboratorio. Su presencia, por sí sola, no se clasifica como vulnerabilidad independiente en este informe.

![Respuesta de generación de código de invitación publicada en el write-up de ziomsec](https://cdn.ziomsec.com/twomillion/5.webp)\n\n<sub>Figura de referencia externa. Fuente: [Moiz Bootwala — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/). El código mostrado pertenece a la sesión del autor original y no debe reutilizarse.</sub>\n\n**Evidencia propia pendiente:** captura de la respuesta ROT13, decodificación y registro satisfactorio, ocultando datos de sesión.

## 6. Explotación de la aplicación

### 6.1 Enumeración de la API

Una vez autenticado, se inspeccionan las rutas expuestas por la API:

```bash
curl -i -s http://2million.htb/api/v1
```

La respuesta enumera operaciones de usuario y operaciones administrativas. La revisión de métodos HTTP, parámetros y controles de autorización permite centrar el análisis en la ruta de actualización de configuración del usuario:

`PUT /api/v1/admin/settings/update`

La existencia de una ruta administrativa no demuestra por sí misma una vulnerabilidad. La validación debe comprobar si el servidor verifica el rol del usuario y limita los atributos que pueden modificarse.

### Hallazgo HTB-2M-001 — Control de acceso roto y asignación masiva en API

<blockquote>
**Severidad cualitativa:** Alta  
**Categoría:** Broken Access Control / Mass Assignment  
**Componente afectado:** API REST — actualización de configuración de usuario  
**Endpoint:** `PUT /api/v1/admin/settings/update`
</blockquote>

#### Descripción

La aplicación permite modificar atributos del perfil mediante una petición a la API. En el escenario vulnerable, el servidor acepta un atributo relacionado con el rol administrativo sin comprobar de forma efectiva que el usuario que realiza la operación ya disponga de autorización para modificar dicho atributo.

La debilidad combina una validación insuficiente de autorización a nivel de objeto/función con una asignación de propiedades controladas por el cliente. Un usuario autenticado puede alterar su propio nivel de privilegio dentro de la aplicación.

#### Riesgo

- **Probabilidad:** Alta en el escenario evaluado, debido a que la operación se encuentra disponible para una cuenta autenticada.
- **Impacto:** Alto. La elevación de rol habilita funcionalidades administrativas que amplían la superficie de ataque y conducen al siguiente hallazgo.
- **Resultado en laboratorio:** acceso al conjunto de operaciones administrativas, sujeto a confirmar mediante la respuesta de la API y la comprobación del rol.

#### Validación técnica

La prueba se realiza con una cuenta de laboratorio propia y una sesión válida. Se modifica únicamente el atributo de rol en el cuerpo JSON:

```http
PUT /api/v1/admin/settings/update HTTP/1.1
Host: 2million.htb
Content-Type: application/json
Cookie: PHPSESSID=<SESSION_COOKIE>

{"email":"<CONTROLLED_EMAIL>","is_admin":1}
```

Después de la petición, se consulta el endpoint de comprobación administrativa y se registra la respuesta:

```http
GET /api/v1/admin/auth HTTP/1.1
Host: 2million.htb
Cookie: PHPSESSID=<SESSION_COOKIE>
```

#### Evidencia

- **Figura 1:** petición de actualización de perfil con el atributo de rol.
- **Figura 2:** respuesta de la API que confirma el cambio de privilegio.
- **Figura 3:** comprobación del estado administrativo de la cuenta.

> **Pendiente:** incorporar capturas propias de la petición, respuesta y comprobación del rol. Se omiten deliberadamente capturas públicas de este paso cuando exponen cookies de sesión. Ocultar cookies, tokens y datos personales.

#### Recomendaciones de remediación

1. Aplicar autorización del lado del servidor en cada endpoint y para cada operación sensible.
2. Definir una lista explícita de atributos editables por el usuario; rechazar campos como `is_admin` en operaciones de perfil ordinarias.
3. Separar las operaciones administrativas en controladores y políticas de autorización específicas.
4. No confiar en campos enviados por el cliente, aunque la interfaz no permita editarlos.
5. Añadir pruebas automatizadas negativas que verifiquen que un usuario estándar no puede cambiar su rol ni modificar atributos privilegiados.
6. Registrar y alertar cambios de roles, especialmente cuando no procedan de un flujo administrativo aprobado.

### 6.2 Inyección de comandos en la generación de VPN

Con el rol administrativo disponible, se analiza la funcionalidad de generación de configuraciones VPN. El endpoint administrativo recibe un nombre de usuario y lo utiliza en una operación del sistema.

La validación controlada del parámetro revela que los caracteres de control de shell no se neutralizan correctamente. Esto permite alterar el comando que ejecuta el servidor.

### Hallazgo HTB-2M-002 — Inyección de comandos en endpoint administrativo

<blockquote>
**Severidad cualitativa:** Crítica  
**Categoría:** CWE-78 — Improper Neutralization of Special Elements used in an OS Command  
**Componente afectado:** API REST — generación administrativa de VPN  
**Endpoint:** `POST /api/v1/admin/vpn/generate`
</blockquote>

#### Descripción

El endpoint procesa el parámetro `username` y lo incorpora a una operación del sistema operativo. Al no utilizar una invocación segura del proceso ni validar estrictamente el dato, un usuario con acceso administrativo puede introducir metacaracteres que alteran la interpretación del comando.

La explotación de esta condición permite ejecutar instrucciones arbitrarias con los privilegios del proceso web. En el laboratorio, esta ejecución se utiliza para establecer un canal de acceso remoto controlado y comenzar la enumeración del sistema.

#### Riesgo

- **Probabilidad:** Alta una vez obtenido el rol administrativo, ya que el parámetro es controlable por el usuario.
- **Impacto:** Crítico. La ejecución de comandos en el servidor compromete la confidencialidad, integridad y disponibilidad del activo.
- **Resultado en laboratorio:** ejecución de comandos en el contexto del servicio web y obtención de acceso inicial al host.

#### Validación técnica

La prueba inicial debe ser no destructiva y limitarse a una comprobación de identidad del proceso. Se envía una petición autenticada al endpoint con un valor de prueba que permita confirmar si el servidor interpreta separadores de comandos.

**Petición de referencia:**

```http
POST /api/v1/admin/vpn/generate HTTP/1.1
Host: 2million.htb
Content-Type: application/json
Cookie: PHPSESSID=<SESSION_COOKIE>

{"username":"<CONTROLLED_TEST_VALUE>"}
```

Una vez confirmada la ejecución, el operador puede establecer una sesión remota dentro de la VPN de laboratorio utilizando su dirección de túnel y un puerto de escucha controlado. No deben reutilizarse direcciones ni sesiones de otras ejecuciones.

#### Evidencia

- **Figura 4:** petición controlada al endpoint administrativo.
- **Figura 5:** resultado que demuestra ejecución de comandos.
- **Figura 6:** sesión obtenida y comprobación del contexto de ejecución mediante `id`.

> **Pendiente:** añadir capturas propias. Se omiten capturas públicas de la prueba de inyección cuando muestran cookies de sesión o parámetros vinculados a la sesión de otro autor. No incluir direcciones IP públicas, tokens ni datos personales.

#### Recomendaciones de remediación

1. Evitar la construcción de comandos del sistema mediante concatenación de cadenas.
2. Invocar procesos con APIs que reciban argumentos separados, sin pasar por un intérprete de shell.
3. Aplicar validación estricta por lista permitida al nombre de usuario.
4. Ejecutar el servicio con una cuenta dedicada, sin privilegios innecesarios y con acceso mínimo al sistema de archivos.
5. Segmentar las funciones administrativas y limitar su exposición.
6. Incorporar pruebas SAST/DAST y casos de regresión para entradas con metacaracteres.
7. Monitorizar procesos hijos inesperados, conexiones salientes anómalas y actividad del servicio web fuera de su comportamiento normal.

## 7. Enumeración local y movimiento entre cuentas

### 7.1 Identificación del contexto inicial

Una vez obtenido acceso al sistema, se registra el contexto de ejecución:

```bash
id
whoami
hostname
pwd
```

Se revisan los directorios de la aplicación y los archivos de configuración accesibles para el usuario del servicio. En el escenario de TwoMillion se identifica un archivo `.env` que contiene parámetros de conexión a la base de datos.

### Hallazgo HTB-2M-003 — Exposición de credenciales y reutilización de secretos

<blockquote>
**Severidad cualitativa:** Alta  
**Categoría:** CWE-522 — Insufficiently Protected Credentials / CWE-798 — Use of Hard-coded Credentials  
**Componente afectado:** archivo de configuración de la aplicación (`.env`) y autenticación local
</blockquote>

#### Descripción

El archivo de entorno de la aplicación contiene credenciales de acceso a la base de datos. La información queda accesible desde el contexto comprometido del servicio web. En el escenario de laboratorio, la contraseña asociada a la configuración se reutiliza para una cuenta local del sistema.

La exposición inicial de un secreto facilita el movimiento desde la cuenta del servicio web hacia una cuenta local con mayores capacidades. La reutilización amplifica el impacto de una filtración que, de otro modo, podría estar limitada a un único servicio.

#### Riesgo

- **Probabilidad:** Alta cuando un proceso comprometido puede leer archivos de configuración y los secretos no están aislados.
- **Impacto:** Alto. La reutilización de credenciales permite acceder a otra identidad del sistema y facilita la escalada posterior.
- **Resultado en laboratorio:** acceso como el usuario local `admin`, tras validar la reutilización de la credencial.

#### Evidencia y validación

Se documenta la existencia del archivo y los nombres de las variables, pero los valores secretos deben redactarse:

```bash
# No publicar el contenido completo del archivo
grep -E '^(DB_HOST|DB_DATABASE|DB_USERNAME)=' .env
```

La contraseña debe omitirse del informe público. La validación de acceso SSH se registra sin incluir el secreto:

```bash
ssh admin@2million.htb
```

Tras autenticarse, se confirma el contexto:

```bash
id
whoami
```

#### Evidencia

- **Figura 7:** ubicación y permisos del archivo `.env`.
- **Figura 8:** extracto redactado de las variables de configuración.
- **Figura 9:** sesión SSH como `admin` y salida de `id`.

#### Recomendaciones de remediación

1. No almacenar secretos reutilizables en archivos legibles por cuentas de servicio que no los necesitan.
2. Aplicar permisos restrictivos a los archivos de entorno y separar identidades de ejecución.
3. Utilizar un gestor de secretos o mecanismo de inyección de credenciales apropiado al entorno.
4. Rotar inmediatamente los secretos expuestos y eliminar su reutilización entre servicios y cuentas locales.
5. Aplicar autenticación multifactor donde sea viable y restringir SSH por identidad, origen y necesidad operativa.
6. Revisar repositorios, artefactos, copias de seguridad y registros para detectar filtraciones adicionales.
7. Auditar accesos a archivos sensibles y autenticaciones exitosas con credenciales compartidas.

## 8. Escalada local de privilegios

### 8.1 Enumeración del sistema

Con acceso como `admin`, se recopila información del sistema y del kernel:

```bash
uname -a
cat /etc/os-release
id
```

También se revisa el buzón local del usuario:

```bash
cat /var/mail/admin
```

En el escenario de la máquina, el mensaje hace referencia a una vulnerabilidad relacionada con OverlayFS y FUSE. Esta pista dirige la investigación hacia **CVE-2023-0386**.\n\n![Correo local de referencia sobre OverlayFS y FUSE](https://cdn.ziomsec.com/twomillion/29.webp)\n\n<sub>Figura de referencia externa. Fuente: [Moiz Bootwala — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/). No constituye evidencia de acceso del autor de este informe.</sub>

La presencia de una versión de kernel aparentemente antigua es un indicador para investigar, no una confirmación automática de vulnerabilidad. La validación debe considerar los parches aplicados por la distribución y el comportamiento del sistema.\n\n![Salida uname de una ejecución publicada por ziomsec](https://cdn.ziomsec.com/twomillion/30.webp)\n\n<sub>Figura de referencia externa. Fuente: [Moiz Bootwala — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/). La versión mostrada debe contrastarse con la obtenida en la sesión propia.</sub>

### Hallazgo HTB-2M-004 — Escalada local mediante CVE-2023-0386

<blockquote>
**Severidad:** Alta  
**CVSS 3.1 (NVD):** 7.8 — High  
**Vector:** `CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H`  
**Categoría:** Linux Kernel — OverlayFS / FUSE  
**CVE:** [CVE-2023-0386](https://nvd.nist.gov/vuln/detail/CVE-2023-0386)
</blockquote>

#### Descripción

CVE-2023-0386 es una vulnerabilidad de escalada local de privilegios en el subsistema OverlayFS del kernel Linux. El fallo se relaciona con la gestión de propiedad y atributos de archivos durante determinadas operaciones de copia (*copy-up*) entre sistemas de archivos.

Bajo las condiciones afectadas, un usuario local sin privilegios puede provocar que un archivo con atributos privilegiados conserve propiedades que no deberían trasladarse al destino. La combinación de FUSE, espacios de nombres de usuario y OverlayFS puede utilizarse para alcanzar ejecución con privilegios elevados.

#### Riesgo

- **Probabilidad:** Alta en un host vulnerable cuando el atacante ya dispone de una cuenta local y se cumplen las condiciones necesarias para la explotación.
- **Impacto:** Alto. Una explotación satisfactoria permite elevar privilegios locales y comprometer el sistema.
- **Resultado en laboratorio:** obtención de una shell con identidad `root`.

#### Validación técnica

Se documenta primero la información del kernel y la distribución:

```bash
uname -r
cat /etc/os-release
```

La referencia de la vulnerabilidad se contrasta con fuentes del fabricante y bases de datos reconocidas. La explotación se realiza únicamente dentro de la máquina asignada y siguiendo las instrucciones del PoC elegido, registrando su procedencia y hash antes de ejecutarlo.

Después de la prueba se valida el contexto:

```bash
id
whoami
```

El resultado esperado en el laboratorio es que la identidad efectiva corresponda a `root`.

#### Evidencia

- **Figura 10:** versión del kernel y distribución.
- **Figura 11:** mensaje local que orienta hacia OverlayFS/FUSE.
- **Figura 12:** procedencia y compilación del PoC utilizado.
- **Figura 13:** comprobación final de privilegios mediante `id`.

![Compilación del PoC CVE-2023-0386 en una ejecución publicada por ziomsec](https://cdn.ziomsec.com/twomillion/33.webp)\n\n<sub>Figura de referencia externa. Fuente: [Moiz Bootwala — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/).</sub>\n\n![Resultado de ejecución del PoC con shell root, publicado por ziomsec](https://cdn.ziomsec.com/twomillion/35.webp)\n\n<sub>Figura de referencia externa. Fuente: [Moiz Bootwala — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/). No se incluye la captura de lectura de flags.</sub>\n\n> **Pendiente:** registrar la versión exacta del kernel observada, el repositorio del PoC utilizado, su commit o hash y las capturas de la ejecución propia. No afirmar que un kernel es vulnerable únicamente por su número de versión: las distribuciones pueden aplicar parches retroactivos.

#### Recomendaciones de remediación

1. Actualizar el kernel a una versión corregida publicada por el proveedor de la distribución.
2. Aplicar los avisos de seguridad específicos de la distribución y reiniciar el sistema cuando corresponda.
3. Restringir el uso de FUSE y de espacios de nombres de usuario cuando no sean necesarios para la operación.
4. Revisar permisos y capacidades de binarios privilegiados.
5. Monitorizar la creación de montajes OverlayFS/FUSE y actividad anómala de namespaces.
6. Mantener inventario de kernel y estado de parches; no basar la evaluación únicamente en el número de versión upstream.

## 9. Conclusión

La máquina TwoMillion demuestra cómo varias debilidades de distinta naturaleza pueden encadenarse hasta producir el compromiso completo de un host.

El punto de entrada lógico no depende de una vulnerabilidad aislada del sistema operativo, sino de una secuencia de fallos en la aplicación: controles de autorización insuficientes, confianza excesiva en atributos enviados por el cliente e invocación insegura de comandos del sistema. Una vez obtenido acceso al proceso web, la exposición de secretos y su reutilización permiten cambiar de identidad. Finalmente, una vulnerabilidad local del kernel proporciona el salto a privilegios de superusuario.

Desde una perspectiva defensiva, los controles prioritarios son la autorización del lado del servidor, la eliminación de la construcción de comandos mediante shell, la protección y rotación de secretos, la separación de identidades y una política de actualización de kernel rigurosa.

**Resultado del escenario:** la cadena de ataque documentada conduce desde una cuenta web controlada por el evaluador hasta privilegios `root` en el host de laboratorio. La publicación definitiva de este informe queda condicionada a incorporar evidencias originales de la ejecución.

## 10. Lecciones técnicas

- Una API debe autorizar cada operación en el servidor; ocultar botones en la interfaz no es un control de seguridad.
- Los objetos recibidos desde el cliente deben mapearse a campos permitidos explícitamente.
- Los parámetros de usuario nunca deben concatenarse directamente en comandos del sistema.
- Los secretos accesibles desde una aplicación comprometida deben tener alcance mínimo y no reutilizarse.
- La enumeración local debe combinar versión, configuración, avisos del proveedor y validación técnica.
- Una conclusión profesional distingue entre indicio, hipótesis, vulnerabilidad confirmada y explotación demostrada.

## 11. Referencias

1. [Hack The Box — TwoMillion](https://www.hackthebox.com/machines/TwoMillion)
2. [NIST National Vulnerability Database — CVE-2023-0386](https://nvd.nist.gov/vuln/detail/CVE-2023-0386)
3. [Ubuntu Security — CVE-2023-0386](https://ubuntu.com/security/CVE-2023-0386)
4. [Red Hat — CVE-2023-0386](https://access.redhat.com/security/cve/cve-2023-0386)
5. [Datadog Security Labs — OverlayFS CVE-2023-0386: overview and detection](https://securitylabs.datadoghq.com/articles/overlayfs-cve-2023-0386/)\n6. [Moiz Bootwala (ziomsec) — Two Million HTB Writeup](https://ziomsec.com/writeups/hackthebox/twomillion/) — fuente de las capturas externas atribuidas en este documento.

---

## Anexo A — Lista de control antes de publicar

- [ ] Sustituir la fecha de ejecución por la fecha real.
- [ ] Registrar la IP de la máquina solo si no supone revelar información sensible.
- [ ] Adjuntar el escaneo Nmap original y revisar que corresponde al objetivo.
- [ ] Adjuntar capturas propias para cada hallazgo y sustituir las imágenes externas ilustrativas.\n- [ ] Confirmar las condiciones de reutilización de las capturas externas antes de mantenerlas en una publicación pública.
- [ ] Redactar cookies, tokens, contraseñas, correos personales y flags.
- [ ] Registrar versiones, herramientas y comandos realmente utilizados.
- [ ] Registrar el PoC de CVE-2023-0386 con URL, commit y hash.
- [ ] Comprobar que las conclusiones están respaldadas por evidencia.
- [ ] Revisar ortografía, enlaces y consistencia de severidades.
- [ ] Cambiar `draft: true` a `draft: false` únicamente después de completar la revisión.

## Anexo B — Convención de evidencias

Guardar las capturas en una carpeta junto al material de trabajo y utilizar nombres secuenciales:

```text
evidence/
├── 01-full-port-scan.png
├── 02-service-enum.png
├── 03-invite-flow.png
├── 04-api-route-enumeration.png
├── 05-role-change-request.png
├── 06-command-injection-validation.png
├── 07-initial-shell.png
├── 08-env-redacted.png
├── 09-admin-session.png
├── 10-kernel-enumeration.png
└── 11-root-proof.png
```

Cada figura debe incluir número, descripción breve, origen y fecha de captura. Conservar los originales fuera del repositorio público si contienen datos sensibles.
