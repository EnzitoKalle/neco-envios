/* NECO ENVÍOS - Parte 2C: panel de administrador. Se carga desde index.html.
   La seguridad real está en la base de datos (tabla ne_admins + RLS): este archivo solo muestra el panel. */
(function () {
  const A = { tab: 'rep', reps: [], ajustes: null };
  const th = 'text-left text-[10px] font-extrabold text-slate-400 uppercase px-2 py-1.5';
  const td = 'px-2 py-2 text-xs border-t border-slate-100';
  const inp = 'clean-input rounded-xl px-3 py-2 text-sm';
  const bt = (t, c, a) => `<button type="button" ${a || ''} class="text-xs font-black rounded-xl px-3 py-2 active:scale-95 ${c}">${t}</button>`;

  /* ---- armar botón en el header + modal ---- */
  const b = document.createElement('button');
  b.id = 'btn-admin'; b.type = 'button'; b.className = 'hidden bg-slate-800 text-white p-2 rounded-xl active:scale-95 shadow-sm'; b.title = 'Panel admin';
  b.innerHTML = '<i data-lucide="shield-check" class="w-4 h-4 text-brand-300"></i>';
  const g = $('btn-google'); g.parentNode.insertBefore(b, g);
  const m = document.createElement('div');
  m.id = 'modal-admin'; m.className = 'modal-bottom-sheet fixed inset-0 bg-slate-900/40 backdrop-blur-sm hidden flex items-center justify-center p-4 z-50';
  m.innerHTML = `<div class="clean-modal rounded-3xl p-5 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
    <div class="flex justify-between items-center mb-3"><h3 class="text-base font-black text-slate-900">Panel de administrador</h3>
    <button onclick="cerrarModal('modal-admin')" type="button" class="p-1 text-slate-400"><i data-lucide="x" class="w-5 h-5"></i></button></div>
    <div id="ad-tabs" class="flex gap-1.5 mb-3 overflow-x-auto custom-scrollbar"></div><div id="ad-cont"></div></div>`;
  document.body.appendChild(m);
  b.onclick = () => { abrirModal('modal-admin'); pintar(); };

  _sb.auth.onAuthStateChange((_e, s) => {
    setTimeout(async () => {
      b.classList.add('hidden');
      if (!s || s.user.is_anonymous) return;
      const { data } = await _sb.from('ne_admins').select('user_id').eq('user_id', s.user.id).maybeSingle();
      if (data) { b.classList.remove('hidden'); b.classList.add('flex'); ico(); }
    }, 0);
  });

  function pintar() {
    const T = [['rep', 'Repartidores'], ['rep2', 'Reporte semanal'], ['zon', 'Zonas y precios'], ['aj', 'Ajustes'], ['ped', 'Pedidos']];
    $('ad-tabs').innerHTML = T.map(([k, l]) => `<button data-t="${k}" type="button" class="flex-shrink-0 text-xs font-black rounded-xl px-3 py-2 ${A.tab === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}">${l}</button>`).join('');
    $('ad-tabs').querySelectorAll('[data-t]').forEach(x => x.onclick = () => { A.tab = x.dataset.t; pintar(); });
    ({ rep: tRep, rep2: tReporte, zon: tZonas, aj: tAjustes, ped: tPedidos })[A.tab]();
  }
  async function cargarReps() { const { data, error } = await _sb.from('ne_repartidores').select('*').order('creado', { ascending: false }); if (error) mostrarToast(error.message); A.reps = data || []; }
  async function cargarAjustes() { const { data } = await _sb.from('ne_settings').select('*').eq('id', 1).single(); A.ajustes = data; }

  const fhA = t => t ? new Date(t).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

  /* ---- Repartidores ---- */
  async function tRep() {
    $('ad-cont').innerHTML = '<p class="text-xs text-slate-400">Cargando...</p>'; await cargarReps();
    const box = $('ad-cont'); box.innerHTML = '';
    const visibles = A.reps.filter(r => r.estado !== 'eliminado');
    const ac = await _sb.from('ne_aceptaciones').select('user_id,version,aceptado_en').eq('tipo', 'repartidor').order('aceptado_en'); const acep = {}; (ac.data || []).forEach(x => acep[x.user_id] = x);
    if (!visibles.length) { box.innerHTML = '<p class="text-xs text-slate-400">Todavía no hay repartidores registrados.</p>'; return; }
    visibles.forEach(r => {
      const d = document.createElement('div'); d.className = 'clean-card rounded-2xl p-3 mb-2 space-y-2';
      const col = { pendiente: 'bg-amber-100 text-amber-700', aprobado: 'bg-brand-100 text-brand-700', pausado: 'bg-slate-200 text-slate-600' }[r.estado];
      d.innerHTML = `<div class="flex items-center gap-3"><img src="${esc(SUPABASE_URL)}/storage/v1/object/public/ne-rostros/${encodeURI(r.rostro_path || '')}" class="w-12 h-12 rounded-xl object-cover bg-slate-100" alt="">
        <div class="flex-1 min-w-0"><p class="font-black text-sm truncate">${esc(r.nombre)}</p><p class="text-[11px] text-slate-500">DNI ${esc(r.documento)} · ${esc(r.vehiculo)} · ${r.en_linea ? '🟢 en línea' : '⚪ desconectado'}</p>
        <p class="text-[11px] ${acep[r.user_id] ? 'text-slate-400' : 'text-amber-600 font-bold'}">${acep[r.user_id] ? '✓ Aceptó los términos el ' + esc(new Date(acep[r.user_id].aceptado_en).toLocaleString('es-AR')) + ' (versión ' + esc(acep[r.user_id].version) + ')' : '⚠ Todavía no aceptó los términos'}</p></div>
        <span class="text-[10px] font-black px-2 py-1 rounded-full ${col}">${esc(r.estado)}</span></div>
        <p class="text-[11px] text-slate-500">${r.en_linea ? '🟢 En línea desde ' + esc(fhA(r.conectado_desde)) : '⚪ Desconectado'} · visto ${esc(fhA(r.last_seen))} · solicitudes sin responder seguidas: ${r.vencidas_seguidas || 0}/3</p>
        <div class="flex flex-wrap gap-2" data-b></div><div data-fotos class="hidden"></div>`;
      const bx = d.querySelector('[data-b]');
      const add = (t, c, fn) => { bx.insertAdjacentHTML('beforeend', bt(t, c)); bx.lastChild.onclick = fn; };
      add('Ver DNI y rostro', 'bg-slate-100 text-slate-700', async () => {
        const f = d.querySelector('[data-fotos]'); f.classList.remove('hidden');
        const s = await _sb.storage.from('ne-dni').createSignedUrl(r.dni_path, 300);
        if (s.error) { f.textContent = 'No se pudo abrir el DNI: ' + s.error.message; return; }
        f.innerHTML = `<p class="text-[10px] text-slate-400 mb-1">Enlaces temporales (5 min)</p><div class="flex gap-2"><a href="${esc(s.data.signedUrl)}" target="_blank" rel="noopener"><img src="${esc(s.data.signedUrl)}" class="h-40 rounded-xl border" alt="DNI"></a>
          <a href="${esc(SUPABASE_URL)}/storage/v1/object/public/ne-rostros/${encodeURI(r.rostro_path)}" target="_blank" rel="noopener"><img src="${esc(SUPABASE_URL)}/storage/v1/object/public/ne-rostros/${encodeURI(r.rostro_path)}" class="h-40 rounded-xl border" alt="Rostro"></a></div>`;
      });
      add('Ver sus pedidos', 'bg-brand-50 text-brand-700 border border-brand-200', () => { A.f = { rep: r.user_id, estado: '', desde: '', hasta: '', q: '' }; A.tab = 'ped'; pintar(); });
      const cambiar = async nuevo => { const { error } = await _sb.from('ne_repartidores').update({ estado: nuevo }).eq('user_id', r.user_id); if (error) mostrarToast(error.message); else { mostrarToast('Listo'); tRep(); } };
      if (r.estado === 'pendiente') add('Aprobar', 'bg-brand-600 text-white', () => cambiar('aprobado'));
      if (r.estado === 'aprobado') add('Pausar', 'bg-amber-100 text-amber-700', () => cambiar('pausado'));
      if (r.estado === 'pausado') add('Reactivar', 'bg-brand-600 text-white', () => cambiar('aprobado'));
      add('Eliminar', 'bg-rose-50 text-rose-600 border border-rose-200', async () => {
        if (!confirm('¿Eliminar a ' + r.nombre + '? Se borran su DNI, su foto, sus zonas y sus precios. Los pedidos y comisiones pasadas quedan registrados sin sus datos personales. Esto no se puede deshacer.')) return;
        const { error } = await _sb.rpc('ne_eliminar_repartidor', { p_user: r.user_id });
        if (error) return mostrarToast('No se pudo eliminar: ' + error.message);
        const fallos = await borrarArchivosRep(r.user_id);
        mostrarToast(fallos ? 'Eliminado, pero quedaron archivos sin borrar: revisá Storage' : 'Repartidor eliminado'); tRep();
      });
      box.appendChild(d);
    });
  }

  /* ---- Reporte semanal ---- */
  function lunesISO() { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }
  async function tReporte() {
    await cargarAjustes();
    $('ad-cont').innerHTML = `<div class="flex flex-wrap items-end gap-2 mb-3"><div><label class="text-[11px] font-extrabold text-slate-500 uppercase">Semana desde (lunes)</label><input id="ar-d" type="date" value="${A.desde || lunesISO()}" class="${inp} block mt-1"></div>
      ${bt('Ver', 'bg-brand-600 text-white', 'id="ar-ver"')}${bt('Descargar CSV', 'bg-slate-900 text-white', 'id="ar-csv"')}
      <span class="text-[11px] text-slate-500">Comisión actual: <b>${A.ajustes ? Number(A.ajustes.comision_pct) : '?'}%</b> (cada pedido guarda la que regía al solicitar)</span></div><div id="ar-t" class="overflow-x-auto"></div>`;
    $('ar-ver').onclick = verReporte; $('ar-csv').onclick = csv; verReporte();
  }
  async function verReporte() {
    A.desde = $('ar-d').value; if (!A.desde) return mostrarToast('Elegí una fecha');
    const { data, error } = await _sb.rpc('ne_reporte_semanal', { p_desde: A.desde });
    if (error) return mostrarToast(error.message);
    A.rep2 = data || [];
    let h = `<table class="w-full"><thead><tr><th class="${th}">Repartidor</th><th class="${th}">Acept.</th><th class="${th}">Entreg.</th><th class="${th}">Cancel.</th><th class="${th}">Cobrado</th><th class="${th}">Te debe</th><th class="${th}"></th></tr></thead><tbody>`;
    A.rep2.forEach((r, i) => h += `<tr><td class="${td} font-bold">${esc(r.nombre)}</td><td class="${td}">${r.aceptados}</td><td class="${td}">${r.entregados}</td><td class="${td}">${r.cancelados}</td><td class="${td}">${money(Math.round(r.total_cobrado))}</td><td class="${td} font-black text-brand-700">${money(Math.round(r.comision_monto))}</td>
      <td class="${td}">${r.pagado ? '<span class="text-brand-600 font-black">✓ Pagado</span>' : (Number(r.comision_monto) > 0 ? bt('Marcar pagado', 'bg-brand-600 text-white', `data-pg="${i}"`) : '')}</td></tr>`);
    $('ar-t').innerHTML = h + '</tbody></table>';
    $('ar-t').querySelectorAll('[data-pg]').forEach(x => x.onclick = async () => {
      const r = A.rep2[+x.dataset.pg]; if (!confirm(`¿Marcar como pagado ${money(Math.round(r.comision_monto))} de ${r.nombre}?`)) return;
      const { error } = await _sb.rpc('ne_marcar_pagado', { p_rep: r.repartidor_id, p_desde: A.desde, p_monto: Math.round(r.comision_monto) });
      if (error) mostrarToast(error.message); else verReporte();
    });
  }
  function csv() {
    if (!A.rep2 || !A.rep2.length) return mostrarToast('Primero tocá "Ver"');
    const q = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['Repartidor', 'Semana desde', 'Aceptados', 'Entregados', 'Cancelados', 'Total cobrado', 'Comision a pagar', 'Pagado']];
    A.rep2.forEach(r => rows.push([r.nombre, A.desde, r.aceptados, r.entregados, r.cancelados, Math.round(r.total_cobrado), Math.round(r.comision_monto), r.pagado ? 'SI' : 'NO']));
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `neco-envios-semana-${A.desde}.csv`; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---- Zonas y precios sugeridos ---- */
  async function tZonas() {
    if (!zonas.length) await cargarZonas();
    const { data } = await _sb.from('ne_precios_sugeridos').select('*'); A.sug = {}; (data || []).forEach(x => A.sug[x.zona_retiro + '-' + x.zona_entrega] = x.precio);
    let h = `<p class="text-xs text-slate-500 mb-2">Precio sugerido por recorrido (los repartidores lo ven como referencia). Dejá vacío para no sugerir.</p><div class="space-y-3">`;
    zonas.forEach(a => {
      h += `<div class="clean-card rounded-2xl p-3"><p class="text-xs font-black text-brand-700 mb-2">Retiro en ${esc(a.nombre)}</p>`;
      zonas.forEach(z => h += `<div class="flex items-center gap-2 mb-1.5"><span class="flex-1 text-[11px] text-slate-600">→ ${esc(z.nombre)}</span><input data-s="${a.id}-${z.id}" type="number" min="1" value="${A.sug[a.id + '-' + z.id] || ''}" class="${inp} w-24 text-right"></div>`);
      h += '</div>';
    });
    $('ad-cont').innerHTML = h + `</div><div class="mt-3">${bt('Guardar precios sugeridos', 'bg-brand-600 text-white w-full py-3', 'id="az-g"')}</div>`;
    $('az-g').onclick = async () => {
      const filas = []; document.querySelectorAll('[data-s]').forEach(i => { const v = parseFloat(i.value); if (v > 0) { const [a, z] = i.dataset.s.split('-'); filas.push({ zona_retiro: +a, zona_entrega: +z, precio: v }); } });
      let r = await _sb.from('ne_precios_sugeridos').delete().gt('zona_retiro', 0); if (r.error) return mostrarToast(r.error.message);
      if (filas.length) { r = await _sb.from('ne_precios_sugeridos').insert(filas); if (r.error) return mostrarToast(r.error.message); }
      mostrarToast('Precios sugeridos guardados');
    };
  }

  /* ---- Ajustes ---- */
  async function tAjustes() {
    await cargarAjustes(); const s = A.ajustes || {};
    const f = (id, l, v, min, max) => `<div><label class="text-[11px] font-extrabold text-slate-500 uppercase">${l}</label><input id="${id}" type="number" min="${min}" max="${max}" value="${Number(v)}" class="${inp} w-full mt-1"></div>`;
    $('ad-cont').innerHTML = `<div class="grid sm:grid-cols-2 gap-3">${f('aj-c', 'Comisión (%)', s.comision_pct, 0, 100)}${f('aj-t', 'Tope de pedidos simultáneos', s.tope_simultaneos, 1, 10)}
      ${f('aj-v', 'Minutos para responder una solicitud', s.timeout_solicitud_min, 1, 60)}${f('aj-h', 'Horas máximas seguidas conectado (se desconecta solo)', s.max_conectado_horas, 1, 24)}</div>
      <p class="text-[11px] text-slate-400 mt-2">Cada repartidor elige 1 o 2 pedidos simultáneos como máximo en su panel, sin pasar el tope.</p>
      <div class="mt-3">${bt('Guardar ajustes', 'bg-brand-600 text-white w-full py-3', 'id="aj-g"')}</div>`;
    $('aj-g').onclick = async () => {
      const { error } = await _sb.from('ne_settings').update({ comision_pct: +$('aj-c').value, tope_simultaneos: +$('aj-t').value, timeout_solicitud_min: +$('aj-v').value, max_conectado_horas: +$('aj-h').value }).eq('id', 1);
      if (error) mostrarToast(error.message); else mostrarToast('Ajustes guardados');
    };
  }

  /* ---- Todos los pedidos: filtros, detalle completo, chat y CSV ---- */
  const ACTIVOS = ['solicitado', 'aceptado', 'en_camino_retiro', 'retirado'];
  const MOM = { retiro: 'al retirar', entrega: 'al entregar' };
  const ZN = id => { const z = zonas.find(x => String(x.id) === String(id)); return z ? String(z.nombre).replace(/\.\s*$/, '') : ''; };
  const entreA = dir => { try { const r = window.ZonasCalle && window.ZonasCalle.calcular(String(dir || '').replace(SUF_APROX, '')); return r && r.ent ? r.ent.replace(/^entre (\S+) y (\S+)$/, 'entre la $1 y la $2') : ''; } catch (e) { return ''; } };
  const comiA = p => p.comision_condonada ? 0 : Math.round(Number(p.precio) * Number(p.comision_pct) / 100);
  const isoDias = n => { const d = new Date(); d.setDate(d.getDate() - n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const lbl = 'text-[10px] font-extrabold text-slate-400 uppercase';

  async function tPedidos() {
    const f = A.f = A.f || { rep: '', estado: '', desde: isoDias(7), hasta: '', q: '' };
    $('ad-cont').innerHTML = '<p class="text-xs text-slate-400">Cargando...</p>';
    await cargarReps(); if (!zonas.length) await cargarZonas();
    A.nom = {}; A.reps.forEach(r => A.nom[r.user_id] = r.nombre);
    const opRep = '<option value="">Todos los repartidores</option>' + A.reps.filter(r => r.estado !== 'eliminado').map(r => `<option value="${esc(r.user_id)}" ${f.rep === r.user_id ? 'selected' : ''}>${esc(r.nombre)}</option>`).join('');
    const opEst = '<option value="">Todos los estados</option>' + Object.keys(ESTADOS).map(k => `<option value="${k}" ${f.estado === k ? 'selected' : ''}>${esc(ESTADOS[k])}</option>`).join('');
    $('ad-cont').innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
      <select id="ap-rep" class="${inp}">${opRep}</select><select id="ap-est" class="${inp}">${opEst}</select>
      <input id="ap-q" placeholder="Buscar: código, cliente, dirección…" value="${esc(f.q)}" class="${inp}">
      <div><label class="${lbl}">Desde</label><input id="ap-d" type="date" value="${esc(f.desde)}" class="${inp} w-full"></div>
      <div><label class="${lbl}">Hasta</label><input id="ap-h" type="date" value="${esc(f.hasta)}" class="${inp} w-full"></div>
      <div class="flex items-end gap-2">${bt('Ver', 'bg-brand-600 text-white flex-1 py-2.5', 'id="ap-ver"')}${bt('CSV', 'bg-slate-900 text-white py-2.5', 'id="ap-csv"')}</div></div>
      <div id="ap-res" class="mb-3"></div><div id="ap-lista" class="space-y-2"></div>`;
    $('ap-ver').onclick = verPedidos; $('ap-csv').onclick = csvPedidos; verPedidos();
  }
  async function verPedidos() {
    const f = A.f = { rep: $('ap-rep').value, estado: $('ap-est').value, desde: $('ap-d').value, hasta: $('ap-h').value, q: $('ap-q').value.trim() };
    $('ap-lista').innerHTML = '<p class="text-xs text-slate-400">Cargando...</p>';
    let q = _sb.from('ne_pedidos').select('*').order('creado', { ascending: false }).limit(500);
    if (f.rep) q = q.eq('repartidor_id', f.rep);
    if (f.estado) q = q.eq('estado', f.estado);
    if (f.desde) q = q.gte('creado', f.desde + 'T00:00:00-03:00');
    if (f.hasta) q = q.lte('creado', f.hasta + 'T23:59:59-03:00');
    const { data, error } = await q;
    if (error) { $('ap-lista').textContent = error.message; return; }
    let L = data || [];
    const ids = [...new Set(L.map(p => p.cliente_id).filter(Boolean))];
    A.cli = {};
    if (ids.length) { const c = await _sb.from('ne_clientes').select('user_id,nombre,whatsapp').in('user_id', ids); (c.data || []).forEach(x => A.cli[x.user_id] = x); }
    if (f.q) { const t = f.q.toLowerCase(); L = L.filter(p => [p.id, p.cliente_nombre, (A.cli[p.cliente_id] || {}).whatsapp, p.retiro_dir, p.entrega_dir, p.retiro_detalle, p.entrega_detalle, p.comercio].some(v => String(v || '').toLowerCase().includes(t))); }
    A.peds = L;
    const ent = L.filter(p => p.estado === 'entregado'), tot = ent.reduce((a, p) => a + Number(p.precio || 0), 0), com = ent.reduce((a, p) => a + comiA(p), 0);
    const caj = (n, v, c) => `<div class="bg-slate-50 rounded-xl p-2 text-center"><p class="text-[10px] font-extrabold text-slate-400 uppercase">${n}</p><p class="text-base font-black ${c || 'text-slate-800'}">${v}</p></div>`;
    $('ap-res').innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-5 gap-2">${caj('Pedidos', L.length)}${caj('Entregados', ent.length, 'text-brand-700')}${caj('Cancelados / sin respuesta', L.filter(p => ['cancelado', 'rechazado', 'vencido'].includes(p.estado)).length)}${caj('Envíos cobrados', money(Math.round(tot)))}${caj('Comisión', money(com), 'text-brand-700')}</div>
      ${L.length >= 500 ? '<p class="text-[11px] text-amber-600 mt-1">Hay más de 500: se muestran los últimos 500. Acotá las fechas.</p>' : ''}`;
    const box = $('ap-lista'); box.innerHTML = '';
    if (!L.length) { box.innerHTML = '<p class="text-xs text-slate-400">No hay pedidos con esos filtros.</p>'; return; }
    L.forEach(p => {
      const col = { entregado: 'bg-brand-100 text-brand-700', cancelado: 'bg-rose-100 text-rose-700', rechazado: 'bg-slate-200 text-slate-600', vencido: 'bg-slate-200 text-slate-600' }[p.estado] || 'bg-amber-100 text-amber-700';
      const d = document.createElement('div'); d.className = 'clean-card rounded-2xl p-3 space-y-1.5';
      d.innerHTML = `<div class="flex items-start justify-between gap-2"><div class="min-w-0"><p class="text-[11px] text-slate-400">${esc(fhA(p.creado))} · #${esc(String(p.id).slice(0, 8))}</p><p class="text-sm font-black truncate">${esc(A.nom[p.repartidor_id] || 'Sin repartidor')}</p></div>
        <div class="text-right flex-shrink-0"><span class="text-[10px] font-black px-2 py-1 rounded-full ${col}">${esc(ESTADOS[p.estado] || p.estado)}</span><p class="text-sm font-black text-brand-700 mt-1">${money(p.precio)}</p></div></div>
        <p class="text-[11px] text-slate-600">📍 ${esc(fixDir(p.retiro_dir))} → 🏁 ${esc(fixDir(p.entrega_dir))}</p>
        <div class="flex flex-wrap gap-2" data-b></div><div data-det class="hidden"></div>`;
      const bx = d.querySelector('[data-b]'), det = d.querySelector('[data-det]');
      const add = (t, c, fn) => { bx.insertAdjacentHTML('beforeend', bt(t, c)); bx.lastChild.onclick = fn; };
      add('Ver detalle', 'bg-slate-100 text-slate-700', () => { det.innerHTML = detallePedido(p); det.classList.toggle('hidden'); });
      add('Ver chat', 'bg-slate-100 text-slate-700', async () => {
        det.classList.remove('hidden'); det.innerHTML = detallePedido(p) + '<p class="text-[11px] text-slate-400 mt-2">Cargando chat…</p>';
        const m = await _sb.from('ne_mensajes').select('autor_id,tipo,texto,creado').eq('pedido_id', p.id).order('creado');
        const quien = x => x.tipo !== 'texto' ? 'Sistema' : (x.autor_id === p.cliente_id ? 'Cliente' : 'Repartidor');
        det.innerHTML = detallePedido(p) + '<div class="mt-2 border-t border-slate-100 pt-2 space-y-1"><p class="' + lbl + '">Chat del pedido</p>' + ((m.data || []).map(x => `<p class="text-[11px]"><span class="text-slate-400">${esc(fhA(x.creado))}</span> <b>${quien(x)}:</b> ${esc(x.texto)}</p>`).join('') || '<p class="text-[11px] text-slate-400">Sin mensajes.</p>') + '</div>';
      });
      if (ACTIVOS.includes(p.estado)) add('Cancelar', 'bg-rose-50 text-rose-600 border border-rose-200', async () => {
        if (!confirm('Cancelar este envío? Se le avisa al cliente y al repartidor.')) return;
        const { error } = await _sb.rpc('ne_admin_cancelar', { p_pedido: p.id });
        if (error) return mostrarToast('No se pudo cancelar: ' + error.message);
        mostrarToast('Envío cancelado'); verPedidos();
      });
      box.appendChild(d);
    });
  }
  function detallePedido(p) {
    const c = A.cli[p.cliente_id] || {}, fila = (k, v) => v ? `<div class="flex gap-2 text-[11px]"><span class="w-28 flex-shrink-0 text-slate-400">${k}</span><span class="flex-1 font-bold text-slate-700 break-words">${v}</span></div>` : '';
    const lugar = (dir, det, zid) => esc(fixDir(dir)) + (entreA(dir) ? ' <span class="text-brand-700">(' + esc(entreA(dir)) + ')</span>' : '') + (ZN(zid) ? '<br><span class="text-slate-500 font-normal">Zona: ' + esc(ZN(zid)) + '</span>' : '') + (det ? '<br><span class="text-amber-700">📝 ' + esc(det) + '</span>' : '');
    const dur = p.entregado_en && p.aceptado_en ? Math.round((new Date(p.entregado_en) - new Date(p.aceptado_en)) / 60000) + ' min (desde que aceptó)' : '';
    const wsp = c.whatsapp ? esc(c.whatsapp) + ' <a class="underline text-brand-700" href="https://wa.me/' + encodeURIComponent(String(c.whatsapp).replace(/\D/g, '')) + '" target="_blank" rel="noopener">WhatsApp</a>' : '';
    return `<div class="bg-slate-50 rounded-xl p-2.5 space-y-1 mt-1">
      ${fila('Código', esc(p.id))}${fila('Cliente', esc(p.cliente_nombre || c.nombre || ''))}${fila('WhatsApp cliente', wsp)}${fila('Repartidor', esc(A.nom[p.repartidor_id] || ''))}${fila('Comercio', esc(p.comercio || ''))}
      ${fila('Retiro', lugar(p.retiro_dir, p.retiro_detalle, p.retiro_zona))}${fila('Entrega', lugar(p.entrega_dir, p.entrega_detalle, p.entrega_zona))}
      ${fila('Precio del envío', money(p.precio))}${fila('Comisión', p.comision_condonada ? 'Condonada' + (p.condonada_motivo ? ' (' + esc(p.condonada_motivo) + ')' : '') : money(comiA(p)) + ' (' + Number(p.comision_pct) + '%)')}
      ${fila('Cobro del envío', p.pago_envio_metodo ? esc(p.pago_envio_metodo) + (MOM[p.pago_envio_momento] ? ', ' + MOM[p.pago_envio_momento] : '') : '')}${fila('Compra adelantada', Number(p.adelanto_monto) > 0 ? money(p.adelanto_monto) + ' (el repartidor pagó en el comercio)' : '')}
      ${fila('Calificación', p.calificacion ? '⭐'.repeat(Math.round(p.calificacion)) + ' (' + p.calificacion + ')' : '')}${fila('Pago (otro)', p.metodo_pago || p.pago_estado ? esc([p.metodo_pago, p.pago_estado].filter(Boolean).join(' / ')) : '')}
      ${fila('Creado', esc(fhA(p.creado)))}${fila('Aceptado', p.aceptado_en ? esc(fhA(p.aceptado_en)) : '')}${fila('Retirado', p.retirado_en ? esc(fhA(p.retirado_en)) : '')}${fila('Entregado', p.entregado_en ? esc(fhA(p.entregado_en)) : '')}${fila('Cancelado', p.cancelado_en ? esc(fhA(p.cancelado_en)) : '')}${fila('Duración', esc(dur))}</div>`;
  }
  function csvPedidos() {
    const L = A.peds || []; if (!L.length) return mostrarToast('No hay pedidos para descargar');
    const q = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const fx = t => t ? new Date(t).toLocaleString('es-AR') : '';
    const rows = [['Código', 'Creado', 'Estado', 'Repartidor', 'Cliente', 'WhatsApp', 'Comercio', 'Retiro', 'Retiro detalle', 'Retiro zona', 'Entrega', 'Entrega detalle', 'Entrega zona', 'Precio', 'Comisión %', 'Comisión $', 'Cobro envío', 'Cuándo cobra', 'Compra adelantada', 'Calificación', 'Aceptado', 'Retirado', 'Entregado', 'Cancelado']];
    L.forEach(p => rows.push([p.id, fx(p.creado), ESTADOS[p.estado] || p.estado, A.nom[p.repartidor_id] || '', p.cliente_nombre || '', (A.cli[p.cliente_id] || {}).whatsapp || '', p.comercio || '', fixDir(p.retiro_dir), p.retiro_detalle || '', ZN(p.retiro_zona), fixDir(p.entrega_dir), p.entrega_detalle || '', ZN(p.entrega_zona), p.precio, p.comision_pct, comiA(p), p.pago_envio_metodo || '', MOM[p.pago_envio_momento] || '', p.adelanto_monto || 0, p.calificacion || '', fx(p.aceptado_en), fx(p.retirado_en), fx(p.entregado_en), fx(p.cancelado_en)]));
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'neco-envios-pedidos.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
})();
