// Ritmo Híbrido — comportamiento común

// Calendario oficial en España, temporada 26/27. Actualizar aquí y en /calendario/.
const RACES = [
  { id: 'bilbao',    city: 'Bilbao',    start: '2027-02-05', label: '5–7 feb 2027' },
  { id: 'madrid',    city: 'Madrid',    start: '2027-03-17', label: '17–21 mar 2027' },
  { id: 'malaga',    city: 'Málaga',    start: '2027-04-15', label: '15–18 abr 2027' },
];
// Provincias (slug sin tildes → nombre) para el selector de los formularios. Misma lista que PROVINCES en backend/Code.gs:
// si cambias una, cambia la otra. `otra` va siempre al final del selector.
const PROVINCIAS = {
  'a-coruna': 'A Coruña', 'alava': 'Álava', 'albacete': 'Albacete', 'alicante': 'Alicante', 'almeria': 'Almería',
  'asturias': 'Asturias', 'avila': 'Ávila', 'badajoz': 'Badajoz', 'illes-balears': 'Illes Balears', 'barcelona': 'Barcelona',
  'bizkaia': 'Bizkaia', 'burgos': 'Burgos', 'caceres': 'Cáceres', 'cadiz': 'Cádiz', 'cantabria': 'Cantabria',
  'castellon': 'Castellón', 'ceuta': 'Ceuta', 'ciudad-real': 'Ciudad Real', 'cordoba': 'Córdoba', 'cuenca': 'Cuenca',
  'gipuzkoa': 'Gipuzkoa', 'girona': 'Girona', 'granada': 'Granada', 'guadalajara': 'Guadalajara', 'huelva': 'Huelva',
  'huesca': 'Huesca', 'jaen': 'Jaén', 'la-rioja': 'La Rioja', 'las-palmas': 'Las Palmas', 'leon': 'León',
  'lleida': 'Lleida', 'lugo': 'Lugo', 'madrid': 'Madrid', 'malaga': 'Málaga', 'melilla': 'Melilla',
  'murcia': 'Murcia', 'navarra': 'Navarra', 'ourense': 'Ourense', 'palencia': 'Palencia', 'pontevedra': 'Pontevedra',
  'salamanca': 'Salamanca', 'santa-cruz-de-tenerife': 'Santa Cruz de Tenerife', 'segovia': 'Segovia', 'sevilla': 'Sevilla',
  'soria': 'Soria', 'tarragona': 'Tarragona', 'teruel': 'Teruel', 'toledo': 'Toledo', 'valencia': 'Valencia',
  'valladolid': 'Valladolid', 'zamora': 'Zamora', 'zaragoza': 'Zaragoza',
  'otra': 'Fuera de España',
};
const DAY = 864e5, PLAN_WEEKS = 16;
const raceDate = r => new Date(r.start + 'T08:00:00');
// Lunes en que empieza un plan de `weeks` semanas: la última semana del plan es la de la carrera.
const planStart = (r, weeks) => {
  const d = new Date(r.start + 'T00:00:00');
  d.setDate(d.getDate() - (d.getDay() + 6) % 7 - (weeks - 1) * 7);
  return d;
};
// Semana del plan en la que cae hoy (<1: aún no ha empezado). Se redondea a días por los cambios de hora.
const planWeek = (r, weeks) => Math.floor(Math.round((new Date().setHours(0, 0, 0, 0) - planStart(r, weeks)) / DAY) / 7) + 1;
const upcoming = () => RACES.filter(r => raceDate(r) > new Date());

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch (e) { return null; }
}

// Menú móvil
document.querySelectorAll('.menu-btn').forEach(btn => btn.addEventListener('click', () => {
  const nav = document.querySelector('.nav');
  btn.setAttribute('aria-expanded', nav.classList.toggle('open'));
}));

