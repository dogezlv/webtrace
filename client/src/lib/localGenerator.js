/**
 * Generador local (modo demo, sin IA). Produce bloques con el mismo contrato que la IA:
 * raíz .s-TYPE, CSS propio y solo variables --wt-*. Sirve para probar la interfaz
 * sin conexión, sin cuota de API y con resultados repetibles en las pruebas con usuarios.
 */
import { sectionMeta } from '@/lib/presets.js'
import { escapeHtml as e } from '@/lib/pageBuilder.js'

const CONTENT = {
  estudio: {
    tagline: 'Luz para casas que se toman su tiempo.',
    lead: 'Lámparas hechas a mano, una por una. Cada pieza tarda tres semanas en salir del taller.',
    cta: 'Ver piezas',
    items: [
      ['Sombra', 'Pantalla de lino y base de nogal.', 'S/ 480'],
      ['Nido', 'Cerámica esmaltada, luz cálida y difusa.', 'S/ 620'],
      ['Linaje', 'Latón cepillado con brazo articulado.', 'S/ 750'],
    ],
    features: [['Hecho a mano', 'Cada pieza se tornea y se lija en el taller.'], ['Materiales nobles', 'Lino, nogal, latón y cerámica local.'], ['Garantía de 5 años', 'Reparamos cualquier pieza que salga de aquí.']],
    quotes: [['Mariana R.', 'La lámpara Nido cambió cómo se siente la sala por la noche.'], ['Diego P.', 'Se nota el tiempo que le dedicaron. Vale cada sol.']],
    booking: 'Reserva una visita al taller',
  },
  cafeteria: {
    tagline: 'Café de origen, tostado esta semana.',
    lead: 'Granos de Cajamarca y Cusco, pan de masa madre y una mesa junto a la ventana.',
    cta: 'Ver la carta',
    items: [['Espresso de origen', 'Notas de cacao y panela.', 'S/ 8'], ['Flat white', 'Leche texturizada, doble carga.', 'S/ 12'], ['Tostada de masa madre', 'Palta, limón y semillas.', 'S/ 16']],
    features: [['Tueste propio', 'Tostamos cada martes en pequeños lotes.'], ['Pan del día', 'Masa madre con 48 horas de fermentación.'], ['Wifi y enchufes', 'Mesas largas para trabajar con calma.']],
    quotes: [['Lucía M.', 'El mejor flat white del barrio, sin discusión.'], ['Andrés T.', 'Vengo a trabajar los viernes; el ambiente es perfecto.']],
    booking: 'Reserva una mesa',
  },
  tienda: {
    tagline: 'Lo justo para tu día a día.',
    lead: 'Productos pensados para durar, con envío en 48 horas a todo el país.',
    cta: 'Comprar ahora',
    items: [['Mochila Andes', 'Lona encerada, 20 litros.', 'S/ 290'], ['Botella Térmica', 'Acero, 12 horas de frío.', 'S/ 95'], ['Cuaderno Puna', 'Papel reciclado, 160 hojas.', 'S/ 38']],
    features: [['Envío en 48 h', 'A todo el país, con seguimiento.'], ['Cambios gratis', 'Tienes 30 días para decidir.'], ['Pago seguro', 'Tarjeta, Yape o transferencia.']],
    quotes: [['Carla V.', 'Llegó al día siguiente y bien empacado.'], ['Jorge L.', 'La mochila aguantó todo el viaje.']],
    booking: 'Escríbenos',
  },
  portafolio: {
    tagline: 'Diseño interfaces que la gente entiende a la primera.',
    lead: 'Soy diseñadora de producto. Trabajo con equipos pequeños que quieren lanzar rápido sin perder el cuidado.',
    cta: 'Ver proyectos',
    items: [['App de turnos', 'Rediseño del flujo de reserva.', '2025'], ['Panel de ventas', 'Sistema de diseño y tablero.', '2024'], ['Sitio de ONG', 'Arquitectura de información.', '2024']],
    features: [['Investigación', 'Entrevistas y pruebas con usuarios.'], ['Interfaz', 'Prototipos navegables en días.'], ['Sistemas', 'Componentes que el equipo puede mantener.']],
    quotes: [['Equipo Turnia', 'Redujo a la mitad los abandonos del registro.'], ['Fundación Raíz', 'Por fin la gente encuentra lo que busca.']],
    booking: 'Hablemos de tu proyecto',
  },
  evento: {
    tagline: 'Dos días para hablar de diseño y código.',
    lead: '14 y 15 de marzo en Lima. Charlas, talleres y una noche de demos.',
    cta: 'Comprar entrada',
    items: [['Entrada general', 'Acceso a todas las charlas.', 'S/ 120'], ['Pase taller', 'Charlas y un taller práctico.', 'S/ 220'], ['Estudiante', 'Con carné vigente.', 'S/ 60']],
    features: [['12 charlas', 'Ponentes de la región.'], ['4 talleres', 'Grupos de 20 personas.'], ['Noche de demos', 'Muestra tu proyecto en 5 minutos.']],
    quotes: [['Asistente 2025', 'Salí con tres ideas para mi tesis.'], ['Ponente 2025', 'El público más curioso que he tenido.']],
    booking: 'Inscríbete',
  },
  producto: {
    tagline: 'Organiza tus proyectos sin perder el hilo.',
    lead: 'Una herramienta para equipos pequeños: tareas, notas y entregas en un solo lugar.',
    cta: 'Probar gratis',
    items: [['Gratis', 'Hasta 3 proyectos.', 'S/ 0'], ['Equipo', 'Proyectos ilimitados.', 'S/ 29/mes'], ['Escuela', 'Para clases y laboratorios.', 'S/ 99/mes']],
    features: [['Tableros', 'Arrastra tareas entre columnas.'], ['Historial', 'Vuelve a cualquier versión de una nota.'], ['Integraciones', 'GitHub, Drive y Slack.']],
    quotes: [['Laboratorio HCI', 'Lo usamos para todos los proyectos del curso.'], ['Startup Nébula', 'Dejamos tres herramientas por esta.']],
    booking: 'Pide una demo',
  },
}

