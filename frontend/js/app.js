const API = '/api';

function applyTheme(theme) {
  const selected = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = selected;
  try {
    localStorage.setItem('ac_theme', selected);
  } catch (e) {}

  const label = selected === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  ['theme-toggle', 'auth-theme-toggle'].forEach(id => {
    const b = document.getElementById(id);
    if (b) {
      b.textContent = selected === 'dark' ? '☀' : '☾';
      b.title = label;
      b.setAttribute('aria-label', label);
    }
  });

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = selected === 'dark' ? '#071329' : '#f4f7fc';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  let saved = 'dark';
  try {
    saved = localStorage.getItem('ac_theme') || 'dark';
  } catch (e) {}
  applyTheme(saved);

  ['theme-toggle', 'auth-theme-toggle'].forEach(id => {
    const b = document.getElementById(id);
    if (b) {
      b.addEventListener('click', () => {
        applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
      });
    }
  });
});

const state = {
  token: sessionStorage.getItem('ac_token') || '',
  user: JSON.parse(sessionStorage.getItem('ac_user') || 'null'),
  page: 'dashboard',
  cache: {},
};

const $ = id => document.getElementById(id);

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[c]));

const titleCase = s => String(s || '')
  .replaceAll('_', ' ')
  .toLowerCase()
  .replace(/\b\w/g, c => c.toUpperCase());

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

async function api(path, opts = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(opts.headers || {}),
  };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const r = await fetch(API + path, { ...opts, headers });
  if (!r.ok) {
    let e = {};
    try {
      e = await r.json();
    } catch {}
    throw new Error(e.error || `Error ${r.status}`);
  }

  if (r.status === 204) return null;
  const type = r.headers.get('content-type') || '';
  return type.includes('application/json') ? r.json() : r;
}

let bootstrapAvailable = true;
let pendingInitialPassword = '';

function showAuth(which = 'login') {
  if (which === 'bootstrap' && !bootstrapAvailable) which = 'login';

  ['login-form', 'change-password-form', 'register-form', 'bootstrap-form', 'forgot-form', 'reset-form'].forEach(id => {
    $(id).classList.toggle('hidden', id !== `${which}-form`);
  });

  $('auth-title').textContent = which === 'register'
    ? 'Crear cuenta de cliente'
    : which === 'bootstrap'
      ? 'Configurar administrador'
      : which === 'forgot'
        ? 'Recuperar contraseña'
        : which === 'reset'
          ? 'Crear nueva contraseña'
        : which === 'change-password'
          ? 'Actualiza tu contraseña'
      : 'Bienvenido al CRM';

  $('auth-subtitle').textContent = which === 'register'
    ? 'Registra tus datos para acceder a Atlantic City.'
    : which === 'bootstrap'
      ? 'Crea la cuenta que administrará el CRM.'
      : which === 'forgot'
        ? 'Te enviaremos instrucciones si el correo está asociado a una cuenta activa.'
        : which === 'reset'
          ? 'El enlace es de un solo uso y vence en 30 minutos.'
          : which === 'change-password'
            ? 'Este paso es obligatorio para proteger tu cuenta.'
      : 'Ingresa para administrar clientes y operaciones.';

  $('auth-message').textContent = '';
}

async function checkBootstrapStatus() {
  try {
    const r = await fetch(API + '/auth/bootstrap-status');
    if (!r.ok) throw new Error('No se pudo consultar el estado inicial');
    const data = await r.json();
    bootstrapAvailable = !!data.available;
  } catch (e) {
    bootstrapAvailable = false;
  }

  const button = $('show-bootstrap');
  if (button) button.classList.toggle('hidden', !bootstrapAvailable);

  if (
    !bootstrapAvailable &&
    $('bootstrap-form') &&
    !$('bootstrap-form').classList.contains('hidden')
  ) {
    showAuth('login');
  }
}

function enterApp() {
  if (!state.user) return;
  $('auth-screen').classList.add('hidden');
  $('app-shell').classList.remove('hidden');
  $('user-name').textContent = state.user.name;
  $('user-role').textContent = ({
    ADMIN: 'Administrador',
    EMPLOYEE: 'Operaciones',
    MARKETING: 'Marketing',
    CLIENT: 'Cliente',
  })[state.user.role] || titleCase(state.user.role);

  $('user-avatar').textContent = state.user.name[0].toUpperCase();
  $('top-avatar').textContent = state.user.name[0].toUpperCase();
  buildNav();
  navigate('dashboard');
}

function logout() {
  if (window.firebaseAuth) window.firebaseAuth.signOut().catch(() => {});
  state.token = '';
  state.user = null;
  sessionStorage.removeItem('ac_token');
  sessionStorage.removeItem('ac_user');
  $('app-shell').classList.add('hidden');
  $('auth-screen').classList.remove('hidden');
  showAuth('login');
}

const navItems = [
  ['dashboard', '▦', 'Resumen', ['ADMIN', 'MARKETING', 'EMPLOYEE', 'CLIENT']],
  ['client-benefits', '✧', 'Mis beneficios', ['CLIENT']],
  ['client-campaigns', '◈', 'Mis campañas', ['CLIENT']],
  ['client-restaurants', '⌂', 'Restaurantes', ['CLIENT']],
  ['client-reservations', '▣', 'Mis reservas', ['CLIENT']],
  ['clients', '♙', 'Clientes', ['ADMIN', 'MARKETING', 'EMPLOYEE']],
  ['campaigns', '◈', 'Campañas', ['ADMIN', 'MARKETING', 'EMPLOYEE']],
  ['benefits', '✧', 'Beneficios', ['ADMIN', 'MARKETING', 'EMPLOYEE']],
  ['tickets', '▤', 'Atención al cliente', ['ADMIN', 'MARKETING', 'EMPLOYEE', 'CLIENT']],
  ['restaurants', '⌂', 'Restaurantes', ['ADMIN', 'EMPLOYEE', 'MARKETING']],
  ['reservations', '▣', 'Reservas', ['ADMIN', 'EMPLOYEE', 'MARKETING']],
  ['events', '✦', 'Eventos', ['ADMIN', 'MARKETING', 'EMPLOYEE']],
  ['sales', '＄', 'Ventas / POS', ['ADMIN', 'MARKETING']],
  ['users', '♧', 'Usuarios', ['ADMIN']],
  ['integrations', '⇄', 'Integraciones', ['ADMIN']],
  ['audit', '◷', 'Auditoría', ['ADMIN']],
  ['loyalty', '✧', 'Fidelización', ['ADMIN']],
];

function buildNav() {
  $('navigation').innerHTML = navItems
    .filter(x => x[3].includes(state.user.role))
    .map(x => `
      <button class="nav-item ${state.page === x[0] ? 'active' : ''}" data-page="${x[0]}">
        <span class="nav-icon">${x[1]}</span>${x[2]}
      </button>
    `)
    .join('');

  $('navigation').querySelectorAll('[data-page]').forEach(b => {
    b.onclick = () => navigate(b.dataset.page);
  });
}

const headings = {
  profile: 'Mi perfil',
  dashboard: 'Resumen general',
  'client-benefits': 'Mis beneficios',
  'client-campaigns': 'Mis campañas',
  'client-restaurants': 'Restaurantes',
  'client-reservations': 'Mis reservas',
  clients: 'Gestión de clientes',
  campaigns: 'Marketing y campañas',
  benefits: 'Beneficios y fidelización',
  tickets: 'Atención al cliente',
  restaurants: 'Restaurantes',
  reservations: 'Reservas',
  events: 'Eventos',
  sales: 'Ventas y POS',
  users: 'Administración de usuarios',
  integrations: 'Integraciones',
  audit: 'Registro de auditoría',
  loyalty: 'Configuración de fidelización',
};

async function navigate(page) {
  state.page = page;
  buildNav();
  $('page-heading').textContent = headings[page] || 'Atlantic City';
  $('sidebar').classList.remove('open');
  $('content').innerHTML = '<div class="loading">Cargando información...</div>';

  try {
    if (page === 'profile') await renderProfile();
    else if (page === 'dashboard') await renderDashboard();
    else if (page === 'loyalty') await renderLoyalty();
    else if (page.startsWith('client-') && state.user.role === 'CLIENT') await renderClientSection(page);
    else await renderModule(page);
  } catch (e) {
    $('content').innerHTML = `<div class="notice">${esc(e.message)}</div>`;
  }
}

function intro(title, desc, button = '') {
  return `
    <div class="page-intro">
      <div>
        <h3>${title}</h3>
        <p>${desc}</p>
      </div>
      <div class="actions">${button}</div>
    </div>
  `;
}

function stat(label, value, icon, note) {
  return `
    <div class="stat-card">
      <div class="stat-top">
        <span>${label}</span>
        <span class="stat-icon">${icon}</span>
      </div>
      <div class="stat-value">${value ?? '—'}</div>
      <div class="stat-note">${note || 'Información del sistema'}</div>
    </div>
  `;
}

async function renderProfile() {
  const profile = await api('/profile');
  const isClient = state.user.role === 'CLIENT';
  const displayName = isClient
    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim()
    : (profile.name || state.user.name || '');
  $('content').innerHTML = `
    <div class="page-intro">
      <div>
        <span class="panel-kicker">CUENTA · SEGURIDAD Y DATOS PERSONALES</span>
        <h3>Mi perfil</h3>
        <p>Consulta y actualiza la información asociada a tu cuenta Atlantic City.</p>
      </div>
    </div>
    <section class="panel command-panel wide-panel" style="max-width:900px">
      <div class="panel-head">
        <div><h4>Información personal</h4><p class="panel-subtitle">Los cambios se guardarán en tu cuenta.</p></div>
        <span class="badge blue">${esc(state.user.role)}</span>
      </div>
      <form id="profile-form" class="form-grid">
        ${isClient ? `
          <label>Nombres<input name="firstName" maxlength="120" required value="${esc(profile.firstName || '')}"></label>
          <label>Apellidos<input name="lastName" maxlength="120" required value="${esc(profile.lastName || '')}"></label>
          <label>Documento<input value="${esc(profile.dni || '')}" disabled></label>
        ` : `
          <label class="full-field">Nombre completo<input name="name" maxlength="160" required value="${esc(displayName)}"></label>
        `}
        <label>Correo electrónico<input name="email" type="email" maxlength="190" required value="${esc(profile.email || state.user.email || '')}"></label>
        <label>Teléfono<input name="phone" maxlength="60" value="${esc(profile.phone || '')}"></label>
        ${isClient ? `
          <label>Fecha de nacimiento<input value="${esc(profile.birthDate ? String(profile.birthDate).slice(0,10) : '')}" disabled></label>
          <label>Nivel de fidelización<input value="${esc(profile.vipTier || profile.vip_tier || 'No asignado')}" disabled></label>
        ` : ''}
        <div class="full-field modal-footer" style="justify-content:flex-end">
          <button class="btn primary" id="save-profile" type="submit">Guardar cambios</button>
        </div>
        <p id="profile-message" class="message full-field" role="status"></p>
      </form>
    </section>
  `;
  $('profile-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = $('save-profile');
    const message = $('profile-message');
    const payload = Object.fromEntries(new FormData(form).entries());
    button.disabled = true;
    button.textContent = 'Guardando...';
    message.textContent = '';
    try {
      const result = await api('/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (result.user) {
        state.user = { ...state.user, ...result.user };
        sessionStorage.setItem('ac_user', JSON.stringify(state.user));
        $('user-name').textContent = state.user.name || state.user.email;
        $('top-avatar').textContent = (state.user.name || 'U').trim().charAt(0).toUpperCase();
        $('user-avatar').textContent = (state.user.name || 'U').trim().charAt(0).toUpperCase();
      }
      message.textContent = result.message || 'Perfil actualizado correctamente.';
      toast('Perfil actualizado correctamente');
      await renderProfile();
    } catch (error) {
      message.textContent = error.message || 'No se pudo guardar el perfil.';
    } finally {
      const current = $('save-profile');
      if (current) {
        current.disabled = false;
        current.textContent = 'Guardar cambios';
      }
    }
  });
}

