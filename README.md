# UMLStudio-Frontend

UMLStudio es una aplicación web para diseñar diagramas UML de casos de uso y de secuencia. Permite organizar diagramas en proyectos, editar sus elementos gráficamente y conservar los cambios mediante la API del backend y respaldos temporales en el navegador.

## Funcionalidades

- Registro, inicio y cierre de sesión.
- Creación, consulta, modificación y eliminación de proyectos y diagramas.
- Diagramas de casos de uso: actores, casos de uso, límites del sistema y relaciones de asociación, inclusión, extensión y generalización.
- Diagramas de secuencia: participantes, líneas de vida, mensajes, automensajes, activaciones, destrucciones y fragmentos combinados `alt`, `opt`, `loop` y `par`.
- Edición de propiedades, movimiento, redimensionamiento, zoom, cuadrícula e historial de deshacer y rehacer.
- Guardado persistente en PostgreSQL a través de la API, con control de versiones.
- Respaldo temporal automático en IndexedDB, recuperación de cambios y sincronización pendiente al restablecer la conexión.

## Tecnologías

HTML5, CSS3, JavaScript con módulos ES, SVG e IndexedDB. La interfaz está desarrollada sin frameworks de frontend.

## Requisitos previos

- Un navegador moderno, como Chrome, Edge, Brave o Firefox.
- Visual Studio Code con la extensión Live Server, o un servidor HTTP local equivalente.
- El repositorio `UMLStudio-Backend` instalado y configurado, con PostgreSQL en ejecución.
- Git, si se obtiene el proyecto mediante clonación.

## Instalación y ejecución local

### 1. Obtener el proyecto

Clona este repositorio mediante la URL disponible en **Code** de GitHub o descarga su contenido y descomprímelo. Abre la carpeta `UMLStudio-Frontend` en Visual Studio Code.

### 2. Iniciar el backend

Sigue primero las instrucciones del README de `UMLStudio-Backend`. Una vez configuradas la base de datos y las variables de entorno, ejecuta desde la carpeta del backend:

```bash
npm run dev
```

Comprueba que `http://localhost:3000/api/health` responda correctamente. El backend debe permanecer en ejecución.

### 3. Configurar la dirección de la API

Verifica que `js/api/config.js` utilice la dirección local de la API:

```javascript
export const API_URL = 'http://localhost:3000/api';
```

### 4. Iniciar Live Server

1. Instala la extensión Live Server en Visual Studio Code si todavía no la tienes.
2. Abre `index.html` desde la raíz del repositorio.
3. Haz clic derecho y selecciona **Open with Live Server**.
4. Accede a `http://localhost:5500/index.html`.

## Uso de UMLStudio

1. Registra una cuenta e inicia sesión.
2. Crea un proyecto desde el panel principal.
3. Abre el proyecto y crea un diagrama de casos de uso o de secuencia.
4. Selecciona los elementos de la paleta y colócalos en el área de trabajo. Utiliza el panel de propiedades para modificar sus características.
5. Selecciona la herramienta de relación o mensaje y los elementos correspondientes para conectarlos.
6. Pulsa **Guardar** o `Ctrl + S` para enviar los cambios al backend.
7. Regresa al proyecto y vuelve a abrir el diagrama para consultar el contenido guardado.

## Direcciones locales

| Servicio | Dirección |
| --- | --- |
| Frontend | `http://localhost:5500/index.html` |
| Backend | `http://localhost:3000` |
| API REST | `http://localhost:3000/api` |
