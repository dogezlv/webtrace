import os
import re
import uuid
import base64
import mimetypes
from io import BytesIO
from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
from dotenv import load_dotenv
from PIL import Image, ImageFilter
from google import genai
from google.genai import types

load_dotenv()

app = Flask(__name__, static_folder='client/dist', static_url_path='')
# CORS(app, resources={r"/*": {"origins": ["http://localhost:5173", "http://localhost:5174","http://localhost:5175", "http://127.0.0.1:10000"]}})
CORS(app)
client = genai.Client(api_key=os.environ.get('GEMINI_API_KEY'))

TEXT_MODELS = [
    model for model in [
        os.environ.get('GEMINI_TEXT_MODEL'),
        'gemini-3.5-flash-lite',
        'gemini-3.5-flash',
        'gemini-flash-lite-latest',
        'gemini-flash-latest',
    ] if model
]
IMAGE_MODELS = [
    model for model in [
        os.environ.get('GEMINI_IMAGE_MODEL'),
        'gemini-3.1-flash-image',
        'gemini-2.5-flash-image',
        'gemini-3.1-flash-lite-image',
    ] if model
]

STATIC_DIR = os.path.abspath('static')


def safe_static_path(path: str) -> str:
    """
    path: e.g. 'static/assets/a2e8.png' or '/static/assets/a2e8.png' (sent by the client)
    returns: absolute path, only if it is an existing file inside static/
    """
    rel = path.lstrip('/')
    if rel.startswith('static/'):
        rel = rel[len('static/'):]
    full = os.path.abspath(os.path.join(STATIC_DIR, rel))
    if os.path.commonpath([full, STATIC_DIR]) != STATIC_DIR or not os.path.isfile(full):
        raise ValueError("Invalid image path")
    return full


def decode_data_url(data: str) -> bytes:
    """'data:image/png;base64,AAA...' or plain base64 -> raw bytes"""
    if data.startswith("data:"):
        data = data.split(",", 1)[1]
    return base64.b64decode(data)


def error_response(e: Exception):
    # full traceback stays in the server log; the client only gets the message
    app.logger.exception(e)
    return jsonify({"error": str(e)}), 500


def data_url_mime(data: str) -> str:
    if isinstance(data, str) and data.startswith("data:"):
        return data.split(";", 1)[0][5:] or "image/png"
    return "image/png"


def image_part(data: str) -> types.Part:
    return types.Part.from_bytes(data=decode_data_url(data), mime_type=data_url_mime(data))


def png_part(image: Image.Image) -> types.Part:
    buf = BytesIO()
    image.save(buf, format="PNG")
    return types.Part.from_bytes(data=buf.getvalue(), mime_type="image/png")


def response_text(response) -> str:
    text = (getattr(response, "text", None) or "").strip()
    if text:
        return text
    raise RuntimeError("Gemini did not return text")


def response_image_bytes(response) -> bytes:
    parts = list(getattr(response, "parts", None) or [])
    if not parts and response.candidates:
        content = response.candidates[0].content
        parts = list(getattr(content, "parts", None) or [])
    for part in parts:
        inline = getattr(part, "inline_data", None)
        if inline and inline.data:
            data = inline.data
            if isinstance(data, str):
                data = base64.b64decode(data)
            return data
    raise RuntimeError("Gemini did not return an image")


def png_data_url(data: bytes) -> str:
    image = Image.open(BytesIO(data))
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA")
    buf = BytesIO()
    image.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def generate_gemini_text(**kwargs):
    last_error = None
    seen = set()
    for model in TEXT_MODELS:
        if model in seen:
            continue
        seen.add(model)
        try:
            return client.models.generate_content(model=model, **kwargs)
        except Exception as e:
            last_error = e
            message = str(e).lower()
            if "not found" in message or "not_found" in message or "404" in message or "no longer available" in message:
                app.logger.warning("Text model %s unavailable: %s", model, e)
                continue
            raise
    raise last_error or RuntimeError("No Gemini text model is available")


def generate_gemini_image(contents, aspect_ratio=None):
    config_kwargs = {"response_modalities": ["IMAGE"]}
    if aspect_ratio:
        config_kwargs["image_config"] = types.ImageConfig(aspect_ratio=aspect_ratio)
    config = types.GenerateContentConfig(**config_kwargs)
    last_error = None
    seen = set()
    for model in IMAGE_MODELS:
        if model in seen:
            continue
        seen.add(model)
        try:
            return client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )
        except Exception as e:
            last_error = e
            message = str(e).lower()
            if "not found" in message or "not_found" in message or "404" in message or "no longer available" in message:
                app.logger.warning("Image model %s unavailable: %s", model, e)
                continue
            raise
    raise last_error or RuntimeError("No Gemini image model is available")


