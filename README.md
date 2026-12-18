# WebTrace

WebTrace es una herramienta para que estudiantes de Computación y desarrolladores frontend junior generen páginas web con IA sin perder lo que ya aprobaron. Cada intento queda como una versión en un árbol; el estilo se separa de la estructura, y la IA puede cambiar un solo bloque mientras el resto queda protegido.

Este prototipo parte de [DesignTrace](https://github.com/exsitu-projects/DesignTrace) (CHI '26) y está pensado para pruebas con usuarios.

## Rutas

| Ruta | Uso |
|---|---|
| `#/` | Inicio |
| `#/estudio?tarea=N` | Estudio, abierto en la tarea N (1 a 5) |
| `#/evaluacion` | Sesión de prueba con usuarios |

Los datos de cada participante se quedan en su navegador. Al terminar, se exportan en CSV o JSON desde la página de evaluación.

## Correr en local

1. Copia `.env.example` a `.env` y pon tu `GEMINI_API_KEY`.
2. Backend:

```bash
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe app.py
```

3. Frontend en desarrollo:

```bash
cd client
npm install
npm run dev
```

En producción, `cd client && npm run build` y luego `python app.py`: Flask sirve `client/dist` en el puerto `10000`.

Sin clave de Gemini la app sigue usable en modo demo (generador local).

## Publicar para pruebas en línea

El servidor necesita Python y la clave de Gemini como variable de entorno, nunca dentro del repositorio.

Con [Render](https://render.com):

1. Entra con GitHub y crea un Web Service desde este repo.
2. Render detecta el `Dockerfile`.
3. Añade `GEMINI_API_KEY` en Environment.
4. Comparte la URL pública (`https://…onrender.com`) con los participantes.

El plan gratuito de Render se duerme si nadie lo usa; la primera carga puede tardar un minuto.

## Origen y licencia

El código original de DesignTrace está bajo licencia MIT (Xiaohan Peng y coautores). Esta adaptación conserva esa licencia. Si usas DesignTrace en trabajo académico, cita el paper de CHI '26.