async function renderLoyalty() {
  const cfg = await api('/loyalty/config');
  const tierMap = Object.fromEntries(cfg.tiers.map(x => [x.tier, Number(x.min_points)]));
  const rules = cfg.rules || [];

  $('content').innerHTML = `
    ${intro(
      'Programa de fidelización',
      'Configura los umbrales Silver, Gold y Platinum y las reglas de acumulación de puntos.'
    )}
    <section class="table-panel" style="padding:22px;margin-bottom:18px">
      <h3>Umbrales de categoría</h3>
      <p class="muted">Silver debe comenzar en cero. Los siguientes niveles deben tener umbrales crecientes.</p>
      <div class="modal-grid">
        <label>Silver · puntos mínimos
          <input id="tier-silver" type="number" min="0" step="1" value="${tierMap.SILVER ?? 0}">
        </label>
        <label>Gold · puntos mínimos
          <input id="tier-gold" type="number" min="1" step="1" value="${tierMap.GOLD ?? 500}">
        </label>
        <label>Platinum · puntos mínimos
          <input id="tier-platinum" type="number" min="1" step="1" value="${tierMap.PLATINUM ?? 1500}">
        </label>
      </div>
    </section>
    <section class="table-panel" style="padding:22px">
      <div class="page-intro">
        <div>
          <h3>Reglas de acumulación</h3>
          <p class="muted">Ejemplo: 1 punto por cada S/ 1 de compra POS.</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Regla</th>
              <th>Origen</th>
              <th>Puntos</th>
              <th>Por cada importe</th>
              <th>Activa</th>
            </tr>
          </thead>
          <tbody>
            ${rules.map((r, i) => `
              <tr>
                <td><input data-rule="name" data-i="${i}" value="${esc(r.name)}"></td>
                <td><input data-rule="source" data-i="${i}" value="${esc(r.source)}"></td>
                <td><input data-rule="pointsPerUnit" data-i="${i}" type="number" min="0" step="0.01" value="${r.points_per_unit}"></td>
                <td><input data-rule="unitAmount" data-i="${i}" type="number" min="0.01" step="0.01" value="${r.unit_amount}"></td>
                <td><input data-rule="active" data-i="${i}" type="checkbox" ${r.active ? 'checked' : ''}></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="modal-footer">
        <button class="btn primary" id="save-loyalty">Guardar configuración</button>
      </div>
    </section>
  `;

  $('save-loyalty').onclick = async () => {
    try {
      const tiers = [
        { tier: 'SILVER', minPoints: Number($('tier-silver').value) },
        { tier: 'GOLD', minPoints: Number($('tier-gold').value) },
        { tier: 'PLATINUM', minPoints: Number($('tier-platinum').value) },
      ];

      const updated = rules.map((r, i) => {
        const out = {
          ruleKey: r.rule_key,
          name: r.name,
          source: r.source,
          pointsPerUnit: Number(r.points_per_unit),
          unitAmount: Number(r.unit_amount),
          active: !!r.active,
        };
        document.querySelectorAll(`[data-i="${i}"]`).forEach(el => {
          const k = el.dataset.rule;
          out[k] = k === 'active'
            ? el.checked
            : (k === 'pointsPerUnit' || k === 'unitAmount' ? Number(el.value) : el.value);
        });
        return out;
      });

      await api('/loyalty/config', {
        method: 'PUT',
        body: JSON.stringify({ tiers, rules: updated }),
      });
      toast('Configuración de fidelización guardada');
      await renderLoyalty();
    } catch (e) {
      toast(e.message);
    }
  };
}

async function renderClientSection(page) {
  const p = await api('/my/portal');
  const title = { 'client-benefits':'Beneficios de mi nivel VIP', 'client-campaigns':'Campañas disponibles', 'client-restaurants':'Restaurantes Atlantic City', 'client-reservations':'Mis reservas' }[page];
  const cards = items => `<div class="benefit-cards">${items.map(x=>`<article class="benefit-card"><div class="benefit-card-top"><span class="badge ${x.assignment_status==='AVAILABLE'||x.status==='ACTIVE'?'green':'blue'}">${esc(x.assignment_status ? titleCase(x.assignment_status) : titleCase(x.status || 'Disponible'))}</span><span class="muted">${esc(x.tier || x.target_tier || '')}</span></div><h4>${esc(x.name)}</h4><p>${esc(x.description || '')}</p>${x.code?`<div class="benefit-code">Código: <strong>${esc(x.code)}</strong></div>`:''}${x.valid_until?`<small>Válido hasta ${esc(String(x.valid_until).slice(0,10))}</small>`:''}</article>`).join('')}</div>`;
  let body = '';
  if (page === 'client-benefits') {
    const eligible = (p.benefits||[]).filter(b=>b.assignment_status==='AVAILABLE'||b.assignment_status==='NOT_ASSIGNED');
    body = eligible.length ? cards(eligible) : '<div class="empty">No hay beneficios pendientes de uso para tu nivel en este momento. Consulta el historial de beneficios utilizados más abajo.</div>';
    if ((p.benefitHistory||[]).length) body += `<h4 class="section-subtitle">Historial de beneficios</h4>${cards(p.benefitHistory)}`;
  } else if (page === 'client-campaigns') {
    body = p.campaigns.length ? cards(p.campaigns) : '<div class="empty">No hay campañas activas para tu nivel VIP actualmente.</div>';
  } else if (page === 'client-restaurants') {
    body = p.restaurants.length ? cards(p.restaurants.map(r=>({...r,tier:r.location,description:r.description || `Capacidad: ${r.capacity || 'Consultar'}`}))) : '<div class="empty">No hay restaurantes publicados.</div>';
    if (p.restaurants.length) body += `<form id="client-reservation-form" class="form-grid client-booking-form"><h4 class="form-grid-title">Solicitar una reserva</h4><label>Restaurante<select name="restaurantId" required>${p.restaurants.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><label>Inicio<input name="startsAt" type="datetime-local" required></label><label>Fin<input name="endsAt" type="datetime-local" required></label><label>Personas<input name="partySize" type="number" min="1" max="20" value="2" required></label><label class="full-field">Notas<input name="notes" maxlength="500"></label><button class="btn primary" type="submit">Solicitar reserva</button></form>`;
  } else {
    body = p.reservations.length ? `<div class="client-feed">${p.reservations.map(r=>`<div class="client-feed-row"><div class="client-avatar">▣</div><div class="client-info"><strong>${esc(r.restaurant_name)}</strong><span>${esc(new Date(r.starts_at).toLocaleString('es-PE'))} · ${Number(r.party_size)} persona(s)</span></div><span class="badge ${r.status==='CONFIRMED'?'green':'blue'}">${esc(titleCase(r.status))}</span></div>`).join('')}</div>` : '<div class="empty">Todavía no tienes reservas.</div>';
  }
  $('content').innerHTML = `<div class="page-intro"><div><span class="panel-kicker">MI CUENTA · NIVEL ${esc(p.client.vip_tier || 'SILVER')}</span><h3>${title}</h3><p>Información personalizada de acuerdo con tu nivel y tu cuenta.</p></div></div><section class="panel command-panel wide-panel">${body}</section>`;
  const form = $('client-reservation-form');
  if (form) form.addEventListener('submit', async e=>{ e.preventDefault(); const payload=Object.fromEntries(new FormData(form).entries()); payload.partySize=Number(payload.partySize); try { const r=await api('/my/reservations',{method:'POST',body:JSON.stringify(payload)}); toast(r.message); await navigate('client-reservations'); } catch(err){toast(err.message);} });
}

async function renderDashboard() {
  const isClient = state.user.role === 'CLIENT';
  if (isClient) {
    const portal = await api('/my/portal');
    const client = portal.client || {};
    const available = (portal.benefits || []).filter(b => b.assignment_status === 'AVAILABLE');
    const redeemable = available.length;
    const campaigns = portal.campaigns || [];
    const restaurants = portal.restaurants || [];
    const reservations = portal.reservations || [];
    const tickets = portal.tickets || [];
    const fmtDate = v => v ? new Date(v).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : 'Por confirmar';
    $('content').innerHTML = `
      <div class="command-heading"><div><div class="eyebrow">MI ESPACIO ATLANTIC CITY · ${new Date().toLocaleDateString('es-PE',{day:'2-digit',month:'long',year:'numeric'})}</div>
        <h3>¡Hola, ${esc(client.first_name || state.user.name)}!</h3><p>Descubre tus beneficios, campañas y experiencias disponibles.</p></div>
        <div class="command-chip"><i></i> Nivel ${esc(client.vip_tier || 'SILVER')} · ${Number(client.vip_score || 0).toLocaleString('es-PE')} puntos</div></div>
      <div class="stats-grid">
        ${stat('Beneficios disponibles', redeemable, '✧', 'Asignados y listos para usar')}
        ${stat('Campañas activas', campaigns.length, '◈', 'Disponibles para tu nivel VIP')}
        ${stat('Mis reservas', reservations.filter(r => ['PENDING','CONFIRMED'].includes(r.status)).length, '▣', 'Pendientes o confirmadas')}
        ${stat('Mis solicitudes', tickets.filter(t => !['RESOLVED','CLOSED'].includes(t.status)).length, '▤', 'Tickets en seguimiento')}
      </div>
      <section class="panel command-panel wide-panel client-benefits-panel">
        <div class="panel-head"><div><span class="panel-kicker">PROGRAMA DE FIDELIZACIÓN · ${esc(client.vip_tier || 'SILVER')}</span><h4>Beneficios disponibles para ti</h4><p class="panel-subtitle">Incluye beneficios generales y los correspondientes a tu nivel VIP. Los canjes e históricos se muestran por separado.</p></div><span class="live-pill">${redeemable} listos para usar</span></div>
        ${available.length ? `<div class="benefit-cards">${available.map(b=>`<article class="benefit-card"><div class="benefit-card-top"><span class="badge green">Disponible</span><span class="muted">${esc(b.tier || 'Todos los niveles')}</span></div><h4>${esc(b.name)}</h4><p>${esc(b.description || 'Beneficio Atlantic City')}</p><div class="benefit-code">Código: <strong>${esc(b.code)}</strong></div>${b.valid_until?`<small>Válido hasta ${esc(String(b.valid_until).slice(0,10))}</small>`:''}</article>`).join('')}</div>` : '<div class="empty">Por ahora no tienes beneficios asignados disponibles. Revisa las campañas activas o vuelve más tarde; las nuevas ventajas elegibles se incorporarán automáticamente.</div>'}
        ${(portal.benefits || []).some(b=>b.assignment_status==='NOT_ASSIGNED') ? `<h4 class="section-subtitle">También disponibles para tu nivel</h4><div class="benefit-cards">${portal.benefits.filter(b=>b.assignment_status==='NOT_ASSIGNED').map(b=>`<article class="benefit-card"><div class="benefit-card-top"><span class="badge blue">Elegible</span><span class="muted">${esc(b.tier || 'Todos los niveles')}</span></div><h4>${esc(b.name)}</h4><p>${esc(b.description || 'Beneficio Atlantic City')}</p><small>Se está preparando la asignación a tu cuenta.</small></article>`).join('')}</div>` : ''}
      </section>
      <section class="panel command-panel wide-panel"><div class="panel-head"><div><span class="panel-kicker">MARKETING EXCLUSIVO</span><h4>Campañas para tu nivel</h4><p class="panel-subtitle">Promociones activas compatibles con ${esc(client.vip_tier || 'tu nivel')}.</p></div></div>
        ${campaigns.length ? `<div class="benefit-cards">${campaigns.map(c=>`<article class="benefit-card"><div class="benefit-card-top"><span class="badge green">Activa</span><span class="muted">${esc(c.target_tier || 'Todos los niveles')}</span></div><h4>${esc(c.name)}</h4><p>${esc(c.description || 'Descubre esta experiencia Atlantic City.')}</p><small>${Number(c.benefits_count || 0)} beneficio(s) asociados</small></article>`).join('')}</div>` : '<div class="empty">No hay campañas activas para tu nivel en este momento.</div>'}
      </section>
      <section class="panel command-panel wide-panel"><div class="panel-head"><div><span class="panel-kicker">EXPERIENCIAS</span><h4>Restaurantes y reservas</h4><p class="panel-subtitle">Explora establecimientos y envía una solicitud de reserva.</p></div></div>
        ${restaurants.length ? `<div class="benefit-cards">${restaurants.map(r=>`<article class="benefit-card"><div class="benefit-card-top"><span class="badge green">Disponible</span><span class="muted">${Number(r.capacity || 0) ? `${Number(r.capacity)} personas` : 'Consultar capacidad'}</span></div><h4>${esc(r.name)}</h4><p>${esc(r.description || 'Restaurante Atlantic City')}</p><small>${esc(r.location || 'Ubicación por confirmar')}</small></article>`).join('')}</div>` : '<div class="empty">No hay restaurantes publicados todavía. Contacta con atención al cliente para recibir ayuda.</div>'}
        ${restaurants.length ? `<form id="client-reservation-form" class="form-grid client-booking-form"><h4 class="form-grid-title">Solicitar una reserva</h4><label>Restaurante<select name="restaurantId" required>${restaurants.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label><label>Fecha y hora de inicio<input name="startsAt" type="datetime-local" required></label><label>Fecha y hora de fin<input name="endsAt" type="datetime-local" required></label><label>Número de personas<input name="partySize" type="number" min="1" max="20" value="2" required></label><label class="full-field">Notas (opcional)<input name="notes" maxlength="500" placeholder="Preferencias o solicitudes especiales"></label><button class="btn primary" type="submit">Solicitar reserva</button><p class="muted">La reserva quedará pendiente hasta que el establecimiento la confirme.</p></form>` : ''}
      </section>
      <section class="dashboard-grid command-grid"><section class="panel command-panel"><div class="panel-head"><div><span class="panel-kicker">MI ACTIVIDAD</span><h4>Mis reservas</h4></div></div>${reservations.length?`<div class="client-feed">${reservations.map(r=>`<div class="client-feed-row"><div class="client-avatar">▣</div><div class="client-info"><strong>${esc(r.restaurant_name)}</strong><span>${fmtDate(r.starts_at)} · ${Number(r.party_size)} persona(s)</span></div><span class="badge ${r.status==='CONFIRMED'?'green':'blue'}">${esc(titleCase(r.status))}</span></div>`).join('')}</div>`:'<div class="empty">Todavía no tienes reservas. Puedes solicitar una en la sección Restaurantes.</div>'}</section>
      <section class="panel command-panel"><div class="panel-head"><div><span class="panel-kicker">ATENCIÓN</span><h4>Mis solicitudes</h4></div><button class="text-button" data-go="tickets">Ver tickets ↗</button></div>${tickets.length?`<div class="client-feed">${tickets.slice(0,5).map(t=>`<div class="client-feed-row"><div class="client-avatar">▤</div><div class="client-info"><strong>${esc(t.subject)}</strong><span>${esc(t.ticket_no)} · ${fmtDate(t.created_at)}</span></div><span class="badge blue">${esc(titleCase(t.status))}</span></div>`).join('')}</div>`:'<div class="empty">No tienes solicitudes registradas.</div>'}</section></section>
      ${(portal.benefitHistory || []).length ? `<section class="panel command-panel wide-panel"><div class="panel-head"><div><span class="panel-kicker">HISTORIAL</span><h4>Beneficios utilizados o anteriores</h4></div></div><div class="client-feed">${portal.benefitHistory.map(b=>`<div class="client-feed-row"><div class="client-avatar">✧</div><div class="client-info"><strong>${esc(b.name)}</strong><span>${esc(b.code)} · ${esc(b.tier || 'General')}</span></div><span class="badge blue">${esc(titleCase(b.status))}</span></div>`).join('')}</div></section>` : ''}
    `;
    const form = $('client-reservation-form');
    if (form) form.addEventListener('submit', async e => {
      e.preventDefault(); const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries()); payload.partySize = Number(payload.partySize);
      try { const result = await api('/my/reservations', { method: 'POST', body: JSON.stringify(payload) }); toast(result.message || 'Solicitud enviada'); await renderDashboard(); }
      catch (err) { toast(err.message); }
    });
    $('content').querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
    return;
  }

  let d;
  try {
    d = await api('/analytics/summary');
  } catch (e) {
    $('content').innerHTML = `<section class="panel dashboard-error"><h3>No se pudo cargar el centro de operaciones</h3><p>${esc(e.message)}</p><button class="btn primary" id="retry-dashboard">Reintentar</button></section>`;
    $('retry-dashboard')?.addEventListener('click', renderDashboard);
    return;
  }
  const m = d.metrics || {};
  const fmt = v => Number(v || 0).toLocaleString('es-PE');
  const date = v => v ? new Date(v).toLocaleString('es-PE',{dateStyle:'medium',timeStyle:'short'}) : 'Sin fecha';
  const metric = (label,value,icon,note='Datos actuales') => stat(esc(label),typeof value==='number' ? fmt(value) : esc(value ?? '—'),icon,esc(note));
  const rows = (items, render, empty) => items?.length ? `<div class="ops-list">${items.map(render).join('')}</div>` : `<div class="empty">${esc(empty)}</div>`;
  const panel = (kicker,title,body,action='') => `<section class="panel command-panel ops-panel"><div class="panel-head"><div><span class="panel-kicker">${esc(kicker)}</span><h4>${esc(title)}</h4></div>${action}</div>${body}</section>`;
  const pill = (value) => `<span class="badge ${value==='ACTIVE'||value==='CONFIRMED'||value==='PUBLISHED'?'green':value==='PENDING'||value==='SCHEDULED'?'amber':'blue'}">${esc(titleCase(value))}</span>`;
  const feed = (title,sub,status='') => `<div class="ops-row"><div class="ops-row-main"><strong>${esc(title)}</strong><span>${esc(sub)}</span></div>${status?pill(status):''}</div>`;
  const chart = (items,labelKey,valueKey) => rows(items||[],x=>`<div class="metric-bar-row"><span>${esc(x[labelKey])}</span><div class="metric-track"><i style="width:${Math.max(2,Math.min(100,Number(x[valueKey]||0)/Math.max(1,...items.map(y=>Number(y[valueKey]||0)))*100))}%"></i></div><strong>${fmt(x[valueKey])}</strong></div>`,'No hay datos para este período.');
  let html = `<div class="command-heading"><div><div class="eyebrow">ATLANTIC CITY · ${new Date().toLocaleDateString('es-PE',{day:'2-digit',month:'long',year:'numeric'})}</div><h3>${d.role==='ADMIN'?'Atlantic City Command Center':d.role==='MARKETING'?'Marketing Operations Center':'Operations Command Center'}</h3><p>${d.role==='ADMIN'?'Visión ejecutiva de clientes, fidelización, experiencias y operación.':d.role==='MARKETING'?'Rendimiento de campañas, segmentación VIP y beneficios.':'Agenda operativa, reservas, restaurantes y solicitudes pendientes.'}</p></div><div class="command-chip"><i></i> Información del CRM</div></div>`;

  if (d.role === 'MARKETING') {
    html += `<div class="stats-grid">
      ${metric('Campañas activas',m.activeCampaigns,'◈','En ejecución')}
      ${metric('Programadas',m.scheduledCampaigns,'◷','Próximas campañas')}
      ${metric('Finalizadas',m.finishedCampaigns,'✓','Histórico')}
      ${metric('Clientes alcanzados',m.clientsReached,'♙','Con asignaciones de beneficios')}
      ${metric('Clientes con consentimiento',m.eligibleClients,'◎','Elegibles para comunicaciones')}
      ${metric('Beneficios activos',m.totalBenefits,'✧','Disponibles en catálogo')}
    </div>`;
    html += panel('PLANIFICACIÓN','Campañas y rendimiento',rows(d.campaigns,c=>feed(c.name,`${c.target_tier||'Todos los niveles'} · ${date(c.starts_at)} — ${date(c.ends_at)} · ${fmt(c.benefits_count)} beneficios · ${fmt(c.assigned_count)} asignados / ${fmt(c.redeemed_count)} canjeados`,c.status),'No hay campañas registradas.'),'<button class="text-button" data-go="campaigns">Gestionar campañas ↗</button>');
    html += `<div class="dashboard-grid command-grid">${panel('SEGMENTACIÓN','Clientes por nivel VIP',chart(d.tiers,'tier','total'))}${panel('FIDELIZACIÓN','Uso de beneficios de campañas',rows(d.benefitUsage,x=>feed(titleCase(x.status),`${fmt(x.total)} asignación(es)`),'Todavía no hay canjes o asignaciones.'))}</div>`;
    html += panel('CATÁLOGO','Beneficios y vencimientos',rows(d.benefits,b=>feed(b.name,`${b.tier||'General'} · ${fmt(b.assigned_count)} asignados · ${fmt(b.redeemed_count)} canjes · vence ${date(b.valid_until)}`,b.status),'No hay beneficios registrados.'),'<button class="text-button" data-go="benefits">Ver beneficios ↗</button>');
    html += panel('AGENDA','Próximos eventos',rows(d.events,e=>feed(e.name,`${e.venue||'Ubicación por confirmar'} · ${date(e.starts_at)} · Aforo ${fmt(e.capacity)} · Inscritos ${fmt(e.registration_count)} · Disponibles ${Math.max(0,Number(e.capacity||0)-Number(e.registration_count||0))}`,e.status),'No hay eventos próximos.'),'<button class="text-button" data-go="events">Ver eventos ↗</button>');
  } else if (d.role === 'EMPLOYEE') {
    html += `<div class="stats-grid">
      ${metric('Reservas de hoy',m.todayReservations,'▣','Agenda del día')}
      ${metric('Reservas pendientes',m.pendingReservations,'◷','Requieren confirmación')}
      ${metric('Reservas confirmadas',m.confirmedReservations,'✓','Atendibles')}
      ${metric('Próximas reservas',m.upcomingReservations,'▦','Desde hoy')}
      ${metric('Restaurantes activos',m.activeRestaurants,'⌂','Establecimientos')}
      ${metric('Tickets pendientes',m.pendingTickets,'▤','Solicitudes sin resolver')}
    </div>`;
    html += panel('AGENDA OPERATIVA','Reservas de hoy y próximas',rows(d.reservations,r=>feed(r.guest_name,`${r.restaurant_name||'Restaurante'} · ${date(r.starts_at)} · ${fmt(r.party_size)} persona(s) · VIP ${r.vip_tier||'—'}${r.notes?' · '+r.notes:''}`,r.status),'No hay reservas próximas.'),'<button class="text-button" data-go="reservations">Gestionar reservas ↗</button>');
    html += `<div class="dashboard-grid command-grid">${panel('ESTABLECIMIENTOS','Restaurantes activos',rows(d.restaurants,r=>feed(r.name,`${r.location||'Ubicación no registrada'} · Capacidad ${fmt(r.capacity)}`,'ACTIVE'),'No hay restaurantes activos.'))}${panel('ATENCIÓN','Tickets pendientes',rows(d.tickets,t=>feed(t.subject,`${t.ticket_no} · ${titleCase(t.priority)} · ${date(t.created_at)}`,t.status),'No hay tickets pendientes.'),'<button class="text-button" data-go="tickets">Abrir atención ↗</button>')}</div>`;
    html += `<div class="dashboard-grid command-grid">${panel('MARKETING','Campañas vigentes',rows(d.campaigns,c=>feed(c.name,`Nivel ${c.target_tier||'general'} · hasta ${date(c.ends_at)}`,c.status),'No hay campañas activas.'))}${panel('FIDELIZACIÓN','Beneficios disponibles',rows(d.benefits,b=>feed(b.name,`${b.tier||'General'} · vence ${date(b.valid_until)}`,'AVAILABLE'),'No hay beneficios vigentes.'))}</div>`;
    html += panel('AGENDA','Próximos eventos',rows(d.events,e=>feed(e.name,`${e.venue||'Ubicación por confirmar'} · ${date(e.starts_at)} · Aforo ${fmt(e.capacity)} · Inscritos ${fmt(e.registration_count)} · Disponibles ${Math.max(0,Number(e.capacity||0)-Number(e.registration_count||0))}`,e.status),'No hay eventos próximos.'),'<button class="text-button" data-go="events">Ver eventos ↗</button>');
  } else {
    html += `<div class="stats-grid">
      ${metric('Clientes registrados',m.clients,'♙','Base total')}
      ${metric('Clientes SILVER',m.silver,'◇','Nivel VIP')}
      ${metric('Clientes GOLD',m.gold,'✧','Nivel VIP')}
      ${metric('Clientes PLATINUM',m.platinum,'♛','Nivel VIP')}
      ${metric('Usuarios activos',m.users,'◎','Cuentas habilitadas')}
      ${metric('Empleados activos',m.employees,'♟','Marketing y operaciones')}
      ${metric('Campañas activas',m.activeCampaigns,'◈','En ejecución')}
      ${metric('Campañas programadas',m.scheduledCampaigns,'◷','Próximas')}
      ${metric('Beneficios activos',m.activeBenefits,'✧','Catálogo')}
      ${metric('Beneficios disponibles',m.availableBenefits,'✓','Dentro de vigencia')}
      ${metric('Reservas pendientes',m.pendingReservations,'◷','Requieren confirmación')}
      ${metric('Reservas confirmadas',m.confirmedReservations,'▣','Confirmadas')}
      ${metric('Restaurantes activos',m.activeRestaurants,'⌂','Establecimientos')}
      ${metric('Tickets abiertos',m.openTickets,'▤','No resueltos')}
      ${metric('Ventas registradas',m.salesCount,'↗','Todas las operaciones')}
      ${metric('Facturación del período',`S/ ${Number(m.revenuePeriod||0).toLocaleString('es-PE',{minimumFractionDigits:2})}`,'S/','Ventas pagadas del mes actual')}
    </div>`;
    html += panel('MARKETING','Campañas',rows(d.campaigns,c=>feed(c.name,`${c.target_tier||'Todos los niveles'} · ${date(c.starts_at)} — ${date(c.ends_at)} · ${fmt(c.benefits_count)} beneficios`,c.status),'No hay campañas.'),'<button class="text-button" data-go="campaigns">Ver campañas ↗</button>');
    html += `<div class="dashboard-grid command-grid">${panel('FIDELIZACIÓN','Beneficios',rows(d.benefits,b=>feed(b.name,`${b.tier||'General'} · ${fmt(b.assigned_count)} asignados · ${fmt(b.redeemed_count)} canjes · vence ${date(b.valid_until)}`,b.status),'No hay beneficios.'),'<button class="text-button" data-go="benefits">Ver beneficios ↗</button>')}${panel('RESTAURANTES','Establecimientos',rows(d.restaurants,r=>feed(r.name,`${r.location||'Ubicación no registrada'} · Capacidad ${fmt(r.capacity)}`,r.active?'ACTIVE':'INACTIVE'),'No hay restaurantes.'))}</div>`;
    html += panel('RESERVAS','Actividad de reservas',rows(d.reservations,r=>feed(r.guest_name,`${r.restaurant_name||'Restaurante'} · ${date(r.starts_at)} · ${fmt(r.party_size)} persona(s) · VIP ${r.vip_tier||'—'}`,r.status),'No hay reservas.'),'<button class="text-button" data-go="reservations">Ver reservas ↗</button>');
    html += `<div class="dashboard-grid command-grid">${panel('EVENTOS','Agenda de eventos',rows(d.events,e=>feed(e.name,`${e.venue||'Ubicación por confirmar'} · ${date(e.starts_at)} · Aforo ${fmt(e.capacity)} · Inscritos ${fmt(e.registration_count)} · Disponibles ${Math.max(0,Number(e.capacity||0)-Number(e.registration_count||0))}`,e.status),'No hay eventos.'),'<button class="text-button" data-go="events">Ver eventos ↗</button>')}${panel('ATENCIÓN','Tickets abiertos',rows(d.tickets,t=>feed(t.subject,`${t.ticket_no} · ${titleCase(t.priority)} · ${date(t.created_at)}`,t.status),'No hay tickets abiertos.'),'<button class="text-button" data-go="tickets">Ver tickets ↗</button>')}</div>`;
    html += `<section class="panel command-panel wide-panel analytics-panel"><div class="panel-head"><div><span class="panel-kicker">INTELIGENCIA DE NEGOCIO</span><h4>Indicadores y tendencias</h4></div></div><div class="analytics-grid">${panel('CLIENTES','Distribución VIP',chart(d.charts?.tiers,'tier','total'))}${panel('CRECIMIENTO','Nuevos clientes por mes',chart(d.charts?.monthlyClients,'month','total'))}${panel('VENTAS','Ventas pagadas por mes',chart(d.charts?.monthlySales,'month','total'))}${panel('SOPORTE','Tickets por estado',chart(d.charts?.tickets,'status','total'))}</div></section>`;
    html += `<div class="dashboard-grid command-grid">${panel('CLIENTES','Nuevos registros',rows(d.recentClients,c=>feed(`${c.first_name} ${c.last_name}`,`${c.email||'Sin correo'} · ${date(c.created_at)}`,c.vip_tier),'No hay clientes recientes.'),'<button class="text-button" data-go="clients">Ver clientes ↗</button>')}${panel('ACTIVIDAD','Registro reciente',rows(d.activity,a=>feed(a.action,`${a.actor_name||'Sistema'} · ${a.resource||''} · ${date(a.created_at)}`),'No hay actividad reciente.'))}</div><div class="dashboard-grid command-grid">${panel('COMERCIAL','Ventas recientes',rows(d.recentSales,s=>feed(s.external_id,`${s.currency||'PEN'} ${Number(s.amount||0).toLocaleString('es-PE',{minimumFractionDigits:2})} · ${date(s.sold_at)}`,s.status),'No hay ventas registradas.'),'<button class="text-button" data-go="sales">Ver ventas ↗</button>')}</div>`;
  }
  $('content').innerHTML = html;
  $('content').querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
}

const configs = {
  clients: {
    endpoint: '/clients',
    title: 'Clientes',
    desc: 'Consulta, registra y actualiza la información de los clientes.',
    add: 'Nuevo cliente',
    fields: [
      ['dni', 'DNI / Documento', 'text', true],
      ['firstName', 'Nombres', 'text', true],
      ['lastName', 'Apellidos', 'text', true],
      ['email', 'Correo electrónico (usuario de acceso)', 'email', true],
      ['phone', 'Teléfono', 'text'],
      ['password', 'Contraseña inicial (mínimo 12 caracteres)', 'password', true],
      ['consentMarketing', 'Acepta comunicaciones', 'checkbox'],
    ],
    cols: [
      ['dni', 'Documento'],
      ['firstName', 'Nombres'],
      ['lastName', 'Apellidos'],
      ['email', 'Correo'],
      ['phone', 'Teléfono'],
      ['vipTier', 'Nivel VIP'],
    ],
    canAdd: ['ADMIN', 'EMPLOYEE'],
    canEdit: ['ADMIN', 'EMPLOYEE'],
    search: true,
  },
  campaigns: {
    endpoint: '/campaigns',
    title: 'Campañas',
    desc: 'Crea campañas y segmenta audiencias por nivel VIP y consentimiento.',
    add: 'Nueva campaña',
    fields: [
      ['name', 'Nombre', 'text', true],
      ['description', 'Descripción', 'textarea'],
      ['status', 'Estado', 'select', ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'FINISHED']],
      ['targetTier', 'Nivel objetivo', 'select', ['', 'SILVER', 'GOLD', 'PLATINUM']],
      ['startsAt', 'Fecha de inicio', 'date'],
      ['endsAt', 'Fecha de fin', 'date'],
      ['channel', 'Canal', 'text'],
    ],
    cols: [
      ['name', 'Campaña'],
      ['status', 'Estado'],
      ['target_tier', 'Nivel objetivo'],
      ['channel', 'Canal'],
      ['starts_at', 'Inicio'],
    ],
    canAdd: ['ADMIN', 'MARKETING'],
    canEdit: [],
  },
  benefits: {
    endpoint: '/benefits',
    title: 'Beneficios',
    desc: 'Administra beneficios, asignaciones y canjes de clientes.',
    add: 'Nuevo beneficio',
    fields: [
      ['campaignId', 'Campaña asociada', 'campaign', false],
      ['name', 'Nombre', 'text', true],
      ['description', 'Descripción', 'textarea'],
      ['code', 'Código único', 'text', true],
      ['tier', 'Nivel VIP', 'select', ['', 'SILVER', 'GOLD', 'PLATINUM']],
      ['maxRedemptions', 'Máximo de canjes', 'number'],
      ['validFrom', 'Válido desde', 'date'],
      ['validUntil', 'Válido hasta', 'date'],
    ],
    cols: [
      ['name', 'Beneficio'],
      ['code', 'Código'],
      ['tier', 'Nivel'],
      ['status', 'Estado'],
      ['redeemed_count', 'Canjes'],
    ],
    canAdd: ['ADMIN', 'MARKETING'],
    canEdit: [],
  },
  tickets: {
    endpoint: '/tickets',
    title: 'Solicitudes de atención',
    desc: 'Registra consultas y realiza seguimiento a los tickets.',
    add: 'Crear ticket',
    fields: [
      ['subject', 'Asunto', 'text', true],
      ['description', 'Descripción', 'textarea', true],
      ['category', 'Categoría', 'text'],
      ['priority', 'Prioridad', 'select', ['LOW', 'MEDIUM', 'HIGH', 'URGENT']],
      ['department', 'Departamento', 'text'],
      ['status', 'Estado', 'select', ['NEW', 'PENDING', 'IN_PROGRESS', 'WAITING_INFO', 'RESOLVED', 'CLOSED']],
    ],
    cols: [
      ['ticket_no', 'Ticket'],
      ['subject', 'Asunto'],
      ['priority', 'Prioridad'],
      ['status', 'Estado'],
      ['created_at', 'Fecha'],
    ],
    canAdd: ['ADMIN', 'MARKETING', 'EMPLOYEE', 'CLIENT'],
    canEdit: ['ADMIN', 'MARKETING', 'EMPLOYEE'],
  },
  restaurants: {
    endpoint: '/restaurants',
    title: 'Restaurantes',
    desc: 'Catálogo de establecimientos y capacidad operativa.',
    add: 'Nuevo restaurante',
    fields: [
      ['code', 'Código', 'text', true],
      ['name', 'Nombre', 'text', true],
      ['description', 'Descripción', 'textarea'],
      ['location', 'Ubicación', 'text'],
      ['capacity', 'Capacidad', 'number'],
    ],
    cols: [
      ['code', 'Código'],
      ['name', 'Nombre'],
      ['location', 'Ubicación'],
      ['capacity', 'Capacidad'],
      ['active', 'Activo'],
    ],
    canAdd: ['ADMIN', 'EMPLOYEE'],
    canEdit: [],
  },
  reservations: {
    endpoint: '/reservations',
    title: 'Reservas',
    desc: 'Gestiona reservas y evita horarios superpuestos por restaurante.',
    add: 'Nueva reserva',
    fields: [
      ['restaurantId', 'Restaurante', 'restaurant', true],
      ['guestName', 'Nombre del cliente', 'text', true],
      ['guestEmail', 'Correo', 'email'],
      ['guestPhone', 'Teléfono', 'text'],
      ['partySize', 'Número de personas', 'number', true],
      ['startsAt', 'Inicio', 'datetime-local', true],
      ['endsAt', 'Fin', 'datetime-local', true],
      ['notes', 'Notas', 'textarea'],
      ['status', 'Estado', 'select', ['PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']],
    ],
    cols: [
      ['guest_name', 'Cliente'],
      ['restaurant_name', 'Restaurante'],
      ['party_size', 'Personas'],
      ['starts_at', 'Inicio'],
      ['status', 'Estado'],
    ],
    canAdd: ['ADMIN', 'EMPLOYEE'],
    canEdit: ['ADMIN', 'EMPLOYEE'],
  },
  events: {
    endpoint: '/events',
    title: 'Eventos',
    desc: 'Publica eventos, administra aforos e inscripciones.',
    add: 'Nuevo evento',
    fields: [
      ['code', 'Código', 'text', true],
      ['name', 'Nombre', 'text', true],
      ['description', 'Descripción', 'textarea'],
      ['venue', 'Lugar', 'text'],
      ['startsAt', 'Inicio', 'datetime-local', true],
      ['endsAt', 'Fin', 'datetime-local', true],
      ['capacity', 'Aforo', 'number'],
      ['status', 'Estado', 'select', ['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED']],
    ],
    cols: [
      ['code', 'Código'],
      ['name', 'Evento'],
      ['venue', 'Lugar'],
      ['starts_at', 'Inicio'],
      ['status', 'Estado'],
    ],
    canAdd: ['ADMIN', 'MARKETING'],
    canEdit: ['ADMIN', 'MARKETING'],
  },
  users: {
    endpoint: '/users',
    title: 'Usuarios',
    desc: 'Administra accesos y perfiles del personal.',
    add: 'Nuevo usuario',
    fields: [
      ['name', 'Nombre', 'text', true],
      ['email', 'Correo', 'email', true],
      ['password', 'Contraseña', 'password', true],
      ['role', 'Rol', 'select', ['EMPLOYEE', 'MARKETING', 'ADMIN']],
    ],
    cols: [
      ['name', 'Nombre'],
      ['email', 'Correo'],
      ['role', 'Rol'],
      ['created_at', 'Creado'],
    ],
    canAdd: ['ADMIN'],
    canEdit: ['ADMIN'],
  },
  integrations: {
    endpoint: '/integrations',
    title: 'Integraciones',
    desc: 'Inventario de conexiones previstas con sistemas externos.',
    add: 'Nueva integración',
    fields: [
      ['name', 'Nombre', 'text', true],
      ['type', 'Tipo', 'text'],
      ['endpoint', 'URL / Endpoint', 'text'],
      ['enabled', 'Habilitada', 'checkbox'],
    ],
    cols: [
      ['name', 'Integración'],
      ['type', 'Tipo'],
      ['endpoint', 'Endpoint'],
      ['enabled', 'Habilitada'],
      ['last_status', 'Último estado'],
    ],
    canAdd: ['ADMIN'],
    canEdit: [],
  },
  audit: {
    endpoint: '/audit',
    title: 'Auditoría',
    desc: 'Registro de acciones realizadas en el sistema.',
    cols: [
      ['created_at', 'Fecha'],
      ['action', 'Acción'],
      ['resource', 'Recurso'],
      ['resource_id', 'ID'],
      ['outcome', 'Resultado'],
    ],
    canAdd: [],
  },
  sales: {
    endpoint: '/sales',
    title: 'Ventas registradas',
    desc: 'Ventas recibidas desde la integración POS.',
    cols: [
      ['external_id', 'ID externo'],
      ['source', 'Origen'],
      ['amount', 'Importe'],
      ['currency', 'Moneda'],
      ['status', 'Estado'],
      ['sold_at', 'Fecha'],
    ],
    canAdd: [],
  },
};

function badge(v) {
  const s = String(v ?? '—');
  const cl = ['ACTIVE', 'CONFIRMED', 'COMPLETED', 'RESOLVED', 'PAID', 'PUBLISHED', 'AVAILABLE', 'SUCCESS', 'GOLD'].includes(s)
    ? 'green'
    : ['URGENT', 'CANCELLED', 'CLOSED', 'REFUNDED', 'DENIED', 'PLATINUM'].includes(s)
      ? 'red'
      : ['PENDING', 'IN_PROGRESS', 'SCHEDULED', 'SEATED'].includes(s)
        ? 'amber'
        : 'blue';

  return `<span class="badge ${cl}">${esc(titleCase(s))}</span>`;
}

async function renderModule(key) {
  const c = configs[key];
  if (!c) throw new Error(`El módulo "${key}" no tiene configuración de interfaz. Contacta al administrador.`);
  const rows = await api(c.endpoint);
  state.cache[key] = rows;

  let actions = c.canAdd?.includes(state.user.role)
    ? `<button class="btn primary" id="add-record">＋ ${c.add}</button>`
    : '';

  if (key === 'clients' && ['ADMIN', 'MARKETING'].includes(state.user.role)) {
    actions += `
      <button class="btn secondary" id="vip-recalc">Recalcular VIP</button>
      <button class="btn secondary" id="export-csv">Exportar CSV</button>
    `;
  }

  const search = c.search
    ? '<div class="search"><input id="table-search" placeholder="Buscar por nombre, DNI o correo..."></div>'
    : '';

  $('content').innerHTML = `
    ${intro(c.title, c.desc, actions)}
    <div class="table-panel">
      <div class="table-toolbar">
        ${search}
        <span class="muted">${rows.length} registro(s)</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>${c.cols.map(x => `<th>${x[1]}</th>`).join('')}<th>Acciones</th></tr>
          </thead>
          <tbody id="table-body">${renderRows(key, rows)}</tbody>
        </table>
      </div>
    </div>
  `;

  if ($('add-record')) {
    $('add-record').onclick = () => openForm(key);
  }

  if ($('vip-recalc')) {
    $('vip-recalc').onclick = async () => {
      try {
        const preview = await api('/vip/recalculate', {
          method: 'POST',
          body: JSON.stringify({ dryRun: true }),
        });

        showInfo(
          'Vista previa de niveles VIP',
          `
            <p class="muted">Se evaluarán ${preview.evaluated} clientes según sus puntos acumulados y los umbrales configurados.</p>
            ${preview.results.map(x => `
              <div class="quick-row">
                <strong>${esc(x.clientId.slice(0, 8))} · ${esc(x.tier)}</strong>
                <span>${esc(x.score)} puntos</span>
              </div>
            `).join('')}
            <div class="modal-footer">
              <button class="btn primary" id="apply-vip">Aplicar recálculo</button>
            </div>
          `
        );

        setTimeout(() => {
          const b = document.getElementById('apply-vip');
          if (b) {
            b.onclick = async () => {
              await api('/vip/recalculate', {
                method: 'POST',
                body: JSON.stringify({}),
              });
              document.querySelector('.modal-backdrop')?.remove();
              toast('Niveles VIP actualizados');
              navigate('clients');
            };
          }
        }, 0);
      } catch (e) {
        toast(e.message);
      }
    };
  }

  if ($('export-csv')) {
    $('export-csv').onclick = async () => {
      try {
        const r = await fetch(API + '/reports/clients.csv', {
          headers: { Authorization: `Bearer ${state.token}` },
        });
        if (!r.ok) throw new Error('No se pudo exportar el reporte');
        const blob = await r.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'clientes_atlantic.csv';
        a.click();
        URL.revokeObjectURL(a.href);
      } catch (e) {
        toast(e.message);
      }
    };
  }

  if ($('table-search')) {
    $('table-search').oninput = e => {
      const q = e.target.value.toLowerCase();
      $('table-body').innerHTML = renderRows(
        key,
        rows.filter(r => JSON.stringify(r).toLowerCase().includes(q))
      );
      wireRowActions(key);
    };
  }

  wireRowActions(key);
}

function renderRows(key, rows) {
  const c = configs[key];
  if (!rows.length) {
    return `<tr><td class="empty" colspan="${c.cols.length + 1}">No hay registros para mostrar.</td></tr>`;
  }

  return rows.map(r => `
    <tr>
      ${c.cols.map(([field]) => {
        let v = r[field];
        if (['consentMarketing', 'enabled', 'active'].includes(field)) v = v ? 'Sí' : 'No';
        if (['status', 'priority', 'vipTier', 'vip_tier', 'role', 'last_status', 'outcome'].includes(field)) {
          return `<td>${badge(v)}</td>`;
        }
        if (field === 'amount' && v !== undefined) v = Number(v).toFixed(2);
        return `<td>${esc(v ?? '—')}</td>`;
      }).join('')}
      <td>
        <div class="row-actions">
          ${key === 'clients' ? `<button class="text-button" data-action="detail" data-id="${r.id}">Ficha</button>` : ''}
          ${key === 'clients' && state.user.role === 'ADMIN' ? `
            ${!r.hasAccount ? `<button class="text-button" data-action="account" data-id="${r.id}">Crear acceso</button>` : '<span class="muted">Acceso creado</span>'}
            <button class="text-button" data-action="tier" data-id="${r.id}">Nivel VIP</button>
            <button class="text-button" data-action="tier-auto" data-id="${r.id}">Automático</button>
            <button class="text-button" data-action="points" data-id="${r.id}">Puntos ±</button>
          ` : ''}
          ${key !== 'users' && c.canEdit?.includes(state.user.role)
            ? `<button class="text-button" data-action="edit" data-id="${r.id}">Editar</button>`
            : ''}
          ${['tickets', 'reservations'].includes(key) && c.canEdit?.includes(state.user.role)
            ? `<button class="text-button" data-action="status" data-id="${r.id}">Estado</button>`
            : ''}
          ${key === 'benefits' && state.user.role !== 'CLIENT' ? `
            <button class="text-button" data-action="assign" data-id="${r.id}">Asignar</button>
            <button class="text-button" data-action="redeem" data-id="${r.id}">Canjear</button>
          ` : ''}
          ${key === 'events' ? `<button class="text-button" data-action="register" data-id="${r.id}">Inscribir</button>` : ''}
          ${key === 'campaigns' ? `
            <button class="text-button" data-action="audience" data-id="${r.id}">Audiencia</button>
            <button class="text-button" data-action="assign-campaign" data-id="${r.id}">Asignar beneficios</button>
          ` : ''}
          ${key === 'integrations' ? `<button class="text-button" data-action="sync" data-id="${r.id}">Sincronizar</button>` : ''}
          ${key === 'users' && state.user.role === 'ADMIN' ? `
            <button class="text-button" data-action="edit" data-id="${r.id}">Editar</button>
            <button class="text-button" data-action="role" data-id="${r.id}">Editar rol</button>
          ` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function wireRowActions(key) {
  $('table-body').querySelectorAll('[data-action]').forEach(b => {
    b.onclick = () => rowAction(key, b.dataset.action, b.dataset.id);
  });
}

function actionForm(title, description, fields, onSave, saveLabel = 'Guardar cambios') {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';

  const fieldHtml = fields.map(([name, label, type, value, options]) => {
    const val = value ?? '';
    if (type === 'textarea') {
      return `<label class="wide">${label}<textarea name="${name}" rows="3">${esc(val)}</textarea></label>`;
    }
    if (type === 'select') {
      return `
        <label>${label}
          <select name="${name}">
            ${options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
          </select>
        </label>
      `;
    }
    const extra = type === 'password' ? 'minlength="12" maxlength="200" autocomplete="new-password"' : type === 'email' ? 'autocomplete="email"' : type === 'number' ? 'step="any"' : '';
    return `<label>${label}<input name="${name}" type="${type}" value="${type === 'password' ? '' : esc(val)}" ${extra} required></label>`;
  }).join('');

  wrap.innerHTML = `
    <form class="modal action-modal">
      <div class="modal-head">
        <div>
          <h3>${esc(title)}</h3>
          <p class="muted">${esc(description || 'Completa los datos y confirma para guardar.')}</p>
        </div>
        <button type="button" class="icon-btn" data-close aria-label="Cerrar">✕</button>
      </div>
      <div class="modal-grid">${fieldHtml}</div>
      <div class="modal-footer">
        <button type="button" class="btn secondary" data-close>Cancelar</button>
        <button class="btn primary" type="submit">${esc(saveLabel)}</button>
      </div>
    </form>
  `;

  document.body.append(wrap);
  wrap.querySelectorAll('[data-close]').forEach(b => {
    b.onclick = () => wrap.remove();
  });
  wrap.onclick = e => {
    if (e.target === wrap) wrap.remove();
  };

  wrap.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const payload = {};
    for (const [k, v] of new FormData(e.currentTarget).entries()) {
      payload[k] = v;
    }
    for (const f of fields) {
      if (f[2] === 'number') payload[f[0]] = Number(payload[f[0]]);
    }

    const submit = e.currentTarget.querySelector('[type="submit"]');
    submit.disabled = true;

    try {
      await onSave(payload);
      wrap.remove();
    } catch (err) {
      submit.disabled = false;
      toast(err.message);
    }
  };
}

async function rowAction(key, action, id) {
  const r = (state.cache[key] || []).find(x => x.id === id);

  try {
    if (action === 'detail') {
      const d = await api('/clients/' + id);
      const movements = await api(`/clients/${id}/loyalty/transactions`);
      showInfo(
        'Ficha del cliente',
        `
          <div class="quick-list">
            ${[
              ['Nombre', `${d.firstName} ${d.lastName}`],
              ['Documento', d.dni],
              ['Correo', d.email],
              ['Teléfono', d.phone],
              ['Nivel VIP', d.vipTier],
              ['Puntaje VIP', d.vipScore],
              ['Modo de nivel', d.vip_tier_override ? 'Manual' : 'Automático'],
              ['Consentimiento', d.consentMarketing ? 'Sí' : 'No'],
            ].map(x => `<div class="quick-row"><span>${x[0]}</span><strong>${esc(x[1] ?? '—')}</strong></div>`).join('')}
          </div>
          <h4>Movimientos de puntos</h4>
          ${movements.map(m => `
            <div class="quick-row">
              <span>${esc(m.description || m.source)} · ${esc(m.created_at)}</span>
              <strong>${Number(m.points) > 0 ? '+' : ''}${esc(m.points)} pts</strong>
            </div>
          `).join('') || '<p class="muted">Sin movimientos registrados.</p>'}
          <h4>Actividad reciente</h4>
          ${(d.activity || []).map(a => `<p class="muted">${esc(a.kind)} · ${esc(a.occurred_at)}</p>`).join('') || '<p class="muted">Sin actividad.</p>'}
        `
      );
      return;
    }

    if (action === 'account') {
      actionForm(
        'Crear acceso del cliente',
        `Se creará una cuenta CLIENT vinculada a ${r.firstName || ''} ${r.lastName || ''}. La contraseña no se podrá consultar después; entrégala al cliente de forma segura.`,
        [
          ['email', 'Correo para iniciar sesión', 'email', r.email || ''],
          ['password', 'Contraseña inicial (mínimo 12 caracteres)', 'password', ''],
        ],
        async p => {
          await api(`/clients/${id}/account`, { method: 'POST', body: JSON.stringify(p) });
          toast('Cuenta de acceso creada. Comparte las credenciales de forma segura.');
          navigate('clients');
        },
        'Crear cuenta'
      );
      return;
    }

    if (action === 'points') {
      actionForm(
        'Ajustar puntos VIP',
        `Cliente: ${r.firstName || ''} ${r.lastName || ''}. Usa un valor negativo para descontar puntos.`,
        [
          ['points', 'Ajuste de puntos', 'number', 100],
          ['reason', 'Motivo del ajuste', 'textarea', 'Ajuste autorizado por administración'],
        ],
        async p => {
          await api(`/clients/${id}/loyalty/points`, {
            method: 'POST',
            body: JSON.stringify(p),
          });
          toast('Puntos ajustados correctamente');
          navigate('clients');
        }
      );
      return;
    }

    if (action === 'tier-auto') {
      actionForm(
        'Reactivar nivel VIP automático',
        'El nivel volverá a calcularse a partir de los puntos y umbrales vigentes.',
        [['confirm', 'Escribe REACTIVAR para confirmar', 'text', '']],
        async p => {
          if (p.confirm.trim().toUpperCase() !== 'REACTIVAR') {
            throw new Error('Escribe REACTIVAR para confirmar');
          }
          await api(`/clients/${id}/loyalty/tier-override`, { method: 'DELETE' });
          toast('Asignación automática reactivada');
          navigate('clients');
        },
        'Reactivar automático'
      );
      return;
    }

    if (action === 'tier') {
      actionForm(
        'Asignación manual de nivel VIP',
        'Esta asignación prevalece sobre el cálculo automático hasta que lo reactives.',
        [
          ['tier', 'Nivel VIP', 'select', r.vipTier || 'SILVER', [
            { value: 'SILVER', label: 'Silver' },
            { value: 'GOLD', label: 'Gold' },
            { value: 'PLATINUM', label: 'Platinum' },
          ]],
          ['reason', 'Motivo', 'textarea', 'Atención especial'],
        ],
        async p => {
          await api(`/clients/${id}/loyalty/tier`, {
            method: 'POST',
            body: JSON.stringify(p),
          });
          toast('Nivel VIP asignado correctamente');
          navigate('clients');
        }
      );
      return;
    }

    if (action === 'edit' && ['clients', 'events', 'tickets', 'reservations'].includes(key)) {
      return openForm(key, r);
    }

    if (action === 'edit' && key === 'users') {
      actionForm(
        'Editar usuario',
        'Actualiza el nombre y el estado de acceso.',
        [
          ['name', 'Nombre', 'text', r.name],
          ['is_active', 'Estado', 'select', r.is_active ? '1' : '0', [
            { value: '1', label: 'Activo' },
            { value: '0', label: 'Inactivo' },
          ]],
        ],
        async p => {
          p.is_active = p.is_active === '1';
          await api(`/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(p),
          });
          toast('Usuario actualizado');
          navigate(key);
        }
      );
      return;
    }

    if (action === 'role' && key === 'users') {
      actionForm(
        'Editar rol de usuario',
        'El cambio de rol modifica los permisos disponibles para esta cuenta.',
        [
          ['role', 'Rol', 'select', r.role, [
            { value: 'ADMIN', label: 'Administrador' },
            { value: 'EMPLOYEE', label: 'Gerencia / Operaciones' },
            { value: 'MARKETING', label: 'Marketing' },
            { value: 'CLIENT', label: 'Cliente' },
          ]],
        ],
        async p => {
          await api(`/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(p),
          });
          toast('Rol actualizado correctamente');
          navigate(key);
        }
      );
      return;
    }

    if (action === 'status') {
      const statuses = key === 'tickets'
        ? ['NEW', 'PENDING', 'IN_PROGRESS', 'WAITING_INFO', 'RESOLVED', 'CLOSED']
        : ['PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];

      actionForm(
        key === 'tickets' ? 'Actualizar estado del ticket' : 'Actualizar estado de la reserva',
        'Selecciona el nuevo estado del registro.',
        [['status', 'Estado', 'select', r.status, statuses.map(x => ({ value: x, label: titleCase(x) }))]],
        async p => {
          if (key === 'tickets') {
            await api(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(p) });
          } else {
            await api(`/reservations/${id}/status`, { method: 'PATCH', body: JSON.stringify(p) });
          }
          toast('Estado actualizado');
          navigate(key);
        }
      );
      return;
    }

    if (action === 'assign' || action === 'redeem') {
      const clients = await api('/clients?limit=100');
      if (!Array.isArray(clients) || !clients.length) {
        toast('No hay clientes disponibles para seleccionar');
        return;
      }

      const selected = await selectClient(
        clients,
        action === 'assign' ? 'Asignar beneficio' : 'Canjear beneficio'
      );
      if (!selected) return;

      if (action === 'assign') {
        await api(`/benefits/${id}/assign`, {
          method: 'POST',
          body: JSON.stringify({ clientId: selected.id }),
        });
        toast(`Beneficio asignado a ${selected.firstName} ${selected.lastName}`);
      } else {
        await api(`/benefits/${id}/redeem`, {
          method: 'POST',
          body: JSON.stringify({ clientId: selected.id }),
        });
        toast(`Beneficio canjeado por ${selected.firstName} ${selected.lastName}`);
      }
      return;
    }

    if (action === 'register') {
      actionForm(
        'Inscribir participante',
        `Evento: ${r.name || 'Evento'}.`,
        [
          ['attendeeName', 'Nombre del asistente', 'text', state.user.name],
          ['attendeeEmail', 'Correo electrónico', 'email', state.user.email],
        ],
        async p => {
          await api(`/events/${id}/register`, {
            method: 'POST',
            body: JSON.stringify(p),
          });
          toast('Inscripción registrada correctamente');
        },
        'Confirmar inscripción'
      );
      return;
    }

    if (action === 'audience') {
      const a = await api(`/campaigns/${id}/audience`);
      showInfo(
        'Audiencia de campaña',
        `
          <p class="muted">${a.consented} cliente(s) con consentimiento de ${a.totalEligible} elegible(s).</p>
          ${(a.clients || []).map(x => `
            <div class="quick-row">
              <strong>${esc(x.firstName)} ${esc(x.lastName)}</strong>
              <span>${esc(x.email)}</span>
            </div>
          `).join('')}
        `
      );
      return;
    }

    if (action === 'assign-campaign') {
      actionForm(
        'Asignar beneficios de campaña',
        'Se asignarán los beneficios asociados a esta campaña a los clientes que tengan consentimiento de marketing.',
        [
          ['tier', 'Filtrar por nivel VIP', 'select', '', [
            { value: '', label: 'Todos los niveles' },
            { value: 'SILVER', label: 'Silver' },
            { value: 'GOLD', label: 'Gold' },
            { value: 'PLATINUM', label: 'Platinum' },
          ]],
        ],
        async p => {
          const a = await api(`/campaigns/${id}/assign-benefits`, {
            method: 'POST',
            body: JSON.stringify(p),
          });
          toast(`${a.assignmentsCreated ?? a.assigned ?? 0} asignación(es) creadas`);
          navigate(key);
        },
        'Asignar beneficios'
      );
      return;
    }

    if (action === 'sync') {
      const result = await api(`/integrations/${id}/sync`, {
        method: 'POST',
        body: '{}',
      });
      toast(result.message);
    }
  } catch (e) {
    toast(e.message);
  }
}

function selectClient(clients, title = 'Seleccionar cliente') {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop client-picker-backdrop';

    const rows = clients.map(c => ({
      ...c,
      _label: `${c.firstName || ''} ${c.lastName || ''}`.trim(),
    }));

    wrap.innerHTML = `
      <section class="modal client-picker" role="dialog" aria-modal="true" aria-labelledby="client-picker-title">
        <div class="modal-head">
          <div>
            <h3 id="client-picker-title">${esc(title)}</h3>
            <p class="muted">Busca y selecciona un cliente de la lista.</p>
          </div>
          <button class="icon-btn" type="button" data-picker-close aria-label="Cerrar">✕</button>
        </div>
        <label class="client-picker-search">
          <span>Buscar cliente</span>
          <input id="client-picker-query" type="search" autocomplete="off" placeholder="Nombre, documento o correo...">
        </label>
        <div class="client-picker-meta">
          <span id="client-picker-count"></span>
          <span>Selecciona una fila para continuar</span>
        </div>
        <div class="client-picker-list" id="client-picker-list"></div>
        <div class="modal-footer">
          <button class="btn secondary" type="button" data-picker-close>Cancelar</button>
        </div>
      </section>
    `;

    document.body.append(wrap);

    const list = wrap.querySelector('#client-picker-list');
    const query = wrap.querySelector('#client-picker-query');
    const count = wrap.querySelector('#client-picker-count');
    let settled = false;

    const finish = value => {
      if (settled) return;
      settled = true;
      wrap.remove();
      resolve(value);
    };

    const render = () => {
      const q = query.value.trim().toLocaleLowerCase();
      const filtered = rows.filter(c => [c._label, c.dni, c.email, c.phone]
        .some(v => String(v || '').toLocaleLowerCase().includes(q)));

      count.textContent = `${filtered.length} de ${rows.length} clientes`;
      list.innerHTML = filtered.length
        ? filtered.map(c => `
            <button class="client-option" type="button" data-client-index="${rows.indexOf(c)}">
              <span class="client-option-avatar">${esc((c.firstName || '?').charAt(0).toUpperCase())}</span>
              <span class="client-option-main">
                <strong>${esc(c._label || 'Cliente sin nombre')}</strong>
                <small>${esc(c.email || 'Sin correo')} · ${esc(c.dni || 'Sin documento')}</small>
              </span>
              <span class="client-option-arrow">›</span>
            </button>
          `).join('')
        : '<div class="client-picker-empty">No se encontraron clientes. Prueba con otro nombre o documento.</div>';

      list.querySelectorAll('[data-client-index]').forEach(button => {
        button.addEventListener('click', () => finish(rows[Number(button.dataset.clientIndex)]));
      });
    };

    query.addEventListener('input', render);
    wrap.querySelectorAll('[data-picker-close]').forEach(button => {
      button.addEventListener('click', () => finish(null));
    });
    wrap.addEventListener('click', event => {
      if (event.target === wrap) finish(null);
    });
    wrap.addEventListener('keydown', event => {
      if (event.key === 'Escape') finish(null);
    });

    render();
    query.focus();
  });
}

