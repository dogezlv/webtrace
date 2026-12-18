# WebTrace · rediseño de la interfaz centrado en tareas

Este documento explica cómo la nueva interfaz de WebTrace responde al análisis de usuarios (Etapa A) y a los criterios de evaluación del prototipo. Cada decisión se relaciona con una tarea, una necesidad del análisis (#1–#9) y un principio de diseño.

**Cómo abrirlo:** `.venv\Scripts\python.exe app.py` y entrar a `http://localhost:10000`.

| Ruta | Para qué sirve |
|---|---|
| `#/` | Inicio: a quién va dirigido, las 5 tareas y las necesidades del análisis. |
| `#/estudio?tarea=N` | El estudio de trabajo, abierto directamente en la tarea N. |
| `#/evaluacion` | Página para probar las tareas con usuarios y medir los resultados. |

---

## 1. Caracterización del usuario

El usuario principal sale del análisis: **estudiantes de Computación y desarrolladores frontend junior de 19 a 28 años, hispanohablantes**, que conocen HTML, CSS y JavaScript y usan v0, ChatGPT o Claude para prototipar. Lo que les frena:

- Reescriben el prompt completo por miedo a romper lo que ya estaba bien (*prompt drift*).
- Esperan sin saber qué está haciendo la IA.
- La IA cambia bloques que no pidieron.
- Recuperar una versión anterior obliga a recordar en qué mensaje del chat estaba.
- Combinar partes de dos respuestas exige copiar código y reconciliar CSS a mano.

Cómo se refleja en la interfaz:

- **Vocabulario del dominio, sin jerga de IA:** "bloque", "versión", "portada", "catálogo". Las acciones dicen lo que hacen ("Guardar como versión nueva", "Continuar desde aquí").
- **Conocen el código, pero no quieren pelear con él:** el código siempre está a un clic (pestaña *Código*, código de cada bloque, cambios de código de una propuesta), pero ninguna tarea obliga a escribirlo.
- **Trabajan con plazos:** el modo demo (generador local) permite seguir trabajando aunque la IA no responda, y todo se guarda solo en el navegador.
- **Perfiles secundarios** (full-stack que usa IA, creadores sin formación técnica) también están en el formulario de la evaluación para comparar resultados.

---

## 2. Tareas: cómo se logra cada objetivo en el prototipo

### Cómo se distingue cada tarea

Que las tareas sean **identificables y separables** fue el requisito principal. Se resolvió con cuatro señales que siempre van juntas:

1. **Número** (1–5) en una insignia, en el mismo orden del análisis.
2. **Color propio** (`--t1` azul, `--t2` verde azulado, `--t3` naranja, `--t4` violeta, `--t5` magenta).
3. **Ícono propio** (lápiz, lupa, controles deslizantes, historial, combinar).
4. **Nombre corto** en la pestaña: Crear, Inspeccionar, Refinar, Recuperar, Combinar.

Las 5 pestañas están siempre visibles arriba (también con las teclas 1–5). Al elegir una, **solo** cambia el panel izquierdo; el árbol de versiones y la vista previa quedan en su sitio. Cada panel empieza solo con la identidad de la tarea (número, ícono y nombre). Las versiones del árbol también llevan el color de la tarea que las creó, así que el historial muestra qué se hizo en cada paso.

### Guía implícita: la interfaz no da instrucciones

La interfaz no explica con texto lo que hay que hacer; el camino se deduce de la propia interfaz (affordances y *signifiers*, Norman; "reconocer en vez de recordar", Johnson):

- **Etiquetas, no órdenes.** Los controles se nombran por lo que son o hacen ("Instrucción", "Pedir propuesta", "Antes | Después"), sin frases tipo "Haz clic en…" o "Paso 2 · ¿Qué quieres…?".
- **Estado en lugar de explicación.** La vista previa muestra solo indicadores breves ("Borrador de estilo · sin guardar", "Generando · 2/6 bloques"); los avisos confirman qué pasó ("V3 guardada · solo cambió «Portada»").
- **Señales visuales.** Al pasar el cursor, el bloque se resalta y el cursor cambia; los bloques protegidos aparecen rayados y con candado; los bloques que vienen de otra versión, con el color de la tarea 5; los campos incompletos, con borde rojo; una barra fina indica si la descripción tiene suficiente detalle.
- **Jerarquía y restricciones.** El botón principal de cada momento tiene el color de la tarea y los que todavía no tienen sentido están deshabilitados, así que el siguiente paso se ve sin leer nada.
- **Estados vacíos visuales.** Sin versiones, el árbol muestra una tarjeta fantasma "V1" y la vista previa el esqueleto de una página; las tareas que necesitan una versión muestran solo el botón "Crear la página".
- **Menos pasos explícitos.** La combinación empieza sola sobre la versión seleccionada; no hay un paso de "empezar".
- La ayuda (atajos y leyenda de colores) sigue disponible, pero solo si se pide (botón "?").

### Tarea 1 · Crear la página (formulación del prompt inicial)

Objetivo: que la IA entienda el encargo a la primera. Atiende #1, #4 y #9.

- El encargo se arma por partes en un formulario guiado: propósito, tipo de sitio, bloques y su orden (con subir, bajar, quitar y añadir), estilo (paleta, fuentes, tono) e indicaciones extra. Hay seis ejemplos listos para cargar con un clic (Lumen Atelier del storyboard, una cafetería, una tienda, un portafolio, un evento y una app), cada uno con su paleta, fuentes, tono y bloques, para que se vea qué tipo de encargo funciona bien (reconocer antes que recordar).
- **Revisión antes de generar:** la interfaz señala ambigüedades (texto demasiado corto, falta de bloques clave) y deja ver o editar el prompt exacto que recibirá la IA.
- **"Ver interpretación de la IA"**: la IA devuelve un resumen, los bloques y el estilo que piensa usar, y la interfaz marca si no coinciden con lo pedido. Así se valida la interpretación antes de gastar una generación (#9).
- **Generación progresiva:** los bloques aparecen en la vista previa en cuanto llegan, con etapas visibles, contador de tiempo y botón de cancelar. Si se cancela, los bloques ya escritos se conservan (#4).

### Tarea 2 · Inspeccionar y validar

Objetivo: comprobar qué generó la IA y de dónde viene cada parte. Atiende #1, #2 y #8.

- **Bloques de la versión con lo pedido:** una sola lista con los bloques en orden; los que se pidieron en el encargo llevan un check, los pedidos que faltan aparecen al final en rojo y el contador «n/m pedidos» resume si se cumplió el encargo.
- **Estructura de la versión:** lista de bloques con la versión que originó cada uno. Al elegir uno (en la lista o en la vista previa) se resalta en la página y se muestran su **origen** (versión e instrucción exacta), su **historial** y su **código**, que se puede copiar.
- **Prueba funcional:** desde la barra de la vista previa (común a todas las tareas): «Probar página» para usarla como visitante y los tamaños de pantalla para verla en móvil y tableta. El panel de la tarea no repite estos controles.

### Tarea 3 · Refinar sin romper (modificaciones iterativas)

Objetivo: cambiar lo necesario sin que se altere lo aprobado. Atiende #3, #5, #6 y #9.

- **Estilo sin IA:** paleta, colores, fuentes, esquinas y espaciado cambian al instante porque el estilo está separado del contenido (variables `--wt-*`). Ningún texto ni bloque puede cambiar. El borrador muestra la lista exacta de cambios y se guarda como versión nueva o se descarta. También se pueden abrir varias paletas en paralelo como versiones hermanas.
- **Un bloque con IA:** se elige el bloque; los demás aparecen rayados como **protegidos** y la IA ni siquiera los recibe. La IA devuelve una **propuesta** que se revisa antes de aplicarla: resumen de lo que hizo, vista antes/después, cambios de código y confirmación de que los otros bloques siguen idénticos. Se puede guardar, pedir otra o descartar.
- **Edición directa de textos:** para cambiar una palabra no hace falta la IA; se escribe sobre la vista previa (#6).

### Tarea 4 · Comparar y recuperar versiones

Objetivo: volver a cualquier punto sin perder nada. Atiende #3, #7 y #8.

- **Árbol de versiones** en el lienzo: a la derecha la evolución, hacia abajo las alternativas (como en el storyboard). Cada tarjeta tiene miniatura, título y tipo de cambio. La versión actual se distingue solo con un contorno grueso y sombra (sin texto), las flechas de la ruta que lleva a ella van en oscuro y las ramas ajenas a esa ruta se atenúan (figura-fondo). Las tarjetas se **arrastran** para ordenarlas a mano (las líneas las siguen) y el lienzo se desplaza arrastrando el fondo; «Reordenar» vuelve a la disposición automática.
- **Columnas plegables:** el árbol y la vista previa se pliegan a una franja de 44 px con su nombre en vertical (y el nº de versiones o la versión actual); un clic las abre. Se recuerda entre visitas.
- **Al comparar, el árbol se oculta** y las dos páginas ocupan todo el ancho. La ruta de migas (V1 › V2 › V3) está encima de la vista previa.
- **Historial buscable:** por nombre o instrucción, con filtros por tipo y "destacadas" (estrella).
- **Comparación A/B:** las dos páginas lado a lado con desplazamiento sincronizado, la lista de bloques iguales, modificados, añadidos, eliminados o movidos (al pulsar uno, ambas páginas van a él) y los cambios de estilo con sus valores.
- **"Continuar desde aquí":** retoma una versión antigua; lo siguiente sale como rama nueva. Nada se sobrescribe. Borrar solo es posible en versiones finales y se puede deshacer.

### Tarea 5 · Combinar bloques (extracción y recombinación)

Objetivo: armar una versión con lo mejor de varias sin copiar código. Atiende #5 y #7.

- Se parte de una versión base. Para cada bloque se elige de qué versión tomarlo; también se pueden añadir bloques de cualquier versión, reordenarlos o quitarlos.
- Los bloques ajenos se marcan en la lista, en la vista previa y en el árbol (la versión de origen se resalta con borde discontinuo).
- Todos los bloques heredan el estilo de la base, así que el resultado es coherente sin reconciliar CSS. La nueva versión registra sus fuentes, y el árbol las une con una línea discontinua.

---

## 3. Construcción del conocimiento

La interfaz ayuda a entender, organizar y relacionar lo que la IA produce, en vez de solo mostrar el último resultado:

- **Externalizar la memoria de trabajo.** El árbol guarda cada decisión como un objeto visible con miniatura e instrucción. No hay que recordar en qué mensaje estaba algo (Johnson, *Designing with the Mind in Mind*: la memoria de trabajo es limitada; reconocer es más fácil que recordar).
- **Relacionar causa y efecto.** Cada bloque sabe qué instrucción lo creó y en qué versión. Cada propuesta explica qué cambió. La comparación muestra la diferencia exacta de bloques y estilos. Así la persona aprende cómo sus instrucciones afectan al resultado.
- **Organizar el problema en partes.** Separar página → bloques → estilo da un modelo mental claro: el estilo se ajusta sin IA y el contenido de un bloque con IA. Esa separación es la que evita el *prompt drift*.
- **Validar antes de actuar.** La interpretación previa de la IA, la revisión de propuestas y la comparación convierten la generación en un diálogo verificable.
- **Explorar sin miedo.** Como nada se borra, las alternativas (otra paleta, otra portada) se exploran en paralelo y se comparan. Eso favorece aprender por exploración en lugar de arriesgar el trabajo hecho.

---

## 4. Necesidades, interacción e IA generativa

| Necesidad del análisis | Interacción en WebTrace | Papel de la IA |
|---|---|---|
| #1 Descubrir cómo interpreta la IA | Revisión del encargo, "Ver interpretación de la IA" | Devuelve un plan estructurado antes de generar |
| #2 Inspeccionar el código | Pestaña Código, código por bloque, cambios de una propuesta | Genera bloques autocontenidos y legibles |
| #3 Verificar cambios | Propuesta con antes/después; comparación A/B | Resume en una frase lo que cambió |
| #4 Ver el progreso | Etapas, bloques que llegan en vivo, contador, cancelar | Respuesta en streaming, bloque a bloque |
| #5 Aislar secciones | Bloques protegidos; estilo separado | Solo recibe el bloque que se edita |
| #6 Corregir directamente | Edición de textos sobre la vista previa; controles de estilo | No interviene: el control es manual |
| #7 Comparar y restaurar | Árbol, historial, comparación, "Continuar desde aquí", combinar | — |
| #8 Trazabilidad de la instrucción | Origen e historial de cada bloque | Cada cambio queda asociado a su instrucción |
| #9 Validar antes de aplicar | Interpretación previa; propuestas que se aceptan o descartan | Nunca aplica cambios por su cuenta |

La IA generativa (Gemini) se usa donde aporta: proponer la página inicial, interpretar el encargo y reescribir un bloque. Donde la persona necesita control exacto (estilo, textos, combinación, recuperación), la interacción es directa y no pasa por la IA. Esa división es la que permite cumplir las tareas y, a la vez, entender el resultado.

---

## 5. Principios de diseño aplicados

**Gestalt**
- *Proximidad y región común:* cada panel agrupa solo los controles de una tarea; las tres columnas separan qué hago (tarea), dónde estoy (árbol) y qué resulta (vista previa).
- *Similitud:* el mismo color, número e ícono identifican una tarea en la pestaña, el panel, las versiones del árbol y la guía de evaluación.
- *Continuidad y conexión:* las líneas del árbol muestran la evolución y las ramas; las líneas discontinuas, las fuentes de una combinación.
- *Figura y fondo:* el bloque elegido se resalta y los protegidos se rayan.

**Ocho reglas de oro (Shneiderman y Plaisant)**
1. *Consistencia:* los mismos botones y textos en todas las tareas ("Guardar como versión nueva", "Descartar").
2. *Atajos:* teclas 1–5 para las tareas, Ctrl+Enter para generar, Esc para cerrar, ? para la ayuda.
3. *Retroalimentación informativa:* progreso de generación, avisos de cada acción, conteo de cambios.
4. *Diálogos con cierre:* cada flujo termina en una versión nueva y un aviso que lo confirma.
5. *Prevención de errores:* revisión del encargo, bloques protegidos, propuestas que no se aplican solas, botones deshabilitados hasta que tienen sentido.
6. *Revertir acciones:* nada se sobrescribe; borrar se puede deshacer; los borradores se descartan.
7. *Control interno:* la persona decide cada cambio; la IA propone.
8. *Menos carga de memoria:* el árbol, la ruta de migas y el origen de cada bloque sustituyen al recuerdo.

**Design with the Mind in Mind (Johnson)**
- Reconocer en vez de recordar: miniaturas, títulos e instrucciones visibles.
- Atención limitada: un solo objetivo por panel y nada de texto que compita con los controles; el código y el prompt quedan plegados.
- Tiempos de respuesta: si algo tarda, se muestra progreso y se puede cancelar.

**Preece, Rogers y Sharp (*Interaction Design*)**
- Visibilidad, retroalimentación, restricciones, consistencia y affordance, aplicadas en los puntos anteriores.
- Modelo conceptual claro: página = bloques + estilo; versión = foto inmutable; tarea = una forma de actuar sobre ellas.

**Patrones de ui-patterns.com**
- *Wizard / formulario por pasos* (encargo), *Tabs* (tareas), *Breadcrumbs* (ruta de versiones), *Preview* (propuestas), *Undo* (borrar), *Inline edit* (textos y nombre del proyecto), *Search filters* (historial), *Keyboard shortcuts*, *Progressive disclosure* (prompt, código, diferencias), *Tooltips* en herramientas con solo ícono.

**Accesibilidad**
- Pestañas con roles ARIA y navegación con flechas, foco visible, regiones `aria-live` para el progreso, `prefers-reduced-motion` respetado y contraste suficiente en los colores de tarea.

---

## 6. Página de evaluación con usuarios (`#/evaluacion`)

Sirve para hacer la evaluación con usuarios de forma repetible:

1. **Nueva sesión:** código de participante (sin nombres reales), perfil, experiencia con IA y motor (Gemini o modo demo, más rápido y repetible).
2. **El estudio real con un control flotante mínimo:** solo «Tarea n de 5», el cronómetro y los botones «La terminé» / «No pude terminarla». **No muestra el escenario ni cambia de pestaña por el participante**: quien facilita lee el escenario en voz alta o entrega la hoja impresa («Imprimir hoja de escenarios»). Si una tarea necesita versiones previas, el proyecto de partida se prepara en silencio. Los escenarios plantean **objetivos, no pasos**, y los **criterios de éxito se registran solos sin mostrarse al participante**; aparecen en los resultados:
   - T1: revisó el encargo o la interpretación y generó una página con 4 bloques o más.
   - T2: seleccionó un bloque, consultó código y revisó la vista móvil o tableta.
   - T3: guardó un cambio de estilo, usó Cormorant Garamond en los títulos y guardó un cambio en un solo bloque.
   - T4: comparó dos versiones y continuó desde una versión anterior.
   - T5: tomó un bloque de otra versión y creó la versión combinada.
3. Si una tarea necesita versiones previas y no las hay, se carga un **proyecto de partida** para que cada tarea se pueda evaluar por separado.
4. Tras cada tarea: "La terminé" / "No pude terminarla", la **pregunta SEQ** (1–7) y observaciones de quien facilita. Se cuentan errores (propuestas o estilos descartados, cancelaciones, fallos) y aperturas de la ayuda (atajos y leyenda).
5. Al final, el **cuestionario Likert de 14 ítems del anexo** (control, comprensión, trazabilidad, confianza).
6. **Resultados** por sesión: porcentaje de tareas con éxito, SEQ medio, tiempos, criterios por tarea, medias por dimensión y exportación a CSV o JSON. La lista de sesiones también exporta todo junto.

Los datos se guardan solo en el navegador (`localStorage`).

---

## 7. Archivos principales

- `app.py`: endpoints `/api/health`, `/api/plan`, `/api/generate` (streaming), `/api/edit-section`.
- `client/src/lib/tasks.js`: definición de las 5 tareas y las 9 necesidades.
- `client/src/views/`: `HomeView`, `StudioView`, `EvaluationView`.
- `client/src/components/studio/`: cabecera, panel de tarea, árbol, vista previa, comparación y los paneles de cada tarea en `panels/`.
- `client/src/components/eval/`: guía, cuestionario y resultados.
- `client/src/legacy/`: la interfaz anterior, conservada sin usar.
