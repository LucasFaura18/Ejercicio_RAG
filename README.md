# Ejercicio_RAG

Aplicación piloto con **RAG integrado** conectada a la API de **Open WebUI** y modelo servido desde **TextGen**.

## Requisitos previos

1. Tener **TextGen** ejecutando el modelo y conectado a **Open WebUI**.
2. Tener creada una colección de conocimiento (**Workspace → Knowledge**) en **Open WebUI** con los documentos de la temática elegida.
3. Tener **Node.js 20.6+** instalado (sin dependencias externas).

## Configuración

1. Copia `.env.example` a `.env` (si no existe ya) y rellena tus credenciales:
   ```env
   OPENWEBUI_BASE_URL=http://localhost:3000
   OPENWEBUI_API_KEY=sk-tu-api-key-aqui
   OPENWEBUI_MODEL=nombre-de-tu-modelo
   OPENWEBUI_KNOWLEDGE_ID=id-de-tu-coleccion-rag
   ```
2. Arranca la aplicación:
   ```bash
   npm start
   ```
3. Abre `http://localhost:3001` en tu navegador.

## Capturas de pantalla

> Añade aquí las capturas de pantalla de la aplicación funcionando y de la configuración de Open WebUI + TextGen.

## Ejemplos de preguntas y respuestas

> Documenta aquí ejemplos reales de preguntas realizadas al RAG y las respuestas obtenidas.