// Tarjeta del plan: carrera elegida, semana actual y cuenta atrás
const card = document.querySelector('.plan-card');
if (card) {
  const select = card.querySelector('.race-select');
  const list = upcoming();
  select.innerHTML = list.map(r => `<option value="${r.id}">${r.city} · ${r.label}</option>`).join('');
  const saved = store('rh-race');
  // Por defecto, la carrera cuyo plan completo empieza (o empezó) más cerca de hoy
  const gap = r => Math.abs(planStart(r, PLAN_WEEKS) - new Date());
  const def = [...list].sort((a, b) => gap(a) - gap(b))[0];
  select.value = list.some(r => r.id === saved) ? saved : def.id;

  const render = () => {
    const race = RACES.find(r => r.id === select.value);
    const start = planStart(race, PLAN_WEEKS);
    const wk = planWeek(race, PLAN_WEEKS);
    card.querySelector('[data-week]').textContent = wk < 1
      ? `Empieza en ${Math.ceil((start - new Date()) / DAY)} días`
      : `Semana ${Math.min(wk, PLAN_WEEKS)} de ${PLAN_WEEKS}`;
    card.querySelector('.bar div').style.width = Math.min(100, Math.max(4, wk / PLAN_WEEKS * 100)) + '%';
    const phase = wk < 1 ? 0 : wk <= 4 ? 1 : wk <= 8 ? 2 : wk <= 13 ? 3 : 4;
    card.querySelectorAll('.wk').forEach((el, i) => el.classList.toggle('now', i + 1 === phase));
    card.querySelector('[data-race]').textContent = `${race.city} · ${race.label}`;
  };

  const tick = () => {
    const race = RACES.find(r => r.id === select.value);
    const s = Math.max(0, (raceDate(race) - new Date()) / 1000);
    const v = [s / 86400, s % 86400 / 3600, s % 3600 / 60, s % 60].map(Math.floor);
    card.querySelector('.digits').innerHTML = v.map((n, i) =>
      `<div><b>${String(n).padStart(2, '0')}</b><small>${['días', 'horas', 'min', 'seg'][i]}</small></div>`).join('');
  };

  select.addEventListener('change', () => { store('rh-race', select.value); render(); tick(); });
  render(); tick(); setInterval(tick, 1000);
}

// Marca la próxima carrera y atenúa las pasadas en los listados
document.querySelectorAll('[data-race-date]').forEach(el => {
  if (new Date(el.dataset.raceDate + 'T23:59:59') < new Date()) el.classList.add('past');
});
const next = upcoming()[0];
if (next) document.querySelectorAll(`[data-race-date="${next.start}"]`).forEach(el => el.classList.add('next'));

