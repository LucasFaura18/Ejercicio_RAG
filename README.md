# Ejercicio_RAG · Grimorio del Dungeon Master

Aplicación web con **RAG (Retrieval-Augmented Generation) integrado** para consultar reglas, creación de personajes, clases, conjuros, objetos mágicos y monstruos de **Dungeons & Dragons 5e (SRD)**.

La aplicación se conecta a través de la **API de Open WebUI** (`GET /api/models` y `POST /api/chat/completions`), utilizando la colección de conocimiento **Grimorio del Dungeon Master** creada en Open WebUI con los documentos Markdown de la carpeta `docs/` y un modelo servido en local desde **TextGen** (`Mistral-7B-Instruct-v0.3-Q4_K_M.gguf`).

## Arquitectura y tecnologías

- **Backend / Servidor web:** Node.js (`>=20.6.0`, sin dependencias externas) en `server.js`, encargado de servir el frontend y hacer de proxy seguro hacia la API de Open WebUI leyendo las credenciales desde `.env`.
- **Frontend:** HTML, CSS y JavaScript puro en `public/` (`index.html`, `styles.css`, `app.js`), con selector de modelo, prompt de sistema editable, indicador de estado de conexión y visualización de fuentes RAG consultadas.
- **RAG y gestión de conocimiento:** Open WebUI (`http://localhost:3000`) con la colección **Grimorio del Dungeon Master** (`16` archivos `.md` de `docs/`).
- **Motor de inferencia:** TextGen (`http://host.docker.internal:5000/v1`) sirviendo el modelo `Mistral-7B-Instruct-v0.3-Q4_K_M.gguf` conectado a Open WebUI mediante API compatible con OpenAI.

## Requisitos previos

1. Tener **TextGen** ejecutando el modelo (`Mistral-7B-Instruct-v0.3-Q4_K_M.gguf`) y conectado a **Open WebUI** (`Admin → Ajustes → Conexiones`).
2. Tener creada la colección de conocimiento (**Workspace → Conocimiento → Grimorio del Dungeon Master**) en **Open WebUI** con los documentos de `docs/`.
3. Tener **Node.js 20.6+** instalado (para soporte nativo de `--env-file=.env` y `fetch`).

## Configuración y ejecución en local

1. Copia `.env.example` a `.env` y rellena tus credenciales de Open WebUI:
   ```env
   OPENWEBUI_BASE_URL=http://localhost:3000
   OPENWEBUI_API_KEY=sk-tu-api-key-aqui
   OPENWEBUI_MODEL=Mistral-7B-Instruct-v0.3-Q4_K_M.gguf
   OPENWEBUI_KNOWLEDGE_ID=id-de-tu-coleccion-rag
   ```
   > **Nota:** El archivo `.env` está incluido en `.gitignore` para no subir la API Key a GitHub.

2. Arranca la aplicación:
   ```bash
   npm start
   ```

3. Abre `http://localhost:3001` en tu navegador.

## Cómo usa la aplicación la API de Open WebUI

- `GET /api/status` (backend) consulta `GET ${OPENWEBUI_BASE_URL}/api/models` con la cabecera `Authorization: Bearer ${OPENWEBUI_API_KEY}` para comprobar la conectividad y listar los modelos disponibles.
- `POST /api/chat` (backend) envía la conversación a `POST ${OPENWEBUI_BASE_URL}/api/chat/completions` adjuntando la colección RAG en el parámetro `files`:
  ```json
  {
    "model": "Mistral-7B-Instruct-v0.3-Q4_K_M.gguf",
    "messages": [...],
    "stream": false,
    "files": [{ "type": "collection", "id": "<OPENWEBUI_KNOWLEDGE_ID>" }]
  }
  ```

## Capturas de pantalla

### 1. Conexión de TextGen en Open WebUI
Verificación de la conexión de Open WebUI hacia el servidor local de TextGen (`http://host.docker.internal:5000/v1`):

![Conexión verificada con TextGen en Open WebUI](screenshots/openwebui-textgen-conexion.png)

### 2. Colección de conocimiento (RAG) en Open WebUI
Colección **Grimorio del Dungeon Master** con los 16 documentos Markdown cargados en Open WebUI:

![Colección Grimorio del Dungeon Master en Open WebUI](screenshots/openwebui-knowledge-grimorio.png)

### 3. Pantalla inicial de la aplicación web
Vista de bienvenida en `http://localhost:3001` mostrando la conexión activa con Open WebUI, el ID de la colección RAG y el modelo cargado desde TextGen:

![Pantalla inicial del chatbot RAG](screenshots/app-inicio.png)

### 4. Chat RAG funcionando con respuestas y fuentes
Consultas reales resueltas por el modelo a través de la API de Open WebUI con citas y fuentes RAG:

![Conversación con preguntas y respuestas RAG](screenshots/app-chat-rag.png)

## Ejemplos de preguntas y respuestas

### Ejemplo 1: Pasos para crear un personaje

**Pregunta:**
> ¿Cuáles son los 5 pasos para crear un personaje según el manual?

**Respuesta obtenida del RAG:**
> Los pasos para crear un personaje según el manual son los siguientes [1]:
>
> 1. **Elija una clase.** Cada personaje es miembro de una clase, que es fundamental para describir la ocupación, habilidades especiales y estrategias favoritas del personaje.
> 2. **Determine el origen.** El origen de un personaje incluye dos elementos: el fondo y la especie. ¿Cómo gastó los años previos a una vida de aventura el personaje? ¿De quiénes son los ancestros del personaje? También puedes elegir los idiomas del personaje.
> 3. **Determine las puntuaciones de habilidades.** Mucho de lo que hace el personaje en el juego depende de las puntuaciones de habilidades del personaje.
> 4. **Elija una alineación.** La alineación es un resumen de la moral compass del personaje.
> 5. **Rellene los detalles.** Utilizando las elecciones que has hecho, rellene los detalles restantes en su hoja de personaje.
>
> Recuerda que los detalles específicos de las opciones de creación de personajes y las subclases no se incluyen en el SRD, así que para más información debes consultar el guía de jugador oficial de D&D 5e.

- **Fuente RAG reportada:** `character-creation.md`

---

### Ejemplo 2: Rasgos y equipo inicial del Bárbaro

**Pregunta:**
> ¿Cuál es el dado de golpe, las competencias de armadura y el equipo inicial del Bárbaro?

**Respuesta obtenida del RAG:**
> El dado de golpe del Bárbaro es un D12, su capacidad de armadura son de ligera y media armadura, y su equipamiento inicial es el siguiente: (A) Greataxe, 4 Handaxes, Explorer's Pack, y 15 GP; o (B) 75 GP. [2]

- **Fuente RAG reportada:** `monsters-A-Z.md`