def open_rgba(data: str) -> Image.Image:
    return Image.open(BytesIO(decode_data_url(data))).convert("RGBA")


def edit_mask_from_alpha(original: Image.Image, mask_source: Image.Image) -> Image.Image:
    """Frontend mask is the canvas with the lasso erased, so transparent pixels are the edit region."""
    if mask_source.size != original.size:
        mask_source = mask_source.resize(original.size, Image.Resampling.NEAREST)
    alpha = mask_source.getchannel("A")
    edit = alpha.point(lambda value: 255 if value < 250 else 0)
    if edit.getextrema() == (0, 0):
        return None
    return edit


def mask_guide(original: Image.Image, edit_mask: Image.Image) -> Image.Image:
    base = original.convert("RGBA")
    overlay = Image.new("RGBA", base.size, (255, 0, 255, 110))
    marked = Image.composite(overlay, Image.new("RGBA", base.size, (0, 0, 0, 0)), edit_mask)
    return Image.alpha_composite(base, marked).convert("RGB")


def binary_mask_image(edit_mask: Image.Image) -> Image.Image:
    # Gemini binary masks use white for the region to edit and black to keep.
    return edit_mask.convert("L")


def blend_edit(original: Image.Image, generated: Image.Image, edit_mask: Image.Image) -> Image.Image:
    generated = generated.convert("RGBA").resize(original.size, Image.Resampling.LANCZOS)
    soft = edit_mask.filter(ImageFilter.GaussianBlur(radius=2))
    return Image.composite(generated, original.convert("RGBA"), soft)


def static_to_base64(file_path: str) -> str:
    """
    file_path: e.g. 'static/assets/a2e82503-5350-4eb4.png'
    returns:  'data:image/png;base64,AAA...'
    """

    mime, _ = mimetypes.guess_type(file_path) or ('application/octet-stream', None)

    with open(file_path, 'rb') as f:
        b64 = base64.b64encode(f.read()).decode('utf-8')

    return f'data:{mime};base64,{b64}'
def base64_to_static(base64_url, output_dir="static/assets"):
    # Ensure the directory exists
    os.makedirs(output_dir, exist_ok=True)

    # Split the header and the base64 data
    if ',' not in base64_url:
        raise ValueError("Invalid base64 image URL")

    header, encoded = base64_url.split(",", 1)

    # Determine the image extension from the header
    if "image/png" in header:
        ext = "png"
    elif "image/jpeg" in header:
        ext = "jpg"
    else:
        raise ValueError("Unsupported image format")

    # Generate unique filename
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(output_dir, unique_name)

    # Decode and save
    with open(file_path, "wb") as f:
        f.write(base64.b64decode(encoded))

    return file_path  # e.g., 'static/assets/abc123.png'

@app.route('/upload', methods=['POST'])
def upload_image():
    print("Upload route hit")
    if 'file' not in request.files:
        print("No file part in request")
        return jsonify({"error": "No file part"}), 400

    file = request.files['file']
    if file.filename == '':
        print("Empty filename")
        return jsonify({"error": "No selected file"}), 400

    unique_name = str(uuid.uuid4())
    filename = f"{unique_name}.png"

    UPLOAD_FOLDER = os.path.join('static', 'assets')
    print(f"Upload folder path: {UPLOAD_FOLDER}")
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    save_path = os.path.join(UPLOAD_FOLDER, filename)
    filepath = f"/static/assets/{filename}"
    # filepath = f"http://localhost:10000/static/assets/{filename}"
    try:
        file.save(save_path)
        print(f"File saved at {save_path}")
    except Exception as e:
        print(f"Exception when saving file: {e}")
        return jsonify({"error": "Failed to save file"}), 500

    # Verify file exists immediately after saving
    if not os.path.exists(save_path):
        print("File does not exist after saving!")
        return jsonify({"error": "File missing after save"}), 500
    else:
        print("File verified on disk")

    return jsonify({"message": "File saved", "filepath": filepath, "id": unique_name})