function showInfo(title, html) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal">
      <div class="modal-head">
        <h3>${title}</h3>
        <button class="icon-btn" data-close>✕</button>
      </div>
      ${html}
      <div class="modal-footer">
        <button class="btn primary" data-close>Cerrar</button>
      </div>
    </div>
  `;

  document.body.append(wrap);
  wrap.querySelectorAll('[data-close]').forEach(b => {
    b.onclick = () => wrap.remove();
  });
  wrap.onclick = e => {
    if (e.target === wrap) wrap.remove();
  };
}

const fieldAliases = {
  firstName: 'first_name',
  lastName: 'last_name',
  consentMarketing: 'consent_marketing',
  targetTier: 'target_tier',
  startsAt: 'starts_at',
  endsAt: 'ends_at',
  maxRedemptions: 'max_redemptions',
  validFrom: 'valid_from',
  validUntil: 'valid_until',
  partySize: 'party_size',
  guestName: 'guest_name',
  guestEmail: 'guest_email',
  guestPhone: 'guest_phone',
  restaurantId: 'restaurant_id',
};

async function openForm(key, record = null) {
  const c = configs[key];
  let restaurants = [];
  let campaigns = [];

  if (key === 'reservations') restaurants = await api('/restaurants');
  if (key === 'benefits') campaigns = await api('/campaigns');

  const fields = (c.fields || []).filter(([name]) => !(key === 'clients' && record && name === 'password'));
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';

  wrap.innerHTML = `
    <form class="modal" id="record-form">
      <div class="modal-head">
        <h3>${record ? 'Editar' : 'Crear'} ${c.title.toLowerCase()}</h3>
        <button type="button" class="icon-btn" data-close>✕</button>
      </div>
      <div class="modal-grid">
        ${fields.map(([name, label, type, extra]) => {
          const alias = fieldAliases[name] || name;
          const val = record ? (record[name] ?? record[alias] ?? '') : '';

          if (type === 'checkbox') {
            return `<label class="wide checkline"><input name="${name}" type="checkbox" ${val ? 'checked' : ''}> ${label}</label>`;
          }
          if (type === 'textarea') {
            return `<label class="wide">${label}<textarea name="${name}">${esc(val)}</textarea></label>`;
          }
          if (type === 'select') {
            return `
              <label>${label}
                <select name="${name}">
                  ${extra.map(v => `<option value="${v}" ${String(val) === v ? 'selected' : ''}>${v ? titleCase(v) : 'Sin especificar'}</option>`).join('')}
                </select>
              </label>
            `;
          }
          if (type === 'restaurant') {
            return `
              <label>${label}
                <select name="${name}" required>
                  <option value="">Selecciona...</option>
                  ${restaurants.map(v => `<option value="${v.id}" ${String(val) === String(v.id) ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
                </select>
              </label>
            `;
          }
          if (type === 'campaign') {
            return `
              <label>${label}
                <select name="${name}">
                  <option value="">Sin campaña asociada</option>
                  ${campaigns.map(v => `<option value="${v.id}" ${String(val) === String(v.id) ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
                </select>
              </label>
            `;
          }
          const inputValue = type === 'password' ? '' : val;
          const passwordAttrs = type === 'password' ? 'minlength="12" maxlength="200" autocomplete="new-password"' : '';
          return `<label>${label}<input name="${name}" type="${type}" value="${esc(inputValue)}" ${extra === true ? 'required' : ''} ${passwordAttrs} ${type === 'number' ? 'min="0"' : ''}></label>`;
        }).join('')}
      </div>
      <div class="modal-footer">
        <button type="button" class="btn secondary" data-close>Cancelar</button>
        <button class="btn primary" type="submit">Guardar</button>
      </div>
    </form>
  `;

  document.body.append(wrap);
  wrap.querySelectorAll('[data-close]').forEach(b => {
    b.onclick = () => wrap.remove();
  });
  wrap.onclick = e => {
    if (e.target === wrap) wrap.remove();
  };

  wrap.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {};

    for (const [k, v] of fd.entries()) {
      payload[k] = v;
    }

    fields.forEach(([k, , t]) => {
      if (t === 'checkbox') payload[k] = !!e.target.elements[k].checked;
      if (t === 'number') payload[k] = payload[k] === '' ? null : Number(payload[k]);
    });

    if (key === 'campaigns') payload.targetTier = payload.targetTier || null;
    if (key === 'events' && payload.capacity === '') payload.capacity = null;

    try {
      if (record && ['clients', 'events', 'tickets', 'reservations'].includes(key)) {
        await api(`${c.endpoint}/${record.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await api(c.endpoint, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      wrap.remove();
      toast('Información guardada correctamente');
      navigate(key);
    } catch (err) {
      toast(err.message);
    }
  };
}

$('login-btn').onclick = async () => {
  const email = $('login-email').value.trim().toLowerCase();
  const password = $('login-password').value;
  if (!email || !password) {
    $('auth-message').textContent = 'Escribe tu correo y contraseña.';
    return;
  }
  $('login-btn').disabled = true;
  $('auth-message').textContent = 'Verificando acceso…';
  try {
    let credential;
    try {
      // Primero se intenta Firebase. Así no se consume el límite de migración
      // en cada inicio de sesión de usuarios que ya están vinculados.
      credential = await firebaseAuth.signInWithEmailAndPassword(email, password);
    } catch (firebaseError) {
      // Solo una cuenta que todavía no existe en Firebase pasa por la migración.
      // Nunca se intenta migrar ante contraseña incorrecta o bloqueo de Firebase.
      if (firebaseError.code !== 'auth/user-not-found') throw firebaseError;
      await api('/auth/migrate-login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      credential = await firebaseAuth.signInWithEmailAndPassword(email, password);
    }

    state.token = await credential.user.getIdToken(true);
    sessionStorage.setItem('ac_token', state.token);
    const user = await api('/auth/me');
    state.user = user;
    sessionStorage.setItem('ac_user', JSON.stringify(user));
    if (Number(user.must_change_password) === 1) {
      pendingInitialPassword = password;
      $('login-password').value = '';
      $('first-new-password').value = '';
      $('first-confirm-password').value = '';
      showAuth('change-password');
      $('auth-message').textContent = 'Debes crear y guardar una nueva contraseña para continuar.';
      return;
    }
    enterApp();
  } catch (e) {
    if (e.status === 429 || /Error 429|Too many requests/i.test(e.message || '')) {
      $('auth-message').textContent = 'Se alcanzó el límite temporal de intentos. Espera 15 minutos antes de volver a intentarlo.';
    } else if (e.code === 'auth/too-many-requests') {
      $('auth-message').textContent = 'Firebase bloqueó temporalmente los intentos. Espera un momento y vuelve a intentarlo más tarde.';
    } else if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
      $('auth-message').textContent = 'La contraseña no coincide con la cuenta de Firebase. Usa “¿Olvidaste tu contraseña?” para restablecerla.';
    } else {
      $('auth-message').textContent = e.message || 'No se pudo iniciar sesión.';
    }
  } finally {
    $('login-btn').disabled = false;
  }
};

$('change-first-password-btn').onclick = async () => {
  const nextPassword = $('first-new-password').value;
  const confirmation = $('first-confirm-password').value;
  if (nextPassword.length < 12 || nextPassword.length > 200) {
    $('auth-message').textContent = 'La nueva contraseña debe tener entre 12 y 200 caracteres.';
    return;
  }
  if (nextPassword !== confirmation) {
    $('auth-message').textContent = 'Las contraseñas no coinciden.';
    return;
  }
  try {
    $('change-first-password-btn').disabled = true;
    $('auth-message').textContent = 'Actualizando contraseña…';
    await api('/profile/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword: pendingInitialPassword, newPassword: nextPassword }),
    });
    // El token ID actual sigue siendo válido tras el cambio de contraseña de Firebase.
    state.user = await api('/auth/me');
    sessionStorage.setItem('ac_user', JSON.stringify(state.user));
    pendingInitialPassword = '';
    $('first-new-password').value = '';
    $('first-confirm-password').value = '';
    toast('Contraseña actualizada correctamente.');
    enterApp();
  } catch (e) {
    $('auth-message').textContent = e.message || 'No se pudo actualizar la contraseña.';
  } finally {
    $('change-first-password-btn').disabled = false;
  }
};

$('change-password-logout').onclick = () => {
  pendingInitialPassword = '';
  logout();
};

$('register-btn').onclick = async () => {
  if ($('reg-password').value !== $('reg-confirm').value) {
    $('auth-message').textContent = 'Las contraseñas no coinciden';
    return;
  }

  try {
    const r = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        firstName: $('reg-first').value,
        lastName: $('reg-last').value,
        dni: $('reg-dni').value,
        email: $('reg-email').value,
        phone: $('reg-phone').value,
        password: $('reg-password').value,
        consentMarketing: $('reg-consent').checked,
      }),
    });
    const credential = await firebaseAuth.createUserWithEmailAndPassword($('reg-email').value.trim().toLowerCase(), $('reg-password').value);
    state.token = await credential.user.getIdToken(true);
    state.user = r.user;
    sessionStorage.setItem('ac_token', state.token);
    sessionStorage.setItem('ac_user', JSON.stringify(r.user));
    enterApp();
  } catch (e) {
    $('auth-message').textContent = e.message;
  }
};

