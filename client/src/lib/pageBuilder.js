/**
 * Monta el documento HTML de una versión: bloques (estructura) + tokens (estilo).
 * El estilo vive en variables CSS, así que cambiarlo nunca toca el HTML de los bloques.
 */
import { fontStack, FONTS_HREF } from '@/lib/presets.js'

export function tokensCss(t) {
  return `:root{--wt-bg:${t.bg};--wt-surface:${t.surface};--wt-ink:${t.ink};--wt-muted:${t.muted};--wt-accent:${t.accent};--wt-accent-ink:${t.accentInk};--wt-font-heading:${fontStack(t.fontHeading)};--wt-font-body:${fontStack(t.fontBody)};--wt-radius:${t.radius}px;--wt-space:${t.space}rem;}`
}

const BASE_CSS = `*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--wt-bg);color:var(--wt-ink);font-family:var(--wt-font-body);line-height:1.55;-webkit-font-smoothing:antialiased}
h1,h2,h3,h4{font-family:var(--wt-font-heading);line-height:1.1;margin:0 0 .5em}
p{margin:0 0 1em}
a{color:inherit}
img{max-width:100%}
button,input,select,textarea{font:inherit}
[data-wt-id]{position:relative}`

const INSPECTOR_CSS = `[data-wt-id].wt-hover{outline:2px dashed #3d5bd1;outline-offset:-2px;cursor:pointer}
[data-wt-id].wt-selected{outline:3px solid #0d7a6b;outline-offset:-3px}
[data-wt-id].wt-changed{outline:3px solid #c4570f;outline-offset:-3px}
[data-wt-id].wt-locked::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(27,37,48,.10) 0 10px,rgba(27,37,48,0) 10px 20px);pointer-events:none;z-index:9998}
[data-wt-id][contenteditable="true"]{outline:3px solid #0d7a6b;outline-offset:-3px;cursor:text}
.wt-tag{position:absolute;top:8px;left:8px;z-index:9999;pointer-events:none;font:600 12px/1.2 'Segoe UI',system-ui,sans-serif;background:#1b2530;color:#fff;padding:4px 8px;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.wt-tag.is-changed{background:#c4570f}.wt-tag.is-selected{background:#0d7a6b}
.wt-toast{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000;font:600 13px 'Segoe UI',system-ui,sans-serif;background:#1b2530;color:#fff;padding:10px 14px;border-radius:8px}`