// Plazos que se calculan solos, para no escribir en el HTML «quedan N semanas»:
// [data-cuenta="<id de RACES>"] → tiempo que falta; [data-expres="<id>"] → semana del plan exprés que toca hoy.
const raceById = id => RACES.find(r => r.id === id);
document.querySelectorAll('[data-cuenta]').forEach(el => {
  const r = raceById(el.dataset.cuenta);
  const days = r ? Math.round((new Date(r.start + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / DAY) : 0;
  if (days > 0) el.textContent = days > 14 ? `Quedan unas ${Math.round(days / 7)} semanas.` : days === 1 ? 'Queda 1 día.' : `Quedan ${days} días.`;
});
document.querySelectorAll('[data-expres]').forEach(el => {
  const r = raceById(el.dataset.expres);
  const wk = r && raceDate(r) > new Date() ? planWeek(r, 8) : 0;
  if (wk >= 1) el.textContent = ` Esta semana toca la semana ${wk} de 8.`;
});
// Portada: aviso de la carrera cuyo plan de 16 semanas empieza en los próximos 14 días o empezó hace menos de 14
const arranque = document.querySelector('[data-arranque]');
if (arranque) {
  const r = upcoming().find(x => Math.abs(planStart(x, PLAN_WEEKS) - new Date()) < 14 * DAY);
  if (r) {
    const start = planStart(r, PLAN_WEEKS);
    const dia = start.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
    arranque.innerHTML = `<b>${r.city}, ${r.label}:</b> el plan de 16 semanas ${start > new Date() ? 'empieza' : 'empezó'} el lunes ${dia}. ` +
      `<a class="link" href="carreras/${r.id}-${r.start.slice(0, 4)}/">Ver la guía →</a>`;
    arranque.hidden = false;
  }
}

// Filtro del directorio de gimnasios
document.querySelectorAll('.filters').forEach(group => group.addEventListener('click', e => {
  const f = e.target.closest('.f');
  if (!f) return;
  group.querySelectorAll('.f').forEach(x => x.classList.toggle('on', x === f));
  document.querySelectorAll('[data-city]:not(.f)').forEach(el =>
    el.hidden = !(f.dataset.city === 'all' || el.dataset.city === f.dataset.city));
}));

// Simulacros: un evento con fecha pasada desaparece solo del listado (y su provincia del selector, si se queda sin eventos).
// El selector de provincias se rellena con las de los eventos que quedan. Si ya no hay evento destacado, vuelve a verse
// la tarjeta «Este puesto está libre».
const simEvents = document.querySelectorAll('[data-evento]');
if (simEvents.length) {
  simEvents.forEach(el => { if (new Date(el.dataset.fecha + 'T23:59:59') < new Date()) el.remove(); });
  const live = [...document.querySelectorAll('[data-evento]')];
  const filtro = document.getElementById('filtro-provincia');
  if (filtro) {
    const nombre = k => PROVINCIAS[k] || k;
    const slugs = [...new Set(live.map(el => el.dataset.city).filter(Boolean))].sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'));
    filtro.insertAdjacentHTML('beforeend', slugs.map(k => `<option value="${k}">${nombre(k)}</option>`).join(''));
    filtro.addEventListener('change', () => live.forEach(el => { el.hidden = !(filtro.value === 'all' || el.dataset.city === filtro.value); }));
  }
  const slot = document.querySelector('[data-slot-libre]');
  if (slot) slot.hidden = live.some(el => el.classList.contains('gym-feat'));
  const none = document.getElementById('sin-eventos');
  if (none) none.hidden = live.length > 0;
}

// API del backend (Google Apps Script). Las peticiones van como texto plano para evitar el preflight de CORS.
async function rhApi(payload) {
  const endpoint = (window.RH_CONFIG || {}).endpoint;
  if (!endpoint) return null; // modo demostración
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  return res.json();
}
window.rhApi = rhApi;

// Provincia sugerida por la página: data-provincia en el <body> (páginas de ciudad y de carrera) o en el <form>, o ?provincia=
// en la URL. Los enlaces al plan de esas páginas la llevan consigo, porque ahí no hay formulario.
const pageProvince = () => {
  const p = document.body.dataset.provincia || new URLSearchParams(location.search).get('provincia');
  return p && Object.prototype.hasOwnProperty.call(PROVINCIAS, p) ? p : '';
};
if (document.body.dataset.provincia && pageProvince()) document.querySelectorAll('a[href]').forEach(a => {
  const [path, hash] = a.getAttribute('href').split('#');
  if (/(^|\/)plan\/$/.test(path)) a.setAttribute('href', path + '?provincia=' + pageProvince() + (hash ? '#' + hash : ''));
});

// Página de origen del alta. Si la URL trae ?utm_source=... (p. ej. el enlace de la bio de Instagram) se añade la fuente:
// «/plan · instagram». Se lee de la URL en el momento de enviar y no se guarda nada en el navegador (ver /cookies/).
// No hace falta cambiar el backend: `origen` es texto libre de hasta 40 caracteres, por eso la fuente se corta a 12.
const pageOrigin = () => {
  const path = location.pathname.replace(/\/$/, '') || '/';
  const src = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 12);
  return src ? path + ' · ' + src : path;
};

// Ayudas compartidas por los formularios de alta (data-signup) y de propuestas (data-b2b)
function fillProvinces(select, placeholder, selected) {
  // El HTML trae unas pocas opciones de respaldo; con JS se sustituyen por la lista completa, ordenada A–Z.
  const sorted = Object.keys(PROVINCIAS).filter(k => k !== 'otra').sort((a, b) => PROVINCIAS[a].localeCompare(PROVINCIAS[b], 'es'));
  select.innerHTML = '<option value="">' + placeholder + '</option>' +
    sorted.map(k => `<option value="${k}">${PROVINCIAS[k]}</option>`).join('') +
    `<option value="otra">${PROVINCIAS.otra}</option>`;
  if (selected) select.value = selected;
}
function formUi(form) {
  const msg = form.querySelector('.form-msg');
  const say = (text, bad) => { msg.textContent = text; msg.dataset.bad = bad ? '1' : ''; msg.hidden = !text; };
  // Al terminar bien, el formulario se sustituye por un aviso que recibe el foco (así lo anuncia el lector de pantalla).
  const done = html => {
    form.innerHTML = '<div class="form-done" role="status" tabindex="-1">' + html + '</div>';
    const box = form.querySelector('.form-done');
    if (box) box.focus();
  };
  return { say, done };
}

// Formularios de alta
document.querySelectorAll('form[data-signup]').forEach(form => {
  const t0 = Date.now();
  const lead = form.dataset.lead || 'plan'; // tipo de alta: `plan` (descarga del PDF) u otros avisos (sin PDF)
  const $ = sel => form.querySelector(sel);
  const prov = $('select[name="provincia"]');
  if (prov) {
    const pre = Object.prototype.hasOwnProperty.call(PROVINCIAS, form.dataset.provincia) ? form.dataset.provincia : pageProvince();
    fillProvinces(prov, 'Elige tu provincia', pre);
  }
  const races = $('select[name="carrera"]');
  if (races) races.innerHTML = '<option value="">¿Qué carrera preparas?</option>' +
    upcoming().map(r => `<option value="${r.id}">${r.city} · ${r.label}</option>`).join('') +
    '<option value="ninguna">Todavía ninguna</option>';

  const { say, done } = formUi(form);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form).entries());
    if (!f.provincia) { say('Elige tu provincia.', true); if (prov) prov.focus(); return; }

    // Los checkboxes repetidos (name="intereses") se leen aparte: Object.fromEntries se quedaría solo con el último.
    // Se leen antes de deshabilitar el botón. En los avisos hay que marcar al menos un tema (el backend es permisivo).
    const intereses = new FormData(form).getAll('intereses');
    if (lead === 'alertas' && !intereses.length) {
      say('Marca al menos un tema.', true);
      const first = $('input[name="intereses"]');
      if (first) first.focus();
      return;
    }

    const btn = $('button[type="submit"]'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Enviando…'; say('');
    try {
      const out = await rhApi({
        // El backend sigue llamando `ciudad` al campo (así lo entienden también las versiones antiguas); lleva la provincia.
        // Los avisos no llevan carrera (no hay selector): `f.carrera` queda vacío.
        action: 'signup', email: f.email, ciudad: f.provincia, carrera: f.carrera || '', lead, intereses,
        web: f.ritmo_extra || '', ms: Date.now() - t0, origen: pageOrigin(),
      });
      if (out === null) { // demostración: sin backend
        done(lead === 'plan'
          ? '<p class="form-ok">¡Hecho! (modo demostración)</p>' +
            '<a class="btn" href="' + (form.dataset.plan || '') + '" download>Descargar el plan (PDF)</a>'
          : '<p class="form-ok">¡Hecho! (modo demostración)</p>');
      } else if (out.ok) {
        if (lead === 'plan') {
          const pdf = out.plan || form.dataset.plan;
          done('<p class="form-ok">¡Listo! Ya tienes el plan.</p>' +
            (pdf ? '<a class="btn" href="' + pdf + '" download>Descargar el plan (PDF)</a>' : '') +
            '<p class="form-sub">También te lo hemos enviado por email. Si no lo ves en unos minutos, mira en spam o promociones.</p>');
        } else {
          // Cualquier otro tipo de alta (avisos): sin PDF. La primera vez, el backend envía un email de bienvenida con el enlace de baja.
          done('<p class="form-ok">¡Listo! Estás apuntado a los avisos.</p>' +
            '<p class="form-sub">Te escribiremos a ese email cuando haya novedades de lo que has marcado. Si es la primera vez que te apuntas, recibirás también un email de bienvenida con el enlace de baja; si no lo ves en unos minutos, mira en spam o promociones.</p>');
        }
      } else {
        const errs = { email: 'Revisa el email: no parece válido.', ciudad: 'Elige tu provincia.', lead: 'No hemos podido procesar tu solicitud. Recarga la página e inténtalo de nuevo.', busy: 'Hay mucha demanda ahora mismo. Inténtalo de nuevo en unos minutos.' };
        say(errs[out.error] || 'No hemos podido enviarlo. Inténtalo de nuevo en un momento.', true);
        btn.disabled = false; btn.textContent = label; btn.focus();
      }
    } catch (err) {
      say('No hemos podido conectar. Revisa tu conexión e inténtalo de nuevo.', true);
      btn.disabled = false; btn.textContent = label; btn.focus();
    }
  });
});