$('bootstrap-btn').onclick = async () => {
  try {
    await api('/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify({
        name: $('boot-name').value,
        email: $('boot-email').value,
        password: $('boot-password').value,
      }),
    });
    bootstrapAvailable = false;
    $('show-bootstrap').classList.add('hidden');
    toast('Administrador creado. Ya puedes iniciar sesión.');
    showAuth('login');
  } catch (e) {
    $('auth-message').textContent = e.message;
    if (e.message.includes('inicialización ya fue realizada')) {
      bootstrapAvailable = false;
      $('show-bootstrap').classList.add('hidden');
      showAuth('login');
    }
  }
};

$('show-forgot').onclick = () => { $('forgot-email').value = $('login-email').value; showAuth('forgot'); };
$('forgot-back').onclick = () => showAuth('login');
$('reset-back').onclick = () => showAuth('login');
$('forgot-btn').onclick = async () => {
  try {
    const email = $('forgot-email').value.trim().toLowerCase();
    await firebaseAuth.sendPasswordResetEmail(email);
    $('auth-message').textContent = 'Si el correo está registrado, Firebase enviará un enlace para restablecer la contraseña. Revisa también spam y promociones.';
  } catch (error) {
    $('auth-message').textContent = error.code === 'auth/user-not-found'
      ? 'No encontramos una cuenta Firebase con ese correo. Si es una cuenta antigua del CRM, inicia sesión una vez con tu contraseña anterior para migrarla.'
      : (error.message || 'No se pudo enviar el correo de recuperación.');
  }
};