function content(brief) {
  return CONTENT[brief?.kind] || CONTENT.estudio
}

function name(brief) {
  return e(brief?.siteName?.trim() || 'Tu sitio')
}

const BUILDERS = {
  nav: [
    (b) => `<section class="s-nav">
  <div class="s-nav__in">
    <a href="#" class="s-nav__logo">${name(b)}</a>
    <nav class="s-nav__links"><a href="#">Inicio</a><a href="#">${e(content(b).cta)}</a><a href="#">Nosotros</a><a href="#">Contacto</a></nav>
  </div>
</section>
<style>
.s-nav{background:var(--wt-surface);border-bottom:1px solid color-mix(in srgb,var(--wt-ink) 12%,transparent)}
.s-nav .s-nav__in{max-width:1100px;margin:0 auto;padding:calc(var(--wt-space)*1.1) calc(var(--wt-space)*1.5);display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
.s-nav .s-nav__logo{font-family:var(--wt-font-heading);font-weight:700;font-size:1.3rem;text-decoration:none}
.s-nav .s-nav__links{display:flex;gap:calc(var(--wt-space)*1.4);font-size:.95rem}
.s-nav .s-nav__links a{text-decoration:none;color:var(--wt-muted)}
.s-nav .s-nav__links a:hover{color:var(--wt-accent)}
</style>`,
    (b) => `<section class="s-nav">
  <div class="s-nav__in">
    <nav class="s-nav__links"><a href="#">Inicio</a><a href="#">Nosotros</a></nav>
    <a href="#" class="s-nav__logo">${name(b)}</a>
    <a href="#" class="s-nav__btn">${e(content(b).cta)}</a>
  </div>
</section>
<style>
.s-nav{background:var(--wt-bg)}
.s-nav .s-nav__in{max-width:1100px;margin:0 auto;padding:calc(var(--wt-space)*1.2) calc(var(--wt-space)*1.5);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:1rem}
.s-nav .s-nav__logo{font-family:var(--wt-font-heading);font-size:1.5rem;font-weight:700;text-decoration:none;letter-spacing:.02em}
.s-nav .s-nav__links{display:flex;gap:1.2rem;color:var(--wt-muted)}
.s-nav .s-nav__links a{text-decoration:none}
.s-nav .s-nav__btn{justify-self:end;background:var(--wt-ink);color:var(--wt-bg);padding:.55em 1.1em;border-radius:var(--wt-radius);text-decoration:none;font-size:.9rem}
</style>`,
  ],
  hero: [
    (b) => `<section class="s-hero">
  <div class="s-hero__in">
    <p class="s-hero__kicker">${name(b)}</p>
    <h1>${e(content(b).tagline)}</h1>
    <p class="s-hero__lead">${e(content(b).lead)}</p>
    <a href="#" class="s-hero__btn">${e(content(b).cta)}</a>
  </div>
</section>
<style>
.s-hero{padding:calc(var(--wt-space)*6) calc(var(--wt-space)*1.5)}
.s-hero .s-hero__in{max-width:1100px;margin:0 auto}
.s-hero .s-hero__kicker{color:var(--wt-accent);font-weight:600;margin-bottom:.8rem}
.s-hero h1{font-size:clamp(2.4rem,6vw,4.4rem);max-width:16ch;letter-spacing:-.02em}
.s-hero .s-hero__lead{font-size:1.15rem;color:var(--wt-muted);max-width:52ch}
.s-hero .s-hero__btn{display:inline-block;margin-top:1rem;background:var(--wt-accent);color:var(--wt-accent-ink);padding:.85em 1.5em;border-radius:var(--wt-radius);text-decoration:none;font-weight:600}
</style>`,
    (b) => `<section class="s-hero">
  <div class="s-hero__in">
    <div class="s-hero__text">
      <h1>${e(content(b).tagline)}</h1>
      <p>${e(content(b).lead)}</p>
      <a href="#" class="s-hero__btn">${e(content(b).cta)}</a>
    </div>
    <div class="s-hero__art" aria-hidden="true"></div>
  </div>
</section>
<style>
.s-hero{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5);background:var(--wt-surface)}
.s-hero .s-hero__in{max-width:1100px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:calc(var(--wt-space)*3);align-items:center}
.s-hero h1{font-size:clamp(2.2rem,5vw,3.6rem)}
.s-hero p{color:var(--wt-muted);font-size:1.1rem}
.s-hero .s-hero__btn{display:inline-block;background:var(--wt-ink);color:var(--wt-bg);padding:.85em 1.5em;border-radius:var(--wt-radius);text-decoration:none;font-weight:600}
.s-hero .s-hero__art{aspect-ratio:4/5;border-radius:var(--wt-radius);background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--wt-accent) 70%,var(--wt-bg)) 0 18%,transparent 19%),linear-gradient(160deg,color-mix(in srgb,var(--wt-accent) 35%,var(--wt-surface)),color-mix(in srgb,var(--wt-ink) 80%,var(--wt-accent)))}
</style>`,
  ],
  about: [
    (b) => `<section class="s-about">
  <div class="s-about__in">
    <h2>Sobre ${name(b)}</h2>
    <p>${e(content(b).lead)} Empezamos con una mesa de trabajo y una idea: hacer pocas cosas, y hacerlas bien.</p>
  </div>
</section>
<style>
.s-about{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5)}
.s-about .s-about__in{max-width:720px;margin:0 auto}
.s-about h2{font-size:clamp(1.8rem,4vw,2.6rem)}
.s-about p{font-size:1.1rem;color:var(--wt-muted)}
</style>`,
    (b) => `<section class="s-about">
  <div class="s-about__in">
    <h2>Cómo trabajamos</h2>
    <ol><li>Escuchamos qué necesitas.</li><li>Te mostramos una propuesta en una semana.</li><li>Ajustamos hasta que ${name(b)} se sienta tuyo.</li></ol>
  </div>
</section>
<style>
.s-about{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5);background:var(--wt-surface)}
.s-about .s-about__in{max-width:1100px;margin:0 auto}
.s-about ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:calc(var(--wt-space)*1.5);padding-left:1.2rem;color:var(--wt-muted)}
</style>`,
  ],
  features: [
    (b) => `<section class="s-features">
  <div class="s-features__in">
    <h2>Por qué elegirnos</h2>
    <div class="s-features__grid">
      ${content(b).features.map(([t, d]) => `<article><h3>${e(t)}</h3><p>${e(d)}</p></article>`).join('\n      ')}
    </div>
  </div>
</section>
<style>
.s-features{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5)}
.s-features .s-features__in{max-width:1100px;margin:0 auto}
.s-features .s-features__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:calc(var(--wt-space)*1.5)}
.s-features article{border-top:3px solid var(--wt-accent);padding-top:1rem}
.s-features p{color:var(--wt-muted)}
</style>`,
    (b) => `<section class="s-features">
  <div class="s-features__in">
    ${content(b).features.map(([t, d]) => `<div class="s-features__row"><h3>${e(t)}</h3><p>${e(d)}</p></div>`).join('\n    ')}
  </div>
</section>
<style>
.s-features{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5);background:var(--wt-surface)}
.s-features .s-features__in{max-width:900px;margin:0 auto}
.s-features .s-features__row{display:grid;grid-template-columns:1fr 2fr;gap:1rem;padding:1.2rem 0;border-bottom:1px solid color-mix(in srgb,var(--wt-ink) 14%,transparent)}
.s-features p{color:var(--wt-muted);margin:0}
</style>`,
  ],
  catalog: [
    (b) => `<section class="s-catalog">
  <div class="s-catalog__in">
    <h2>Piezas</h2>
    <div class="s-catalog__grid">
      ${content(b).items.map(([t, d, p]) => `<article class="s-catalog__card"><div class="s-catalog__img" aria-hidden="true"></div><h3>${e(t)}</h3><p>${e(d)}</p><strong>${e(p)}</strong></article>`).join('\n      ')}
    </div>
  </div>
</section>
<style>
.s-catalog{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5)}
.s-catalog .s-catalog__in{max-width:1100px;margin:0 auto}
.s-catalog .s-catalog__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:calc(var(--wt-space)*1.5)}
.s-catalog .s-catalog__card{background:var(--wt-surface);border-radius:var(--wt-radius);padding:calc(var(--wt-space)*1);border:1px solid color-mix(in srgb,var(--wt-ink) 10%,transparent)}
.s-catalog .s-catalog__img{aspect-ratio:4/3;border-radius:calc(var(--wt-radius)*.7);margin-bottom:1rem;background:linear-gradient(180deg,color-mix(in srgb,var(--wt-accent) 55%,var(--wt-surface)),color-mix(in srgb,var(--wt-ink) 70%,var(--wt-accent)))}
.s-catalog p{color:var(--wt-muted);font-size:.95rem}
.s-catalog strong{color:var(--wt-accent)}
</style>`,
    (b) => `<section class="s-catalog">
  <div class="s-catalog__in">
    <h2>Carta</h2>
    <ul class="s-catalog__list">
      ${content(b).items.map(([t, d, p]) => `<li><div><h3>${e(t)}</h3><p>${e(d)}</p></div><span>${e(p)}</span></li>`).join('\n      ')}
    </ul>
  </div>
</section>
<style>
.s-catalog{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5);background:var(--wt-surface)}
.s-catalog .s-catalog__in{max-width:760px;margin:0 auto}
.s-catalog .s-catalog__list{list-style:none;margin:0;padding:0}
.s-catalog li{display:flex;justify-content:space-between;gap:1rem;align-items:baseline;padding:1rem 0;border-bottom:1px dashed color-mix(in srgb,var(--wt-ink) 25%,transparent)}
.s-catalog h3{margin:0 0 .2rem;font-size:1.2rem}
.s-catalog p{margin:0;color:var(--wt-muted)}
.s-catalog span{font-weight:700;color:var(--wt-accent);white-space:nowrap}
</style>`,
  ],
  gallery: [
    () => `<section class="s-gallery">
  <div class="s-gallery__in">
    <h2>Galería</h2>
    <div class="s-gallery__grid">
      <div class="g1"></div><div class="g2"></div><div class="g3"></div><div class="g4"></div>
    </div>
  </div>
</section>
<style>
.s-gallery{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5)}
.s-gallery .s-gallery__in{max-width:1100px;margin:0 auto}
.s-gallery .s-gallery__grid{display:grid;grid-template-columns:2fr 1fr 1fr;grid-auto-rows:180px;gap:calc(var(--wt-space)*.8)}
.s-gallery .s-gallery__grid div{border-radius:var(--wt-radius);background:linear-gradient(135deg,color-mix(in srgb,var(--wt-accent) 60%,var(--wt-surface)),color-mix(in srgb,var(--wt-ink) 60%,var(--wt-accent)))}
.s-gallery .g1{grid-row:span 2}.s-gallery .g4{grid-column:span 2}
</style>`,
    () => `<section class="s-gallery">
  <div class="s-gallery__row"><div></div><div></div><div></div><div></div><div></div></div>
</section>
<style>
.s-gallery{padding:calc(var(--wt-space)*3) 0;overflow:hidden}
.s-gallery .s-gallery__row{display:flex;gap:calc(var(--wt-space)*.8);padding:0 calc(var(--wt-space)*1.5)}
.s-gallery .s-gallery__row div{flex:0 0 240px;height:300px;border-radius:var(--wt-radius);background:radial-gradient(circle at 40% 35%,color-mix(in srgb,var(--wt-accent) 80%,white) 0 12%,transparent 13%),linear-gradient(var(--wt-surface),color-mix(in srgb,var(--wt-accent) 40%,var(--wt-ink)))}
</style>`,
  ],
  testimonials: [
    (b) => `<section class="s-testimonials">
  <div class="s-testimonials__in">
    <h2>Lo que dicen</h2>
    <div class="s-testimonials__grid">
      ${content(b).quotes.map(([who, q]) => `<figure><blockquote>“${e(q)}”</blockquote><figcaption>${e(who)}</figcaption></figure>`).join('\n      ')}
    </div>
  </div>
</section>
<style>
.s-testimonials{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5);background:var(--wt-surface)}
.s-testimonials .s-testimonials__in{max-width:1100px;margin:0 auto}
.s-testimonials .s-testimonials__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:calc(var(--wt-space)*2)}
.s-testimonials figure{margin:0}
.s-testimonials blockquote{margin:0 0 .8rem;font-family:var(--wt-font-heading);font-size:1.4rem;line-height:1.3}
.s-testimonials figcaption{color:var(--wt-muted)}
</style>`,
    (b) => `<section class="s-testimonials">
  <figure class="s-testimonials__one">
    <blockquote>“${e(content(b).quotes[0][1])}”</blockquote>
    <figcaption>— ${e(content(b).quotes[0][0])}</figcaption>
  </figure>
</section>
<style>
.s-testimonials{padding:calc(var(--wt-space)*5) calc(var(--wt-space)*1.5);background:var(--wt-ink);color:var(--wt-bg)}
.s-testimonials .s-testimonials__one{max-width:820px;margin:0 auto;text-align:center}
.s-testimonials blockquote{margin:0 0 1rem;font-family:var(--wt-font-heading);font-size:clamp(1.6rem,3.5vw,2.4rem);line-height:1.25}
.s-testimonials figcaption{color:var(--wt-accent)}
</style>`,
  ],
  booking: [
    (b) => `<section class="s-booking">
  <div class="s-booking__in">
    <h2>${e(content(b).booking)}</h2>
    <form class="s-booking__form">
      <label>Nombre<input type="text" name="nombre" required placeholder="Tu nombre"></label>
      <label>Correo<input type="email" name="correo" required placeholder="tu@correo.com"></label>
      <label>Fecha<input type="date" name="fecha"></label>
      <button type="submit">Enviar reserva</button>
    </form>
  </div>
</section>
<style>
.s-booking{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5)}
.s-booking .s-booking__in{max-width:640px;margin:0 auto}
.s-booking .s-booking__form{display:grid;gap:1rem;background:var(--wt-surface);padding:calc(var(--wt-space)*1.6);border-radius:var(--wt-radius)}
.s-booking label{display:grid;gap:.35rem;font-weight:600;font-size:.95rem}
.s-booking input{padding:.7em .8em;border:1px solid color-mix(in srgb,var(--wt-ink) 25%,transparent);border-radius:calc(var(--wt-radius)*.6);background:var(--wt-bg);color:var(--wt-ink)}
.s-booking button{background:var(--wt-accent);color:var(--wt-accent-ink);border:0;padding:.85em;border-radius:var(--wt-radius);font-weight:700;cursor:pointer}
</style>`,
    (b) => `<section class="s-booking">
  <div class="s-booking__in">
    <div><h2>${e(content(b).booking)}</h2><p>Respondemos en menos de 24 horas.</p></div>
    <form class="s-booking__form">
      <input type="email" name="correo" required placeholder="tu@correo.com" aria-label="Correo">
      <button type="submit">Reservar</button>
    </form>
  </div>
</section>
<style>
.s-booking{padding:calc(var(--wt-space)*3) calc(var(--wt-space)*1.5);background:var(--wt-accent);color:var(--wt-accent-ink)}
.s-booking .s-booking__in{max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1.5rem}
.s-booking p{margin:0;opacity:.85}
.s-booking .s-booking__form{display:flex;gap:.5rem;flex-wrap:wrap}
.s-booking input{padding:.8em 1em;border:0;border-radius:var(--wt-radius);min-width:240px}
.s-booking button{background:var(--wt-ink);color:var(--wt-bg);border:0;padding:.8em 1.4em;border-radius:var(--wt-radius);font-weight:700;cursor:pointer}
</style>`,
  ],
  cta: [
    (b) => `<section class="s-cta">
  <div class="s-cta__in">
    <h2>¿Listo para empezar?</h2>
    <a href="#" class="s-cta__btn">${e(content(b).cta)}</a>
  </div>
</section>
<style>
.s-cta{padding:calc(var(--wt-space)*4) calc(var(--wt-space)*1.5);text-align:center}
.s-cta h2{font-size:clamp(1.8rem,4vw,2.8rem)}
.s-cta .s-cta__btn{display:inline-block;background:var(--wt-accent);color:var(--wt-accent-ink);padding:.9em 1.8em;border-radius:var(--wt-radius);text-decoration:none;font-weight:700}
</style>`,
    (b) => `<section class="s-cta">
  <div class="s-cta__in"><p>${name(b)}</p><a href="#" class="s-cta__btn">${e(content(b).cta)}</a></div>
</section>
<style>
.s-cta{padding:calc(var(--wt-space)*2.5) calc(var(--wt-space)*1.5);background:var(--wt-ink);color:var(--wt-bg)}
.s-cta .s-cta__in{max-width:1100px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
.s-cta p{margin:0;font-family:var(--wt-font-heading);font-size:1.6rem}
.s-cta .s-cta__btn{background:var(--wt-accent);color:var(--wt-accent-ink);padding:.8em 1.4em;border-radius:var(--wt-radius);text-decoration:none;font-weight:700}
</style>`,
  ],
  footer: [
    (b) => `<section class="s-footer">
  <div class="s-footer__in">
    <strong>${name(b)}</strong>
    <p>Av. Grau 245, Barranco · Lima<br>Lunes a sábado, 10:00 a 19:00</p>
    <nav><a href="#">Instagram</a><a href="#">WhatsApp</a><a href="#">Correo</a></nav>
  </div>
</section>
<style>
.s-footer{padding:calc(var(--wt-space)*3) calc(var(--wt-space)*1.5);border-top:1px solid color-mix(in srgb,var(--wt-ink) 12%,transparent);color:var(--wt-muted);font-size:.95rem}
.s-footer .s-footer__in{max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.5rem}
.s-footer strong{font-family:var(--wt-font-heading);color:var(--wt-ink);font-size:1.2rem}
.s-footer p{margin:0}
.s-footer nav{display:flex;gap:1rem}
</style>`,
    (b) => `<section class="s-footer">
  <div class="s-footer__in"><p>© 2026 ${name(b)}. Hecho con calma.</p><a href="#">Volver arriba</a></div>
</section>
<style>
.s-footer{padding:calc(var(--wt-space)*1.5);background:var(--wt-ink);color:var(--wt-bg);font-size:.9rem}
.s-footer .s-footer__in{max-width:1100px;margin:0 auto;display:flex;justify-content:space-between;gap:1rem}
.s-footer p{margin:0}
</style>`,
  ],
}

export function variantCount(type) {
  return (BUILDERS[type] || []).length
}

export function localSection(type, brief, variant = 0) {
  const builders = BUILDERS[type] || BUILDERS.about
  const html = builders[variant % builders.length](brief)
  return { type, name: sectionMeta(type).name, html, variant: variant % builders.length }
}

/** Edición local de un bloque: alterna su variante de diseño y aplica textos entre comillas al título. */
export function localEditSection(section, instruction, brief) {
  const next = ((section.variant ?? 0) + 1) % Math.max(1, variantCount(section.type))
  const fresh = localSection(section.type, brief, next)
  let html = fresh.html
  const quoted = instruction.match(/["“']([^"”']{3,80})["”']/)
  if (quoted) html = html.replace(/<(h1|h2)>[\s\S]*?<\/\1>/, `<$1>${e(quoted[1])}</$1>`)
  return {
    section: { ...fresh, name: section.name, html },
    summary: `Modo demo (sin IA): cambié la composición del bloque “${section.name}” a otra variante${quoted ? ` y puse el título “${quoted[1]}”` : ''}. Con la IA activada, el cambio seguiría tu instrucción al pie de la letra.`,
  }
}