// Formularios de propuestas (data-b2b="simulacro" | "gimnasio"): van a la hoja «Propuestas». No suscriben a nadie:
// sin consentimiento comercial, sin intereses y sin lista de correo. Su aviso informativo lleva data-aviso.
document.querySelectorAll('form[data-b2b]').forEach(form => {
  const tipo = form.dataset.b2b === 'gimnasio' ? 'gimnasio' : 'simulacro';
  const t0 = Date.now();
  const $ = sel => form.querySelector(sel);
  const { say, done } = formUi(form);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const prov = $('select[name="provincia"]');
  if (prov) fillProvinces(prov, 'Elige la provincia', '');
  const fecha = $('input[name="fecha_evento"]');
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  if (fecha) { // comodidad del navegador; la validación real es la del backend
    const hoy = new Date();
    fecha.min = ymd(hoy);
    fecha.max = ymd(new Date(hoy.getFullYear() + 2, hoy.getMonth(), hoy.getDate()));
  }
  // Campo del formulario al que corresponde cada error del backend (tipo y busy no tienen campo)
  const FIELD = { email: 'email', tipo: '', nombre: 'nombre', organizador: 'organizador', provincia: 'provincia', localidad: 'localidad', fecha: 'fecha_evento', url: 'url', mensaje: 'mensaje', rol: 'rol' };
  const ERRS = {
    email: 'Revisa el email: no parece válido.', nombre: 'Revisa el nombre (máximo 120 caracteres).', organizador: 'Revisa el organizador (máximo 120 caracteres).',
    provincia: 'Elige la provincia.', localidad: 'Revisa la localidad (máximo 120 caracteres).', fecha: 'Revisa la fecha: tiene que ser desde hoy y dentro de los próximos dos años.',
    url: 'Revisa la web: tiene que empezar por http:// o https://.', mensaje: 'El mensaje es demasiado largo (máximo 500 caracteres).', rol: 'Elige tu relación.',
    tipo: 'No hemos podido procesar tu solicitud. Recarga la página e inténtalo de nuevo.', busy: 'Hay mucha demanda ahora mismo. Inténtalo de nuevo en unos minutos.',
  };
  const invalid = (el, text) => { if (el) { el.setAttribute('aria-invalid', 'true'); } say(text, true); if (el) el.focus(); };
  form.addEventListener('input', e => { if (e.target.removeAttribute) e.target.removeAttribute('aria-invalid'); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
    const v = name => (form.elements[name] ? String(form.elements[name].value || '').trim() : '');
    // Obligatorios, en el orden del formulario (cada campo trae su mensaje en data-err)
    const empty = [...form.elements].find(el => el.required && !String(el.value).trim());
    if (empty) return invalid(empty, empty.dataset.err || 'Rellena los campos obligatorios.');
    if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) return invalid(form.elements.email, ERRS.email);
    if (!/^https?:\/\/\S+$/i.test(v('url'))) return invalid(form.elements.url, ERRS.url);
    if (fecha && (fecha.value < fecha.min || fecha.value > fecha.max)) return invalid(fecha, ERRS.fecha);

    const btn = $('button[type="submit"]'), label = btn.textContent;
    const aviso = $('[data-aviso]');
    const payload = {
      action: 'propuesta', tipo, nombre: v('nombre'), organizador: v('organizador'), email: v('email'), provincia: v('provincia'),
      localidad: v('localidad'), fecha_evento: v('fecha_evento'), url: v('url'), mensaje: v('mensaje'), rol: v('rol'),
      destacado: !!(form.elements.destacado && form.elements.destacado.checked), aviso: aviso ? aviso.dataset.aviso : '',
      hp: v('hp'), ms: Date.now() - t0, origen: pageOrigin(),
    };
    btn.disabled = true; btn.textContent = 'Enviando…'; say('');
    try {
      const out = await rhApi(payload);
      if (out === null) { // demostración: sin backend
        done('<p class="form-ok">Recibido (modo demostración).</p><p class="form-sub">No se ha enviado nada: falta el endpoint en assets/js/config.js.</p>');
      } else if (out.ok) {
        done('<p class="form-ok">Recibido.</p><p class="form-sub">Lo revisaremos y solo lo publicaremos cuando podamos confirmarlo en la web del ' +
          (tipo === 'gimnasio' ? 'gimnasio' : 'organizador') + '. No te hemos apuntado a ninguna lista de correo.</p>');
      } else {
        const el = own(FIELD, out.error) && FIELD[out.error] ? form.elements[FIELD[out.error]] : null;
        btn.disabled = false; btn.textContent = label;
        if (el) invalid(el, ERRS[out.error]);
        else { say(own(ERRS, out.error) ? ERRS[out.error] : 'No hemos podido enviarlo. Inténtalo de nuevo en un momento.', true); btn.focus(); }
      }
    } catch (err) {
      say('No hemos podido conectar. Revisa tu conexión e inténtalo de nuevo.', true);
      btn.disabled = false; btn.textContent = label; btn.focus();
    }
  });
});

document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
