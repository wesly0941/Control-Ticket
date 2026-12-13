// Nómina inicial precargada (702 registros oficiales)
    // INITIAL_ROSTER se carga desde js/roster.js

    // ==================== CONSTANTES Y ESTADO GLOBAL ====================
    // OFFICIAL_IPOSTEL_LOGO se carga desde js/assets.js
    const SECURITY_KEY_HASH = 'd876b0d9924cfc85';
    const STORAGE_KEY = 'ipostel_navidad_2026_pro_v1';
    const LEGACY_STORAGE_KEY = 'ipostel_navidad_2026_roster_v5';
    const CONFIG_STORAGE_KEY = 'ipostel_navidad_2026_pro_config';
    const AUDIT_STORAGE_KEY = 'ipostel_navidad_2026_pro_audit';
    let pendingSecurityAction = null;
    let importAuthorized = false;
    let importReplaceAll = true;
    let importPreserveDeliveries = true;

    const SHIFT_SCHEDULE = [
      { turno: 'Turno 1',  horario: '11:00 a.m. – 11:20 a.m.', startMin: 11 * 60,      endMin: 11 * 60 + 20 },
      { turno: 'Turno 2',  horario: '11:20 a.m. – 11:40 a.m.', startMin: 11 * 60 + 20, endMin: 11 * 60 + 40 },
      { turno: 'Turno 3',  horario: '11:40 a.m. – 12:00 p.m.', startMin: 11 * 60 + 40, endMin: 12 * 60 },
      { turno: 'Turno 4',  horario: '12:00 p.m. – 12:20 p.m.', startMin: 12 * 60,      endMin: 12 * 60 + 20 },
      { turno: 'Turno 5',  horario: '12:20 p.m. – 12:40 p.m.', startMin: 12 * 60 + 20, endMin: 12 * 60 + 40 },
      { turno: 'Turno 6',  horario: '12:40 p.m. – 01:00 p.m.', startMin: 12 * 60 + 40, endMin: 13 * 60 },
      { turno: 'Turno 7',  horario: '01:00 p.m. – 01:20 p.m.', startMin: 13 * 60,      endMin: 13 * 60 + 20 },
      { turno: 'Turno 8',  horario: '01:20 p.m. – 01:40 p.m.', startMin: 13 * 60 + 20, endMin: 13 * 60 + 40 },
      { turno: 'Turno 9',  horario: '01:40 p.m. – 02:00 p.m.', startMin: 13 * 60 + 40, endMin: 14 * 60 },
      { turno: 'Turno 10', horario: '02:00 p.m. – 02:20 p.m.', startMin: 14 * 60,      endMin: 14 * 60 + 20 },
      { turno: 'Turno 11', horario: '02:20 p.m. – 02:40 p.m.', startMin: 14 * 60 + 20, endMin: 14 * 60 + 40 }
    ];

    const DEFAULT_CONFIG = {
      eventTitle: 'Control de Tickets y Comedor • IPOSTEL',
      eyebrow: 'Celebración Navideña Venezolana 2026',
      dateText: 'Martes, 15 de Diciembre 2026',
      dishText: 'Plato Navideño Institucional',
      operator: 'Taquilla Principal',
      soundEnabled: true,
      snowEnabled: true,
      theme: 'light',
      rapidMode: false,
      ticketCounter: 1
    };

    let appConfig = { ...DEFAULT_CONFIG };
    let workersMap = new Map();
    let auditLog = [];
    let filteredWorkers = [];
    let selectedCedulas = new Set();
    let currentPage = 1;
    let pageSize = 50;
    let activeLookupCedula = null;
    let sortState = { key: null, dir: 1 };
    let acMatches = [];
    let acIndex = -1;
    let activeTab = 'despacho';

    let chartDirInstance = null;
    let chartEstInstance = null;
    let chartNomInstance = null;
    let chartTurInstance = null;
    let chartFluInstance = null;
    let audioCtx = null;

    // ==================== INICIALIZACIÓN ====================
    document.addEventListener('DOMContentLoaded', () => {
      loadConfig();
      applyConfigToUI();
      loadLogo();
      loadWorkers();
      loadAuditLog();

      populateFilters();
      populateTurnoSelectModal();
      bindEvents();
      initSnowCanvas();
      startLiveClock();
      refreshAllViews();
    });

    function loadConfig() {
      try {
        const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
        if (raw) appConfig = { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
      } catch (e) {}
    }
    function saveConfig() {
      try { localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(appConfig)); } catch (e) {}
    }

    function applyConfigToUI() {
      document.documentElement.setAttribute('data-theme', appConfig.theme || 'light');
      document.getElementById('heroTitle').textContent = appConfig.eventTitle;
      document.getElementById('heroEyebrow').textContent = appConfig.eyebrow;
      document.getElementById('heroDateText').textContent = appConfig.dateText;
      document.getElementById('heroDishText').textContent = appConfig.dishText;
      document.getElementById('headerOperatorName').textContent = appConfig.operator;
      document.getElementById('monitorEventTitle').textContent = appConfig.eventTitle;

      document.getElementById('cfgEventTitle').value = appConfig.eventTitle;
      document.getElementById('cfgEyebrow').value = appConfig.eyebrow;
      document.getElementById('cfgDateText').value = appConfig.dateText;
      document.getElementById('cfgDishText').value = appConfig.dishText;
      document.getElementById('cfgOperator').value = appConfig.operator;

      document.getElementById('rapidModeToggle').checked = !!appConfig.rapidMode;

      const sBtn = document.getElementById('btnSoundToggle');
      sBtn.classList.toggle('active', appConfig.soundEnabled);
      sBtn.textContent = appConfig.soundEnabled ? '🔊 Sonido' : '🔇 Silencio';

      const snBtn = document.getElementById('btnSnowToggle');
      snBtn.classList.toggle('active', appConfig.snowEnabled);
      snBtn.textContent = appConfig.snowEnabled ? '❄️ Nieve' : '❄️ Pausa';

      const tBtn = document.getElementById('btnThemeToggle');
      tBtn.textContent = appConfig.theme === 'dark' ? '☀️ Claro' : '🌙 Oscuro';
    }

    function loadLogo() {
      const headerLogo = document.getElementById('officialEventLogo');
      const monitorLogo = document.getElementById('monitorLogoImg');
      if (headerLogo) headerLogo.src = 'img/logo-ipostel.jpg';
      if (monitorLogo) {
        monitorLogo.src = 'img/logo-ipostel.jpg';
        monitorLogo.style.display = 'block';
      }
    }

    function loadWorkers() {
      try {
        let raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          // Migración automática si existía información en la versión anterior
          const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
          if (legacy) raw = legacy;
        }
        if (raw) {
          const arr = JSON.parse(raw);
          workersMap.clear();
          let maxTicketNum = 0;
          arr.forEach(w => {
            const norm = normalizeWorker(w);
            if (norm.ticket_num) {
              const n = parseInt(String(norm.ticket_num).replace(/\D/g, ''), 10);
              if (!isNaN(n) && n > maxTicketNum) maxTicketNum = n;
            }
            workersMap.set(norm.cedula, norm);
          });
          if (maxTicketNum >= appConfig.ticketCounter) {
            appConfig.ticketCounter = maxTicketNum + 1;
            saveConfig();
          }
        }
      } catch (e) { console.error(e); }

      if (workersMap.size === 0) {
        INITIAL_ROSTER.forEach(item => {
          const w = normalizeWorker(item);
          workersMap.set(w.cedula, w);
        });
        saveWorkers();
      }
    }

    function normalizeWorker(w) {
      return {
        cedula: String(w.cedula || '').replace(/\D/g, ''),
        nombre: String(w.nombre || '').trim().toUpperCase(),
        direccion: String(w.direccion || 'General').trim(),
        ubicacion: String(w.ubicacion || w.direccion || '').trim(),
        cargo: String(w.cargo || '').trim(),
        nomina: String(w.nomina || '').trim(),
        turno: String(w.turno || '').trim(),
        horario: String(w.horario || '').trim(),
        entregado: !!w.entregado,
        hora_entrega: String(w.hora_entrega || ''),
        entregado_ts: Number(w.entregado_ts || (w.entregado ? Date.now() : 0)),
        ticket_num: String(w.ticket_num || ''),
        operador: String(w.operador || ''),
        tercero: String(w.tercero || ''),
        nota: String(w.nota || ''),
        es_invitado: !!w.es_invitado
      };
    }

    function saveWorkers() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(workersMap.values())));
      } catch (e) {
        console.error('Error guardando nómina:', e);
      }
    }

    function loadAuditLog() {
      try {
        const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
        if (raw) auditLog = JSON.parse(raw);
      } catch (e) { auditLog = []; }
    }
    function saveAuditLog() {
      try {
        if (auditLog.length > 2000) auditLog = auditLog.slice(0, 2000);
        localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(auditLog));
      } catch (e) {}
    }
    function addAuditEntry(accion, cedula, detalle, ticketNum = '') {
      auditLog.unshift({
        ts: Date.now(),
        fecha: new Date().toLocaleString('es-VE'),
        accion,
        ticket: ticketNum,
        cedula: cedula ? `V-${cedula}` : '—',
        detalle,
        operador: appConfig.operator || 'Taquilla Principal'
      });
      saveAuditLog();
    }

    // ==================== EVENTOS Y ATAJOS DE TECLADO ====================
    function bindEvents() {
      const lookup = document.getElementById('cedulaLookupInput');
      lookup.addEventListener('input', handleLookupInput);
      lookup.addEventListener('keydown', handleLookupKeydown);

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.lookup-input-wrap')) closeAutocomplete();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'F2') {
          e.preventDefault();
          if (activeTab !== 'despacho') switchTab('despacho');
          lookup.focus();
          lookup.select();
        } else if (e.key === 'Escape') {
          if (document.getElementById('monitorOverlay').classList.contains('open')) {
            closeMonitorMode();
            return;
          }
          ['workerModalBackdrop', 'securityModalBackdrop'].forEach(id => closeModal(id));
          closeAutocomplete();
        }
      });

      document.getElementById('securityKeyInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeProtectedAction();
        }
      });

      document.getElementById('rapidModeToggle').addEventListener('change', (e) => {
        appConfig.rapidMode = e.target.checked;
        saveConfig();
        showToast(appConfig.rapidMode
          ? '⚡ Modo Ráfaga ACTIVADO: pulsa Enter con una cédula exacta para entregar de inmediato.'
          : 'Modo Ráfaga desactivado.', 'info');
      });

      ['searchInput', 'filterDireccion', 'filterTurno', 'filterNomina', 'filterEstado'].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener(id === 'searchInput' ? 'input' : 'change', () => {
          currentPage = 1;
          applyFiltersAndRender();
        });
      });

      document.getElementById('pageSizeSelect').addEventListener('change', (e) => {
        pageSize = parseInt(e.target.value, 10);
        currentPage = 1;
        applyFiltersAndRender();
      });
    }

    // ==================== AUDIO WEB API (SIN ARCHIVOS EXTERNOS) ====================
    function playTone(type) {
      if (!appConfig.soundEnabled) return;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        if (type === 'success') {
          // Acorde cristalino ascendente (C5 -> E5 -> G5)
          [523.25, 659.25, 783.99].forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.055);
            gain.gain.setValueAtTime(0.001, now + i * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.055 + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.055);
            osc.stop(now + i * 0.055 + 0.24);
          });
        } else if (type === 'duplicate') {
          // Doble alerta grave anti-duplicado
          [260, 210].forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + i * 0.14);
            gain.gain.setValueAtTime(0.13, now + i * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.12);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.13);
          });
        } else if (type === 'error') {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(195, now);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.24);
        }
      } catch (e) {}
    }

    // ==================== RELOJ EN VIVO Y TURNO ACTUAL ====================
    function getCurrentShiftInfo() {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      for (const s of SHIFT_SCHEDULE) {
        if (mins >= s.startMin && mins < s.endMin) {
          return { status: 'active', shift: s, label: `🍽️ En curso: ${s.turno} (${s.horario})` };
        }
      }
      if (mins < SHIFT_SCHEDULE[0].startMin) {
        return { status: 'upcoming', shift: SHIFT_SCHEDULE[0], label: `🎄 Próximo: ${SHIFT_SCHEDULE[0].turno} • 11:00 a.m.` };
      }
      return { status: 'done', shift: SHIFT_SCHEDULE[SHIFT_SCHEDULE.length - 1], label: `✨ Turnos regulares completados` };
    }

    function startLiveClock() {
      const update = () => {
        const now = new Date();
        const tStr = now.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const dStr = now.toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        document.getElementById('liveClockTime').textContent = tStr;
        document.getElementById('liveClockDate').textContent = dStr;
        document.getElementById('monitorClock').textContent = tStr;

        const info = getCurrentShiftInfo();
        document.getElementById('liveShiftIndicator').textContent = info.label;
        document.getElementById('monitorShiftTag').textContent = info.label;
      };
      update();
      setInterval(update, 1000);
    }

    // ==================== NIEVE DORADA ANIMADA (CANVAS) ====================
    function initSnowCanvas() {
      const canvas = document.getElementById('snowCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let w = 0, h = 0;
      const particles = Array.from({ length: 46 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 2.1 + 0.7,
        vy: Math.random() * 0.35 + 0.14,
        vx: (Math.random() - 0.5) * 0.22,
        gold: Math.random() > 0.45,
        alpha: Math.random() * 0.5 + 0.22
      }));

      const resize = () => {
        w = canvas.width = canvas.offsetWidth;
        h = canvas.height = canvas.offsetHeight;
      };
      resize();
      window.addEventListener('resize', resize);

      function draw() {
        ctx.clearRect(0, 0, w, h);
        if (appConfig.snowEnabled) {
          particles.forEach(p => {
            p.y += p.vy / Math.max(h, 200);
            p.x += p.vx / Math.max(w, 600);
            if (p.y > 1.04) { p.y = -0.04; p.x = Math.random(); }
            if (p.x > 1.02) p.x = -0.02;
            if (p.x < -0.02) p.x = 1.02;
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
            ctx.fillStyle = p.gold
              ? `rgba(246, 230, 180, ${p.alpha})`
              : `rgba(255, 255, 255, ${p.alpha * 0.75})`;
            ctx.fill();
          });
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    }

    // ==================== CONTROLES DE CABECERA Y PESTAÑAS ====================
    function toggleSound() {
      appConfig.soundEnabled = !appConfig.soundEnabled;
      saveConfig();
      applyConfigToUI();
      if (appConfig.soundEnabled) playTone('success');
    }
    function toggleSnow() {
      appConfig.snowEnabled = !appConfig.snowEnabled;
      saveConfig();
      applyConfigToUI();
    }
    function toggleTheme() {
      appConfig.theme = appConfig.theme === 'dark' ? 'light' : 'dark';
      saveConfig();
      applyConfigToUI();
      if (activeTab === 'analitica') updateCharts();
    }
    function promptChangeOperator() {
      const val = prompt('Nombre del Operador o Mesa de Taquilla (quedará registrado en cada entrega y auditoría):', appConfig.operator);
      if (val && val.trim()) {
        appConfig.operator = val.trim();
        saveConfig();
        applyConfigToUI();
        showToast(`👤 Operador activo: ${appConfig.operator}`, 'success');
      }
    }

    function switchTab(tabName) {
      activeTab = tabName;
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });
      document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.toggle('active', pane.id === `tab-${tabName}`);
      });
      if (tabName === 'analitica') {
        renderTurnosBoard();
        setTimeout(updateCharts, 30);
      } else if (tabName === 'historial') {
        renderAuditLog();
      }
    }

    // ==================== DESPACHO EXPRESS Y AUTOCOMPLETADO ====================
    function handleLookupInput() {
      const val = document.getElementById('cedulaLookupInput').value.trim();
      document.getElementById('duplicateBanner').classList.remove('active');
      if (!val) {
        closeAutocomplete();
        limpiarConsultaCedula(false);
        return;
      }

      const digits = val.replace(/\D/g, '');
      // Si coincide exactamente con una cédula
      if (digits.length >= 6 && /^\d+$/.test(val.replace(/[vVeE\-\.\s]/g, '')) && workersMap.has(digits)) {
        closeAutocomplete();
        mostrarFichaTrabajador(digits);
        return;
      }

      // Autocompletado inteligente por cédula o nombre
      if (val.length >= 2) {
        const q = val.toLowerCase();
        acMatches = [];
        for (const w of workersMap.values()) {
          if (w.cedula.includes(digits && digits.length >= 2 ? digits : q) || w.nombre.toLowerCase().includes(q)) {
            acMatches.push(w);
            if (acMatches.length >= 8) break;
          }
        }
        renderAutocomplete();
      } else {
        closeAutocomplete();
      }
    }

    function renderAutocomplete() {
      const menu = document.getElementById('autocompleteMenu');
      if (acMatches.length === 0) {
        menu.classList.remove('open');
        return;
      }
      acIndex = 0;
      menu.innerHTML = acMatches.map((w, idx) => `
        <div class="ac-item ${idx === 0 ? 'selected' : ''}" onclick="selectAutocomplete('${escapeHtml(w.cedula)}')">
          <div class="ac-main">
            <span class="ac-name">${escapeHtml(w.nombre)}</span>
            <span class="ac-sub"><strong class="mono">V-${escapeHtml(w.cedula)}</strong> • ${escapeHtml(w.direccion)} • ${escapeHtml(w.turno || 'Sin turno')}</span>
          </div>
          ${w.entregado
            ? '<span class="pill-status pill-delivered">✓ Entregado</span>'
            : '<span class="pill-status pill-pending">⏳ Pendiente</span>'}
        </div>
      `).join('');
      menu.classList.add('open');
    }

    function closeAutocomplete() {
      document.getElementById('autocompleteMenu').classList.remove('open');
      acMatches = [];
      acIndex = -1;
    }

    function selectAutocomplete(cedula) {
      closeAutocomplete();
      document.getElementById('cedulaLookupInput').value = cedula;
      mostrarFichaTrabajador(cedula);
      if (appConfig.rapidMode) {
        handleRapidAction(cedula);
      }
    }

    function handleLookupKeydown(e) {
      const menu = document.getElementById('autocompleteMenu');
      if (menu.classList.contains('open') && acMatches.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          acIndex = (acIndex + 1) % acMatches.length;
          updateAcSelection();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          acIndex = (acIndex - 1 + acMatches.length) % acMatches.length;
          updateAcSelection();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = acMatches[Math.max(0, acIndex)];
          if (chosen) selectAutocomplete(chosen.cedula);
          return;
        }
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        buscarPorCedula(true);
      }
    }

    function updateAcSelection() {
      const items = document.querySelectorAll('#autocompleteMenu .ac-item');
      items.forEach((el, i) => el.classList.toggle('selected', i === acIndex));
    }

    function buscarPorCedula(fromEnter = false) {
      closeAutocomplete();
      const raw = document.getElementById('cedulaLookupInput').value.trim();
      if (!raw) {
        showToast('⚠️ Ingresa una cédula o nombre para consultar.', 'warning');
        return;
      }
      const ced = raw.replace(/\D/g, '');
      if (ced && workersMap.has(ced)) {
        mostrarFichaTrabajador(ced);
        if (fromEnter && appConfig.rapidMode) {
          handleRapidAction(ced);
        }
        return;
      }
      // Si no es cédula exacta, intentar coincidencia única por nombre
      const q = raw.toLowerCase();
      const found = Array.from(workersMap.values()).filter(w => w.nombre.toLowerCase().includes(q));
      if (found.length === 1) {
        mostrarFichaTrabajador(found[0].cedula);
        if (fromEnter && appConfig.rapidMode) handleRapidAction(found[0].cedula);
      } else if (found.length > 1) {
        acMatches = found.slice(0, 8);
        renderAutocomplete();
      } else {
        activeLookupCedula = null;
        document.getElementById('workerFichaCard').classList.remove('active');
        playTone('error');
        showToast(`❌ No encontrado en nómina: "${raw}". Puedes registrarlo con "➕ Nuevo Trabajador".`, 'danger');
      }
    }

    function handleRapidAction(cedula) {
      const w = workersMap.get(String(cedula));
      if (!w) return;
      if (w.entregado) {
        showDuplicateAlert(w);
      } else {
        cargarEntregaDesdeFicha(cedula);
      }
    }

    function showDuplicateAlert(w) {
      playTone('duplicate');
      const banner = document.getElementById('duplicateBanner');
      document.getElementById('duplicateBannerText').innerHTML =
        `🚫 ALERTA ANTI-DUPLICADO: <strong>${escapeHtml(w.nombre)}</strong> (V-${escapeHtml(w.cedula)}) YA RETIRÓ el ticket <span class="mono">${escapeHtml(w.ticket_num || '—')}</span> a las <strong>${escapeHtml(w.hora_entrega)}</strong> (por ${escapeHtml(w.operador || 'Taquilla')}).`;
      banner.classList.add('active');
    }

    function mostrarFichaTrabajador(cedula) {
      const w = workersMap.get(String(cedula));
      if (!w) return;
      activeLookupCedula = w.cedula;

      const card = document.getElementById('workerFichaCard');
      card.classList.add('active');
      card.classList.toggle('delivered-state', w.entregado);

      const initials = w.nombre.split(/[\s,]+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('');
      document.getElementById('fichaAvatar').textContent = initials || 'IP';
      document.getElementById('fichaCedula').textContent = `V-${w.cedula}`;
      document.getElementById('fichaNombre').textContent = w.nombre;
      document.getElementById('fichaGuestBadge').style.display = w.es_invitado ? 'inline-flex' : 'none';
      document.getElementById('fichaTicketNum').textContent = w.ticket_num || 'Sin asignar';
      document.getElementById('fichaDireccion').textContent = w.direccion || '—';
      document.getElementById('fichaUbicacion').textContent = w.ubicacion || '—';
      document.getElementById('fichaCargo').textContent = w.cargo || '—';
      document.getElementById('fichaNomina').textContent = w.nomina || '—';
      document.getElementById('fichaTurno').textContent = w.turno ? `${w.turno} (${w.horario || ''})` : 'Sin turno asignado';

      document.getElementById('fichaTerceroInput').value = w.tercero || '';
      document.getElementById('fichaNotaInput').value = w.nota || '';
      document.getElementById('fichaExtraInputs').style.display = w.entregado ? 'none' : 'grid';

      const badgeBox = document.getElementById('fichaEstadoBadge');
      const detalleBox = document.getElementById('fichaDetalleEntrega');
      const actionBox = document.getElementById('fichaBotonAccion');

      if (w.entregado) {
        badgeBox.innerHTML = `<span class="pill-status pill-delivered" style="font-size:0.84rem; padding:0.35rem 0.9rem;">✓ TICKET ENTREGADO (${escapeHtml(w.ticket_num || '')})</span>`;
        const extraTxt = [w.tercero ? `Retiró: ${w.tercero}` : '', w.nota ? `Nota: ${w.nota}` : ''].filter(Boolean).join(' • ');
        detalleBox.innerHTML = `Verificado a las <strong>${escapeHtml(w.hora_entrega)}</strong> por <strong>${escapeHtml(w.operador || 'Taquilla')}</strong>${extraTxt ? `<br><span style="color:var(--warning);">${escapeHtml(extraTxt)}</span>` : ''}`;
        actionBox.innerHTML = `
          <button class="btn btn-outline" onclick="openWorkerModal('${escapeHtml(w.cedula)}')">✏️ Editar</button>
          <button class="btn btn-danger-soft" onclick="confirmRevokeTicket('${escapeHtml(w.cedula)}')">↩ Anular Entrega</button>
        `;
      } else {
        badgeBox.innerHTML = '<span class="pill-status pill-pending" style="font-size:0.84rem; padding:0.35rem 0.9rem;">⏳ PENDIENTE POR TICKET</span>';
        detalleBox.textContent = 'Trabajador habilitado para recibir su Plato Navideño Institucional.';
        actionBox.innerHTML = `
          <button class="btn btn-outline" onclick="openWorkerModal('${escapeHtml(w.cedula)}')">✏️ Editar</button>
          <button class="btn btn-pine btn-lg" onclick="cargarEntregaDesdeFicha('${escapeHtml(w.cedula)}')">🎟️ Entregar Ticket</button>
        `;
      }
    }

    function cargarEntregaDesdeFicha(cedula) {
      const tercero = document.getElementById('fichaTerceroInput').value.trim();
      const nota = document.getElementById('fichaNotaInput').value.trim();
      const ok = toggleTicket(cedula, true, { tercero, nota });
      if (ok) {
        mostrarFichaTrabajador(cedula);
        const input = document.getElementById('cedulaLookupInput');
        input.focus();
        input.select();
      }
    }

    function limpiarConsultaCedula(focusInput = true) {
      activeLookupCedula = null;
      document.getElementById('cedulaLookupInput').value = '';
      document.getElementById('workerFichaCard').classList.remove('active', 'delivered-state');
      document.getElementById('duplicateBanner').classList.remove('active');
      closeAutocomplete();
      if (focusInput) document.getElementById('cedulaLookupInput').focus();
    }

    // ==================== ENTREGAR / ANULAR TICKETS ====================
    function nextTicketCode() {
      const code = `#NAV-${String(appConfig.ticketCounter).padStart(4, '0')}`;
      appConfig.ticketCounter++;
      saveConfig();
      return code;
    }

    function toggleTicket(cedula, entregar, extra = {}) {
      const worker = workersMap.get(String(cedula));
      if (!worker) return false;

      if (entregar && worker.entregado) {
        showDuplicateAlert(worker);
        return false;
      }

      const now = new Date();
      const hora = now.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      if (entregar) {
        const code = nextTicketCode();
        worker.entregado = true;
        worker.hora_entrega = hora;
        worker.entregado_ts = now.getTime();
        worker.ticket_num = code;
        worker.operador = appConfig.operator || 'Taquilla Principal';
        worker.tercero = extra.tercero || '';
        worker.nota = extra.nota || '';

        workersMap.set(worker.cedula, worker);
        saveWorkers();
        const extraDetail = [worker.tercero ? `Tercero: ${worker.tercero}` : '', worker.nota ? `Nota: ${worker.nota}` : ''].filter(Boolean).join(' | ');
        addAuditEntry('ENTREGA', worker.cedula, `${worker.nombre} (${worker.direccion})${extraDetail ? ' • ' + extraDetail : ''}`, code);
        playTone('success');
        showToast(`🎟️ Ticket ${code} entregado a ${worker.nombre} (${hora})`, 'success');
      } else {
        const prevCode = worker.ticket_num;
        worker.entregado = false;
        worker.hora_entrega = '';
        worker.entregado_ts = 0;
        worker.ticket_num = '';
        worker.operador = '';
        worker.tercero = '';
        worker.nota = '';

        workersMap.set(worker.cedula, worker);
        saveWorkers();
        addAuditEntry('ANULACION', worker.cedula, `Anulada entrega de ${worker.nombre}`, prevCode);
        playTone('error');
        showToast(`↩ Entrega anulada: ${worker.nombre}`, 'danger');
      }

      refreshAllViews();
      return true;
    }

    function confirmRevokeTicket(cedula) {
      const w = workersMap.get(String(cedula));
      if (!w) return;
      if (confirm(`¿Confirmas ANULAR el ticket ${w.ticket_num || ''} de ${w.nombre} (V-${w.cedula})?`)) {
        toggleTicket(cedula, false);
      }
    }

    // ==================== SELECCIÓN MASIVA ====================
    function toggleRowSelection(cedula, checked) {
      if (checked) selectedCedulas.add(String(cedula));
      else selectedCedulas.delete(String(cedula));
      updateBulkBar();
    }

    function toggleSelectAllPage(checked) {
      const start = (currentPage - 1) * pageSize;
      const slice = filteredWorkers.slice(start, start + pageSize);
      slice.forEach(w => {
        if (checked) selectedCedulas.add(w.cedula);
        else selectedCedulas.delete(w.cedula);
      });
      applyFiltersAndRender();
      updateBulkBar();
    }

    function clearBulkSelection() {
      selectedCedulas.clear();
      document.getElementById('selectAllPageCheckbox').checked = false;
      updateBulkBar();
      applyFiltersAndRender();
    }

    function updateBulkBar() {
      const bar = document.getElementById('bulkActionBar');
      document.getElementById('bulkSelectedCount').textContent = selectedCedulas.size;
      bar.classList.toggle('active', selectedCedulas.size > 0);
    }

    function bulkToggleTickets(entregar) {
      if (selectedCedulas.size === 0) return;
      const actionWord = entregar ? 'ENTREGAR tickets' : 'ANULAR entregas';
      const nota = entregar ? prompt(`Confirmas ${actionWord} a ${selectedCedulas.size} trabajadores seleccionados.\nOpcional: indica nombre del enlace o nota de lote (o deja en blanco):`, '') : '';
      if (entregar && nota === null) return;
      if (!entregar && !confirm(`¿Confirmas ANULAR las entregas de ${selectedCedulas.size} trabajadores seleccionados?`)) return;

      let count = 0;
      const now = new Date();
      const hora = now.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      selectedCedulas.forEach(ced => {
        const w = workersMap.get(ced);
        if (!w) return;
        if (entregar && !w.entregado) {
          w.entregado = true;
          w.hora_entrega = hora;
          w.entregado_ts = now.getTime() + count;
          w.ticket_num = nextTicketCode();
          w.operador = appConfig.operator || 'Taquilla Principal';
          if (nota && nota.trim()) w.nota = nota.trim();
          count++;
        } else if (!entregar && w.entregado) {
          w.entregado = false;
          w.hora_entrega = '';
          w.entregado_ts = 0;
          w.ticket_num = '';
          w.operador = '';
          w.tercero = '';
          w.nota = '';
          count++;
        }
      });

      if (count > 0) {
        saveWorkers();
        addAuditEntry(entregar ? 'ENTREGA' : 'ANULACION', '', `Operación masiva: ${count} registros (${entregar ? 'Entregados' : 'Anulados'})${nota ? ' • ' + nota : ''}`);
        playTone(entregar ? 'success' : 'error');
        showToast(`${entregar ? '🎟️' : '↩'} Operación masiva completada: ${count} trabajadores actualizados.`, entregar ? 'success' : 'warning');
      }
      clearBulkSelection();
      refreshAllViews();
    }

    // ==================== VISTAS, KPIS, FEED Y TABLA ====================
    function refreshAllViews() {
      updateKPIs();
      renderRecentFeed();
      applyFiltersAndRender();
      updateMonitorOverlay();
      if (activeTab === 'analitica') {
        renderTurnosBoard();
        updateCharts();
      }
      if (activeTab === 'historial') renderAuditLog();
      if (activeLookupCedula && workersMap.has(activeLookupCedula)) {
        mostrarFichaTrabajador(activeLookupCedula);
      }
    }

    function updateKPIs() {
      const total = workersMap.size;
      let entregados = 0;
      let invitados = 0;
      let ultimo = null;
      let ritmo15m = 0;
      const nowMs = Date.now();
      const dirs = new Set();

      const shiftInfo = getCurrentShiftInfo();
      let shiftTotal = 0, shiftEnt = 0;

      workersMap.forEach(w => {
        if (w.direccion) dirs.add(w.direccion);
        if (w.es_invitado) invitados++;
        if (w.turno === shiftInfo.shift.turno) {
          shiftTotal++;
          if (w.entregado) shiftEnt++;
        }
        if (w.entregado) {
          entregados++;
          if (!ultimo || (w.entregado_ts || 0) >= (ultimo.entregado_ts || 0)) {
            ultimo = w;
          }
          if (w.entregado_ts && (nowMs - w.entregado_ts) <= 15 * 60 * 1000) {
            ritmo15m++;
          }
        }
      });

      const pendientes = total - entregados;
      const pctEnt = total > 0 ? ((entregados / total) * 100).toFixed(1) : '0.0';
      const pctPen = total > 0 ? ((pendientes / total) * 100).toFixed(1) : '0.0';

      document.getElementById('kpiTotal').textContent = total.toLocaleString('es-VE');
      document.getElementById('kpiDireccionesCount').textContent = `${dirs.size} direcciones`;
      document.getElementById('kpiInvitadosCount').textContent = `${invitados} adicionales`;

      document.getElementById('kpiEntregados').textContent = entregados.toLocaleString('es-VE');
      document.getElementById('kpiPctEntregados').textContent = `${pctEnt}% completado`;
      document.getElementById('progressEntregados').style.width = `${pctEnt}%`;
      document.getElementById('kpiCorrelativoNext').textContent = `#NAV-${String(appConfig.ticketCounter).padStart(4, '0')}`;

      document.getElementById('kpiPendientes').textContent = pendientes.toLocaleString('es-VE');
      document.getElementById('kpiPctPendientes').textContent = `${pctPen}% restante`;

      document.getElementById('kpiUltimoHora').textContent = ultimo ? ultimo.hora_entrega : '—';
      document.getElementById('kpiUltimoNombre').textContent = ultimo ? `${ultimo.ticket_num ? ultimo.ticket_num + ' • ' : ''}${ultimo.nombre}` : 'Sin entregas aún';

      document.getElementById('kpiRitmo').innerHTML = `${ritmo15m} <span style="font-size:0.8rem; font-weight:700; color:var(--muted);">/15m</span>`;
      document.getElementById('kpiTurnoActivoMini').textContent = `${shiftInfo.shift.turno}: ${shiftEnt}/${shiftTotal}`;

      document.getElementById('btnCountEnt').textContent = entregados;
      document.getElementById('btnCountPen').textContent = pendientes;
      document.getElementById('tabBadgePendientes').textContent = pendientes;
      document.getElementById('tabBadgeLog').textContent = auditLog.length;
    }

    function renderRecentFeed() {
      const box = document.getElementById('recentFeedItems');
      const delivered = Array.from(workersMap.values())
        .filter(w => w.entregado)
        .sort((a, b) => (b.entregado_ts || 0) - (a.entregado_ts || 0))
        .slice(0, 7);

      if (delivered.length === 0) {
        box.innerHTML = '<span style="font-size:0.78rem; color:var(--muted);">Aún no se registran entregas en esta jornada.</span>';
        return;
      }

      box.innerHTML = delivered.map(w => `
        <button class="recent-chip" onclick="inspectFromFeed('${escapeHtml(w.cedula)}')" title="Clic para consultar ficha">
          <span class="ticket-num mono">${escapeHtml(w.ticket_num || '✓')}</span>
          <span>${escapeHtml(w.nombre.split(',')[0])}</span>
          <span style="color:var(--muted); font-size:0.7rem;">${escapeHtml(w.hora_entrega)}</span>
        </button>
      `).join('');
    }

    function inspectFromFeed(cedula) {
      document.getElementById('cedulaLookupInput').value = cedula;
      mostrarFichaTrabajador(cedula);
      document.querySelector('.dispatch-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function getShiftNumber(t) {
      const m = String(t || '').match(/\d+/);
      return m ? parseInt(m[0], 10) : 999;
    }

    function populateFilters() {
      const dirSelect = document.getElementById('filterDireccion');
      const turnoSelect = document.getElementById('filterTurno');
      const nomSelect = document.getElementById('filterNomina');
      const dl = document.getElementById('direccionesDatalist');

      const curDir = dirSelect.value;
      const curTurno = turnoSelect.value;
      const curNom = nomSelect.value;

      const dirs = new Set(), turnos = new Set(), nominas = new Set();
      workersMap.forEach(w => {
        if (w.direccion) dirs.add(w.direccion);
        if (w.turno) turnos.add(w.turno);
        if (w.nomina) nominas.add(w.nomina);
      });

      const sortedDirs = Array.from(dirs).sort((a, b) => a.localeCompare(b, 'es'));
      dirSelect.innerHTML = `<option value="">Todas las Direcciones (${sortedDirs.length})</option>` +
        sortedDirs.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
      dirSelect.value = curDir;
      dl.innerHTML = sortedDirs.map(d => `<option value="${escapeHtml(d)}"></option>`).join('');

      const sortedTurnos = Array.from(turnos).sort((a, b) => getShiftNumber(a) - getShiftNumber(b));
      turnoSelect.innerHTML = '<option value="">Todos los Turnos</option>' +
        sortedTurnos.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      turnoSelect.value = curTurno;

      const sortedNoms = Array.from(nominas).sort((a, b) => a.localeCompare(b, 'es'));
      nomSelect.innerHTML = '<option value="">Todas las Nóminas</option>' +
        sortedNoms.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
      nomSelect.value = curNom;
    }

    function resetFilters() {
      document.getElementById('searchInput').value = '';
      document.getElementById('filterDireccion').value = '';
      document.getElementById('filterTurno').value = '';
      document.getElementById('filterNomina').value = '';
      document.getElementById('filterEstado').value = '';
      currentPage = 1;
      applyFiltersAndRender();
    }

    function sortBy(key) {
      if (sortState.key === key) sortState.dir *= -1;
      else { sortState.key = key; sortState.dir = 1; }
      ['cedula', 'nombre', 'direccion', 'turno', 'entregado', 'entregado_ts'].forEach(k => {
        const el = document.getElementById(`sort-${k}`);
        if (el) el.textContent = sortState.key === k ? (sortState.dir === 1 ? '▲' : '▼') : '';
      });
      applyFiltersAndRender();
    }

    function applyFiltersAndRender() {
      const q = document.getElementById('searchInput').value.trim().toLowerCase();
      const dir = document.getElementById('filterDireccion').value;
      const turno = document.getElementById('filterTurno').value;
      const nomina = document.getElementById('filterNomina').value;
      const estado = document.getElementById('filterEstado').value;

      filteredWorkers = [];
      workersMap.forEach(w => {
        if (dir && w.direccion !== dir) return;
        if (turno && w.turno !== turno) return;
        if (nomina && w.nomina !== nomina) return;
        if (estado === 'ENTREGADO' && !w.entregado) return;
        if (estado === 'PENDIENTE' && w.entregado) return;
        if (estado === 'CON_NOTA' && !w.tercero && !w.nota) return;
        if (estado === 'INVITADO' && !w.es_invitado) return;
        if (q) {
          const hay = `${w.cedula} ${w.nombre} ${w.direccion} ${w.ubicacion} ${w.cargo} ${w.ticket_num} ${w.tercero} ${w.nota}`.toLowerCase();
          if (!hay.includes(q)) return;
        }
        filteredWorkers.push(w);
      });

      if (sortState.key) {
        const { key, dir: d } = sortState;
        filteredWorkers.sort((a, b) => {
          if (key === 'cedula') return (Number(a.cedula) - Number(b.cedula)) * d;
          if (key === 'turno') return (getShiftNumber(a.turno) - getShiftNumber(b.turno)) * d;
          if (key === 'entregado') return ((a.entregado ? 1 : 0) - (b.entregado ? 1 : 0)) * d;
          if (key === 'entregado_ts') return ((a.entregado_ts || 0) - (b.entregado_ts || 0)) * d;
          return String(a[key] || '').localeCompare(String(b[key] || ''), 'es') * d;
        });
      }

      document.getElementById('tableResultCount').textContent =
        `Mostrando ${filteredWorkers.length.toLocaleString('es-VE')} de ${workersMap.size.toLocaleString('es-VE')} trabajadores`;

      const totalPages = Math.max(1, Math.ceil(filteredWorkers.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      const start = (currentPage - 1) * pageSize;
      const slice = filteredWorkers.slice(start, start + pageSize);

      const tbody = document.getElementById('workersTableBody');
      if (slice.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:2.2rem; color:var(--muted);">No se encontraron trabajadores con esos filtros.</td></tr>`;
      } else {
        tbody.innerHTML = slice.map(w => {
          const isChecked = selectedCedulas.has(w.cedula);
          const extraNote = [w.tercero ? `Tercero: ${w.tercero}` : '', w.nota ? w.nota : ''].filter(Boolean).join(' • ');
          return `
            <tr class="${w.entregado ? 'is-delivered' : ''}">
              <td><input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleRowSelection('${escapeHtml(w.cedula)}', this.checked)" /></td>
              <td><strong class="mono">V-${escapeHtml(w.cedula)}</strong></td>
              <td>
                <div style="font-weight:700;">${escapeHtml(w.nombre)} ${w.es_invitado ? '<span class="pill-status pill-guest">★ Nuevo</span>' : ''}</div>
                ${extraNote ? `<span class="pill-note">📝 ${escapeHtml(extraNote)}</span>` : ''}
              </td>
              <td>
                <div style="font-weight:600;">${escapeHtml(w.direccion || '—')}</div>
                <div style="font-size:0.72rem; color:var(--muted);">${escapeHtml(w.ubicacion || '')}</div>
              </td>
              <td>
                <div style="font-size:0.8rem; font-weight:600;">${escapeHtml(w.cargo || '—')}</div>
                <div style="font-size:0.72rem; color:var(--muted);">${escapeHtml(w.nomina || '')}</div>
              </td>
              <td>
                <span style="font-weight:700; font-size:0.8rem;">${escapeHtml(w.turno || '—')}</span>
                <div style="font-size:0.71rem; color:var(--muted);">${escapeHtml(w.horario || '')}</div>
              </td>
              <td>
                ${w.entregado
                  ? '<span class="pill-status pill-delivered">✓ Entregado</span>'
                  : '<span class="pill-status pill-pending">⏳ Pendiente</span>'}
              </td>
              <td>
                ${w.entregado
                  ? `<div class="mono" style="font-weight:800; font-size:0.79rem; color:var(--success);">${escapeHtml(w.ticket_num || '✓')}</div>
                     <div style="font-size:0.72rem; color:var(--muted);">${escapeHtml(w.hora_entrega)}</div>`
                  : '<span style="color:var(--muted);">—</span>'}
              </td>
              <td style="text-align:right;">
                <div class="row-actions">
                  ${w.entregado
                    ? `<button class="btn btn-sm btn-danger-soft" onclick="confirmRevokeTicket('${escapeHtml(w.cedula)}')">↩ Anular</button>`
                    : `<button class="btn btn-sm btn-pine" onclick="toggleTicket('${escapeHtml(w.cedula)}', true)">🎟️ Entregar</button>`}
                  <button class="icon-btn" onclick="openWorkerModal('${escapeHtml(w.cedula)}')" title="Editar trabajador">✏️</button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }

      document.getElementById('paginationInfo').textContent = `Página ${currentPage} de ${totalPages}`;
      document.getElementById('btnPrevPage').disabled = currentPage <= 1;
      document.getElementById('btnNextPage').disabled = currentPage >= totalPages;
    }

    function changePage(delta) {
      currentPage += delta;
      applyFiltersAndRender();
    }

    // ==================== TAB 2: TABLERO DE TURNOS Y 4 GRÁFICOS ====================
    function renderTurnosBoard() {
      const grid = document.getElementById('turnosBoardGrid');
      const activeShiftName = getCurrentShiftInfo().shift.turno;
      const stats = {};
      SHIFT_SCHEDULE.forEach(s => stats[s.turno] = { ...s, total: 0, ent: 0 });

      workersMap.forEach(w => {
        const key = w.turno || 'Sin Turno';
        if (!stats[key]) stats[key] = { turno: key, horario: w.horario || 'Horario flexible', total: 0, ent: 0 };
        stats[key].total++;
        if (w.entregado) stats[key].ent++;
      });

      const list = Object.values(stats)
        .filter(s => s.total > 0)
        .sort((a, b) => getShiftNumber(a.turno) - getShiftNumber(b.turno));

      grid.innerHTML = list.map(s => {
        const pct = s.total > 0 ? ((s.ent / s.total) * 100).toFixed(0) : 0;
        const isCurrent = s.turno === activeShiftName;
        return `
          <div class="turno-card ${isCurrent ? 'is-current' : ''}" onclick="jumpToTurnoFilter('${escapeHtml(s.turno)}')">
            <div class="turno-top">
              <span class="turno-name">${isCurrent ? '🔥 ' : ''}${escapeHtml(s.turno)}</span>
              <span class="turno-pct">${pct}%</span>
            </div>
            <div class="turno-horario">${escapeHtml(s.horario)}</div>
            <div class="progress-bar" style="margin-top:0;">
              <div class="progress-bar-fill" style="width:${pct}%;"></div>
            </div>
            <div class="turno-counts">
              <span style="color:var(--success);">✓ ${s.ent} entregados</span>
              <span>de ${s.total}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    function jumpToTurnoFilter(turno) {
      document.getElementById('filterTurno').value = turno;
      currentPage = 1;
      switchTab('despacho');
      applyFiltersAndRender();
      document.querySelector('.table-panel').scrollIntoView({ behavior: 'smooth' });
    }

    function updateCharts() {
      if (typeof Chart === 'undefined') return;
      const isDark = appConfig.theme === 'dark';
      const textColor = isDark ? '#CBD5E1' : '#334155';
      const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.2)';

      const dirStats = {}, nomStats = {}, turStats = {}, hourBuckets = {};
      let totalEnt = 0, totalPen = 0;

      SHIFT_SCHEDULE.forEach(s => turStats[s.turno] = { ent: 0, pen: 0 });

      workersMap.forEach(w => {
        const d = w.direccion || 'Sin Dirección';
        if (!dirStats[d]) dirStats[d] = { ent: 0, pen: 0 };
        const n = w.nomina || 'Sin Nómina';
        if (!nomStats[n]) nomStats[n] = { ent: 0, pen: 0 };
        const t = w.turno || 'Sin Turno';
        if (!turStats[t]) turStats[t] = { ent: 0, pen: 0 };

        if (w.entregado) {
          dirStats[d].ent++; nomStats[n].ent++; turStats[t].ent++; totalEnt++;
          if (w.entregado_ts) {
            const dt = new Date(w.entregado_ts);
            const hKey = `${String(dt.getHours()).padStart(2, '0')}:${dt.getMinutes() < 30 ? '00' : '30'}`;
            hourBuckets[hKey] = (hourBuckets[hKey] || 0) + 1;
          }
        } else {
          dirStats[d].pen++; nomStats[n].pen++; turStats[t].pen++; totalPen++;
        }
      });

      const total = totalEnt + totalPen;
      document.getElementById('chartPctBadge').textContent = total > 0 ? `${((totalEnt / total) * 100).toFixed(1)}%` : '0.0%';

      // 1. Todas las Direcciones (Horizontal Stacked)
      const sortedDirs = Object.entries(dirStats).sort((a, b) => (b[1].ent + b[1].pen) - (a[1].ent + a[1].pen));
      if (chartDirInstance) chartDirInstance.destroy();
      chartDirInstance = new Chart(document.getElementById('chartDirecciones').getContext('2d'), {
        type: 'bar',
        data: {
          labels: sortedDirs.map(([k]) => k),
          datasets: [
            { label: 'Entregados', data: sortedDirs.map(([, v]) => v.ent), backgroundColor: '#0F766E', borderRadius: 4 },
            { label: 'Pendientes', data: sortedDirs.map(([, v]) => v.pen), backgroundColor: '#D4A838', borderRadius: 4 }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { stacked: true, ticks: { color: textColor }, grid: { color: gridColor } },
            y: { stacked: true, ticks: { color: textColor, font: { size: 11, weight: '600' } }, grid: { display: false } }
          },
          plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
        }
      });

      // 2. Dona General
      if (chartEstInstance) chartEstInstance.destroy();
      chartEstInstance = new Chart(document.getElementById('chartEstado').getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['Entregados', 'Pendientes'],
          datasets: [{
            data: [totalEnt, totalPen],
            backgroundColor: ['#0F766E', '#D4A838'],
            borderWidth: 2,
            borderColor: isDark ? '#0D1E1A' : '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          cutout: '66%',
          plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
        }
      });

      // 3. Por Tipo de Nómina
      const sortedNoms = Object.entries(nomStats).sort((a, b) => (b[1].ent + b[1].pen) - (a[1].ent + a[1].pen));
      if (chartNomInstance) chartNomInstance.destroy();
      chartNomInstance = new Chart(document.getElementById('chartNomina').getContext('2d'), {
        type: 'bar',
        data: {
          labels: sortedNoms.map(([k]) => k.length > 16 ? k.slice(0, 16) + '…' : k),
          datasets: [
            { label: 'Entregados', data: sortedNoms.map(([, v]) => v.ent), backgroundColor: '#10B981', borderRadius: 4 },
            { label: 'Pendientes', data: sortedNoms.map(([, v]) => v.pen), backgroundColor: '#881337', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { stacked: true, ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } },
            y: { stacked: true, ticks: { color: textColor }, grid: { color: gridColor } }
          },
          plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
        }
      });

      // 4. Por Turnos (Orden Numérico 1..11)
      const sortedTur = Object.entries(turStats)
        .filter(([, v]) => v.ent + v.pen > 0)
        .sort((a, b) => getShiftNumber(a[0]) - getShiftNumber(b[0]));
      if (chartTurInstance) chartTurInstance.destroy();
      chartTurInstance = new Chart(document.getElementById('chartTurnos').getContext('2d'), {
        type: 'bar',
        data: {
          labels: sortedTur.map(([k]) => k),
          datasets: [
            { label: 'Entregados', data: sortedTur.map(([, v]) => v.ent), backgroundColor: '#0F766E', borderRadius: 5 },
            { label: 'Pendientes', data: sortedTur.map(([, v]) => v.pen), backgroundColor: '#CBD5E1', borderRadius: 5 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { stacked: true, ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
            y: { stacked: true, ticks: { color: textColor }, grid: { color: gridColor } }
          },
          plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
        }
      });

      // 5. Curva de Flujo Horario
      const hKeys = Object.keys(hourBuckets).sort();
      const flowLabels = hKeys.length ? hKeys : ['11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00'];
      const flowData = hKeys.length ? hKeys.map(k => hourBuckets[k]) : [0, 0, 0, 0, 0, 0, 0];
      if (chartFluInstance) chartFluInstance.destroy();
      chartFluInstance = new Chart(document.getElementById('chartFlujo').getContext('2d'), {
        type: 'line',
        data: {
          labels: flowLabels,
          datasets: [{
            label: 'Tickets entregados / franja',
            data: flowData,
            borderColor: '#C89B2B',
            backgroundColor: 'rgba(200, 155, 43, 0.22)',
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#0F766E'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          scales: {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { beginAtZero: true, ticks: { precision: 0, color: textColor }, grid: { color: gridColor } }
          },
          plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
        }
      });
    }

    // ==================== TAB 3: AUDITORÍA ====================
    function renderAuditLog() {
      const q = (document.getElementById('auditSearchInput').value || '').trim().toLowerCase();
      const act = document.getElementById('auditActionFilter').value;
      const tbody = document.getElementById('auditTableBody');

      const rows = auditLog.filter(item => {
        if (act && item.accion !== act) return false;
        if (q) {
          const hay = `${item.fecha} ${item.accion} ${item.ticket} ${item.cedula} ${item.detalle} ${item.operador}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).slice(0, 300);

      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--muted);">No hay eventos registrados en la bitácora.</td></tr>';
        return;
      }

      const badgeMap = {
        ENTREGA: 'pill-delivered',
        ANULACION: 'pill-pending',
        NUEVO: 'pill-guest',
        EDICION: 'pill-guest',
        SISTEMA: 'pill-delivered'
      };

      tbody.innerHTML = rows.map(r => `
        <tr>
          <td class="mono" style="font-size:0.75rem; white-space:nowrap;">${escapeHtml(r.fecha)}</td>
          <td><span class="pill-status ${badgeMap[r.accion] || 'pill-guest'}">${escapeHtml(r.accion)}</span></td>
          <td class="mono" style="font-weight:700; white-space:nowrap;">${escapeHtml(r.ticket || '—')}</td>
          <td class="mono" style="white-space:nowrap;">${escapeHtml(r.cedula)}</td>
          <td style="white-space:normal; word-break:break-word; max-width:420px;">${escapeHtml(r.detalle)}</td>
          <td style="font-weight:600; white-space:nowrap;">${escapeHtml(r.operador)}</td>
        </tr>
      `).join('');
    }

    function exportAuditExcel() {
      if (auditLog.length === 0) {
        showToast('⚠️ La bitácora está vacía.', 'warning');
        return;
      }
      const ws = XLSX.utils.json_to_sheet(auditLog.map(r => ({
        'Fecha y Hora': r.fecha,
        'Acción': r.accion,
        'Ticket #': r.ticket || '-',
        'Cédula': r.cedula,
        'Detalle': r.detalle,
        'Operador / Mesa': r.operador
      })));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Auditoria_IPOSTEL');
      XLSX.writeFile(wb, `IPOSTEL_Auditoria_Navidad2026_${new Date().toISOString().slice(0,10)}.xlsx`);
      showToast('📥 Bitácora exportada a Excel.', 'success');
    }

    // ==================== MODALES: NUEVO / EDITAR TRABAJADOR ====================
    function populateTurnoSelectModal() {
      const sel = document.getElementById('wmTurno');
      sel.innerHTML = SHIFT_SCHEDULE.map(s => `<option value="${s.turno}">${s.turno} (${s.horario})</option>`).join('') +
        '<option value="Turno Especial">Turno Especial (Horario Libre)</option>';
    }

    function syncHorarioFromTurnoSelect() {
      // Horario se asigna automáticamente al guardar
    }

    function openWorkerModal(editCedula = null) {
      const isEdit = !!editCedula && workersMap.has(String(editCedula));
      document.getElementById('workerModalTitle').textContent = isEdit
        ? '✏️ Editar Datos del Trabajador'
        : '➕ Registrar Nuevo Trabajador / Invitado';
      document.getElementById('wmOriginalCedula').value = isEdit ? String(editCedula) : '';
      document.getElementById('wmDeliverNowWrap').style.display = isEdit ? 'none' : 'block';

      if (isEdit) {
        const w = workersMap.get(String(editCedula));
        document.getElementById('wmCedula').value = w.cedula;
        document.getElementById('wmCedula').disabled = true;
        document.getElementById('wmNombre').value = w.nombre;
        document.getElementById('wmDireccion').value = w.direccion;
        document.getElementById('wmUbicacion').value = w.ubicacion;
        document.getElementById('wmCargo').value = w.cargo;
        document.getElementById('wmNomina').value = w.nomina || 'Empleados Fijos';
        document.getElementById('wmTurno').value = SHIFT_SCHEDULE.some(s => s.turno === w.turno) ? w.turno : 'Turno Especial';
      } else {
        document.getElementById('wmCedula').value = '';
        document.getElementById('wmCedula').disabled = false;
        document.getElementById('wmNombre').value = '';
        document.getElementById('wmDireccion').value = 'Invitados / Otros';
        document.getElementById('wmUbicacion').value = 'SEDE PRINCIPAL';
        document.getElementById('wmCargo').value = 'INVITADO';
        document.getElementById('wmNomina').value = 'Invitado Especial';
        document.getElementById('wmTurno').value = getCurrentShiftInfo().shift.turno;
        document.getElementById('wmDeliverNow').checked = true;
      }

      document.getElementById('workerModalBackdrop').classList.add('open');
      setTimeout(() => document.getElementById(isEdit ? 'wmNombre' : 'wmCedula').focus(), 60);
    }

    function saveWorkerFromModal() {
      const origCed = document.getElementById('wmOriginalCedula').value;
      const ced = document.getElementById('wmCedula').value.replace(/\D/g, '');
      const nombre = document.getElementById('wmNombre').value.trim().toUpperCase();
      const direccion = document.getElementById('wmDireccion').value.trim() || 'Invitados / Otros';
      const ubicacion = document.getElementById('wmUbicacion').value.trim() || direccion;
      const cargo = document.getElementById('wmCargo').value.trim() || 'INVITADO';
      const nomina = document.getElementById('wmNomina').value;
      const turno = document.getElementById('wmTurno').value;
      const matchShift = SHIFT_SCHEDULE.find(s => s.turno === turno);
      const horario = matchShift ? matchShift.horario : 'Horario Libre';

      if (!ced || ced.length < 5) {
        showToast('⚠️ Ingresa un número de cédula válido.', 'warning');
        return;
      }
      if (!nombre) {
        showToast('⚠️ Ingresa los apellidos y nombres.', 'warning');
        return;
      }

      if (!origCed && workersMap.has(ced)) {
        showToast(`⚠️ La cédula V-${ced} ya existe en nómina.`, 'warning');
        return;
      }

      if (origCed) {
        const w = workersMap.get(origCed);
        w.nombre = nombre;
        w.direccion = direccion;
        w.ubicacion = ubicacion;
        w.cargo = cargo;
        w.nomina = nomina;
        w.turno = turno;
        w.horario = horario;
        workersMap.set(origCed, w);
        saveWorkers();
        addAuditEntry('EDICION', origCed, `Datos actualizados: ${nombre} (${direccion})`);
        showToast(`✅ Registro actualizado: ${nombre}`, 'success');
      } else {
        const deliverNow = document.getElementById('wmDeliverNow').checked;
        const newW = normalizeWorker({
          cedula: ced, nombre, direccion, ubicacion, cargo, nomina, turno, horario,
          es_invitado: true
        });
        workersMap.set(ced, newW);
        saveWorkers();
        addAuditEntry('NUEVO', ced, `Registrado adicional/invitado: ${nombre} (${direccion})`);
        if (deliverNow) {
          toggleTicket(ced, true);
        } else {
          showToast(`✅ Registrado en nómina: ${nombre}`, 'success');
        }
      }

      populateFilters();
      refreshAllViews();
      closeModal('workerModalBackdrop');
    }

    function closeModal(id) {
      document.getElementById(id).classList.remove('open');
    }

    // ==================== MODO MONITOR / PROYECTOR ====================
    function openMonitorMode() {
      updateMonitorOverlay();
      document.body.style.overflow = 'hidden';
      document.getElementById('monitorOverlay').classList.add('open');
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }

    function closeMonitorMode() {
      document.getElementById('monitorOverlay').classList.remove('open');
      document.body.style.overflow = '';
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }

    function updateMonitorOverlay() {
      const total = workersMap.size;
      const delivered = Array.from(workersMap.values()).filter(w => w.entregado);
      const ent = delivered.length;
      const pen = total - ent;
      const pct = total > 0 ? ((ent / total) * 100).toFixed(1) : '0.0';

      document.getElementById('monEntregados').textContent = ent.toLocaleString('es-VE');
      document.getElementById('monPendientes').textContent = pen.toLocaleString('es-VE');
      document.getElementById('monPorcentaje').textContent = `${pct}%`;
      document.getElementById('monProgressBar').style.width = `${pct}%`;

      const mLogo = document.getElementById('monitorLogoImg');
      if (mLogo) {
        mLogo.src = 'img/logo-ipostel.jpg';
        mLogo.style.display = 'block';
      }

      const recent = delivered.sort((a, b) => (b.entregado_ts || 0) - (a.entregado_ts || 0)).slice(0, 6);
      const list = document.getElementById('monRecentList');
      if (recent.length === 0) {
        list.innerHTML = '<span style="opacity:0.75;">Esperando las primeras entregas de la celebración...</span>';
      } else {
        list.innerHTML = recent.map(w =>
          `<span class="monitor-pill">🎄 ${escapeHtml(w.nombre)} <small style="opacity:0.8;">(${escapeHtml(w.direccion)})</small></span>`
        ).join('');
      }
    }

    // ==================== LOGO OFICIAL IPOSTEL (PARA PDF) ====================
    function getLogoAsPngForPdf() {
      return new Promise((resolve) => {
        const temp = new Image();
        temp.onload = () => {
          try {
            const c = document.createElement('canvas');
            c.width = temp.naturalWidth || 400;
            c.height = temp.naturalHeight || 160;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(temp, 0, 0, c.width, c.height);
            resolve({ dataUrl: c.toDataURL('image/png'), ratio: c.width / c.height });
          } catch (e) { resolve(null); }
        };
        temp.onerror = () => resolve(null);
        temp.src = OFFICIAL_IPOSTEL_LOGO;
      });
    }

    // ==================== IMPORTAR / EXPORTAR EXCEL ====================
    function handleExcelUpload(event) {
      const file = event.target.files[0];
      if (!file) return;
      if (!importAuthorized) {
        event.target.value = '';
        openSecurityModal('import_excel');
        return;
      }
      importAuthorized = false;

      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          let importedCount = 0;
          let preservedTickets = 0;
          const nextMap = importReplaceAll ? new Map() : new Map(workersMap);

          workbook.SheetNames.forEach(sheetName => {
            const lowerSheet = sheetName.toLowerCase();
            if (lowerSheet.includes('resumen') || lowerSheet.includes('guia') || lowerSheet.includes('instruccion')) return;
            const sheet = workbook.Sheets[sheetName];
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

            let headerIdx = -1;
            let colMap = { cedula: -1, nombre: -1, direccion: -1, cargo: -1, nomina: -1, turno: -1, horario: -1, ubicacion: -1 };
            for (let i = 0; i < Math.min(15, rows.length); i++) {
              const r = rows[i].map(c => String(c).toLowerCase().trim());
              const cIdx = r.findIndex(c => c.includes('cédula') || c.includes('cedula') || c === 'ci');
              const nIdx = r.findIndex(c => c.includes('nombre') || c.includes('apellido') || c.includes('trabajador'));
              if (cIdx !== -1 && nIdx !== -1) {
                headerIdx = i;
                colMap.cedula = cIdx;
                colMap.nombre = nIdx;
                colMap.direccion = r.findIndex(c => c.includes('dirección') || c.includes('direccion') || c.includes('unidad') || c.includes('gerencia'));
                colMap.cargo = r.findIndex(c => c.includes('cargo') || c.includes('puesto'));
                colMap.nomina = r.findIndex(c => c.includes('nómina') || c.includes('nomina') || c.includes('tipo'));
                colMap.turno = r.findIndex(c => c.includes('turno'));
                colMap.horario = r.findIndex(c => c.includes('horario'));
                colMap.ubicacion = r.findIndex(c => c.includes('ubicación') || c.includes('ubicacion'));
                break;
              }
            }
            if (headerIdx === -1) return;

            for (let i = headerIdx + 1; i < rows.length; i++) {
              const r = rows[i];
              const rawCed = String(r[colMap.cedula] || '').replace(/\D/g, '');
              const rawNom = String(r[colMap.nombre] || '').trim();
              if (!rawCed || !rawNom || rawNom.toLowerCase().includes('total')) continue;

              const existing = workersMap.get(rawCed);
              const keepState = importPreserveDeliveries && existing && existing.entregado;
              if (keepState) preservedTickets++;

              const dirVal = colMap.direccion !== -1 && String(r[colMap.direccion]).trim()
                ? String(r[colMap.direccion]).trim()
                : (workbook.SheetNames.length > 1 ? sheetName : 'General');

              const turnoVal = colMap.turno !== -1 ? String(r[colMap.turno]).trim() : '';
              const matchedShift = SHIFT_SCHEDULE.find(s => s.turno.toLowerCase() === turnoVal.toLowerCase());
              const horarioVal = colMap.horario !== -1 && String(r[colMap.horario]).trim()
                ? String(r[colMap.horario]).trim()
                : (matchedShift ? matchedShift.horario : '');

              nextMap.set(rawCed, normalizeWorker({
                cedula: rawCed,
                nombre: rawNom.toUpperCase(),
                direccion: dirVal,
                ubicacion: colMap.ubicacion !== -1 && String(r[colMap.ubicacion]).trim() ? String(r[colMap.ubicacion]).trim() : dirVal,
                cargo: colMap.cargo !== -1 ? String(r[colMap.cargo]).trim() : '',
                nomina: colMap.nomina !== -1 ? String(r[colMap.nomina]).trim() : '',
                turno: turnoVal,
                horario: horarioVal,
                entregado: keepState ? existing.entregado : false,
                hora_entrega: keepState ? existing.hora_entrega : '',
                entregado_ts: keepState ? existing.entregado_ts : 0,
                ticket_num: keepState ? existing.ticket_num : '',
                operador: keepState ? existing.operador : '',
                tercero: keepState ? existing.tercero : '',
                nota: keepState ? existing.nota : ''
              }));
              importedCount++;
            }
          });

          if (importedCount === 0) {
            showToast('❌ No se detectaron columnas válidas de Cédula y Apellidos y Nombres en el Excel.', 'danger');
            return;
          }

          workersMap = nextMap;
          saveWorkers();
          const modeLabel = importReplaceAll ? 'Reemplazo total' : 'Actualización/Fusión';
          addAuditEntry('SISTEMA', '', `Carga autorizada de nómina (${file.name} • ${modeLabel}): ${importedCount} registros cargados, total actual ${workersMap.size} (${preservedTickets} entregas conservadas).`);
          populateFilters();
          limpiarConsultaCedula(false);
          refreshAllViews();
          playTone('success');
          showToast(`✅ Nómina cargada (${modeLabel}): ${importedCount} registros (${preservedTickets} tickets conservados).`, 'success');
        } catch (err) {
          showToast('❌ Error al procesar el archivo Excel.', 'danger');
        } finally {
          event.target.value = '';
        }
      };
      reader.readAsArrayBuffer(file);
    }

    function downloadExcelTemplate() {
      const sample = [
        {
          'Cédula': '14551754',
          'Apellidos y Nombres': 'PEREIRA JAIMES, OLGA YOMIRA',
          'Dirección': 'Presidencia',
          'Ubicación': 'PRESIDENCIA',
          'Cargo': 'PRESIDENTE',
          'Tipo de Nómina': 'Alto Nivel',
          'Turno': 'Turno 1',
          'Horario': '11:00 a.m. – 11:20 a.m.'
        },
        {
          'Cédula': '12138897',
          'Apellidos y Nombres': 'MEDINA GUZMAN, CLARIBEL',
          'Dirección': 'Despacho',
          'Ubicación': 'DIRECCION DEL DESPACHO',
          'Cargo': 'JEFE DE DEPARTAMENTO',
          'Tipo de Nómina': 'Empleados Fijos',
          'Turno': 'Turno 1',
          'Horario': '11:00 a.m. – 11:20 a.m.'
        },
        {
          'Cédula': '15574582',
          'Apellidos y Nombres': 'MONROY RAMOS, JONATHAN VALENTIN',
          'Dirección': 'Gestión Admin. y Financiera',
          'Ubicación': 'DEPARTAMENTO ALMACEN CENTRAL DE VALORES',
          'Cargo': 'ANALISTA INTEGRAL',
          'Tipo de Nómina': 'Empleados Fijos',
          'Turno': 'Turno 2',
          'Horario': '11:20 a.m. – 11:40 a.m.'
        }
      ];
      const ws = XLSX.utils.json_to_sheet(sample);
      ws['!cols'] = [
        { wch: 14 }, { wch: 38 }, { wch: 28 }, { wch: 38 },
        { wch: 28 }, { wch: 24 }, { wch: 12 }, { wch: 24 }
      ];

      const guia = SHIFT_SCHEDULE.map(s => ({
        'Turno Admitido': s.turno,
        'Horario Oficial': s.horario,
        'Nota': 'Si dejas Horario vacío, el sistema lo completa automáticamente según el Turno.'
      }));
      const wsGuia = XLSX.utils.json_to_sheet(guia);
      wsGuia['!cols'] = [{ wch: 18 }, { wch: 26 }, { wch: 62 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Nomina_IPOSTEL');
      XLSX.utils.book_append_sheet(wb, wsGuia, 'Guia_Turnos');
      XLSX.writeFile(wb, 'Formato_Nomina_Admitido_IPOSTEL_Navidad_2026.xlsx');
      showToast('📋 Formato Excel oficial descargado (incluye hoja Nomina_IPOSTEL y Guia_Turnos).', 'success');
    }

    function buildWorkerExportRow(w) {
      return {
        'Ticket #': w.ticket_num || '-',
        'Cédula': w.cedula,
        'Apellidos y Nombres': w.nombre,
        'Dirección / Unidad': w.direccion,
        'Ubicación Física': w.ubicacion,
        'Cargo': w.cargo,
        'Tipo de Nómina': w.nomina,
        'Turno': w.turno,
        'Horario Comedor': w.horario,
        'Estado Ticket': w.entregado ? 'ENTREGADO' : 'PENDIENTE',
        'Hora Entrega': w.hora_entrega || '-',
        'Operador / Mesa': w.operador || '-',
        'Retiro Tercero': w.tercero || '-',
        'Observación': w.nota || '-',
        'Origen': w.es_invitado ? 'Adicional/Invitado' : 'Nómina Oficial'
      };
    }

    function exportExcel(tipo) {
      const list = [];
      workersMap.forEach(w => {
        if (tipo === 'entregados' && !w.entregado) return;
        if (tipo === 'pendientes' && w.entregado) return;
        list.push(buildWorkerExportRow(w));
      });
      if (list.length === 0) {
        showToast('⚠️ No hay registros en esta categoría para descargar.', 'warning');
        return;
      }
      const ws = XLSX.utils.json_to_sheet(list);
      const wb = XLSX.utils.book_new();
      const title = tipo === 'entregados' ? 'Tickets_Entregados' : 'Pendientes_Sin_Ticket';
      XLSX.utils.book_append_sheet(wb, ws, title);
      XLSX.writeFile(wb, `IPOSTEL_${title}_${new Date().toISOString().slice(0,10)}.xlsx`);
      showToast(`📥 Excel descargado: ${title} (${list.length} registros).`, 'success');
    }

    function exportExcelMultiSheet() {
      const wb = XLSX.utils.book_new();

      // Hoja 1: Resumen por Dirección
      const dirMap = {}, turMap = {};
      workersMap.forEach(w => {
        const d = w.direccion || 'Sin Dirección';
        if (!dirMap[d]) dirMap[d] = { total: 0, ent: 0, pen: 0 };
        dirMap[d].total++;
        if (w.entregado) dirMap[d].ent++; else dirMap[d].pen++;

        const t = w.turno || 'Sin Turno';
        if (!turMap[t]) turMap[t] = { horario: w.horario || '-', total: 0, ent: 0, pen: 0 };
        turMap[t].total++;
        if (w.entregado) turMap[t].ent++; else turMap[t].pen++;
      });

      const resDirs = Object.entries(dirMap)
        .sort((a, b) => b[1].total - a[1].total)
        .map(([dir, s]) => ({
          'Dirección Administrativa': dir,
          'Total Nómina': s.total,
          'Entregados': s.ent,
          'Pendientes': s.pen,
          '% Cumplimiento': s.total > 0 ? ((s.ent / s.total) * 100).toFixed(1) + '%' : '0.0%'
        }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resDirs), 'Resumen_Direcciones');

      // Hoja 2: Resumen por Turno
      const resTur = Object.entries(turMap)
        .sort((a, b) => getShiftNumber(a[0]) - getShiftNumber(b[0]))
        .map(([t, s]) => ({
          'Turno': t,
          'Horario': s.horario,
          'Asignados': s.total,
          'Entregados': s.ent,
          'Pendientes': s.pen,
          '% Cumplimiento': s.total > 0 ? ((s.ent / s.total) * 100).toFixed(1) + '%' : '0.0%'
        }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resTur), 'Resumen_Turnos');

      // Hoja 3: Consolidado Completo
      const allRows = Array.from(workersMap.values()).map(buildWorkerExportRow);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(allRows), 'Consolidado_General');

      // Hoja 4: Auditoría
      if (auditLog.length > 0) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(auditLog.map(r => ({
          'Fecha/Hora': r.fecha, 'Acción': r.accion, 'Ticket': r.ticket, 'Cédula': r.cedula, 'Detalle': r.detalle, 'Operador': r.operador
        }))), 'Bitacora_Auditoria');
      }

      XLSX.writeFile(wb, `IPOSTEL_Reporte_Gerencial_Navidad2026_${new Date().toISOString().slice(0,10)}.xlsx`);
      showToast('📊 Excel Gerencial Multi-Hoja descargado (4 pestañas).', 'success');
    }

    // ==================== CONFIGURACIÓN Y REINICIO CON CLAVE MAESTRA ====================
    function saveEventConfig() {
      appConfig.eventTitle = document.getElementById('cfgEventTitle').value.trim() || DEFAULT_CONFIG.eventTitle;
      appConfig.eyebrow = document.getElementById('cfgEyebrow').value.trim() || DEFAULT_CONFIG.eyebrow;
      appConfig.dateText = document.getElementById('cfgDateText').value.trim() || DEFAULT_CONFIG.dateText;
      appConfig.dishText = document.getElementById('cfgDishText').value.trim() || DEFAULT_CONFIG.dishText;
      appConfig.operator = document.getElementById('cfgOperator').value.trim() || DEFAULT_CONFIG.operator;
      saveConfig();
      applyConfigToUI();
      showToast('💾 Configuración guardada y aplicada.', 'success');
    }

    function verifySecurityKey(rawInput) {
      const s = 'IPOSTEL#2026:' + String(rawInput || '');
      let h1 = 2166136261 >>> 0;
      let h2 = 5381 >>> 0;
      for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
        h2 = (Math.imul(h2, 33) ^ c) >>> 0;
      }
      const digest = h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
      return digest === SECURITY_KEY_HASH;
    }

    function openSecurityModal(actionType) {
      pendingSecurityAction = actionType;
      const title = document.getElementById('securityModalTitle');
      const desc = document.getElementById('securityModalDesc');
      const opts = document.getElementById('securityImportOptions');
      const input = document.getElementById('securityKeyInput');
      const err = document.getElementById('securityErrorMsg');

      opts.style.display = actionType === 'import_excel' ? 'flex' : 'none';

      if (actionType === 'import_excel') {
        title.textContent = '🔐 Cargar Nómina Completa (.xlsx)';
        desc.innerHTML = 'Esta acción permite <strong>cargar una nueva nómina completa</strong> en formato Excel (<code>.xlsx</code>, <code>.xls</code> o <code>.csv</code>). Ingresa la clave maestra para habilitar la selección del archivo.';
        document.getElementById('importReplaceAllToggle').checked = true;
        document.getElementById('importPreserveDeliveriesToggle').checked = true;
      } else if (actionType === 'reset') {
        title.textContent = '🔐 Reiniciar Solo Entregas (0%)';
        desc.innerHTML = 'Esta acción pondrá <strong>todos los tickets en Pendiente (0%)</strong> y reiniciará el correlativo a <span class="mono">#NAV-0001</span>. Ingresa la clave maestra para continuar.';
      } else {
        title.textContent = '🔐 Restaurar Nómina Original (702)';
        desc.innerHTML = 'Esta acción <strong>eliminará cambios manuales y entregas</strong> para restaurar los <strong>702 registros originales</strong> de IPOSTEL. Ingresa la clave maestra para continuar.';
      }

      input.value = '';
      err.classList.remove('visible');
      document.getElementById('securityModalBackdrop').classList.add('open');
      setTimeout(() => input.focus(), 60);
    }

    function executeProtectedAction() {
      const input = document.getElementById('securityKeyInput');
      const err = document.getElementById('securityErrorMsg');
      if (!verifySecurityKey(input.value)) {
        err.classList.remove('visible');
        void err.offsetWidth;
        err.classList.add('visible');
        playTone('duplicate');
        input.value = '';
        input.focus();
        return;
      }

      const mode = pendingSecurityAction;
      pendingSecurityAction = null;
      closeModal('securityModalBackdrop');

      if (mode === 'import_excel') {
        importReplaceAll = document.getElementById('importReplaceAllToggle').checked;
        importPreserveDeliveries = document.getElementById('importPreserveDeliveriesToggle').checked;
        importAuthorized = true;
        document.getElementById('excelFileInput').click();
      } else if (mode === 'reset') {
        workersMap.forEach(w => {
          w.entregado = false;
          w.hora_entrega = '';
          w.entregado_ts = 0;
          w.ticket_num = '';
          w.operador = '';
          w.tercero = '';
          w.nota = '';
        });
        appConfig.ticketCounter = 1;
        saveConfig();
        saveWorkers();
        addAuditEntry('SISTEMA', '', 'Reinicio autorizado de entregas a 0% (correlativo #NAV-0001).');
        limpiarConsultaCedula(false);
        refreshAllViews();
        playTone('success');
        showToast('🔄 Entregas reiniciadas a 0% correctamente.', 'warning');
      } else if (mode === 'restore') {
        workersMap.clear();
        INITIAL_ROSTER.forEach(item => {
          const w = normalizeWorker(item);
          workersMap.set(w.cedula, w);
        });
        appConfig.ticketCounter = 1;
        saveConfig();
        saveWorkers();
        addAuditEntry('SISTEMA', '', 'Restauración autorizada de nómina oficial (702 registros).');
        populateFilters();
        limpiarConsultaCedula(false);
        refreshAllViews();
        playTone('success');
        showToast('♻️ Nómina original de 702 trabajadores restaurada.', 'success');
      }
    }

    // ==================== REPORTE ESTADÍSTICO PDF GERENCIAL (2 PÁGINAS) ====================
    async function generateStatisticalPDF() {
      if (typeof window.jspdf === 'undefined') {
        showToast('❌ Librería PDF no cargada (verifica conexión a internet).', 'danger');
        return;
      }

      // Asegurar que los gráficos estén renderizados en canvas aunque estemos en otra pestaña
      if (!chartEstInstance || !chartTurInstance) {
        updateCharts();
      }

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      const total = workersMap.size;
      let entregados = 0;
      const dirMap = {}, turMap = {}, nomMap = {};

      workersMap.forEach(w => {
        const d = w.direccion || 'Sin Dirección';
        if (!dirMap[d]) dirMap[d] = { total: 0, ent: 0, pen: 0 };
        dirMap[d].total++;

        const t = w.turno || 'Sin Turno';
        if (!turMap[t]) turMap[t] = { horario: w.horario || '-', total: 0, ent: 0, pen: 0 };
        turMap[t].total++;

        const n = w.nomina || 'Sin Nómina';
        if (!nomMap[n]) nomMap[n] = { total: 0, ent: 0, pen: 0 };
        nomMap[n].total++;

        if (w.entregado) {
          entregados++;
          dirMap[d].ent++;
          turMap[t].ent++;
          nomMap[n].ent++;
        } else {
          dirMap[d].pen++;
          turMap[t].pen++;
          nomMap[n].pen++;
        }
      });

      const pendientes = total - entregados;
      const pctEnt = total > 0 ? ((entregados / total) * 100).toFixed(1) : '0.0';
      const pctPen = total > 0 ? ((pendientes / total) * 100).toFixed(1) : '0.0';
      const totalDirs = Object.keys(dirMap).length;
      const ahora = new Date().toLocaleString('es-VE');

      // Cinta Tricolor
      doc.setFillColor(244, 196, 48); doc.rect(0, 0, pageW / 3, 3.2, 'F');
      doc.setFillColor(0, 56, 147);   doc.rect(pageW / 3, 0, pageW / 3, 3.2, 'F');
      doc.setFillColor(206, 17, 38);  doc.rect((pageW / 3) * 2, 0, pageW / 3, 3.2, 'F');

      // Cabecera Pine + Vinotinto
      doc.setFillColor(6, 33, 26);
      doc.rect(0, 3.2, pageW, 34, 'F');
      doc.setFillColor(136, 19, 55);
      doc.rect(pageW - 58, 3.2, 58, 34, 'F');

      let titleX = 14;
      const logoPng = await getLogoAsPngForPdf();
      if (logoPng) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.roundedRect(12, 8.2, 44, 24, 3, 3, 'F');
          const maxW = 40, maxH = 20;
          let drawW = maxW, drawH = maxW / logoPng.ratio;
          if (drawH > maxH) { drawH = maxH; drawW = maxH * logoPng.ratio; }
          doc.addImage(logoPng.dataUrl, 'PNG', 12 + (44 - drawW) / 2, 8.2 + (24 - drawH) / 2, drawW, drawH);
          titleX = 62;
        } catch (err) {}
      }

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.5);
      doc.text('REPORTE GERENCIAL DE CONTROL DE TICKETS', titleX, 15.5);
      doc.setFontSize(9.5);
      doc.setTextColor(246, 230, 180);
      doc.text(`${appConfig.eyebrow.toUpperCase()} • IPOSTEL`, titleX, 22);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(226, 232, 240);
      doc.text(`${appConfig.dishText} • Corte: ${ahora} • Mesa: ${appConfig.operator}`, titleX, 28.5);

      // 4 KPI Cards
      const cardY = 42.5, cardW = 45, cardH = 23, gap = 4.5, startX = 12;
      const kpis = [
        { title: 'NÓMINA TOTAL', val: total.toLocaleString('es-VE'), sub: 'Personal habilitado', color: [6, 33, 26] },
        { title: 'TICKETS ENTREGADOS', val: `${entregados.toLocaleString('es-VE')} (${pctEnt}%)`, sub: 'Atendidos en comedor', color: [15, 118, 110] },
        { title: 'PENDIENTES', val: `${pendientes.toLocaleString('es-VE')} (${pctPen}%)`, sub: 'Por retirar ticket', color: [180, 83, 9] },
        { title: 'COBERTURA', val: `${totalDirs} Direcciones`, sub: '11 Turnos de comedor', color: [136, 19, 55] }
      ];

      kpis.forEach((k, idx) => {
        const x = startX + idx * (cardW + gap);
        doc.setFillColor(248, 247, 243);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(x, cardY, cardW, cardH, 2.5, 2.5, 'FD');
        doc.setFillColor(...k.color);
        doc.rect(x, cardY, cardW, 2.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(k.title, x + 3, cardY + 7.2);
        doc.setFontSize(10.8);
        doc.setTextColor(...k.color);
        doc.text(k.val, x + 3, cardY + 14.2);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.6);
        doc.setTextColor(100, 116, 139);
        doc.text(k.sub, x + 3, cardY + 19.8);
      });

      // Barra de Cumplimiento
      const barY = 71;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(15, 23, 42);
      doc.text(`Cumplimiento General de Entrega: ${pctEnt}% (${entregados} de ${total})`, 12, barY);
      doc.setFillColor(226, 232, 240);
      doc.roundedRect(12, barY + 2.2, pageW - 24, 5, 2.2, 2.2, 'F');
      const fillW = total > 0 ? ((pageW - 24) * (entregados / total)) : 0;
      if (fillW > 0) {
        doc.setFillColor(15, 118, 110);
        doc.roundedRect(12, barY + 2.2, Math.max(4, fillW), 5, 2.2, 2.2, 'F');
      }

      // Tabla 1: Por Dirección Administrativa
      const rowsDir = Object.entries(dirMap)
        .sort((a, b) => b[1].total - a[1].total)
        .map(([dir, s]) => [dir, s.total, s.ent, s.pen, s.total > 0 ? ((s.ent / s.total) * 100).toFixed(1) + '%' : '0.0%']);
      rowsDir.push(['TOTAL CONSOLIDADO IPOSTEL', total, entregados, pendientes, `${pctEnt}%`]);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(6, 33, 26);
      doc.text('1. Desglose por Dirección Administrativa', 12, 84.5);

      doc.autoTable({
        startY: 87,
        head: [['Dirección / Unidad Administrativa', 'Nómina', 'Entregados', 'Pendientes', '% Cumplimiento']],
        body: rowsDir,
        theme: 'grid',
        headStyles: { fillColor: [6, 33, 26], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.2 },
        bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: [248, 247, 243] },
        columnStyles: {
          1: { halign: 'center' },
          2: { halign: 'center', textColor: [15, 118, 110], fontStyle: 'bold' },
          3: { halign: 'center', textColor: [180, 83, 9], fontStyle: 'bold' },
          4: { halign: 'center', fontStyle: 'bold' }
        },
        didParseCell: (data) => {
          if (data.row.index === rowsDir.length - 1) {
            data.cell.styles.fillColor = [136, 19, 55];
            data.cell.styles.textColor = [255, 255, 255];
            data.cell.styles.fontStyle = 'bold';
          }
        },
        margin: { left: 12, right: 12 }
      });

      // Página 2: Turnos de Comedor + Tipo de Nómina
      doc.addPage();
      doc.setFillColor(6, 33, 26);
      doc.rect(0, 0, pageW, 14, 'F');
      doc.setTextColor(246, 230, 180);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('IPOSTEL • ANÁLISIS POR TURNOS DE COMEDOR Y TIPO DE NÓMINA', 12, 9);

      const rowsTur = Object.entries(turMap)
        .sort((a, b) => getShiftNumber(a[0]) - getShiftNumber(b[0]))
        .map(([t, s]) => [t, s.horario, s.total, s.ent, s.pen, s.total > 0 ? ((s.ent / s.total) * 100).toFixed(1) + '%' : '0.0%']);

      doc.setTextColor(6, 33, 26);
      doc.setFontSize(9.5);
      doc.text('2. Ocupación por Turno de Comedor', 12, 22);
      doc.autoTable({
        startY: 24.5,
        head: [['Turno', 'Horario Asignado', 'Nómina', 'Entregados', 'Pendientes', '% Avance']],
        body: rowsTur,
        theme: 'grid',
        headStyles: { fillColor: [6, 33, 26], textColor: [255, 255, 255], fontSize: 8 },
        bodyStyles: { fontSize: 7.8 },
        alternateRowStyles: { fillColor: [248, 247, 243] },
        columnStyles: { 2: { halign: 'center' }, 3: { halign: 'center', textColor: [15, 118, 110], fontStyle: 'bold' }, 4: { halign: 'center', textColor: [180, 83, 9], fontStyle: 'bold' }, 5: { halign: 'center', fontStyle: 'bold' } },
        margin: { left: 12, right: 12 }
      });

      const afterTurY = doc.lastAutoTable.finalY + 10;
      const rowsNom = Object.entries(nomMap)
        .sort((a, b) => b[1].total - a[1].total)
        .map(([n, s]) => [n, s.total, s.ent, s.pen, s.total > 0 ? ((s.ent / s.total) * 100).toFixed(1) + '%' : '0.0%']);

      doc.setTextColor(6, 33, 26);
      doc.setFontSize(9.5);
      doc.text('3. Distribución por Tipo de Nómina', 12, afterTurY);
      doc.autoTable({
        startY: afterTurY + 2.5,
        head: [['Tipo de Nómina', 'Total', 'Entregados', 'Pendientes', '% Avance']],
        body: rowsNom,
        theme: 'grid',
        headStyles: { fillColor: [136, 19, 55], textColor: [255, 255, 255], fontSize: 8 },
        bodyStyles: { fontSize: 7.8 },
        alternateRowStyles: { fillColor: [248, 247, 243] },
        columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center', textColor: [15, 118, 110], fontStyle: 'bold' }, 3: { halign: 'center', textColor: [180, 83, 9], fontStyle: 'bold' }, 4: { halign: 'center', fontStyle: 'bold' } },
        margin: { left: 12, right: 12 }
      });

      // Pie de página en todas las hojas
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7.4);
        doc.setTextColor(100, 116, 139);
        doc.text(`IPOSTEL • Sistema PRO Control de Tickets Navidad 2026 • Emitido por ${appConfig.operator} el ${ahora}`, 12, pageH - 8);
        doc.text(`Página ${i} de ${pageCount}`, pageW - 28, pageH - 8);
      }

      doc.save(`Reporte_Gerencial_Navidad_IPOSTEL_${new Date().toISOString().slice(0,10)}.pdf`);
      showToast('📄 Reporte Estadístico PDF Gerencial descargado (2 páginas).', 'success');
    }

    // ==================== UTILIDADES ====================
    function showToast(msg, type = 'info') {
      const container = document.getElementById('toastContainer');
      const el = document.createElement('div');
      el.className = `toast-item ${type}`;
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(() => el.remove(), 260);
      }, 3600);
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