def remove_bg(src_img_path, out_img_path):
    model_choices = ["u2net", "u2net_human_seg", "u2netp"]
    with open(src_img_path, "rb") as f:
        data = f.read()
    try:
        from backgroundremover.bg import remove
    except ImportError as exc:
        raise RuntimeError('La eliminación de fondo no está disponible en este servidor') from exc
    img = remove(
        data,
        model_name=model_choices[0],
        alpha_matting=True,
        alpha_matting_foreground_threshold=240,
        alpha_matting_background_threshold=10,
        alpha_matting_erode_structure_size=10,
        alpha_matting_base_size=1000
    )
    with open(out_img_path, "wb") as f:
        f.write(img)

@app.route('/remove-bg', methods=['POST'])
def remove_bg_endpoint():
    # remove_bg('static/assets/cherry.jpg', 'static/assets/cherryout.jpg')
    json_data = request.get_json()
    if not json_data or 'src' not in json_data:
        return jsonify({"error": "JSON must include 'src' and 'dst'"}), 400
    src_path = json_data['src']
    unique_name = str(uuid.uuid4())  # e.g. 'a8098c1a-f86e-11da-bd1a-00112444be1e'
    dst_path = f"static/assets/{unique_name}.png"

    try:
        if src_path.startswith("data:image"):
            src_path = base64_to_static(src_path)
        else:
            src_path = safe_static_path(src_path)
        remove_bg(src_path, dst_path)
        return jsonify({"status": "success", "output": static_to_base64(dst_path)})
    except Exception as e:
        return error_response(e)


@app.route('/sample-properties', methods=['POST'])
def sample_properties():
    json_data = request.get_json()
    prompt = json_data.get('prompt', '')

    try:

        response = generate_gemini_text(contents=prompt)
        output = response_text(response)
        print(output)

        return jsonify({

            "output": output,
        })

    except Exception as e:
        return error_response(e)

@app.route('/text-to-image', methods=['POST','OPTIONS'])
def text_to_image():
    if request.method == "OPTIONS":
        return "", 200
    json_data = request.get_json()
    if not json_data or 'prompt' not in json_data:
        return jsonify({"error": "JSON must include 'image_base64' and 'output_path'"}), 400

    prompt = json_data.get('prompt', '')
    # output_path = json_data['output_path']

    try:
        result = generate_gemini_image(prompt, aspect_ratio="1:1")
        result_base64 = png_data_url(response_image_bytes(result))

        return jsonify({
            "status": "success",
            "output": result_base64,
        })

    except Exception as e:
        return error_response(e)

@app.route('/edit-image', methods=['POST','OPTIONS'])
def edit_image():
    if request.method == "OPTIONS":
        return "", 200
    json_data = request.get_json()

    prompt = json_data.get('prompt', '')
    original_image = json_data.get('original_image')  #  base64
    total_mask = json_data.get('total_mask')  #  base64
    try:
        original = open_rgba(original_image)
        edit_mask = edit_mask_from_alpha(original, open_rgba(total_mask)) if total_mask else None
        if edit_mask is not None:
            print('gemini edit image with mask')
            instruction = (
                f"{prompt}\n\n"
                "Edit only the region that is transparent in the original selection. "
                "The second image marks that region in magenta. "
                "The third image is a mask: white pixels must change and black pixels must stay. "
                "Keep everything outside the marked region unchanged."
            )
            contents = [
                png_part(original.convert("RGB")),
                png_part(mask_guide(original, edit_mask)),
                png_part(binary_mask_image(edit_mask)),
                instruction,
            ]
        else:
            print('gemini edit whole image')
            contents = [png_part(original.convert("RGB")), prompt]

        result = generate_gemini_image(contents)
        generated_bytes = response_image_bytes(result)
        if edit_mask is not None:
            blended = blend_edit(original, Image.open(BytesIO(generated_bytes)), edit_mask)
            buf = BytesIO()
            blended.save(buf, format="PNG")
            result_base64 = png_data_url(buf.getvalue())
        else:
            result_base64 = png_data_url(generated_bytes)


        return jsonify({
            "status": "success",
            "output": result_base64,
        })

    except Exception as e:
        return error_response(e)