/* Script del visor: comunica la vista previa con la interfaz por postMessage (el iframe no tiene acceso al padre). */
const INSPECTOR_JS = `(function(){
var S={mode:'none',locked:[],selected:null,changed:[]};var syncing=0;
function all(){return Array.prototype.slice.call(document.querySelectorAll('[data-wt-id]'))}
function tag(el,text,cls){var old=el.querySelector(':scope > .wt-tag');if(old)old.remove();if(!text)return;var t=document.createElement('div');t.className='wt-tag '+(cls||'');t.setAttribute('contenteditable','false');t.textContent=text;el.appendChild(t)}
function render(){all().forEach(function(w){var id=w.getAttribute('data-wt-id'),name=w.getAttribute('data-wt-name');
var locked=S.mode==='block'&&S.locked.indexOf(id)>=0,sel=S.mode!=='none'&&id===S.selected,ch=S.changed.indexOf(id)>=0;
w.classList.toggle('wt-locked',locked);w.classList.toggle('wt-selected',sel&&S.mode!=='edit-text');w.classList.toggle('wt-changed',ch&&!sel);
if(S.mode==='edit-text'&&id===S.selected){w.setAttribute('contenteditable','true')}else{w.removeAttribute('contenteditable')}
tag(w,locked?'Protegido · '+name:sel?(S.mode==='edit-text'?'Editando texto · '+name:name):ch?'Cambió · '+name:'',sel?'is-selected':ch?'is-changed':'')})}
function clean(w){var c=w.cloneNode(true);var t=c.querySelector(':scope > .wt-tag');if(t)t.remove();return c.innerHTML}
function toast(m){var t=document.createElement('div');t.className='wt-toast';t.textContent=m;document.body.appendChild(t);setTimeout(function(){t.remove()},2200)}
window.addEventListener('message',function(e){var d=e.data||{};
if(d.wt==='state'){S.mode=d.mode||'none';S.locked=d.locked||[];S.selected=d.selected||null;S.changed=d.changed||[];render();
if(d.scrollTo){var el=document.querySelector('[data-wt-id="'+d.scrollTo+'"]');if(el)el.scrollIntoView({block:'start',behavior:'smooth'})}}
if(d.wt==='tokens'){var st=document.getElementById('wt-tokens');if(st)st.textContent=d.css}
if(d.wt==='scrollRatio'){syncing=Date.now();var h=document.documentElement.scrollHeight-innerHeight;window.scrollTo(0,h*d.r)}});
document.addEventListener('mouseover',function(e){if(S.mode==='none'||S.mode==='edit-text')return;var w=e.target.closest&&e.target.closest('[data-wt-id]');all().forEach(function(x){x.classList.toggle('wt-hover',x===w)})});
document.addEventListener('mouseleave',function(){all().forEach(function(x){x.classList.remove('wt-hover')})});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a)e.preventDefault();if(S.mode==='none'||S.mode==='edit-text')return;
var w=e.target.closest&&e.target.closest('[data-wt-id]');if(w){e.preventDefault();e.stopPropagation();parent.postMessage({wt:'select',id:w.getAttribute('data-wt-id')},'*')}},true);
document.addEventListener('submit',function(e){e.preventDefault();toast('Envío simulado: el formulario responde.')},true);
document.addEventListener('input',function(e){if(S.mode!=='edit-text')return;var w=e.target.closest&&e.target.closest('[data-wt-id]');if(w)parent.postMessage({wt:'text',id:w.getAttribute('data-wt-id'),html:clean(w)},'*')});
var tm;window.addEventListener('scroll',function(){if(Date.now()-syncing<150)return;clearTimeout(tm);tm=setTimeout(function(){var h=document.documentElement.scrollHeight-innerHeight;parent.postMessage({wt:'scroll',r:h>0?scrollY/h:0},'*')},40)},{passive:true});
parent.postMessage({wt:'ready'},'*');})();`

function escapeAttr(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Quita lo que no debe ejecutarse dentro de un bloque generado (scripts, manejadores, recursos externos). */
export function sanitizeSectionHtml(html) {
  return String(html || '')
    .replace(/```[a-z]*\n?/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(html|head|body|meta|link|iframe|object|embed)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim()
}

function wrapSection(section) {
  return `<div data-wt-id="${escapeAttr(section.sid)}" data-wt-type="${escapeAttr(section.type)}" data-wt-name="${escapeAttr(section.name)}">\n${section.html}\n</div>`
}

/**
 * @param {object} opts
 * @param {Array} opts.sections bloques {sid,type,name,html}
 * @param {object} opts.tokens tokens de estilo
 * @param {boolean} [opts.inspector] incluye el script del visor (selección, protección, edición directa)
 */
export function buildDocument({ sections, tokens, inspector = false, title = 'WebTrace' }) {
  const body = (sections || []).map(wrapSection).join('\n')
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="${FONTS_HREF}">
<style id="wt-tokens">${tokensCss(tokens)}</style>
<style>${BASE_CSS}${inspector ? INSPECTOR_CSS : ''}</style>
</head>
<body>
${body}
${inspector ? `<script>${INSPECTOR_JS}</script>` : ''}
</body>
</html>`
}

/** HTML final para descargar: sin script de inspección ni atributos internos. */
export function buildExportHtml(version) {
  const body = version.sections.map((s) => `<!-- Bloque: ${s.name} -->\n${s.html}`).join('\n\n')
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(version.title)}</title>
<link rel="stylesheet" href="${FONTS_HREF}">
<style>${tokensCss(version.tokens)}
${BASE_CSS}</style>
</head>
<body>
${body}
</body>
</html>`
}
