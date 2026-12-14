// ============================================================
// CCNA 200-301 Lab Exam Simulator — Main Controller
// ============================================================

(function () {
  'use strict';

  const STORAGE_KEY = 'ccna_sim_progress_v1';
  const SESSION_STORAGE_KEY = 'ccna_sim_sessions_v1';
  const LAST_LAB_KEY = 'ccna_sim_last_lab_v1';
  const MODE_STORAGE_KEY = 'ccna_sim_mode_v1';
  const IMG_STORAGE_KEY = 'ccna_sim_images_v1';
  const IDB_NAME = 'ccna_exam_sim_db';
  const IDB_STORE = 'lab_images';

  let mode = 'practice'; // 'practice' | 'exam'
  let currentLabIdx = 0;
  let devices = {};
  let activeDevId = null;
  let historyIdx = -1;
  let lastGradeResults = null;
  let customImages = {};
  let editionFilter = 'all';
  let searchQuery = '';
  let idbInstance = null;

  // Timer state
  let timerSeconds = 15 * 60;
  let timerRunning = false;
  let timerInterval = null;

  // Progress stored as { [labId]: { bestPct: number, passed: boolean } }
  let progress = loadProgress();
  let labSessions = loadLabSessions();

  // DOM refs
  const elLabList = document.getElementById('labList');
  const elLabCategory = document.getElementById('labCategory');
  const elLabDifficulty = document.getElementById('labDifficulty');
  const elLabTitle = document.getElementById('labTitle');
  const elTopologySvg = document.getElementById('topologySvg');
  const elInputLabImg = document.getElementById('inputLabImg');
  const elBtnRemoveCustomImg = document.getElementById('btnRemoveCustomImg');
  const elBtnZoomTopo = document.getElementById('btnZoomTopo');
  const elTopoModal = document.getElementById('topoModal');
  const elTopoModalTitle = document.getElementById('topoModalTitle');
  const elTopoModalBody = document.getElementById('topoModalBody');
  const elBtnCloseTopoModal = document.getElementById('btnCloseTopoModal');
  const elTabBtnTasks = document.getElementById('tabBtnTasks');
  const elRefDropZone = document.getElementById('refDropZone');
  const elRefImgEmpty = document.getElementById('refImgEmpty');
  const elRefImgFilled = document.getElementById('refImgFilled');
  const elRefImgElement = document.getElementById('refImgElement');
  const elBtnZoomRefImg = document.getElementById('btnZoomRefImg');
  const elScenarioEn = document.getElementById('scenarioEn');
  const elScenarioUz = document.getElementById('scenarioUz');
  const elBtnToggleUz = document.getElementById('btnToggleUz');
  const elTaskList = document.getElementById('taskList');
  const elGradeBanner = document.getElementById('gradeBanner');
  const elTrapsList = document.getElementById('trapsList');
  const elCheatTaskLegend = document.getElementById('cheatTaskLegend');
  const elSolutionCode = document.getElementById('solutionCode');
  const elCheatLocked = document.getElementById('cheatLocked');
  const elCheatContent = document.getElementById('cheatContent');
  const elDeviceTabs = document.getElementById('deviceTabs');
  const elTermOutput = document.getElementById('terminalOutput');
  const elTermLog = document.getElementById('termLog');
  const elCliPrompt = document.getElementById('cliPrompt');
  const elCliInput = document.getElementById('cliInput');
  const elQuickBar = document.getElementById('quickCmdBar');
  const elTimerDisplay = document.getElementById('timerDisplay');
  const elTimerBox = document.querySelector('.timer-box');
  const elBtnTimerToggle = document.getElementById('btnTimerToggle');
  const elProgressText = document.getElementById('progressText');

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }

  function loadLabSessions() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || '{}');
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch {
      return {};
    }
  }

  function persistLabSessions() {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(labSessions));
    } catch {
      // Trim outputLog on oldest non-active labs if localStorage quota is tight
      try {
        const activeLabId = CCNA_LABS[currentLabIdx] ? CCNA_LABS[currentLabIdx].id : null;
        const keys = Object.keys(labSessions)
          .filter(k => k !== activeLabId)
          .sort((a, b) => (labSessions[a]?.updatedAt || 0) - (labSessions[b]?.updatedAt || 0));
        for (const k of keys) {
          if (labSessions[k] && labSessions[k].devices) {
            Object.values(labSessions[k].devices).forEach(d => {
              if (Array.isArray(d.outputLog) && d.outputLog.length > 40) {
                d.outputLog = d.outputLog.slice(-40);
              }
            });
          }
        }
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(labSessions));
      } catch {}
    }
  }

  function serializeDeviceForStorage(dev) {
    const clone = JSON.parse(JSON.stringify(dev));
    if (Array.isArray(clone.history) && clone.history.length > 100) {
      clone.history = clone.history.slice(-100);
    }
    if (Array.isArray(clone.outputLog) && clone.outputLog.length > 200) {
      clone.outputLog = clone.outputLog.slice(-200);
    }
    return clone;
  }

  function hydrateDeviceFromStorage(spec, savedDev) {
    const base = IOSEngine.createDevice(spec);
    if (!savedDev || typeof savedDev !== 'object') return base;
    const merged = Object.assign(base, savedDev);
    if (!merged.interfaces || typeof merged.interfaces !== 'object') merged.interfaces = base.interfaces;
    if (!merged.vlans || typeof merged.vlans !== 'object') merged.vlans = base.vlans;
    if (!Array.isArray(merged.history)) merged.history = [];
    if (!Array.isArray(merged.outputLog) || !merged.outputLog.length) merged.outputLog = base.outputLog;
    return merged;
  }

  function saveCurrentLabSession() {
    const lab = CCNA_LABS[currentLabIdx];
    if (!lab || !Object.keys(devices).length) return;
    const snapDevices = {};
    for (const [id, dev] of Object.entries(devices)) {
      snapDevices[id] = serializeDeviceForStorage(dev);
    }
    labSessions[lab.id] = {
      devices: snapDevices,
      activeDevId,
      lastGradeResults,
      timerSeconds,
      updatedAt: Date.now()
    };
    persistLabSessions();
  }

  // IndexedDB persistent storage for unlimited screenshots (no 5MB localStorage limit!)
  function openImageDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'labId' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => resolve(null);
    });
  }

  async function initCustomImages() {
    idbInstance = await openImageDB();
    // Load any legacy localStorage images first
    try {
      const legacy = JSON.parse(localStorage.getItem(IMG_STORAGE_KEY) || '{}');
      for (const [k, v] of Object.entries(legacy)) {
        customImages[k] = v;
        if (idbInstance) await idbPutImage(k, v);
      }
      if (idbInstance && Object.keys(legacy).length) localStorage.removeItem(IMG_STORAGE_KEY);
    } catch {}

    if (idbInstance) {
      await new Promise((resolve) => {
        const tx = idbInstance.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          (req.result || []).forEach(row => { customImages[row.labId] = row.dataUrl; });
          resolve();
        };
        req.onerror = () => resolve();
      });
    }
    renderReferenceImage(CCNA_LABS[currentLabIdx]);
    renderSidebar();
  }

  function idbPutImage(labId, dataUrl) {
    return new Promise((resolve) => {
      if (!idbInstance) {
        try { localStorage.setItem(IMG_STORAGE_KEY, JSON.stringify(customImages)); } catch {}
        return resolve();
      }
      const tx = idbInstance.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ labId, dataUrl });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  function idbDeleteImage(labId) {
    return new Promise((resolve) => {
      if (!idbInstance) {
        try { localStorage.setItem(IMG_STORAGE_KEY, JSON.stringify(customImages)); } catch {}
        return resolve();
      }
      const tx = idbInstance.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(labId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  function showToast(msg) {
    let t = document.getElementById('simToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'simToast';
      t.style.cssText = 'position:fixed;bottom:18px;right:18px;background:#0f2942;border:1px solid #00bceb;color:#e0f2fe;padding:9px 14px;border-radius:8px;font-size:12.5px;font-weight:600;z-index:2000;box-shadow:0 8px 24px rgba(0,0,0,0.45);transition:opacity 0.25s;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.opacity = '0'; }, 2200);
  }
  function saveProgress(opts) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch {}
    updateProgressHeader();
    if ((!opts || !opts.fromCloud) && window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'SIM_PROGRESS_UPDATED', progress }, '*');
      } catch {}
    }
  }
  function updateProgressHeader() {
    const passed = Object.values(progress).filter(p => p.passed).length;
    elProgressText.textContent = `${passed} / ${CCNA_LABS.length} Topshirildi`;
  }

  // ---------------- SIDEBAR ----------------
  function renderSidebar() {
    elLabList.innerHTML = '';
    let lastCat = null;
    const q = searchQuery.trim().toLowerCase();
    CCNA_LABS.forEach((lab, idx) => {
      if (editionFilter !== 'all' && lab.edition !== editionFilter) return;
      if (q && !lab.title.toLowerCase().includes(q) && !lab.category.toLowerCase().includes(q)) return;
      if (lab.category !== lastCat) {
        const g = document.createElement('div');
        g.className = 'lab-group-title';
        g.textContent = lab.category;
        elLabList.appendChild(g);
        lastCat = lab.category;
      }
      const btn = document.createElement('button');
      btn.className = 'lab-item' + (idx === currentLabIdx ? ' active' : '');
      const prog = progress[lab.id];
      let tag = '';
      if (prog?.passed) tag = '<span class="lab-score-tag pass">✓ 100%</span>';
      else if (prog?.bestPct > 0) tag = `<span class="lab-score-tag partial">${prog.bestPct}%</span>`;
      const imgIcon = (customImages[lab.id] || lab.referenceImage) ? ' 📷' : '';
      btn.innerHTML = `<span>${lab.num}. ${lab.title}${imgIcon}</span>${tag}`;
      btn.addEventListener('click', () => loadLab(idx));
      elLabList.appendChild(btn);
    });
    updateProgressHeader();
  }

  document.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      editionFilter = pill.getAttribute('data-filter');
      renderSidebar();
    });
  });

  document.getElementById('labSearchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderSidebar();
  });

  // ---------------- CISCO SVG ICON LIBRARY & TOPOLOGY ----------------
  function drawCiscoNodeIcon(n, isConfigurable, isActive) {
    const { x, y, type } = n;
    const stroke = isActive ? '#38bdf8' : (isConfigurable ? '#00bceb' : '#64748b');

    if (type === 'router') {
      // Classic Cisco 3D Router Cylinder with 4 crossing arrows
      return `
        <g transform="translate(${x},${y})">
          ${isActive ? '<ellipse cx="0" cy="2" rx="31" ry="23" fill="none" stroke="#00bceb" stroke-width="2" stroke-dasharray="4 3" opacity="0.9"/>' : ''}
          <path d="M-24,-6 L-24,10 A24,10 0 0,0 24,10 L24,-6 Z" fill="#0e4a7b" stroke="${stroke}" stroke-width="1.6"/>
          <ellipse cx="0" cy="-6" rx="24" ry="10" fill="#1570b8" stroke="${stroke}" stroke-width="1.6"/>
          <path d="M-12,-9 L-4,-6 L-12,-3 M12,-9 L4,-6 L12,-3 M-6,-13 L0,-10 L6,-13 M-6,1 L0,-2 L6,1" fill="none" stroke="#e0f2fe" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="-15" y1="-6" x2="-4" y2="-6" stroke="#e0f2fe" stroke-width="1.5"/>
          <line x1="4" y1="-6" x2="15" y2="-6" stroke="#e0f2fe" stroke-width="1.5"/>
        </g>`;
    }
    if (type === 'switch') {
      // Classic Cisco 3D Switch block with alternating horizontal arrows
      return `
        <g transform="translate(${x},${y})">
          ${isActive ? '<rect x="-34" y="-23" width="68" height="46" rx="8" fill="none" stroke="#00bceb" stroke-width="2" stroke-dasharray="4 3" opacity="0.9"/>' : ''}
          <polygon points="-26,-4 26,-4 32,-14 -20,-14" fill="#197cc4" stroke="${stroke}" stroke-width="1.5"/>
          <rect x="-26" y="-4" width="52" height="19" rx="2" fill="#0d4b7c" stroke="${stroke}" stroke-width="1.5"/>
          <polygon points="26,-4 32,-14 32,5 26,15" fill="#09365b" stroke="${stroke}" stroke-width="1.4"/>
          <path d="M-16,2 L-2,2 M-5,-1 L-2,2 L-5,5" fill="none" stroke="#e0f2fe" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M16,9 L2,9 M5,6 L2,9 L5,12" fill="none" stroke="#e0f2fe" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M2,2 L16,2 M13,-1 L16,2 L13,5" fill="none" stroke="#7dd3fc" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M-2,9 L-16,9 M-13,6 L-16,9 L-13,12" fill="none" stroke="#7dd3fc" stroke-width="1.4" stroke-linecap="round"/>
        </g>`;
    }
    if (type === 'phone') {
      // Cisco IP Phone icon
      return `
        <g transform="translate(${x},${y})">
          <rect x="-20" y="-16" width="40" height="32" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
          <rect x="-15" y="-11" width="10" height="22" rx="3" fill="#334155" stroke="#94a3b8" stroke-width="1.2"/>
          <rect x="-2" y="-11" width="17" height="10" rx="2" fill="#0ea5e9" opacity="0.85"/>
          <circle cx="1" cy="5" r="1.4" fill="#cbd5e1"/><circle cx="6" cy="5" r="1.4" fill="#cbd5e1"/><circle cx="11" cy="5" r="1.4" fill="#cbd5e1"/>
          <circle cx="1" cy="10" r="1.4" fill="#cbd5e1"/><circle cx="6" cy="10" r="1.4" fill="#cbd5e1"/><circle cx="11" cy="10" r="1.4" fill="#cbd5e1"/>
        </g>`;
    }
    if (type === 'server') {
      // Rack Server tower icon
      return `
        <g transform="translate(${x},${y})">
          <rect x="-16" y="-20" width="32" height="40" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
          <line x1="-11" y1="-12" x2="11" y2="-12" stroke="#64748b" stroke-width="2"/>
          <line x1="-11" y1="-5" x2="11" y2="-5" stroke="#64748b" stroke-width="2"/>
          <line x1="-11" y1="2" x2="11" y2="2" stroke="#64748b" stroke-width="2"/>
          <circle cx="-8" cy="12" r="2.2" fill="#22c55e"/>
          <circle cx="-1" cy="12" r="2.2" fill="#38bdf8"/>
          <rect x="5" y="10" width="7" height="4" rx="1" fill="#475569"/>
        </g>`;
    }
    if (type === 'cloud') {
      // ISP / Cloud icon
      return `
        <g transform="translate(${x},${y})">
          <path d="M-22,12 C-31,12 -34,1 -26,-5 C-27,-16 -13,-21 -5,-14 C2,-23 19,-19 20,-8 C31,-7 33,12 20,12 Z" fill="#162844" stroke="#38bdf8" stroke-width="1.8"/>
          <text x="0" y="3" text-anchor="middle" fill="#bae6fd" font-size="10" font-weight="700">ISP</text>
        </g>`;
    }
    // Default: PC / Workstation
    return `
      <g transform="translate(${x},${y})">
        <rect x="-20" y="-17" width="40" height="26" rx="3" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
        <rect x="-16" y="-13" width="32" height="18" rx="1.5" fill="#0f2942"/>
        <path d="M-6,9 L6,9 L9,15 L-9,15 Z" fill="#64748b"/>
        <line x1="-14" y1="15" x2="14" y2="15" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
      </g>`;
  }

  function buildTopologySvgMarkup(lab) {
    const { zones = [], nodes, links } = lab.topology;
    // Scale 600x220 logical space into spacious 680x320 canvas (95px+ between tiers, 60px+ bottom margin)
    const sx = (v) => Math.round(v * (680 / 600));
    const sy = (v) => Math.round(v * 1.32 + 10);
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = { ...n, x: sx(n.x), y: sy(n.y) }; });

    let svg = `
      <defs>
        <pattern id="gridDots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.7" fill="#1e293b"/>
        </pattern>
      </defs>
      <rect width="680" height="320" fill="url(#gridDots)"/>`;

    // Background Zones
    for (const z of zones) {
      const zx = sx(z.x), zy = Math.max(4, sy(z.y) - 6), zw = sx(z.w), zh = Math.min(312 - zy, Math.round(z.h * 1.38) + 12);
      svg += `<rect x="${zx}" y="${zy}" width="${zw}" height="${zh}" rx="10" fill="${z.color}" fill-opacity="0.06" stroke="${z.color}" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="5 4"/>`;
      svg += `<text x="${zx + 10}" y="${zy + 14}" fill="${z.color}" font-size="10" font-weight="700" font-family="Segoe UI, sans-serif">${z.label}</text>`;
    }

    // Links
    for (const l of links) {
      const a = nodeMap[l.from];
      const b = nodeMap[l.to];
      if (!a || !b) continue;
      const strokeColor = l.style === 'danger' ? '#ef4444' : (l.style === 'warn' ? '#f59e0b' : (l.style === 'trunk' || l.style === 'bundle' ? '#00bceb' : '#4b6587'));
      const dash = l.style === 'dashed' ? 'stroke-dasharray="6 4"' : '';
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const isVertical = Math.abs(a.x - b.x) < 40;

      if (l.style === 'bundle') {
        svg += `<line x1="${a.x}" y1="${a.y - 7}" x2="${b.x}" y2="${b.y - 7}" stroke="${strokeColor}" stroke-width="2.4"/>`;
        svg += `<line x1="${a.x}" y1="${a.y + 7}" x2="${b.x}" y2="${b.y + 7}" stroke="${strokeColor}" stroke-width="2.4"/>`;
        svg += `<ellipse cx="${mx}" cy="${my}" rx="12" ry="18" fill="none" stroke="#f59e0b" stroke-width="2.2"/>`;
      } else if (l.curve) {
        const cy = my + l.curve * 1.15;
        svg += `<path d="M ${a.x} ${a.y} Q ${mx} ${cy} ${b.x} ${b.y}" fill="none" stroke="${strokeColor}" stroke-width="2.4" ${dash}/>`;
      } else {
        svg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${strokeColor}" stroke-width="2.4" ${dash}/>`;
      }

      if (l.label) {
        const w = Math.max(76, l.label.length * 6.1 + 14);
        const lx = isVertical ? mx + w / 2 + 10 : mx;
        const ly = l.curve ? my + l.curve * 0.72 : (isVertical ? my + 4 : my - 15);
        svg += `<rect x="${lx - w / 2}" y="${ly - 10}" width="${w}" height="16" rx="4" fill="#09101f" stroke="${strokeColor}" stroke-opacity="0.65" stroke-width="1"/>`;
        svg += `<text x="${lx}" y="${ly + 1.5}" text-anchor="middle" fill="#e0f2fe" font-size="9.2" font-weight="600" font-family="Consolas, monospace">${l.label}</text>`;
      }
      if (l.fromPort) {
        const px = isVertical ? a.x - 22 : a.x + (b.x - a.x) * 0.24;
        const py = isVertical ? a.y + (b.y - a.y) * 0.34 : (l.curve ? my + l.curve * 0.38 : a.y + (b.y - a.y) * 0.24) + (l.curve > 0 ? 18 : 15);
        svg += `<text x="${px}" y="${py}" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="Consolas, monospace">${l.fromPort}</text>`;
      }
      if (l.toPort) {
        const px = isVertical ? b.x - 22 : a.x + (b.x - a.x) * 0.76;
        const py = isVertical ? a.y + (b.y - a.y) * 0.68 : (l.curve ? my + l.curve * 0.38 : a.y + (b.y - a.y) * 0.76) + (l.curve > 0 ? 18 : 15);
        svg += `<text x="${px}" y="${py}" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="Consolas, monospace">${l.toPort}</text>`;
      }
    }

    // Nodes
    for (const n of Object.values(nodeMap)) {
      const isConfigurable = Boolean(devices[n.id]);
      const isActive = n.id === activeDevId;
      const cls = `topo-node${isConfigurable ? '' : ' non-interactive'}${isActive ? ' active-dev' : ''}`;
      svg += `<g class="${cls}" data-dev="${n.id}">`;
      svg += drawCiscoNodeIcon(n, isConfigurable, isActive);
      // Solid pill behind node title so lines never cross through text
      const lblW = Math.max(46, n.label.length * 7.2 + 12);
      svg += `<rect x="${n.x - lblW / 2}" y="${n.y + 19}" width="${lblW}" height="15" rx="3" fill="#0a101e" fill-opacity="0.88"/>`;
      svg += `<text x="${n.x}" y="${n.y + 30}" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="700">${n.label}</text>`;
      if (n.sub) {
        svg += `<text x="${n.x}" y="${n.y + 42}" text-anchor="middle" fill="#93a4be" font-size="9">${n.sub}</text>`;
      }
      svg += `</g>`;
    }

    return svg;
  }

  function getLabImageSrc(lab) {
    return customImages[lab.id] || lab.referenceImage || null;
  }

  function renderReferenceImage(lab) {
    const src = getLabImageSrc(lab);
    if (src) {
      elRefImgElement.src = src;
      elRefImgEmpty.classList.add('hidden');
      elRefImgFilled.classList.remove('hidden');
      elBtnZoomRefImg.classList.remove('hidden');
      elBtnRemoveCustomImg.classList.toggle('hidden', !customImages[lab.id]);
    } else {
      elRefImgEmpty.classList.remove('hidden');
      elRefImgFilled.classList.add('hidden');
      elBtnZoomRefImg.classList.add('hidden');
      elBtnRemoveCustomImg.classList.add('hidden');
    }
  }

  function renderTopology(lab) {
    elTopologySvg.innerHTML = buildTopologySvgMarkup(lab);
    elTopologySvg.querySelectorAll('.topo-node').forEach(g => {
      const id = g.getAttribute('data-dev');
      if (devices[id]) {
        g.addEventListener('click', () => selectDevice(id));
      } else {
        const label = (lab.topology && lab.topology.nodes.find(n => n.id === id)?.label) || id || 'Qurilma';
        g.addEventListener('click', () => showToast(`🔒 ${label} — oldindan sozlangan (kirish yopiq)`));
      }
    });
    renderReferenceImage(lab);
  }

  function expandHintForMatch(str) {
    return String(str || '').toLowerCase()
      .replace(/\bsw\s+t\s+e\b/g, 'switchport trunk encapsulation')
      .replace(/\bsw\s+m\s+t\b/g, 'switchport mode trunk')
      .replace(/\bsw\s+m\s+a\b/g, 'switchport mode access')
      .replace(/\bsw\s+t\s+a\s+v\b/g, 'switchport trunk allowed vlan')
      .replace(/\bsw\s+t\s+n\s+v\b/g, 'switchport trunk native vlan')
      .replace(/\bsw\s+a\s+v\b/g, 'switchport access vlan')
      .replace(/\bsw\s+v\s+v\b/g, 'switchport voice vlan')
      .replace(/\bint\b/g, 'interface');
  }

  function matchLabCommandToTask(line, currentDevice, lab) {
    const trimmed = String(line || '').trim();
    if (!trimmed || trimmed.startsWith('!')) return null;
    const cmd = trimmed.toLowerCase();
    if (/^(enable|conf(?:igure)?\s+t(?:erminal)?|exit|end|interface\s+|int\s+)/i.test(cmd)) return null;

    const tasks = Array.isArray(lab && lab.tasks) ? lab.tasks : [];
    if (!tasks.length) return null;

    if (/^(copy\s+run|wr|write)\b/i.test(cmd)) {
      const saveIdx = tasks.findIndex(t => /\bsave\b|startup-config|copy\s+run/i.test((t.text || '') + ' ' + (t.hintUz || '')));
      if (saveIdx >= 0) return { num: saveIdx + 1, text: String(tasks[saveIdx].text || '').replace(/^\d+\.\s*/, '') };
      return null;
    }

    const stopWords = new Set(['ip', 'no', 'the', 'to', 'on', 'in', 'all', 'mode', 'set', 'and', 'for', 'or']);
    const devNames = (lab.devices || []).map(d => String(d.hostname || d.id || '').toLowerCase()).filter(Boolean);
    const curDevLow = String(currentDevice || '').toLowerCase();

    let best = null;
    let bestScore = 0;

    tasks.forEach((t, idx) => {
      const textLow = String(t.text || '').toLowerCase();
      const hintExp = expandHintForMatch(t.hintUz || '');
      const combined = textLow + ' ' + hintExp;
      if (/\bsave\b|startup-config/.test(combined) && !/ping|verify|connectivity/.test(combined) && tasks.length > 1) {
        return;
      }

      let score = 0;
      if (hintExp && hintExp.includes(cmd)) score += 100;

      if (cmd.startsWith('clear ip ospf') && /(dr|bdr|priority|election|clear ip ospf)/.test(combined)) score += 70;
      if (/^no shut/.test(cmd) && /(enable|\bup\b|no shut|ip address|ipv6|channel-group)/.test(combined)) score += 40;
      if (cmd.startsWith('name ')) {
        const nm = cmd.slice(5).trim();
        if (combined.includes(nm) || /\bname\b|\blabel\b/.test(combined)) score += 65;
      }
      if (/^vlan\s+\d+/.test(cmd)) {
        const vid = cmd.match(/\d+/)[0];
        if (combined.includes('vlan ' + vid) || (combined.includes(vid) && /(vlan|create|configure|name|label)/.test(combined))) score += 50;
      }
      if (cmd.includes('voice vlan') && /(voice|phone)/.test(combined)) score += 55;
      if (cmd.includes('access vlan') && /(access|\bpc\b|data|vlan)/.test(combined)) score += 45;
      if (cmd.includes('mode access') && /(access|\bpc\b|phone)/.test(combined)) score += 35;
      if ((cmd.includes('trunk native') || cmd.includes('tag native')) && /(native|untagged|tag all)/.test(combined)) score += 60;
      if (cmd.includes('trunk allowed') && /(permit|only|allow)/.test(combined)) score += 60;
      if ((cmd.includes('encapsulation') || cmd.includes('mode trunk')) && /(trunk|802\.1q|encapsulation|\btag\b)/.test(combined)) score += 40;
      if (cmd.includes('channel-group') && /(lacp|etherchannel|port-channel|aggregat|802\.3ad|active|passive)/.test(combined)) score += 65;
      if (cmd.includes('lldp') && /(lldp|vendor-neutral|vendor neutral)/.test(combined)) score += 65;
      if (cmd.includes('cdp') && /(cdp|cisco neighbor|discovery)/.test(combined)) score += 65;
      if (cmd.includes('ip ospf priority') && /(dr|bdr|priority|election)/.test(combined)) score += 80;
      if (cmd.includes('ip ospf network') && /(point-to-point|broadcast|network type)/.test(combined)) score += 80;
      if ((cmd.includes('ip ospf ') || cmd.startsWith('router ospf') || cmd.startsWith('network ') || cmd.startsWith('router-id')) && /(ospf|area|process|router-id)/.test(combined)) score += 55;
      if ((cmd.startsWith('ip route') || cmd.startsWith('ipv6 route')) && /(static|route|default|floating)/.test(combined)) score += 65;
      if ((cmd.startsWith('ipv6 address') || cmd.startsWith('ipv6 unicast')) && combined.includes('ipv6')) score += 65;
      if (cmd.startsWith('ip address') && /(ipv4|dhcp|subnet|address)/.test(combined)) score += 50;
      if (cmd.includes('ip nat') && /\bnat\b|\bpat\b/.test(combined)) score += 65;
      if (cmd.startsWith('ntp ') && /\bntp\b|\btime\b/.test(combined)) score += 65;
      if ((cmd.includes('helper-address') || cmd.includes('dhcp pool') || cmd.includes('dhcp excluded')) && /(dhcp|relay)/.test(combined)) score += 65;
      if (cmd.includes('dhcp snooping') && combined.includes('snooping')) score += 70;
      if (cmd.includes('port-security') && /(port-security|port security|\bmac\b)/.test(combined)) score += 70;
      if ((cmd.includes('access-list') || cmd.startsWith('permit ') || cmd.startsWith('deny ') || cmd.includes('access-group')) && /(\bacl\b|access|block|permit|deny|filter|telnet|ssh|https?)/.test(combined)) score += 60;
      if ((cmd.startsWith('username') || cmd.startsWith('line vty') || cmd.startsWith('transport ') || cmd.startsWith('login') || cmd.startsWith('crypto ') || cmd.startsWith('ip ssh') || cmd.startsWith('ip domain')) && /(ssh|telnet|vty|user|rsa|login|algorithm|password)/.test(combined)) score += 60;

      const tokens = cmd.split(/[\s,]+/).filter(tok => tok.length >= 2 && !stopWords.has(tok));
      for (const tok of tokens) {
        if (combined.includes(tok)) {
          score += /[\d.:]/.test(tok) ? 22 : 12;
        }
      }

      if (curDevLow) {
        if (combined.includes(curDevLow)) {
          score += 15;
        } else if (!/(both|all|har bir|barcha)/.test(combined)) {
          const mentionsOther = devNames.some(dn => dn !== curDevLow && combined.includes(dn));
          if (mentionsOther) score -= 14;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = { num: idx + 1, text: String(t.text || '').replace(/^\d+\.\s*/, '') };
      }
    });

    return bestScore >= 20 ? best : null;
  }

  let focusedCheatTask = null;

  function toggleCheatTaskFocus(taskNum) {
    focusedCheatTask = (focusedCheatTask === taskNum) ? null : taskNum;
    if (elCheatTaskLegend) {
      elCheatTaskLegend.querySelectorAll('.cheat-legend-item').forEach(el => {
        const n = Number(el.getAttribute('data-task-num'));
        el.classList.toggle('is-focused', focusedCheatTask !== null && n === focusedCheatTask);
        el.classList.toggle('is-dimmed', focusedCheatTask !== null && n !== focusedCheatTask);
      });
    }
    if (elSolutionCode) {
      elSolutionCode.querySelectorAll('.sol-line').forEach(el => {
        if (el.classList.contains('is-header')) {
          el.classList.remove('is-dimmed');
          return;
        }
        const n = Number(el.getAttribute('data-task-num'));
        el.classList.toggle('is-dimmed', focusedCheatTask !== null && n !== focusedCheatTask);
      });
    }
  }

  function renderAnnotatedSolution(lab) {
    focusedCheatTask = null;
    if (elCheatTaskLegend) {
      const tasks = Array.isArray(lab && lab.tasks) ? lab.tasks : [];
      elCheatTaskLegend.innerHTML = tasks.map((t, idx) => {
        const clean = String(t.text || '').replace(/^\d+\.\s*/, '');
        const slot = (idx % 6) + 1;
        return `<div class="cheat-legend-item task-${slot}" data-task-num="${idx + 1}" title="Faqat ${idx + 1}-shart buyruqlarini ajratib ko'rish uchun bosing"><span class="sol-task-tag t${slot}">${idx + 1}-shart</span><span>${escapeHtml(clean)}</span></div>`;
      }).join('');
      elCheatTaskLegend.querySelectorAll('.cheat-legend-item').forEach(el => {
        el.addEventListener('click', () => toggleCheatTaskFocus(Number(el.getAttribute('data-task-num'))));
      });
    }
    if (!elSolutionCode) return;
    const raw = (lab && lab.cheatSheet && lab.cheatSheet.commands) ? lab.cheatSheet.commands : '';
    const lines = raw.split(/\r?\n/);
    let currentDevice = '';
    elSolutionCode.innerHTML = lines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return '<div class="sol-spacer"></div>';
      const hdr = trimmed.match(/^!\s*===\s*(.+?)\s*===\s*$/);
      if (hdr) {
        currentDevice = hdr[1].trim();
        return `<div class="sol-line is-header"><span class="sol-code-text">${escapeHtml(line)}</span></div>`;
      }
      if (trimmed.startsWith('!')) {
        return `<div class="sol-line is-comment"><span class="sol-code-text">${escapeHtml(line)}</span></div>`;
      }
      const tag = matchLabCommandToTask(line, currentDevice, lab);
      const slot = tag ? (((tag.num - 1) % 6) + 1) : 0;
      const rowCls = tag ? ` task-${slot}` : ' is-plain';
      const taskAttr = tag ? ` data-task-num="${tag.num}"` : '';
      const badgeHtml = tag
        ? `<span class="sol-task-tag t${slot}" title="${escapeHtml(tag.num + '-shart: ' + tag.text)}">${tag.num}-shart</span>`
        : '';
      return `<div class="sol-line${rowCls}"${taskAttr}><span class="sol-code-text">${escapeHtml(line)}</span>${badgeHtml}</div>`;
    }).join('');
  }

  // ---------------- LOAD LAB ----------------
  function loadLab(idx, opts = {}) {
    if (!opts.skipSavePrev && Object.keys(devices).length && CCNA_LABS[currentLabIdx]) {
      saveCurrentLabSession();
    }

    currentLabIdx = idx;
    const lab = CCNA_LABS[idx];
    if (!lab) return;

    try { localStorage.setItem(LAST_LAB_KEY, lab.id); } catch {}

    const savedSession = (!opts.forceFresh && labSessions[lab.id]) ? labSessions[lab.id] : null;
    const hasSavedDevs = savedSession && savedSession.devices &&
      lab.devices.every(spec => Boolean(savedSession.devices[spec.id]));

    devices = {};
    if (hasSavedDevs) {
      lab.devices.forEach(spec => {
        devices[spec.id] = hydrateDeviceFromStorage(spec, savedSession.devices[spec.id]);
      });
      activeDevId = devices[savedSession.activeDevId] ? savedSession.activeDevId : lab.devices[0].id;
      lastGradeResults = Array.isArray(savedSession.lastGradeResults) ? savedSession.lastGradeResults : null;
    } else {
      lab.devices.forEach(spec => {
        devices[spec.id] = IOSEngine.createDevice(spec);
      });
      activeDevId = lab.devices[0].id;
      lastGradeResults = null;
    }

    // Populate UI
    elLabCategory.textContent = lab.category;
    elLabDifficulty.textContent = lab.difficulty;
    elLabTitle.textContent = `${lab.num}. ${lab.title}`;
    elScenarioEn.textContent = lab.scenario;
    elScenarioUz.textContent = `🇺🇿 ${lab.scenarioUz}`;
    elScenarioUz.classList.add('hidden');
    elGradeBanner.classList.add('hidden');

    // Cheat sheet
    elTrapsList.innerHTML = lab.cheatSheet.trapsUz.map(t => `<li>${t}</li>`).join('');
    renderAnnotatedSolution(lab);

    renderSidebar();
    renderTasks();
    renderDeviceTabs();
    renderTopology(lab);
    renderTerminal();

    const maxSec = (lab.timeMinutes || 15) * 60;
    const restoredSec = (hasSavedDevs && typeof savedSession.timerSeconds === 'number' && savedSession.timerSeconds > 0)
      ? Math.min(maxSec, savedSession.timerSeconds)
      : maxSec;
    resetTimer(restoredSec);
    if (mode === 'exam') startTimer();
    elCliInput.focus();
  }

  function evaluateTasksLive() {
    const lab = CCNA_LABS[currentLabIdx];
    return lab.tasks.map(t => {
      try { return Boolean(t.check(devices)); }
      catch { return false; }
    });
  }

  function renderTasks() {
    const lab = CCNA_LABS[currentLabIdx];
    const liveStates = evaluateTasksLive();
    const doneCount = liveStates.filter(Boolean).length;

    if (mode === 'practice') {
      elTabBtnTasks.textContent = `Topshiriqlar (${doneCount}/${lab.tasks.length} bajarildi)`;
    } else {
      elTabBtnTasks.textContent = 'Topshiriqlar';
    }

    elTaskList.innerHTML = '';
    lab.tasks.forEach((task, i) => {
      const li = document.createElement('li');
      // In Practice mode: show live "Bajarildi" immediately when satisfied; after Grade show fail too
      // In Exam mode: show status only after Grade
      const graded = lastGradeResults ? lastGradeResults[i] : null;
      const isLiveDone = mode === 'practice' && liveStates[i];
      const state = isLiveDone ? true : graded;

      li.className = 'task-item' + (state === true ? ' pass' : (state === false ? ' fail' : ''));
      const statusIcon = state === true ? '✔' : (state === false ? '✖' : `${i + 1}.`);
      const statusColor = state === true ? '#22c55e' : (state === false ? '#ef4444' : '#00bceb');

      const statusPill = state === true
        ? '<span class="done-badge">✔ Bajarildi</span>'
        : (state === false ? '<span class="fail-badge">✖ Bajarilmadi</span>' : '');

      const showHintBtn = mode === 'practice'
        ? `<button class="hint-toggle" data-hint-idx="${i}">💡 Maslahat</button>`
        : '';

      li.innerHTML = `
        <div class="task-top">
          <span class="task-status" style="color:${statusColor}">${statusIcon}</span>
          <span class="task-text">${task.text}</span>
          <div class="task-right">
            ${statusPill}
            ${showHintBtn}
          </div>
        </div>
        <div class="task-hint ${state === false && mode === 'practice' ? '' : 'hidden'}" id="hint-${i}">💡 ${task.hintUz}</div>
      `;
      elTaskList.appendChild(li);
    });

    elTaskList.querySelectorAll('.hint-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const hi = btn.getAttribute('data-hint-idx');
        document.getElementById(`hint-${hi}`).classList.toggle('hidden');
      });
    });
  }

  // ---------------- DEVICE TABS & TERMINAL ----------------
  function renderDeviceTabs() {
    elDeviceTabs.innerHTML = '';
    for (const id of Object.keys(devices)) {
      const dev = devices[id];
      const btn = document.createElement('button');
      btn.className = 'dev-tab' + (id === activeDevId ? ' active' : '');
      const unsaved = dev.dirty && !dev.saved ? '<span class="unsaved-dot" title="Saqlanmagan (copy run start)">*</span>' : '';
      btn.innerHTML = `<span>${dev.hostname}</span>${unsaved}`;
      btn.addEventListener('click', () => selectDevice(id));
      elDeviceTabs.appendChild(btn);
    }
  }

  function selectDevice(id) {
    if (!devices[id]) return;
    activeDevId = id;
    historyIdx = -1;
    renderDeviceTabs();
    renderTopology(CCNA_LABS[currentLabIdx]);
    renderTerminal();
    saveCurrentLabSession();
    elCliInput.focus();
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderTerminal() {
    const dev = devices[activeDevId];
    if (!dev) return;
    elCliPrompt.textContent = IOSEngine.getPrompt(dev);
    elTermLog.innerHTML = dev.outputLog.map(line => {
      if (line.startsWith('__CMD__')) return `<div class="term-line-cmd">${escapeHtml(line.slice(7))}</div>`;
      if (line.startsWith('%')) return `<div class="term-line-err">${escapeHtml(line)}</div>`;
      if (line.includes('[OK]')) return `<div class="term-line-ok">${escapeHtml(line)}</div>`;
      return `<div>${escapeHtml(line)}</div>`;
    }).join('');
    elTermOutput.scrollTop = elTermOutput.scrollHeight;
  }

  function runCliCommand(rawCmd) {
    const dev = devices[activeDevId];
    if (!dev) return;
    const prompt = IOSEngine.getPrompt(dev);
    dev.outputLog.push(`__CMD__${prompt} ${rawCmd}`);
    if (rawCmd.trim()) {
      dev.history.push(rawCmd);
      historyIdx = dev.history.length;
    }
    const out = IOSEngine.executeCommand(dev, rawCmd, { devices, lab: CCNA_LABS[currentLabIdx] });
    if (out) {
      out.split('\n').forEach(l => dev.outputLog.push(l));
    }
    // Keep buffer bounded
    if (dev.outputLog.length > 500) dev.outputLog = dev.outputLog.slice(-400);
    renderDeviceTabs();
    renderTerminal();
    if (mode === 'practice') {
      renderTasks();
      const lab = CCNA_LABS[currentLabIdx];
      const liveStates = evaluateTasksLive();
      const doneCount = liveStates.filter(Boolean).length;
      if (lab && doneCount > 0) {
        const total = liveStates.length || 1;
        const pct = Math.round((doneCount / total) * 100);
        const allPass = doneCount === total;
        const prev = progress[lab.id] || { bestPct: 0, passed: false };
        if (pct > prev.bestPct || (allPass && !prev.passed)) {
          progress[lab.id] = {
            bestPct: Math.max(prev.bestPct, pct),
            passed: prev.passed || allPass
          };
          saveProgress();
          renderSidebar();
        }
      }
    }
    saveCurrentLabSession();
  }

  elCliInput.addEventListener('keydown', (e) => {
    const dev = devices[activeDevId];
    if (!dev) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      const val = elCliInput.value;
      elCliInput.value = '';
      runCliCommand(val);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      elCliInput.value = IOSEngine.tabComplete(dev, elCliInput.value);
    } else if (e.key === '?') {
      e.preventDefault();
      const cur = elCliInput.value;
      const prompt = IOSEngine.getPrompt(dev);
      dev.outputLog.push(`__CMD__${prompt} ${cur}?`);
      const out = IOSEngine.getContextHelp(dev, cur + '?');
      if (out) {
        out.split('\n').forEach(l => dev.outputLog.push(l));
      }
      if (dev.outputLog.length > 500) dev.outputLog = dev.outputLog.slice(-400);
      renderTerminal();
      elCliInput.value = cur;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (dev.history.length) {
        historyIdx = Math.max(0, (historyIdx === -1 ? dev.history.length : historyIdx) - 1);
        elCliInput.value = dev.history[historyIdx] || '';
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (dev.history.length) {
        historyIdx = Math.min(dev.history.length, historyIdx + 1);
        elCliInput.value = dev.history[historyIdx] || '';
      }
    } else if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      elCliInput.value = '';
      runCliCommand('end');
    } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      dev.outputLog = [];
      renderTerminal();
    }
  });

  elCliInput.addEventListener('paste', (e) => {
    const text = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    if (!/[\r\n]/.test(text)) return;
    e.preventDefault();
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('!'));
    if (!lines.length) return;
    elCliInput.value = '';
    lines.forEach(line => runCliCommand(line));
  });

  elTermOutput.addEventListener('click', () => {
    const sel = window.getSelection ? window.getSelection().toString() : '';
    if (!sel) elCliInput.focus();
  });

  // Quick command buttons
  elQuickBar.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.getAttribute('data-cmd');
      const dev = devices[activeDevId];
      if (!dev) return;
      if (dev.mode === 'user') runCliCommand('enable');
      if (dev.mode !== 'priv' && dev.mode !== 'user') runCliCommand('do ' + cmd);
      else runCliCommand(cmd);
      elCliInput.focus();
    });
  });

  // ---------------- GRADING ----------------
  function gradeCurrentLab() {
    const lab = CCNA_LABS[currentLabIdx];
    const results = lab.tasks.map(t => {
      try { return Boolean(t.check(devices)); }
      catch { return false; }
    });
    lastGradeResults = results;
    const passedCount = results.filter(Boolean).length;
    const total = results.length;
    const pct = Math.round((passedCount / total) * 100);
    const allPass = passedCount === total;

    elGradeBanner.classList.remove('hidden', 'pass', 'fail');
    elGradeBanner.classList.add(allPass ? 'pass' : 'fail');
    elGradeBanner.textContent = allPass
      ? `🎉 TABRIKLAYMIZ! ${passedCount}/${total} (100%) — Lab muvaffaqiyatli topshirildi!`
      : `Natija: ${passedCount}/${total} (${pct}%) — Qizil (✖) topshiriqlarni tekshiring va qayta sinab ko‘ring.`;

    if (allPass) stopTimer();

    const prev = progress[lab.id] || { bestPct: 0, passed: false };
    progress[lab.id] = {
      bestPct: Math.max(prev.bestPct, pct),
      passed: prev.passed || allPass
    };
    saveProgress();
    saveCurrentLabSession();
    renderSidebar();
    renderTasks();
  }

  // ---------------- MODE & TABS ----------------
  function setMode(newMode) {
    mode = newMode;
    try { localStorage.setItem(MODE_STORAGE_KEY, mode); } catch {}
    document.getElementById('btnModePractice').classList.toggle('active', mode === 'practice');
    document.getElementById('btnModeExam').classList.toggle('active', mode === 'exam');
    elCheatLocked.classList.toggle('hidden', mode !== 'exam');
    elCheatContent.classList.toggle('hidden', mode === 'exam');
    elQuickBar.classList.toggle('hidden', mode === 'exam');
    if (elBtnToggleUz) elBtnToggleUz.classList.toggle('hidden', mode === 'exam');
    if (mode === 'exam') elScenarioUz.classList.add('hidden');
    renderTasks();
    if (mode === 'exam') startTimer();
    else stopTimer();
  }

  if (elBtnToggleUz) {
    elBtnToggleUz.addEventListener('click', () => {
      elScenarioUz.classList.toggle('hidden');
    });
  }

  document.getElementById('btnModePractice').addEventListener('click', () => setMode('practice'));
  document.getElementById('btnModeExam').addEventListener('click', () => setMode('exam'));

  document.querySelectorAll('.pane-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.pane-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.getAttribute('data-tab');
      document.getElementById(target === 'tasks' ? 'tabPanelTasks' : 'tabPanelCheatsheet').classList.add('active');
    });
  });

  // ---------------- TIMER ----------------
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function updateTimerUI() {
    elTimerDisplay.textContent = formatTime(timerSeconds);
    elTimerBox.classList.remove('warning', 'danger');
    if (timerSeconds <= 60) elTimerBox.classList.add('danger');
    else if (timerSeconds <= 180) elTimerBox.classList.add('warning');
    elBtnTimerToggle.textContent = timerRunning ? '⏸' : '▶';
  }
  function resetTimer(seconds) {
    stopTimer();
    timerSeconds = seconds;
    updateTimerUI();
  }
  function startTimer() {
    if (timerRunning) return;
    timerRunning = true;
    updateTimerUI();
    timerInterval = setInterval(() => {
      if (timerSeconds > 0) {
        timerSeconds--;
        updateTimerUI();
      } else {
        stopTimer();
        gradeCurrentLab();
      }
    }, 1000);
  }
  function stopTimer() {
    timerRunning = false;
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    updateTimerUI();
  }
  elBtnTimerToggle.addEventListener('click', () => timerRunning ? stopTimer() : startTimer());

  // ---------------- ACTION BUTTONS ----------------
  document.getElementById('btnGrade').addEventListener('click', gradeCurrentLab);
  document.getElementById('btnReset').addEventListener('click', () => {
    const lab = CCNA_LABS[currentLabIdx];
    if (!lab) return;
    if (!confirm(`"${lab.num}. ${lab.title}" laboratoriyasini boshidan boshlaysizmi? Kiritilgan buyruqlar tozalanadi.`)) return;
    delete labSessions[lab.id];
    persistLabSessions();
    loadLab(currentLabIdx, { forceFresh: true, skipSavePrev: true });
    showToast('↺ Laboratoriya boshidan boshlandi.');
  });
  document.getElementById('btnNextLab').addEventListener('click', () => loadLab((currentLabIdx + 1) % CCNA_LABS.length));
  document.getElementById('btnClearProgress').addEventListener('click', () => {
    if (confirm('Barcha 36 ta lab natijalari va saqlangan ishlarini tozalaysizmi?')) {
      progress = {};
      labSessions = {};
      saveProgress({ fromCloud: true });
      persistLabSessions();
      if (window.parent && window.parent !== window) {
        try { window.parent.postMessage({ type: 'SIM_PROGRESS_CLEARED' }, '*'); } catch {}
      }
      loadLab(currentLabIdx, { forceFresh: true, skipSavePrev: true });
    }
  });
  document.getElementById('btnCopySolution').addEventListener('click', () => {
    const rawCmds = (CCNA_LABS[currentLabIdx] && CCNA_LABS[currentLabIdx].cheatSheet)
      ? CCNA_LABS[currentLabIdx].cheatSheet.commands
      : '';
    navigator.clipboard?.writeText(rawCmds || '');
    const b = document.getElementById('btnCopySolution');
    b.textContent = 'Nusxalandi ✓';
    setTimeout(() => { b.textContent = 'Nusxalash'; }, 1500);
  });

  // ---------------- TOPOLOGY ZOOM & CUSTOM IMAGE ----------------
  function openImageModal(src, title) {
    elTopoModalTitle.textContent = title;
    elTopoModalBody.innerHTML = `<img src="${src}" alt="Lab Reference" />`;
    elTopoModal.classList.remove('hidden');
  }

  elBtnZoomTopo.addEventListener('click', () => {
    const lab = CCNA_LABS[currentLabIdx];
    elTopoModalTitle.textContent = `${lab.num}. ${lab.title} — Interaktiv Topologiya`;
    elTopoModalBody.innerHTML = `<svg viewBox="0 0 680 320">${buildTopologySvgMarkup(lab)}</svg>`;
    elTopoModalBody.querySelectorAll('.topo-node').forEach(g => {
      const id = g.getAttribute('data-dev');
      if (devices[id]) {
        g.addEventListener('click', () => {
          selectDevice(id);
          elTopoModal.classList.add('hidden');
        });
      }
    });
    elTopoModal.classList.remove('hidden');
  });

  elBtnZoomRefImg.addEventListener('click', () => {
    const lab = CCNA_LABS[currentLabIdx];
    const src = getLabImageSrc(lab);
    if (src) openImageModal(src, `${lab.num}. ${lab.title} — Asl 9tut Rasmi`);
  });
  elRefImgElement.addEventListener('click', () => elBtnZoomRefImg.click());

  elBtnCloseTopoModal.addEventListener('click', () => elTopoModal.classList.add('hidden'));
  elTopoModal.addEventListener('click', (e) => { if (e.target === elTopoModal) elTopoModal.classList.add('hidden'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') elTopoModal.classList.add('hidden'); });

  function attachImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const lab = CCNA_LABS[currentLabIdx];
      customImages[lab.id] = reader.result;
      await idbPutImage(lab.id, reader.result);
      renderReferenceImage(lab);
      renderSidebar();
      showToast(`✔ Rasm "${lab.title}" labiga doimiy saqlandi!`);
    };
    reader.readAsDataURL(file);
  }

  elInputLabImg.addEventListener('change', (e) => {
    attachImageFile(e.target.files?.[0]);
    e.target.value = '';
  });

  // Ctrl+V paste image directly for current lab!
  document.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        attachImageFile(item.getAsFile());
        return;
      }
    }
  });

  // Drag & drop image onto 9tut card
  elRefDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    elRefDropZone.classList.add('drag-over');
  });
  elRefDropZone.addEventListener('dragleave', () => elRefDropZone.classList.remove('drag-over'));
  elRefDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    elRefDropZone.classList.remove('drag-over');
    attachImageFile(e.dataTransfer?.files?.[0]);
  });

  elBtnRemoveCustomImg.addEventListener('click', async () => {
    const lab = CCNA_LABS[currentLabIdx];
    delete customImages[lab.id];
    await idbDeleteImage(lab.id);
    renderReferenceImage(lab);
    renderSidebar();
    showToast('Rasm o‘chirildi.');
  });

  const btnToggleSidebar = document.getElementById('btnToggleSidebar');
  if (btnToggleSidebar) {
    btnToggleSidebar.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-collapsed');
    });
  }

  const btnToggleFullscreen = document.getElementById('btnToggleFullscreen');
  if (btnToggleFullscreen) {
    btnToggleFullscreen.addEventListener('click', () => {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'TOGGLE_FULLSCREEN' }, '*');
      } else {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      }
    });
  }

  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'SET_THEME') {
      document.documentElement.setAttribute('data-theme', msg.theme === 'light' ? 'light' : 'dark');
    } else if (msg.type === 'SELECT_LAB_ID' && msg.labId) {
      const idx = CCNA_LABS.findIndex(l => l.id === msg.labId);
      if (idx >= 0) loadLab(idx);
    } else if (msg.type === 'SYNC_LAB_PROGRESS') {
      const incoming = (msg.progress && typeof msg.progress === 'object') ? msg.progress : {};
      if (msg.replace) {
        progress = incoming;
      } else {
        for (const [labId, val] of Object.entries(incoming)) {
          const prev = progress[labId] || { bestPct: 0, passed: false };
          const nextPct = Math.max(Number(prev.bestPct) || 0, Number(val?.bestPct) || 0);
          progress[labId] = {
            bestPct: nextPct,
            passed: Boolean(prev.passed || val?.passed || nextPct >= 100)
          };
        }
      }
      saveProgress({ fromCloud: true });
      renderSidebar();
    } else if (msg.type === 'SET_FULLSCREEN_STATE' && btnToggleFullscreen) {
      btnToggleFullscreen.textContent = msg.active ? '✕' : '⛶';
      btnToggleFullscreen.title = msg.active ? "To'liq ekrandan chiqish (Esc)" : "To'liq ekran";
    }
  });

  window.addEventListener('beforeunload', saveCurrentLabSession);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveCurrentLabSession();
  });

  // Boot
  let savedMode = 'practice';
  try {
    const m = localStorage.getItem(MODE_STORAGE_KEY);
    if (m === 'exam' || m === 'practice') savedMode = m;
  } catch {}
  let startIdx = 0;
  try {
    const lastId = localStorage.getItem(LAST_LAB_KEY);
    if (lastId) {
      const found = CCNA_LABS.findIndex(l => l.id === lastId);
      if (found >= 0) startIdx = found;
    }
  } catch {}
  setMode(savedMode);
  loadLab(startIdx, { skipSavePrev: true });
  initCustomImages();
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'SIM_READY' }, '*');
  }
})();