@app.route('/image-to-labels', methods=['POST'])
def image_to_labels():

    data = request.json
    image_path = data.get('image_path')  # either static/... or base64
    prompt = data.get('prompt')
    system_prompt = data.get('system_prompt')
    try:
        if image_path.startswith("data:image"):
            full_path = image_path
        else:
            full_path = static_to_base64(safe_static_path(image_path))
        response = generate_gemini_text(
            contents=[image_part(full_path), prompt or ""],
            config=types.GenerateContentConfig(system_instruction=system_prompt or ""),
        )
        output = response_text(response)
        print(output)
        return jsonify({
            "status": "success",
            "output": output,
        })

    except Exception as e:
        return error_response(e)


PAGE_SYSTEM_PROMPT = """You generate compact standalone HTML pages.

Output rules:
- Return only one complete HTML document (<!DOCTYPE html>…</html>).
- Inline CSS in <head>. No markdown, no commentary, no external JS/CSS.
- Keep markup lean: semantic sections, short copy, polished spacing.
"""

PAGE_EDIT_SYSTEM_PROMPT = """You edit an existing standalone HTML page with minimal changes.

Output rules:
- Return only one complete HTML document.
- Change only what the user asked for.
- Preserve structure, section order, and wording unless the request requires otherwise.
- Keep CSS inline. No markdown or commentary.
"""


def clean_generated_html(content: str) -> str:
    if not content:
        return ''
    start = re.search(r'<!DOCTYPE html>|<html[\s>]', content, flags=re.IGNORECASE)
    if not start:
        return content.strip()
    document_html = content[start.start():]
    end = document_html.lower().find('</html>')
    if end < 0:
        return content.strip()
    return document_html[: end + len('</html>')].strip()


def generate_page_html(user_prompt: str, current_html: str | None = None) -> str:
    if current_html:
        contents = [
            "Current HTML:\n" + current_html,
            user_prompt or "Improve this page with minimal changes.",
        ]
        system_prompt = PAGE_EDIT_SYSTEM_PROMPT
    else:
        contents = [
            user_prompt
            or "Create a compact polished landing page with hero, short copy, and one CTA."
        ]
        system_prompt = PAGE_SYSTEM_PROMPT
    response = generate_gemini_text(
        contents=contents,
        config=types.GenerateContentConfig(system_instruction=system_prompt),
    )
    return clean_generated_html(response_text(response))


@app.route('/generate-page', methods=['POST', 'OPTIONS'])
def generate_page():
    if request.method == "OPTIONS":
        return "", 200
    json_data = request.get_json() or {}
    prompt = json_data.get('prompt', '')
    attributes = json_data.get('attributes') or {}
    try:
        attr_bits = []
        for key, value in attributes.items():
            if value:
                attr_bits.append(f"{key}: {value}")
        full_prompt = prompt or "Create a polished marketing landing page."
        if attr_bits:
            full_prompt += "\n\nApply these design attributes:\n- " + "\n- ".join(attr_bits)
        html = generate_page_html(full_prompt)
        if not html:
            raise RuntimeError("Gemini did not return an HTML document")
        return jsonify({"status": "success", "output": html})
    except Exception as e:
        return error_response(e)


@app.route('/edit-page', methods=['POST', 'OPTIONS'])
def edit_page():
    if request.method == "OPTIONS":
        return "", 200
    json_data = request.get_json() or {}
    prompt = json_data.get('prompt', '')
    html = json_data.get('html') or json_data.get('original_html') or ''
    try:
        if not html:
            return jsonify({"error": "JSON must include 'html'"}), 400
        output = generate_page_html(prompt or "Improve this page.", html)
        if not output:
            raise RuntimeError("Gemini did not return an HTML document")
        return jsonify({"status": "success", "output": output})
    except Exception as e:
        return error_response(e)


# ---------------------------------------------------------------------------
# WebTrace API: page generation by independent blocks (sections) whose style
# lives in CSS variables, so style changes never need the model (no prompt drift)
# ---------------------------------------------------------------------------
import json
from flask import Response, stream_with_context

SECTION_TYPES = {
    'nav': 'barra de navegación con logo y enlaces',
    'hero': 'portada principal con titular, texto breve y botón',
    'about': 'sección "sobre nosotros" / historia',
    'features': 'servicios o ventajas en columnas',
    'catalog': 'catálogo, menú o lista de productos con precio',
    'gallery': 'galería visual (usa composiciones con gradientes CSS, sin imágenes externas)',
    'testimonials': 'testimonios de clientes',
    'booking': 'formulario de reserva o contacto con campos reales',
    'cta': 'llamado a la acción final',
    'footer': 'pie de página con datos de contacto',
}