$('reset-btn').onclick = async () => {
  try {
    const params = new URLSearchParams(location.search);
    const code = params.get('oobCode');
    if (!code) throw new Error('El enlace de recuperación no es válido. Solicita uno nuevo.');
    await firebaseAuth.verifyPasswordResetCode(code);
    await firebaseAuth.confirmPasswordReset(code, $('reset-password').value);
    showAuth('login');
    $('auth-message').textContent = 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.';
    history.replaceState({}, '', location.pathname);
  } catch (error) { $('auth-message').textContent = error.message || 'No se pudo restablecer la contraseña.'; }
};


$('show-register').onclick = () => showAuth('register');
$('show-login').onclick = () => showAuth('login');
$('show-bootstrap').onclick = () => showAuth('bootstrap');
$('back-login').onclick = () => showAuth('login');
$('logout-btn').onclick = logout;
$('menu-toggle').onclick = () => {
    const sidebar = $('sidebar');
    const shell = $('app-shell');
    if (window.matchMedia('(max-width: 760px)').matches) {
      const isOpen = sidebar.classList.toggle('open');
      $('menu-toggle').setAttribute('aria-expanded', String(isOpen));
    } else {
      const isCollapsed = shell.classList.toggle('sidebar-collapsed');
      $('menu-toggle').setAttribute('aria-expanded', String(!isCollapsed));
    }
  };
$('top-avatar').onclick = () => navigate('profile');
$('sidebar-profile').onclick = () => navigate('profile');

checkBootstrapStatus();

const initialParams = new URLSearchParams(location.search);
const resetTokenFromUrl = initialParams.get('reset');
const firebaseReset = initialParams.get('mode') === 'resetPassword' && initialParams.has('oobCode');
if (resetTokenFromUrl || firebaseReset) { if (resetTokenFromUrl) $('reset-token').value = resetTokenFromUrl; showAuth('reset'); }

if (!resetTokenFromUrl && !firebaseReset && state.token && state.user) {
  api('/auth/me')
    .then(u => {
      state.user = { ...state.user, ...u };
      sessionStorage.setItem('ac_user', JSON.stringify(state.user));
      if (Number(state.user.must_change_password) === 1) {
        showAuth('change-password');
        $('auth-message').textContent = 'Debes guardar una nueva contraseña para continuar.';
      } else {
        enterApp();
      }
    })
    .catch(logout);
} else {
  showAuth('login');
}