BLOCK_RULES = """Reglas de cada bloque:
- La raíz es <section class="s-TYPE"> y su CSS va en un <style> propio, justo después, con TODOS los selectores empezando por .s-TYPE.
- Para color, tipografía, radios y espaciado usa SOLO estas variables CSS: var(--wt-bg), var(--wt-surface), var(--wt-ink), var(--wt-muted), var(--wt-accent), var(--wt-accent-ink), var(--wt-font-heading), var(--wt-font-body), var(--wt-radius), var(--wt-space).
- Nunca escribas colores literales (hex, rgb, nombres) ni nombres de fuentes. Para matices usa color-mix(in srgb, var(--wt-accent) 20%, transparent).
- El relleno vertical de la sección es calc(var(--wt-space) * 4) y el contenido se centra con max-width: 1100px.
- Sin JavaScript, sin <img> externas, sin <html>, <head> ni <body>. Las imágenes se sugieren con gradientes CSS usando las variables.
- Enlaces con href="#". Formularios con <label>, campos reales y <button type="submit">.
- Texto real, breve y en el idioma del encargo; nada de lorem ipsum. Diseño responsive con grid/flex y clamp()."""

GENERATE_SYSTEM_PROMPT = f"""Eres el generador de páginas de WebTrace. Escribes páginas como una lista de bloques independientes.

Devuelve SOLO los bloques, uno tras otro, con este formato exacto y nada más:
<!--wt:section type="TYPE" name="NOMBRE VISIBLE"-->
<section class="s-TYPE">…</section>
<style>.s-TYPE …</style>
<!--/wt:section-->

Genera exactamente los bloques pedidos y en el orden pedido. TYPE es uno de: {', '.join(SECTION_TYPES)}.

{BLOCK_RULES}"""

EDIT_SECTION_SYSTEM_PROMPT = f"""Editas UN solo bloque de una página de WebTrace. Los demás bloques están protegidos y no los ves.

Devuelve exactamente esto y nada más:
<!--wt:summary Una o dos frases en español, en primera persona, que digan con precisión qué cambiaste y qué dejaste igual.-->
<!--wt:section type="TYPE" name="NOMBRE VISIBLE"-->
<section class="s-TYPE">…</section>
<style>.s-TYPE …</style>
<!--/wt:section-->

Cambia solo lo que pide la instrucción y conserva el resto del bloque (textos, estructura y clases) tal como está.

{BLOCK_RULES}"""

PLAN_SYSTEM_PROMPT = """Eres el asistente de WebTrace. Antes de generar una página, explicas cómo interpretas el encargo para que la persona lo valide.
Responde SOLO con JSON con esta forma:
{"summary": "una frase sobre qué página vas a crear",
 "sections": [{"type": "TYPE", "name": "nombre visible", "purpose": "qué contendrá, en una frase"}],
 "style": "una frase sobre el estilo visual que aplicarás",
 "ambiguities": ["dudas o datos que faltan en el encargo, en forma de pregunta breve"]}
Usa solo estos TYPE: """ + ', '.join(SECTION_TYPES) + """. Respeta los bloques y el orden que pide el encargo. Escribe en español."""

SECTION_RE = re.compile(
    r'<!--\s*wt:section\s+type="([^"]+)"\s+name="([^"]*)"\s*-->([\s\S]*?)<!--\s*/wt:section\s*-->',
    re.IGNORECASE,
)
SUMMARY_RE = re.compile(r'<!--\s*wt:summary\s*([\s\S]*?)-->', re.IGNORECASE)


def strip_code_fences(text: str) -> str:
    return re.sub(r'```[a-zA-Z]*', '', text or '')


def is_missing_model_error(e: Exception) -> bool:
    message = str(e).lower()
    return any(s in message for s in ("not found", "not_found", "404", "no longer available"))


def ndjson(obj) -> str:
    return json.dumps(obj, ensure_ascii=False) + "\n"


@app.route('/api/health', methods=['GET'])
def api_health():
    return jsonify({"ok": bool(os.environ.get('GEMINI_API_KEY')), "models": TEXT_MODELS})


@app.route('/api/plan', methods=['POST'])
def api_plan():
    data = request.get_json() or {}
    prompt = (data.get('prompt') or '').strip()
    if not prompt:
        return jsonify({"error": "El encargo está vacío"}), 400
    try:
        response = generate_gemini_text(
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=PLAN_SYSTEM_PROMPT,
                response_mime_type="application/json",
            ),
        )
        plan = json.loads(strip_code_fences(response_text(response)))
        plan["sections"] = [s for s in plan.get("sections", []) if s.get("type") in SECTION_TYPES]
        return jsonify(plan)
    except Exception as e:
        return error_response(e)


@app.route('/api/generate', methods=['POST'])
def api_generate():
    """Streams NDJSON events: stage, section (one per finished block), done | error."""
    data = request.get_json() or {}
    prompt = (data.get('prompt') or '').strip()
    if not prompt:
        return jsonify({"error": "El encargo está vacío"}), 400

    def events():
        yield ndjson({"type": "stage", "stage": "sending"})
        config = types.GenerateContentConfig(system_instruction=GENERATE_SYSTEM_PROMPT)
        last_error = None
        for model in dict.fromkeys(TEXT_MODELS):
            buffer, emitted, started = "", 0, False
            try:
                for chunk in client.models.generate_content_stream(model=model, contents=prompt, config=config):
                    if not started:
                        started = True
                        yield ndjson({"type": "stage", "stage": "writing", "model": model})
                    buffer += getattr(chunk, "text", None) or ""
                    matches = list(SECTION_RE.finditer(buffer))
                    for match in matches[emitted:]:
                        yield ndjson({"type": "section", "section": {
                            "type": match.group(1).strip(),
                            "name": match.group(2).strip(),
                            "html": match.group(3).strip(),
                        }})
                    emitted = len(matches)
                if emitted == 0:
                    raise RuntimeError("La IA no devolvió bloques con el formato esperado")
                yield ndjson({"type": "done", "model": model, "count": emitted})
                return
            except Exception as e:
                last_error = e
                if not started and is_missing_model_error(e):
                    app.logger.warning("Text model %s unavailable: %s", model, e)
                    continue
                app.logger.exception(e)
                yield ndjson({"type": "error", "message": str(e)})
                return
        yield ndjson({"type": "error", "message": str(last_error or "No hay modelo de texto disponible")})

    return Response(stream_with_context(events()), mimetype='application/x-ndjson',
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.route('/api/edit-section', methods=['POST'])
def api_edit_section():
    data = request.get_json() or {}
    section = data.get('section') or {}
    instruction = (data.get('instruction') or '').strip()
    if not section.get('html') or not instruction:
        return jsonify({"error": "Falta el bloque o la instrucción"}), 400
    context = data.get('context') or {}
    contents = (
        f"Página: {context.get('siteName', '')}. Otros bloques (protegidos): {', '.join(context.get('others', []))}.\n"
        f"Bloque a editar: type=\"{section.get('type')}\" name=\"{section.get('name')}\"\n\n"
        f"{section['html']}\n\nInstrucción: {instruction}"
    )
    try:
        response = generate_gemini_text(
            contents=contents,
            config=types.GenerateContentConfig(system_instruction=EDIT_SECTION_SYSTEM_PROMPT),
        )
        text = strip_code_fences(response_text(response))
        match = SECTION_RE.search(text)
        if not match:
            raise RuntimeError("La IA no devolvió el bloque con el formato esperado")
        summary = SUMMARY_RE.search(text)
        return jsonify({
            "summary": summary.group(1).strip() if summary else "",
            "section": {"type": match.group(1).strip(), "name": match.group(2).strip(), "html": match.group(3).strip()},
        })
    except Exception as e:
        return error_response(e)


@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_files(path):
    # 1. Try frontend build folder (client/dist)
    frontend_path = os.path.join(app.static_folder, path)
    if os.path.exists(frontend_path):
        return send_from_directory(app.static_folder, path)

    # 2. Try static/assets/
    assets_path = os.path.join('static/assets', path)
    if os.path.exists(assets_path):
        return send_from_directory('static/assets', path)

    # 3. Try static/temp/
    temp_path = os.path.join('static/temp', path)
    if os.path.exists(temp_path):
        return send_from_directory('static/temp', path)

    # 4. Try static/ base folder
    static_path = os.path.join('static', path)
    if os.path.exists(static_path):
        return send_from_directory('static', path)

    # 5. Not found anywhere
    abort(404)

@app.route('/static/<path:filename>')
def serve_static(filename):
    return send_from_directory('static', filename)
if __name__ == '__main__':
    port = int(os.environ.get('PORT', 10000))  # fallback to 10000 locally
    app.run(host='0.0.0.0', port=port)