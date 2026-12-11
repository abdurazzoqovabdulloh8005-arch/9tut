// ============================================================
// All 14 Classic CCNA 200-301 Lab Sims (Exact 9tut PDF Match)
// ============================================================

(function (global) {
  'use strict';

  function hasAclRule(dev, aclName, regex) {
    const acl = dev.acls[aclName];
    if (!acl) return false;
    return acl.entries.some(e => regex.test(e.toLowerCase()));
  }

  function hasVlan(dev, id, nameRegex) {
    const v = dev.vlans[id];
    if (!v) return false;
    if (!nameRegex) return true;
    return nameRegex.test(v.name);
  }

  function hasAllowedVlan(str, vid) {
    if (!str || str === 'all') return false;
    const tokens = str.replace(/\s+/g, '').split(',');
    for (const tok of tokens) {
      if (tok.includes('-')) {
        const [a, b] = tok.split('-').map(Number);
        if (vid >= a && vid <= b) return true;
      } else if (Number(tok) === vid) {
        return true;
      }
    }
    return false;
  }

  const CCNA_LABS = [
    // ==================== 1. VLAN AND TRUNKING CONFIGURATION SIM ====================
    {
      id: 'vlan-trunking',
      num: 1,
      title: 'VLAN and Trunking Configuration Sim',
      category: '1. Switching',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-vlan-trunking.jpg',
      scenario: 'Configure VLAN 110 (MARKETING) and VLAN 210 (FINANCE) on Sw1, Sw2, and Sw3 as needed. Assign PC ports as access ports (Sw1 E0/1 -> 210, Sw2 E0/1 -> 110, Sw3 E0/0 -> 110, Sw3 E0/1 -> 210). Configure E0/2 (Sw1–Sw2) as 802.1Q trunk allowing only VLAN 210, and E0/3 (Sw2–Sw3) allowing only VLANs 110 and 210.',
      scenarioUz: 'Sw1, Sw2, Sw3 da VLAN 110 (MARKETING) va 210 (FINANCE) yarating (Sw2 da ham 210 bo‘lsin!), PC portlarini access qiling, E0/2 trunkga faqat 210, E0/3 trunkga faqat 110,210 ruxsat bering.',
      topology: {
        zones: [{ x: 14, y: 8, w: 572, h: 204, label: 'VLAN 110: MARKETING · VLAN 210: FINANCE', color: '#38bdf8' }],
        nodes: [
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'E0/1: V210', x: 100, y: 62 },
          { id: 'Sw2', type: 'switch', label: 'Sw2', sub: 'E0/1: V110', x: 265, y: 62 },
          { id: 'Sw3', type: 'switch', label: 'Sw3', sub: 'E0/0: 110 | E0/1: 210', x: 465, y: 62 },
          { id: 'PC5', type: 'pc', label: 'PC5', sub: 'V210 · .3.1', x: 100, y: 172 },
          { id: 'PC3', type: 'pc', label: 'PC3', sub: 'V110 · .2.1', x: 265, y: 172 },
          { id: 'PC4', type: 'pc', label: 'PC4', sub: 'V110 · .2.2', x: 400, y: 172 },
          { id: 'PC6', type: 'pc', label: 'PC6', sub: 'V210 · .3.2', x: 530, y: 172 }
        ],
        links: [
          { from: 'Sw1', to: 'Sw2', fromPort: 'e0/2', toPort: 'e0/2', label: 'Trunk 210', style: 'trunk' },
          { from: 'Sw2', to: 'Sw3', fromPort: 'e0/3', toPort: 'e0/3', label: 'Trunk 110,210', style: 'trunk' },
          { from: 'Sw1', to: 'PC5', fromPort: 'e0/1', label: '' },
          { from: 'Sw2', to: 'PC3', fromPort: 'e0/1', label: '' },
          { from: 'Sw3', to: 'PC4', fromPort: 'e0/0', label: '' },
          { from: 'Sw3', to: 'PC6', fromPort: 'e0/1', label: '' }
        ]
      },
      devices: [
        { id: 'Sw1', hostname: 'Sw1', type: 'switch', interfaces: { 'Ethernet0/1': {}, 'Ethernet0/2': {} } },
        { id: 'Sw2', hostname: 'Sw2', type: 'switch', interfaces: { 'Ethernet0/1': {}, 'Ethernet0/2': {}, 'Ethernet0/3': {} } },
        { id: 'Sw3', hostname: 'Sw3', type: 'switch', interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/3': {} } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure VLAN 110 (MARKETING) on Sw2 & Sw3, and VLAN 210 (FINANCE) on Sw1, Sw2, & Sw3, and assign PC access ports.',
          hintUz: 'Sw1: vlan 210 FINANCE, e0/1->210; Sw2: vlan 110 MARKETING & 210 FINANCE, e0/1->110; Sw3: vlan 110 & 210, e0/0->110, e0/1->210.',
          check: d => hasVlan(d.Sw1, 210, /^finance$/i) && hasVlan(d.Sw2, 110, /^marketing$/i) && hasVlan(d.Sw2, 210, /^finance$/i) &&
                      hasVlan(d.Sw3, 110, /^marketing$/i) && hasVlan(d.Sw3, 210, /^finance$/i) &&
                      d.Sw1.interfaces['Ethernet0/1']?.mode === 'access' && d.Sw1.interfaces['Ethernet0/1']?.accessVlan === 210 &&
                      d.Sw2.interfaces['Ethernet0/1']?.mode === 'access' && d.Sw2.interfaces['Ethernet0/1']?.accessVlan === 110 &&
                      d.Sw3.interfaces['Ethernet0/0']?.mode === 'access' && d.Sw3.interfaces['Ethernet0/0']?.accessVlan === 110 &&
                      d.Sw3.interfaces['Ethernet0/1']?.mode === 'access' && d.Sw3.interfaces['Ethernet0/1']?.accessVlan === 210
        },
        {
          id: 't2',
          text: '2. Configure E0/2 on Sw1 and Sw2 as 802.1Q trunks permitting ONLY VLAN 210.',
          hintUz: 'Sw1 & Sw2: int e0/2 -> sw t e dot1q -> sw m t -> sw t a v 210',
          check: d => [d.Sw1, d.Sw2].every(s => { const i = s.interfaces['Ethernet0/2']; return i && i.mode === 'trunk' && hasAllowedVlan(i.allowedVlans, 210) && !hasAllowedVlan(i.allowedVlans, 110); })
        },
        {
          id: 't3',
          text: '3. Configure E0/3 on Sw2 and Sw3 as 802.1Q trunks permitting ONLY VLANs 110 and 210.',
          hintUz: 'Sw2 & Sw3: int e0/3 -> sw t e dot1q -> sw m t -> sw t a v 110,210',
          check: d => [d.Sw2, d.Sw3].every(s => { const i = s.interfaces['Ethernet0/3']; return i && i.mode === 'trunk' && hasAllowedVlan(i.allowedVlans, 110) && hasAllowedVlan(i.allowedVlans, 210) && !hasAllowedVlan(i.allowedVlans, 1); })
        },
        {
          id: 't4',
          text: '4. Save configurations on Sw1, Sw2, and Sw3.',
          hintUz: 'copy running-config startup-config',
          check: d => d.Sw1.saved && d.Sw2.saved && d.Sw3.saved && d.Sw1.dirty && d.Sw2.dirty && d.Sw3.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Sw2 da PC VLAN 210 bo‘lmasa ham, Sw2 bazasida "vlan 210 name FINANCE" yaratish SHART (aks holda PC5 ↔ PC6 o‘tmaydi)!',
          'Sw1–Sw2 (E0/2) da faqat 210, Sw2–Sw3 (E0/3) da 110,210 ruxsat etiladi.'
        ],
        commands: `! === Sw1 ===\nenable\nconfigure terminal\nvlan 210\n name FINANCE\nexit\ninterface e0/1\n switchport mode access\n switchport access vlan 210\ninterface e0/2\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 210\nend\ncopy running-config startup-config\n\n! === Sw2 ===\nenable\nconfigure terminal\nvlan 110\n name MARKETING\nvlan 210\n name FINANCE\nexit\ninterface e0/1\n switchport mode access\n switchport access vlan 110\ninterface e0/2\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 210\ninterface e0/3\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 110,210\nend\ncopy running-config startup-config\n\n! === Sw3 ===\nenable\nconfigure terminal\nvlan 110\n name MARKETING\nvlan 210\n name FINANCE\nexit\ninterface e0/0\n switchport mode access\n switchport access vlan 110\ninterface e0/1\n switchport mode access\n switchport access vlan 210\ninterface e0/3\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 110,210\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 2. VOICE VLAN CONFIGURATION SIM ====================
    {
      id: 'voice-vlan',
      num: 2,
      title: 'Voice VLAN Configuration Sim',
      category: '1. Switching',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-voice-vlan.jpg',
      scenario: '1. Configure VLAN 100 (Compute) and VLAN 200 (Telephony) where required. 2. Configure SW2 E0/1 to use existing VLAN "Available" (check via "show vlan" -> VLAN 99). 3. Configure E0/0 between SW1 and SW2 as access ports in VLAN 100. 4. Configure SW1 E0/1 with Data VLAN 100 and Voice VLAN 200. 5. Disable CDP on SW2 E0/1 only.',
      scenarioUz: 'SW1 da VLAN 100 (Compute) + 200 (Telephony), SW2 da VLAN 100 (Compute). SW2 E0/1 -> mavjud VLAN "Available" (99) + no cdp enable; E0/0 ikkala switchda access VLAN 100; SW1 E0/1 -> Data 100 + Voice 200.',
      topology: {
        zones: [{ x: 20, y: 10, w: 560, h: 200, label: 'VLAN 100: Compute · VLAN 200: Telephony · Existing VLAN 99: Available', color: '#38bdf8' }],
        nodes: [
          { id: 'SW1', type: 'switch', label: 'SW1', sub: 'E0/1: V100 + V200', x: 145, y: 62 },
          { id: 'SW2', type: 'switch', label: 'SW2', sub: 'E0/1: Available + no cdp', x: 465, y: 62 },
          { id: 'PHONE', type: 'phone', label: 'IP Phone', sub: 'VLAN 200', x: 105, y: 172 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'VLAN 100', x: 255, y: 172 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'VLAN "Available" (99)', x: 465, y: 172 }
        ],
        links: [
          { from: 'SW1', to: 'SW2', fromPort: 'e0/0', toPort: 'e0/0', label: 'Access VLAN 100', style: 'trunk' },
          { from: 'SW1', to: 'PHONE', fromPort: 'e0/1', label: 'V200' },
          { from: 'PHONE', to: 'PC1', label: 'V100' },
          { from: 'SW2', to: 'PC2', fromPort: 'e0/1', label: 'V99 · no cdp', style: 'danger' }
        ]
      },
      devices: [
        { id: 'SW1', hostname: 'SW1', type: 'switch', cdpRun: true, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {} } },
        { id: 'SW2', hostname: 'SW2', type: 'switch', cdpRun: true, vlans: { 99: { name: 'Available' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': { cdpEnable: true } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure VLAN 100 (Compute) on SW1 & SW2, and VLAN 200 (Telephony) on SW1.',
          hintUz: 'SW1: vlan 100 Compute, vlan 200 Telephony; SW2: vlan 100 Compute.',
          check: d => hasVlan(d.SW1, 100, /^compute$/i) && hasVlan(d.SW1, 200, /^telephony$/i) && hasVlan(d.SW2, 100, /^compute$/i)
        },
        {
          id: 't2',
          text: '2. Configure SW2 E0/1 as access port in existing VLAN "Available" (check "show vlan" -> VLAN 99).',
          hintUz: 'SW2: show vlan -> 99 Available. int e0/1 -> switchport mode access -> switchport access vlan 99',
          check: d => d.SW2.interfaces['Ethernet0/1']?.mode === 'access' && d.SW2.interfaces['Ethernet0/1']?.accessVlan === 99
        },
        {
          id: 't3',
          text: '3. Configure E0/0 on BOTH SW1 and SW2 as access ports in VLAN 100.',
          hintUz: 'SW1 & SW2: int e0/0 -> switchport mode access -> switchport access vlan 100',
          check: d => [d.SW1, d.SW2].every(s => s.interfaces['Ethernet0/0']?.mode === 'access' && s.interfaces['Ethernet0/0']?.accessVlan === 100)
        },
        {
          id: 't4',
          text: '4. Configure SW1 E0/1 with Data VLAN 100 and Voice VLAN 200, and disable CDP on SW2 E0/1 only.',
          hintUz: 'SW1 int e0/1: sw m a, sw a v 100, sw v v 200; SW2 int e0/1: no cdp enable',
          check: d => d.SW1.interfaces['Ethernet0/1']?.mode === 'access' && d.SW1.interfaces['Ethernet0/1']?.accessVlan === 100 && d.SW1.interfaces['Ethernet0/1']?.voiceVlan === 200 &&
                      d.SW2.cdpRun === true && d.SW2.interfaces['Ethernet0/1']?.cdpEnable === false
        },
        {
          id: 't5',
          text: '5. Save configurations on both SW1 and SW2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.SW1.saved && d.SW2.saved && d.SW1.dirty && d.SW2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'SW1–SW2 (E0/0) orasida trunk EMAS, shart bo‘yicha ACCESS port (VLAN 100) sozlanadi!',
          'SW2 da "show vlan" yozib "Available" VLAN raqami 99 ekanini ko‘rasiz.'
        ],
        commands: `! === SW1 ===\nenable\nconfigure terminal\nvlan 100\n name Compute\nvlan 200\n name Telephony\nexit\ninterface e0/0\n switchport mode access\n switchport access vlan 100\ninterface e0/1\n switchport mode access\n switchport access vlan 100\n switchport voice vlan 200\nend\ncopy running-config startup-config\n\n! === SW2 ===\nenable\nconfigure terminal\nvlan 100\n name Compute\nexit\ninterface e0/0\n switchport mode access\n switchport access vlan 100\ninterface e0/1\n switchport mode access\n switchport access vlan 99\n no cdp enable\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 3. VLAN AND CDP SIM ====================
    {
      id: 'vlan-cdp',
      num: 3,
      title: 'VLAN and CDP Sim',
      category: '1. Switching',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-vlan-cdp.jpg',
      scenario: 'R1 is pre-configured. 1. Configure VLAN 30 (PC3) with name "SALES" on SW-2. 2. Configure SW-2 E0/2 (Server1 -> VLAN 20) and E0/3 (PC3 -> VLAN 30) as access ports. 3. Ensure R1 discovers SW-1 via CDP on E0/0, and NO other device can discover SW-1 (disable CDP on E0/1 and E0/2).',
      scenarioUz: 'SW-2 da VLAN 30 (SALES), E0/2 (Server1 -> VLAN 20), E0/3 (PC3 -> VLAN 30) access qiling. SW-1 da CDP faqat R1 tomonida (E0/0) ishlasin, E0/1 va E0/2 da o‘chiring.',
      topology: {
        zones: [{ x: 25, y: 10, w: 550, h: 200, label: 'SW-1: CDP only on E0/0 · SW-2: Server1 (V20) & PC3 (V30 SALES)', color: '#22c55e' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1 (Locked)', sub: 'CDP Peer', x: 300, y: 36 },
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'E0/0 CDP | E0/1-2 No CDP', x: 155, y: 108 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'E0/2 V20 | E0/3 V30', x: 445, y: 108 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'Default · .10.1.10', x: 155, y: 182 },
          { id: 'SRV1', type: 'server', label: 'Server1', sub: 'V20 · .20.1.10', x: 360, y: 182 },
          { id: 'PC3', type: 'pc', label: 'PC3', sub: 'V30 SALES · .30.1.10', x: 515, y: 182 }
        ],
        links: [
          { from: 'R1', to: 'SW-1', fromPort: 'e0/0', toPort: 'e0/0', label: 'CDP ON', style: 'trunk' },
          { from: 'R1', to: 'SW-2', fromPort: 'e0/1', toPort: 'e0/0', label: '' },
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/1', toPort: 'e0/1', label: 'No CDP', style: 'danger' },
          { from: 'SW-1', to: 'PC1', fromPort: 'e0/2', label: 'No CDP', style: 'danger' },
          { from: 'SW-2', to: 'SRV1', fromPort: 'e0/2', label: '' },
          { from: 'SW-2', to: 'PC3', fromPort: 'e0/3', label: '' }
        ]
      },
      devices: [
        { id: 'SW-1', hostname: 'SW-1', type: 'switch', cdpRun: false, interfaces: { 'Ethernet0/0': { mode: 'trunk', cdpEnable: true }, 'Ethernet0/1': { mode: 'trunk', cdpEnable: true }, 'Ethernet0/2': { mode: 'access', cdpEnable: true } } },
        { id: 'SW-2', hostname: 'SW-2', type: 'switch', vlans: { 20: { name: 'VLAN0020' } }, interfaces: { 'Ethernet0/0': { mode: 'trunk' }, 'Ethernet0/1': { mode: 'trunk' }, 'Ethernet0/2': {}, 'Ethernet0/3': {} } }
      ],
      tasks: [
        { id: 't1', text: '1. Configure VLAN 30 with the name "SALES" on SW-2.', hintUz: 'SW-2: vlan 30 -> name SALES -> exit', check: d => hasVlan(d['SW-2'], 30, /^sales$/i) },
        { id: 't2', text: '2. Configure SW-2 E0/2 (Server1 -> VLAN 20) and E0/3 (PC3 -> VLAN 30) as access ports.', hintUz: 'SW-2: int e0/2 sw m a + sw a v 20; int e0/3 sw m a + sw a v 30', check: d => d['SW-2'].interfaces['Ethernet0/2']?.mode === 'access' && d['SW-2'].interfaces['Ethernet0/2']?.accessVlan === 20 && d['SW-2'].interfaces['Ethernet0/3']?.mode === 'access' && d['SW-2'].interfaces['Ethernet0/3']?.accessVlan === 30 },
        { id: 't3', text: '3. On SW-1, enable CDP globally and on E0/0, and disable CDP on E0/1 and E0/2.', hintUz: 'SW-1: cdp run; int e0/0 -> cdp enable; int range e0/1 - 2 -> no cdp enable', check: d => d['SW-1'].cdpRun === true && d['SW-1'].interfaces['Ethernet0/0']?.cdpEnable === true && d['SW-1'].interfaces['Ethernet0/1']?.cdpEnable === false && d['SW-1'].interfaces['Ethernet0/2']?.cdpEnable === false },
        { id: 't4', text: '4. Save configurations on SW-1 and SW-2.', hintUz: 'copy running-config startup-config', check: d => d['SW-1'].saved && d['SW-2'].saved && d['SW-1'].dirty && d['SW-2'].dirty }
      ],
      cheatSheet: {
        trapsUz: ['SW-1 da CDP ni global yoqib (cdp run), faqat E0/1 va E0/2 da o‘chiring (no cdp enable).'],
        commands: `! === SW-2 ===\nenable\nconfigure terminal\nvlan 30\n name SALES\nexit\ninterface e0/2\n switchport mode access\n switchport access vlan 20\ninterface e0/3\n switchport mode access\n switchport access vlan 30\nend\ncopy running-config startup-config\n\n! === SW-1 ===\nenable\nconfigure terminal\ncdp run\ninterface e0/0\n cdp enable\ninterface range e0/1 - 2\n no cdp enable\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 4. VLAN & LLDP SIM ====================
    {
      id: 'vlan-lldp',
      num: 4,
      title: 'VLAN & LLDP Sim',
      category: '1. Switching',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-vlan-lldp.jpg',
      scenario: '1. Configure SW-1 with VLAN 35 (SALES) and SW-2 with VLAN 39 (MARKETING). 2. Configure SW-1 E0/2 (PC1 -> VLAN 35) and SW-2 E0/2 (PC2 -> VLAN 39) as access ports. 3. Enable LLDP globally on SW-1 and SW-2, and disable LLDP (transmit & receive) on SW-1 E0/2.',
      scenarioUz: 'SW-1 da VLAN 35 (SALES) + E0/2 access 35, SW-2 da VLAN 39 (MARKETING) + E0/2 access 39. Ikkala switchda "lldp run", SW-1 E0/2 da "no lldp transmit" va "no lldp receive".',
      topology: {
        zones: [{ x: 25, y: 10, w: 550, h: 200, label: 'LLDP Global ON · SW-1: V35 SALES (E0/2 No LLDP) · SW-2: V39 MARKETING', color: '#38bdf8' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1 (Locked)', sub: 'E0/0.35 | E0/1.39', x: 300, y: 36 },
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'V35 SALES · lldp run', x: 155, y: 108 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'V39 MARKETING · lldp run', x: 445, y: 108 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V35 · 10.35.1.99', x: 155, y: 182 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V39 · 10.39.1.99', x: 445, y: 182 }
        ],
        links: [
          { from: 'R1', to: 'SW-1', fromPort: 'e0/0', toPort: 'e0/0', label: '' },
          { from: 'R1', to: 'SW-2', fromPort: 'e0/1', toPort: 'e0/0', label: '' },
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/1', toPort: 'e0/1', label: 'LLDP', style: 'trunk' },
          { from: 'SW-1', to: 'PC1', fromPort: 'e0/2', label: 'No LLDP tx/rx', style: 'warn' },
          { from: 'SW-2', to: 'PC2', fromPort: 'e0/2', label: 'VLAN 39' }
        ]
      },
      devices: [
        { id: 'SW-1', hostname: 'SW-1', type: 'switch', lldpRun: false, lldpNeighbors: [{ deviceId: 'SW-2', localInt: 'E0/1', capability: 'B', portId: 'E0/1', ip: '' }], interfaces: { 'Ethernet0/0': { mode: 'trunk' }, 'Ethernet0/1': { mode: 'trunk' }, 'Ethernet0/2': { lldpTransmit: true, lldpReceive: true } } },
        { id: 'SW-2', hostname: 'SW-2', type: 'switch', lldpRun: false, lldpNeighbors: [{ deviceId: 'SW-1', localInt: 'E0/1', capability: 'B', portId: 'E0/1', ip: '' }], interfaces: { 'Ethernet0/0': { mode: 'trunk' }, 'Ethernet0/1': { mode: 'trunk' }, 'Ethernet0/2': {} } }
      ],
      tasks: [
        { id: 't1', text: '1. Configure SW-1 with VLAN 35 (SALES) and SW-2 with VLAN 39 (MARKETING).', hintUz: 'SW-1: vlan 35 name SALES; SW-2: vlan 39 name MARKETING', check: d => hasVlan(d['SW-1'], 35, /^SALES$/) && hasVlan(d['SW-2'], 39, /^MARKETING$/) },
        { id: 't2', text: '2. Configure SW-1 E0/2 (PC1 -> VLAN 35) and SW-2 E0/2 (PC2 -> VLAN 39) as access ports.', hintUz: 'SW-1 int e0/2: sw m a + sw a v 35; SW-2 int e0/2: sw m a + sw a v 39', check: d => d['SW-1'].interfaces['Ethernet0/2']?.mode === 'access' && d['SW-1'].interfaces['Ethernet0/2']?.accessVlan === 35 && d['SW-2'].interfaces['Ethernet0/2']?.mode === 'access' && d['SW-2'].interfaces['Ethernet0/2']?.accessVlan === 39 },
        { id: 't3', text: '3. Enable LLDP globally on both SW-1 and SW-2, and disable LLDP (no lldp transmit & no lldp receive) on SW-1 E0/2.', hintUz: 'SW-1 & SW-2: lldp run; SW-1 int e0/2: no lldp transmit + no lldp receive', check: d => d['SW-1'].lldpRun && d['SW-2'].lldpRun && d['SW-1'].interfaces['Ethernet0/2']?.lldpTransmit === false && d['SW-1'].interfaces['Ethernet0/2']?.lldpReceive === false },
        { id: 't4', text: '4. Save configurations on SW-1 and SW-2.', hintUz: 'copy running-config startup-config', check: d => d['SW-1'].saved && d['SW-2'].saved && d['SW-1'].dirty && d['SW-2'].dirty }
      ],
      cheatSheet: {
        trapsUz: ['SW-1 E0/2 (PC1) da ham "no lldp transmit", ham "no lldp receive" yozing.'],
        commands: `! === SW-1 ===\nenable\nconfigure terminal\nvlan 35\n name SALES\nexit\ninterface e0/2\n switchport mode access\n switchport access vlan 35\n no lldp transmit\n no lldp receive\nexit\nlldp run\nend\ncopy running-config startup-config\n\n! === SW-2 ===\nenable\nconfigure terminal\nvlan 39\n name MARKETING\nexit\ninterface e0/2\n switchport mode access\n switchport access vlan 39\nexit\nlldp run\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 5. LACP CONFIGURATION SIM ====================
    {
      id: 'lacp-config',
      num: 5,
      title: 'LACP Configuration Sim',
      category: '2. EtherChannel',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-lacp.jpg',
      scenario: '1. Configure LACP EtherChannel 44 between SW1 and SW2 using E0/0 and E0/1 (matching LACP mode on both ends -> active). 2. Configure Port-channel 44 as an 802.1Q trunk. 3. Set VLAN "MONITORING" (check via "show vlan" -> VLAN 746) as the untagged (native) VLAN.',
      scenarioUz: 'SW1 va SW2 da E0/0-1 portlarida LACP Po44 (ikkala tomon active), 802.1Q trunk va "MONITORING" VLANini (show vlan -> 746) Native VLAN qiling.',
      topology: {
        zones: [{ x: 45, y: 16, w: 510, h: 188, label: 'LACP Port-channel 44 · 802.1Q Trunk · Native VLAN 746 (MONITORING)', color: '#00bceb' }],
        nodes: [
          { id: 'SW1', type: 'switch', label: 'SW1', sub: 'Po44 Active', x: 160, y: 112 },
          { id: 'SW2', type: 'switch', label: 'SW2', sub: 'Po44 Active', x: 440, y: 112 }
        ],
        links: [{ from: 'SW1', to: 'SW2', fromPort: 'e0/0-1', toPort: 'e0/0-1', label: 'Po44 (Native 746)', style: 'bundle' }]
      },
      devices: [
        { id: 'SW1', hostname: 'SW1', type: 'switch', vlans: { 746: { name: 'MONITORING' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {} } },
        { id: 'SW2', hostname: 'SW2', type: 'switch', vlans: { 746: { name: 'MONITORING' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {} } }
      ],
      tasks: [
        { id: 't1', text: '1. Bundle E0/0 and E0/1 into LACP channel-group 44 mode active on both SW1 and SW2.', hintUz: 'SW1 & SW2: int range e0/0 - 1 -> channel-group 44 mode active', check: d => [d.SW1, d.SW2].every(s => ['Ethernet0/0', 'Ethernet0/1'].every(p => s.interfaces[p]?.channelGroup?.id === 44 && s.interfaces[p]?.channelGroup?.mode === 'active')) },
        { id: 't2', text: '2. Configure Port-channel 44 as an 802.1Q trunk with Native VLAN 746 (MONITORING) on both switches.', hintUz: 'int po44 -> switchport trunk encapsulation dot1q -> switchport mode trunk -> switchport trunk native vlan 746', check: d => [d.SW1, d.SW2].every(s => s.interfaces['Port-channel44']?.trunkEncap === 'dot1q' && s.interfaces['Port-channel44']?.mode === 'trunk' && s.interfaces['Port-channel44']?.nativeVlan === 746) },
        { id: 't3', text: '3. Save configurations on both SW1 and SW2.', hintUz: 'copy running-config startup-config', check: d => d.SW1.saved && d.SW2.saved && d.SW1.dirty && d.SW2.dirty }
      ],
      cheatSheet: {
        trapsUz: ['"show vlan" bilan MONITORING VLAN raqami 746 ekanini ko‘rasiz. Mode "active" ikkala tomonda bir xil bo‘lishi kerak!'],
        commands: `! === SW1 & SW2 ===\nenable\nconfigure terminal\ninterface range e0/0 - 1\n channel-group 44 mode active\n no shutdown\nexit\ninterface port-channel 44\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk native vlan 746\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 6. ISL TRUNKING AND LACP SIM ====================
    {
      id: 'isl-lacp',
      num: 6,
      title: 'ISL Trunking and LACP Sim',
      category: '2. EtherChannel',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-isl-lacp.jpg',
      scenario: 'VLANs 35 and 45 are pre-configured. 1. Configure SW-1 & SW-2 E0/0–1 as 802.1Q trunks allowing all VLANs. 2. Configure inter-switch links (SW-1 E0/2, SW-2 E0/2, SW-3 E0/0–1) as 802.1Q trunks with Native VLAN 35. 3. Bundle SW-1 (active) & SW-2 (passive) E0/0–1 into LACP Po12.',
      scenarioUz: 'SW-1/SW-2 E0/0–1 da 802.1Q trunk + LACP Po12 (SW-1 active, SW-2 passive). SW-1 E0/2, SW-2 E0/2, SW-3 E0/0–1 da 802.1Q trunk + Native VLAN 35.',
      topology: {
        zones: [{ x: 35, y: 10, w: 530, h: 200, label: 'Po12: SW-1 Active / SW-2 Passive · Inter-Switch Links: Native VLAN 35', color: '#a78bfa' }],
        nodes: [
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'Po12 Active', x: 145, y: 58 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'Po12 Passive', x: 455, y: 58 },
          { id: 'SW-3', type: 'switch', label: 'SW-3', sub: 'E0/0-1 Native 35', x: 300, y: 170 }
        ],
        links: [
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/0-1', toPort: 'e0/0-1', label: 'Po12 (802.1Q)', style: 'bundle' },
          { from: 'SW-1', to: 'SW-3', fromPort: 'e0/2', toPort: 'e0/0', label: 'Native 35' },
          { from: 'SW-2', to: 'SW-3', fromPort: 'e0/2', toPort: 'e0/1', label: 'Native 35' }
        ]
      },
      devices: [
        { id: 'SW-1', hostname: 'SW-1', type: 'switch', vlans: { 35: { name: 'V35' }, 45: { name: 'V45' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/2': {} } },
        { id: 'SW-2', hostname: 'SW-2', type: 'switch', vlans: { 35: { name: 'V35' }, 45: { name: 'V45' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/2': {} } },
        { id: 'SW-3', hostname: 'SW-3', type: 'switch', vlans: { 35: { name: 'V35' }, 45: { name: 'V45' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {} } }
      ],
      tasks: [
        { id: 't1', text: '1. Configure SW-1 and SW-2 E0/0–1 as 802.1Q trunks allowing all VLANs, bundled into Po12 (SW-1 active, SW-2 passive).', hintUz: 'SW-1: int range e0/0-1 -> sw t e dot1q -> sw m t -> channel-group 12 mode active; SW-2: mode passive', check: d => ['Ethernet0/0', 'Ethernet0/1'].every(p => d['SW-1'].interfaces[p]?.trunkEncap === 'dot1q' && d['SW-1'].interfaces[p]?.mode === 'trunk' && d['SW-1'].interfaces[p]?.channelGroup?.id === 12 && d['SW-1'].interfaces[p]?.channelGroup?.mode === 'active' && d['SW-2'].interfaces[p]?.trunkEncap === 'dot1q' && d['SW-2'].interfaces[p]?.mode === 'trunk' && d['SW-2'].interfaces[p]?.channelGroup?.id === 12 && d['SW-2'].interfaces[p]?.channelGroup?.mode === 'passive') },
        { id: 't2', text: '2. Configure SW-1 E0/2, SW-2 E0/2, and SW-3 E0/0–1 as 802.1Q trunks with Native VLAN 35.', hintUz: 'sw t e dot1q -> sw m t -> sw t n v 35', check: d => d['SW-1'].interfaces['Ethernet0/2']?.mode === 'trunk' && d['SW-1'].interfaces['Ethernet0/2']?.nativeVlan === 35 && d['SW-2'].interfaces['Ethernet0/2']?.mode === 'trunk' && d['SW-2'].interfaces['Ethernet0/2']?.nativeVlan === 35 && ['Ethernet0/0', 'Ethernet0/1'].every(p => d['SW-3'].interfaces[p]?.mode === 'trunk' && d['SW-3'].interfaces[p]?.nativeVlan === 35) },
        { id: 't3', text: '3. Save configurations on SW-1, SW-2, and SW-3.', hintUz: 'copy running-config startup-config', check: d => ['SW-1', 'SW-2', 'SW-3'].every(id => d[id].saved && d[id].dirty) }
      ],
      cheatSheet: {
        trapsUz: ['Nomida "ISL" bo‘lsa ham, bu "Inter-Switch Link" degani — 802.1Q (dot1q) + Native VLAN 35 ishlatiladi!'],
        commands: `! === SW-1 ===\nenable\nconfigure terminal\ninterface range e0/0 - 1\n switchport trunk encapsulation dot1q\n switchport mode trunk\n channel-group 12 mode active\ninterface e0/2\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk native vlan 35\nend\ncopy running-config startup-config\n\n! === SW-2 ===\nenable\nconfigure terminal\ninterface range e0/0 - 1\n switchport trunk encapsulation dot1q\n switchport mode trunk\n channel-group 12 mode passive\ninterface e0/2\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk native vlan 35\nend\ncopy running-config startup-config\n\n! === SW-3 ===\nenable\nconfigure terminal\ninterface range e0/0 - 1\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk native vlan 35\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 7. STATIC ROUTING CONFIGURATION SIM 3 ====================
    {
      id: 'static-routing-3',
      num: 7,
      title: 'Static Routing Configuration Sim 3',
      category: '3. Routing',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-static-3.jpg',
      scenario: 'R3 and R4 are inaccessible. 1. On R1, configure a host route preferring R2 (10.0.12.2) for Server 10.0.41.10/32 only. 2. On R2, configure a default route to ISP (209.165.200.225). 3. On R1, configure R4 LAN 10.0.41.0/24 preferring R3 (10.0.13.3) as primary and R2 (10.0.12.2) as floating backup (AD 254).',
      scenarioUz: 'R1 da faqat Server (10.0.41.10/32) ga R2 orqali host route; R2 da ISP ga default route; R1 da LAN (10.0.41.0/24) ga R3 asosiy va R2 zaxira (AD 254) marshrut.',
      topology: {
        zones: [{ x: 25, y: 10, w: 550, h: 200, label: 'ISP: 209.165.200.225 · Server: 10.0.41.10/32 · LAN: 10.0.41.0/24', color: '#38bdf8' }],
        nodes: [
          { id: 'ISP', type: 'cloud', label: 'ISP', sub: '209.165.200.225', x: 515, y: 36 },
          { id: 'R1', type: 'router', label: 'R1', sub: 'e0/0 .12.1 | e0/1 .13.1', x: 135, y: 80 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'e0/0 .12.2 | e0/2 .226', x: 385, y: 80 },
          { id: 'R3', type: 'router', label: 'R3 (Locked)', sub: 'e0/0 10.0.13.3', x: 135, y: 170 },
          { id: 'R4', type: 'router', label: 'R4 (Locked)', sub: '10.0.41.0/24', x: 385, y: 170 },
          { id: 'SRV', type: 'server', label: 'Server', sub: '10.0.41.10', x: 525, y: 170 }
        ],
        links: [
          { from: 'R2', to: 'ISP', fromPort: 'e0/2', label: '.224/27', style: 'trunk' },
          { from: 'R1', to: 'R2', fromPort: 'e0/0', toPort: 'e0/0', label: '10.0.12.0/30' },
          { from: 'R1', to: 'R3', fromPort: 'e0/1', toPort: 'e0/0', label: '10.0.13.0/27', style: 'warn' },
          { from: 'R2', to: 'R4', fromPort: 'e0/1', toPort: 'e0/0', label: '' },
          { from: 'R3', to: 'R4', fromPort: 'e0/1', toPort: 'e0/1', label: '' },
          { from: 'R4', to: 'SRV', fromPort: 'e0/2', label: '' }
        ]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', interfaces: { 'Ethernet0/0': { ip: '10.0.12.1', mask: '255.255.255.252' }, 'Ethernet0/1': { ip: '10.0.13.1', mask: '255.255.255.224' } } },
        { id: 'R2', hostname: 'R2', type: 'router', interfaces: { 'Ethernet0/0': { ip: '10.0.12.2', mask: '255.255.255.252' }, 'Ethernet0/1': { ip: '10.0.24.2', mask: '255.255.255.248' }, 'Ethernet0/2': { ip: '209.165.200.226', mask: '255.255.255.224' } } }
      ],
      tasks: [
        { id: 't1', text: '1. On R1, configure host route to Server 10.0.41.10/32 via R2 (10.0.12.2).', hintUz: 'R1: ip route 10.0.41.10 255.255.255.255 10.0.12.2', check: d => d.R1.ipRoutes.some(r => r.dest === '10.0.41.10' && r.mask === '255.255.255.255' && r.nextHop === '10.0.12.2') },
        { id: 't2', text: '2. On R2, configure default route to ISP (209.165.200.225).', hintUz: 'R2: ip route 0.0.0.0 0.0.0.0 209.165.200.225', check: d => d.R2.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && r.nextHop === '209.165.200.225') },
        { id: 't3', text: '3. On R1, configure R4 LAN 10.0.41.0/24 primary via R3 (10.0.13.3) and floating backup via R2 (10.0.12.2, AD > 1 e.g. 254).', hintUz: 'R1: ip route 10.0.41.0 255.255.255.0 10.0.13.3; ip route 10.0.41.0 255.255.255.0 10.0.12.2 254', check: d => d.R1.ipRoutes.some(r => r.dest === '10.0.41.0' && r.mask === '255.255.255.0' && r.nextHop === '10.0.13.3' && (!r.ad || r.ad === 1)) && d.R1.ipRoutes.some(r => r.dest === '10.0.41.0' && r.mask === '255.255.255.0' && r.nextHop === '10.0.12.2' && r.ad > 1) },
        { id: 't4', text: '4. Save configurations on R1 and R2.', hintUz: 'copy running-config startup-config', check: d => d.R1.saved && d.R2.saved && d.R1.dirty && d.R2.dirty }
      ],
      cheatSheet: {
        trapsUz: ['Server uchun /32 (255.255.255.255), LAN uchun /24 (255.255.255.0) + backup uchun AD 254!'],
        commands: `! === R1 ===\nenable\nconfigure terminal\nip route 10.0.41.10 255.255.255.255 10.0.12.2\nip route 10.0.41.0 255.255.255.0 10.0.13.3\nip route 10.0.41.0 255.255.255.0 10.0.12.2 254\nend\ncopy running-config startup-config\n\n! === R2 ===\nenable\nconfigure terminal\nip route 0.0.0.0 0.0.0.0 209.165.200.225\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 8. IPV6 STATIC ROUTING SIM ====================
    {
      id: 'ipv6-static',
      num: 8,
      title: 'IPv6 Static Routing Sim',
      category: '3. Routing',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/classic-ipv6-static.jpg',
      scenario: 'Check R2 and R3 E0/0 IPv6 addresses via "show ipv6 interface brief". 1. Configure a primary IPv6 static route on R1 to 2001:db8:41::/64 via R2 (2001:DB8:12::6). 2. Configure a floating IPv6 static route on R1 to 2001:db8:41::/64 via R3 (2001:DB8:13::8) with AD 2 (or higher).',
      scenarioUz: 'R2 va R3 da "show ipv6 interface brief" bilan next-hop manzillarni (2001:DB8:12::6 va 2001:DB8:13::8) toping, R1 da 2001:db8:41::/64 uchun asosiy va zaxira (AD 2) IPv6 marshrut yozing.',
      topology: {
        zones: [{ x: 20, y: 10, w: 560, h: 200, label: 'Server 1: 2001:DB8:41::10 (2001:DB8:41::/64)', color: '#a78bfa' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'Primary R2 | Backup R3', x: 125, y: 52 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'e0/0: DB8:12::6', x: 375, y: 52 },
          { id: 'R3', type: 'router', label: 'R3', sub: 'e0/0: DB8:13::8', x: 125, y: 166 },
          { id: 'R4', type: 'router', label: 'R4', sub: '2001:DB8:41::/64', x: 375, y: 166 },
          { id: 'SRV1', type: 'server', label: 'Server 1', sub: 'DB8:41::10', x: 525, y: 166 }
        ],
        links: [
          { from: 'R1', to: 'R2', fromPort: 'e0/0', toPort: 'e0/0', label: '2001:DB8:12::/64', style: 'trunk' },
          { from: 'R1', to: 'R3', fromPort: 'e0/1', toPort: 'e0/0', label: '2001:DB8:13::/64', style: 'dashed' },
          { from: 'R2', to: 'R4', label: 'DB8:24::/64' },
          { from: 'R3', to: 'R4', label: 'DB8:34::/64' },
          { from: 'R4', to: 'SRV1', fromPort: 'e0/2', label: '' }
        ]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { ipv6: ['2001:DB8:12::1/64'] }, 'Ethernet0/1': { ipv6: ['2001:DB8:13::1/64'] } } },
        { id: 'R2', hostname: 'R2', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { ipv6: ['2001:DB8:12::6/64'] } } },
        { id: 'R3', hostname: 'R3', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { ipv6: ['2001:DB8:13::8/64'] } } }
      ],
      tasks: [
        { id: 't1', text: '1. Configure primary IPv6 route on R1 to 2001:db8:41::/64 via R2 (2001:DB8:12::6).', hintUz: 'R2 da show ipv6 int br -> 2001:DB8:12::6. R1: ipv6 route 2001:db8:41::/64 2001:DB8:12::6', check: d => d.R1.ipv6Routes.some(r => r.prefix === '2001:DB8:41::/64' && r.nextHop === '2001:DB8:12::6' && (!r.ad || r.ad === 1)) },
        { id: 't2', text: '2. Configure floating IPv6 backup route on R1 to 2001:db8:41::/64 via R3 (2001:DB8:13::8) with AD >= 2.', hintUz: 'R3 da show ipv6 int br -> 2001:DB8:13::8. R1: ipv6 route 2001:db8:41::/64 2001:DB8:13::8 2', check: d => d.R1.ipv6Routes.some(r => r.prefix === '2001:DB8:41::/64' && r.nextHop === '2001:DB8:13::8' && r.ad >= 2) },
        { id: 't3', text: '3. Save configuration on R1.', hintUz: 'copy running-config startup-config', check: d => d.R1.saved && d.R1.dirty }
      ],
      cheatSheet: {
        trapsUz: ['Avval R2 va R3 da "show ipv6 interface brief" bilan aniq IPv6 manzillarni (::6 va ::8) toping!'],
        commands: `! === R1 ===\nenable\nconfigure terminal\nipv6 route 2001:db8:41::/64 2001:DB8:12::6\nipv6 route 2001:db8:41::/64 2001:DB8:13::8 2\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 9. IPV4 AND IPV6 DEPLOYMENT SIM ====================
    {
      id: 'ipv4-ipv6-deploy',
      num: 9,
      title: 'IPv4 and IPv6 Deployment Sim',
      category: '3. Routing',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/classic-ipv4-ipv6-deploy.jpg',
      scenario: 'A company plans to deploy 16 new sites. 1. Subnet 172.16.0.0/16 (/20 -> 2nd subnet 172.16.16.0/20): assign first usable IP (.16.1) to Sw101 E0/0 and last usable IP (.31.254) to Sw102 E0/0 (no switchport + no shut). 2. Subnet 2001:DB8::/50 (/54 -> 2nd subnet 2001:DB8:0:400::/54): assign IPv6 GUA using EUI-64 on both E0/0.',
      scenarioUz: '16 ta sayt = 4 bit qarz (/16->/20, /50->/54). 2-subnet: IPv4 172.16.16.0/20 (Sw101 .16.1, Sw102 .31.254, mask 255.255.240.0) va IPv6 2001:DB8:0:400::/54 eui-64.',
      topology: {
        zones: [{ x: 35, y: 16, w: 530, h: 188, label: '16 Sites (2nd Subnet) · 172.16.16.0/20 · 2001:DB8:0:400::/54 eui-64', color: '#38bdf8' }],
        nodes: [
          { id: 'Sw101', type: 'switch', label: 'Sw101', sub: '172.16.16.1/20 · eui-64', x: 160, y: 112 },
          { id: 'Sw102', type: 'switch', label: 'Sw102', sub: '172.16.31.254/20 · eui-64', x: 440, y: 112 }
        ],
        links: [{ from: 'Sw101', to: 'Sw102', fromPort: 'e0/0', toPort: 'e0/0', label: 'no switchport + Dual-Stack', style: 'trunk' }]
      },
      devices: [
        { id: 'Sw101', hostname: 'Sw101', type: 'switch', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { shutdown: true } } },
        { id: 'Sw102', hostname: 'Sw102', type: 'switch', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { shutdown: true } } }
      ],
      tasks: [
        { id: 't1', text: '1. On Sw101 E0/0: no switchport, IPv4 172.16.16.1 255.255.240.0, IPv6 2001:DB8:0:400::/54 eui-64, no shutdown.', hintUz: 'Sw101 int e0/0: no switchport; ip address 172.16.16.1 255.255.240.0; ipv6 address 2001:DB8:0:400::/54 eui-64; no shut', check: d => { const i = d.Sw101.interfaces['Ethernet0/0']; return i.noSwitchport && i.ip === '172.16.16.1' && i.mask === '255.255.240.0' && !i.shutdown && i.ipv6.some(a => /^2001:0?DB8:0?:0?400::\/54 EUI-64$/i.test(a)); } },
        { id: 't2', text: '2. On Sw102 E0/0: no switchport, IPv4 172.16.31.254 255.255.240.0, IPv6 2001:DB8:0:400::/54 eui-64, no shutdown.', hintUz: 'Sw102 int e0/0: no switchport; ip address 172.16.31.254 255.255.240.0; ipv6 address 2001:DB8:0:400::/54 eui-64; no shut', check: d => { const i = d.Sw102.interfaces['Ethernet0/0']; return i.noSwitchport && i.ip === '172.16.31.254' && i.mask === '255.255.240.0' && !i.shutdown && i.ipv6.some(a => /^2001:0?DB8:0?:0?400::\/54 EUI-64$/i.test(a)); } },
        { id: 't3', text: '3. Save configurations on Sw101 and Sw102.', hintUz: 'copy running-config startup-config', check: d => d.Sw101.saved && d.Sw102.saved && d.Sw101.dirty && d.Sw102.dirty }
      ],
      cheatSheet: {
        trapsUz: ['L3 switch portida IP berishdan oldin "no switchport" yozish SHART!', '16 sayt = 2^4 -> /50 + 4 = /54. 54-bit = 0400 -> 2001:DB8:0:400::/54 eui-64!'],
        commands: `! === Sw101 ===\nenable\nconfigure terminal\ninterface e0/0\n no switchport\n ip address 172.16.16.1 255.255.240.0\n ipv6 address 2001:DB8:0:400::/54 eui-64\n no shutdown\nend\ncopy running-config startup-config\n\n! === Sw102 ===\nenable\nconfigure terminal\ninterface e0/0\n no switchport\n ip address 172.16.31.254 255.255.240.0\n ipv6 address 2001:DB8:0:400::/54 eui-64\n no shutdown\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 10. OSPF CONFIGURATION SIM ====================
    {
      id: 'ospf-config',
      num: 10,
      title: 'OSPF Configuration Sim',
      category: '3. Routing',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/classic-ospf.jpg',
      scenario: 'OSPF Process 1 Area 0 across R1, R2, R3. 1. Set R1 RID to 10.10.12.1 and R2 RID to 10.10.12.2 (shared link IPs). 2. Set R2 E0/0 and E0/2 OSPF priority to 255 (DR). 3. Advertise Loopback1 on R1 (192.168.1.1), R2 (192.168.2.2), R3 (192.168.3.3) with host wildcard 0.0.0.0. 4. Configure R1–R3 link (E0/1) as point-to-point.',
      scenarioUz: 'OSPF 1 Area 0: R1/R2 RID (10.10.12.1 / .2), R2 E0/0 va E0/2 priority 255, R1/R2/R3 Loopback1 larni 0.0.0.0 wildcard bilan e’lon, R1 va R3 E0/1 ni point-to-point qiling.',
      topology: {
        zones: [{ x: 35, y: 10, w: 530, h: 200, label: 'OSPF Process ID 1 · Area 0 · R2 = DR (Pri 255) · R1–R3 P2P', color: '#22c55e' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'L1: 192.168.1.1', x: 300, y: 46 },
          { id: 'R2', type: 'router', label: 'R2 (DR)', sub: 'L1: 192.168.2.2 · Pri 255', x: 145, y: 164 },
          { id: 'R3', type: 'router', label: 'R3', sub: 'L1: 192.168.3.3', x: 455, y: 164 }
        ],
        links: [
          { from: 'R1', to: 'R2', fromPort: 'e0/0 (.1)', toPort: 'e0/0 (.2)', label: '10.10.12.0/24' },
          { from: 'R1', to: 'R3', fromPort: 'e0/1 (.1)', toPort: 'e0/1 (.3)', label: 'P2P: 10.10.13.0/24', style: 'trunk' },
          { from: 'R2', to: 'R3', fromPort: 'e0/2 (.2)', toPort: 'e0/2 (.3)', label: '10.10.23.0/24' }
        ]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', ospf: { 1: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false } }, interfaces: { 'Ethernet0/0': { ip: '10.10.12.1', mask: '255.255.255.0' }, 'Ethernet0/1': { ip: '10.10.13.1', mask: '255.255.255.0' }, 'Loopback1': { ip: '192.168.1.1', mask: '255.255.255.0' } } },
        { id: 'R2', hostname: 'R2', type: 'router', ospf: { 1: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false } }, interfaces: { 'Ethernet0/0': { ip: '10.10.12.2', mask: '255.255.255.0' }, 'Ethernet0/2': { ip: '10.10.23.2', mask: '255.255.255.0' }, 'Loopback1': { ip: '192.168.2.2', mask: '255.255.255.0' } } },
        { id: 'R3', hostname: 'R3', type: 'router', ospf: { 1: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false } }, interfaces: { 'Ethernet0/1': { ip: '10.10.13.3', mask: '255.255.255.0' }, 'Ethernet0/2': { ip: '10.10.23.3', mask: '255.255.255.0' }, 'Loopback1': { ip: '192.168.3.3', mask: '255.255.255.0' } } }
      ],
      tasks: [
        { id: 't1', text: '1. Configure R1 Router-ID = 10.10.12.1 and R2 Router-ID = 10.10.12.2 under OSPF 1.', hintUz: 'R1: router ospf 1 -> router-id 10.10.12.1; R2: router-id 10.10.12.2', check: d => d.R1.ospf[1]?.routerId === '10.10.12.1' && d.R2.ospf[1]?.routerId === '10.10.12.2' },
        { id: 't2', text: '2. Configure R2 E0/0 and E0/2 with OSPF priority 255 (DR).', hintUz: 'R2: int e0/0 -> ip ospf priority 255; int e0/2 -> ip ospf priority 255', check: d => d.R2.interfaces['Ethernet0/0']?.ospfPriority === 255 && d.R2.interfaces['Ethernet0/2']?.ospfPriority === 255 },
        { id: 't3', text: '3. Advertise Loopback1 on R1 (192.168.1.1), R2 (192.168.2.2), and R3 (192.168.3.3) in Area 0 using host wildcard 0.0.0.0.', hintUz: 'network 192.168.X.X 0.0.0.0 area 0', check: d => d.R1.ospf[1]?.networks.some(n => n.ip === '192.168.1.1' && n.wildcard === '0.0.0.0' && n.area === 0) && d.R2.ospf[1]?.networks.some(n => n.ip === '192.168.2.2' && n.wildcard === '0.0.0.0' && n.area === 0) && d.R3.ospf[1]?.networks.some(n => n.ip === '192.168.3.3' && n.wildcard === '0.0.0.0' && n.area === 0) },
        { id: 't4', text: '4. Configure E0/1 on R1 and R3 as OSPF point-to-point ("ip ospf network point-to-point").', hintUz: 'R1 & R3: int e0/1 -> ip ospf network point-to-point', check: d => d.R1.interfaces['Ethernet0/1']?.ospfNetworkType === 'point-to-point' && d.R3.interfaces['Ethernet0/1']?.ospfNetworkType === 'point-to-point' },
        { id: 't5', text: '5. Save configurations on R1, R2, and R3.', hintUz: 'copy running-config startup-config', check: d => d.R1.saved && d.R2.saved && d.R3.saved && d.R1.dirty && d.R2.dirty && d.R3.dirty }
      ],
      cheatSheet: {
        trapsUz: ['"disable their ability to add other OSPF routers" = "ip ospf network point-to-point" (R1 va R3 E0/1 da)!'],
        commands: `! === R1 ===\nenable\nconfigure terminal\nrouter ospf 1\n router-id 10.10.12.1\n network 192.168.1.1 0.0.0.0 area 0\nexit\ninterface e0/1\n ip ospf network point-to-point\nend\ncopy running-config startup-config\n\n! === R2 ===\nenable\nconfigure terminal\nrouter ospf 1\n router-id 10.10.12.2\n network 192.168.2.2 0.0.0.0 area 0\nexit\ninterface e0/0\n ip ospf priority 255\ninterface e0/2\n ip ospf priority 255\nend\ncopy running-config startup-config\n\n! === R3 ===\nenable\nconfigure terminal\nrouter ospf 1\n network 192.168.3.3 0.0.0.0 area 0\nexit\ninterface e0/1\n ip ospf network point-to-point\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 11. NAMED ACCESS-LIST & PORT SECURITY SIM ====================
    {
      id: 'acl-portsec',
      num: 11,
      title: 'Named Access-list & Port Security Sim',
      category: '4. Security',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/classic-acl-portsec.jpg',
      scenario: 'Task 1: On Sw101, create user "support" (priv 15, password max2learn) with telnet-only on VTY 0–4. Task 2: On Sw101, configure extended ACL "ENT_ACL" (deny PC2 192.168.200.10 pinging PC1 192.168.100.10, permit PC2 telnet to Sw101 192.168.100.1, deny telnet from VLAN 200, permit all other VLAN 200 traffic) applied OUT on Vlan100. Task 3: On Sw102 E0/0, enable port-security max 4, violation protect, sticky.',
      scenarioUz: 'Sw101: user support (priv 15, max2learn) + VTY faqat telnet; ENT_ACL -> Vlan100 OUT. Sw102 E0/0: port-security max 4, violation protect, sticky.',
      topology: {
        zones: [{ x: 25, y: 10, w: 550, h: 200, label: 'Sw101 (ENT_ACL Vlan100 OUT) · Sw102 (E0/0 Port-Security Max 4 Protect)', color: '#f59e0b' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1 (Locked)', sub: 'ISP Edge', x: 155, y: 36 },
          { id: 'Sw101', type: 'switch', label: 'Sw101', sub: 'Vlan100: .100.1', x: 155, y: 108 },
          { id: 'Sw102', type: 'switch', label: 'Sw102', sub: 'E0/0 Port-Sec', x: 445, y: 108 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V100 · 192.168.100.10', x: 155, y: 182 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V200 · 192.168.200.10', x: 445, y: 182 }
        ],
        links: [
          { from: 'R1', to: 'Sw101', label: '192.168.3.0/30' },
          { from: 'Sw101', to: 'Sw102', fromPort: 'e0/2', toPort: 'e0/1', label: 'Trunk', style: 'trunk' },
          { from: 'Sw101', to: 'PC1', fromPort: 'e0/0', label: 'V100 · ACL OUT', style: 'danger' },
          { from: 'Sw102', to: 'PC2', fromPort: 'e0/0', label: 'Max 4 Protect', style: 'warn' }
        ]
      },
      devices: [
        { id: 'Sw101', hostname: 'Sw101', type: 'switch', vlans: { 100: { name: 'VLAN0100' }, 200: { name: 'VLAN0200' } }, interfaces: { 'Ethernet0/0': { mode: 'access', accessVlan: 100 }, 'Ethernet0/2': { mode: 'trunk' }, 'Vlan100': { ip: '192.168.100.1', mask: '255.255.255.0' } } },
        { id: 'Sw102', hostname: 'Sw102', type: 'switch', vlans: { 100: { name: 'VLAN0100' }, 200: { name: 'VLAN0200' } }, interfaces: { 'Ethernet0/0': { mode: 'access', accessVlan: 200 }, 'Ethernet0/1': { mode: 'trunk' } } }
      ],
      tasks: [
        { id: 't1', text: '1. On Sw101, create user support (privilege 15, password/secret max2learn) and VTY 0–4 telnet-only + login local.', hintUz: 'username support privilege 15 password max2learn; line vty 0 4 -> transport input telnet -> login local', check: d => d.Sw101.ssh.users.some(u => u.name === 'support' && u.privilege === 15 && u.pass === 'max2learn') && d.Sw101.lines.vty.loginLocal && d.Sw101.lines.vty.transportInput.length === 1 && d.Sw101.lines.vty.transportInput[0] === 'telnet' },
        { id: 't2', text: '2. On Sw101, configure extended ACL ENT_ACL (deny icmp PC2->PC1, permit tcp PC2->Sw101 telnet, deny tcp VLAN200 telnet, permit ip VLAN200 any) applied OUT on Vlan100.', hintUz: 'ip access-list extended ENT_ACL ...; int vlan 100 -> ip access-group ENT_ACL out', check: d => hasAclRule(d.Sw101, 'ENT_ACL', /^deny icmp host 192\.168\.200\.10 host 192\.168\.100\.10$/) && hasAclRule(d.Sw101, 'ENT_ACL', /^permit tcp host 192\.168\.200\.10 host 192\.168\.100\.1 eq (telnet|23)$/) && hasAclRule(d.Sw101, 'ENT_ACL', /^deny tcp 192\.168\.200\.0 0\.0\.0\.255 any eq (telnet|23)$/) && hasAclRule(d.Sw101, 'ENT_ACL', /^permit ip 192\.168\.200\.0 0\.0\.0\.255 any$/) && d.Sw101.interfaces['Vlan100']?.aclOut === 'ENT_ACL' },
        { id: 't3', text: '3. On Sw102 E0/0, enable port-security: maximum 4, violation protect ("no notification"), mac-address sticky.', hintUz: 'Sw102 int e0/0: switchport port-security; maximum 4; violation protect; mac-address sticky', check: d => { const ps = d.Sw102.interfaces['Ethernet0/0']?.portSecurity; return ps && ps.enabled && ps.max === 4 && ps.violation === 'protect' && ps.sticky; } },
        { id: 't4', text: '4. Save configurations on Sw101 and Sw102.', hintUz: 'copy running-config startup-config', check: d => d.Sw101.saved && d.Sw102.saved && d.Sw101.dirty && d.Sw102.dirty }
      ],
      cheatSheet: {
        trapsUz: ['"No notification action is required" = "violation protect" (restrict emas!).', 'ACL Vlan100 da OUT yo‘nalishida qo‘yiladi!'],
        commands: `! === Sw101 ===\nenable\nconfigure terminal\nusername support privilege 15 password max2learn\nline vty 0 4\n transport input telnet\n login local\nexit\nip access-list extended ENT_ACL\n deny icmp host 192.168.200.10 host 192.168.100.10\n permit tcp host 192.168.200.10 host 192.168.100.1 eq telnet\n deny tcp 192.168.200.0 0.0.0.255 any eq telnet\n permit ip 192.168.200.0 0.0.0.255 any\nexit\ninterface vlan 100\n ip access-group ENT_ACL out\nend\ncopy running-config startup-config\n\n! === Sw102 ===\nenable\nconfigure terminal\ninterface e0/0\n switchport port-security\n switchport port-security maximum 4\n switchport port-security violation protect\n switchport port-security mac-address sticky\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 12. NAMED ACCESS-LIST & DHCP SNOOPING SIM ====================
    {
      id: 'acl-dhcp-snoop-1',
      num: 12,
      title: 'Named Access-list & DHCP Snooping Sim',
      category: '4. Security',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/classic-acl-dhcp-1.jpg',
      scenario: 'Task 1: On Gw1, create user "wheel" (priv 15, scrypt, secret lock3path) with telnet-only on VTY 0–4. Task 2: On Gw1, configure extended ACL "CORP_ACL" (allow bootpc, bootps, HTTPS 443 from 10.10.0.0/24, deny ip 10.10.0.0/24 any log-input) applied IN on E0/0.10. Task 3: On Sw1, enable DHCP snooping for VLAN 10, disable Option 82, enable MAC verification, and trust E0/1 & E0/2.',
      scenarioUz: 'Gw1: user wheel (scrypt, lock3path) + VTY telnet; CORP_ACL (bootpc, bootps, 443, deny log-input) -> E0/0.10 IN. Sw1: DHCP Snooping VLAN 10, no option 82, verify mac-address, E0/1-2 trust.',
      topology: {
        zones: [{ x: 14, y: 8, w: 572, h: 204, label: 'Gw1 (CORP_ACL E0/0.10 IN) · Sw1 (DHCP Snoop V10 + Trust E0/1, E0/2)', color: '#38bdf8' }],
        nodes: [
          { id: 'Gw1', type: 'router', label: 'Gw1 (DHCP)', sub: 'E0/0.10: 10.10.0.1', x: 215, y: 36 },
          { id: 'ISP', type: 'cloud', label: 'Internet', sub: '209.165.201.0/30', x: 475, y: 36 },
          { id: 'Sw3', type: 'switch', label: 'Sw3 (Locked)', sub: 'Core Trunk', x: 300, y: 106 },
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'DHCP Snoop V10', x: 195, y: 174 },
          { id: 'Sw2', type: 'switch', label: 'Sw2 (Locked)', sub: 'VLAN 20', x: 405, y: 174 },
          { id: 'HostA', type: 'pc', label: 'HostA', sub: 'VLAN 10', x: 65, y: 174 },
          { id: 'HostB', type: 'pc', label: 'HostB', sub: 'VLAN 20', x: 535, y: 174 }
        ],
        links: [
          { from: 'Gw1', to: 'ISP', fromPort: 'e0/2', label: '' },
          { from: 'Gw1', to: 'Sw3', fromPort: 'e0/0.10', label: '🛡 CORP_ACL', style: 'danger' },
          { from: 'Sw1', to: 'Sw3', fromPort: 'e0/2', label: 'Trust', style: 'trunk' },
          { from: 'Sw1', to: 'Sw2', fromPort: 'e0/1', label: 'Trust', style: 'trunk' },
          { from: 'Sw2', to: 'Sw3', label: '' },
          { from: 'Sw1', to: 'HostA', fromPort: 'e0/0', label: '' },
          { from: 'Sw2', to: 'HostB', fromPort: 'e0/0', label: '' }
        ]
      },
      devices: [
        { id: 'Gw1', hostname: 'Gw1', type: 'router', interfaces: { 'Ethernet0/0.10': { ip: '10.10.0.1', mask: '255.255.255.0' }, 'Ethernet0/0.20': { ip: '10.20.0.1', mask: '255.255.255.0' }, 'Ethernet0/2': { ip: '209.165.201.1', mask: '255.255.255.252' } } },
        { id: 'Sw1', hostname: 'Sw1', type: 'switch', vlans: { 10: { name: 'VLAN0010' } }, interfaces: { 'Ethernet0/0': { mode: 'access', accessVlan: 10 }, 'Ethernet0/1': { mode: 'trunk' }, 'Ethernet0/2': { mode: 'trunk' } } }
      ],
      tasks: [
        { id: 't1', text: '1. On Gw1, create user wheel (priv 15, algorithm-type scrypt, secret lock3path) and VTY 0–4 telnet-only + login local.', hintUz: 'username wheel privilege 15 algorithm-type scrypt secret lock3path; line vty 0 4 -> transport input telnet -> login local', check: d => d.Gw1.ssh.users.some(u => u.name === 'wheel' && u.privilege === 15 && u.algo === 'scrypt' && u.secret && u.pass === 'lock3path') && d.Gw1.lines.vty.loginLocal && d.Gw1.lines.vty.transportInput.length === 1 && d.Gw1.lines.vty.transportInput[0] === 'telnet' },
        { id: 't2', text: '2. On Gw1, configure CORP_ACL (bootpc, bootps, tcp 10.10.0.0/24 any eq 443, deny ip ... log-input) applied IN on E0/0.10.', hintUz: 'ip access-list extended CORP_ACL: permit udp any any eq bootpc; permit udp any any eq bootps; permit tcp 10.10.0.0 0.0.0.255 any eq 443; deny ip 10.10.0.0 0.0.0.255 any log-input; int e0/0.10 -> ip access-group CORP_ACL in', check: d => hasAclRule(d.Gw1, 'CORP_ACL', /^permit udp any any eq (bootpc|68)$/) && hasAclRule(d.Gw1, 'CORP_ACL', /^permit udp any any eq (bootps|67)$/) && hasAclRule(d.Gw1, 'CORP_ACL', /^permit tcp 10\.10\.0\.0 0\.0\.0\.255 any eq 443$/) && hasAclRule(d.Gw1, 'CORP_ACL', /^deny ip (10\.10\.0\.0 0\.0\.0\.255|any) any log-input$/) && d.Gw1.interfaces['Ethernet0/0.10']?.aclIn === 'CORP_ACL' },
        { id: 't3', text: '3. On Sw1, enable DHCP Snooping for VLAN 10, disable Option 82, enable MAC verification, and trust E0/1 and E0/2.', hintUz: 'Sw1: ip dhcp snooping; ip dhcp snooping vlan 10; no ip dhcp snooping information option; ip dhcp snooping verify mac-address; int range e0/1-2 -> ip dhcp snooping trust', check: d => d.Sw1.dhcpSnooping.enabled && d.Sw1.dhcpSnooping.vlans.includes(10) && d.Sw1.dhcpSnooping.infoOption === false && d.Sw1.dhcpSnooping.verifyMac === true && d.Sw1.interfaces['Ethernet0/1']?.dhcpSnoopingTrust && d.Sw1.interfaces['Ethernet0/2']?.dhcpSnoopingTrust },
        { id: 't4', text: '4. Save configurations on Gw1 and Sw1.', hintUz: 'copy running-config startup-config', check: d => d.Gw1.saved && d.Sw1.saved && d.Gw1.dirty && d.Sw1.dirty }
      ],
      cheatSheet: {
        trapsUz: ['"log the ingress interface, source MAC..." = oxirida "log-input" kalit so‘zi!', 'Sw1 da E0/1 va E0/2 ikkalasi ham switchlarga ulangan trunk -> ikkalasiga trust bering!'],
        commands: `! === Gw1 ===\nenable\nconfigure terminal\nusername wheel privilege 15 algorithm-type scrypt secret lock3path\nline vty 0 4\n transport input telnet\n login local\nexit\nip access-list extended CORP_ACL\n permit udp any any eq bootpc\n permit udp any any eq bootps\n permit tcp 10.10.0.0 0.0.0.255 any eq 443\n deny ip 10.10.0.0 0.0.0.255 any log-input\nexit\ninterface e0/0.10\n ip access-group CORP_ACL in\nend\ncopy running-config startup-config\n\n! === Sw1 ===\nenable\nconfigure terminal\nip dhcp snooping\nip dhcp snooping vlan 10\nno ip dhcp snooping information option\nip dhcp snooping verify mac-address\ninterface range e0/1 - 2\n ip dhcp snooping trust\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 13. NAMED ACCESS-LIST & DHCP SNOOPING SIM 2 ====================
    {
      id: 'acl-dhcp-snoop-2',
      num: 13,
      title: 'Named Access-list & DHCP Snooping Sim 2',
      category: '4. Security',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/classic-acl-dhcp-2.jpg',
      scenario: 'Task 1: On Sw103, create user "devnet" (priv 15, sha256, secret access8cli) with telnet-only on VTY 0–4. Task 2: On R1, modify existing INTERNET_ACL (keep existing ACEs intact; add HTTPS 443 from 172.16.0.0/16, telnet from VLAN 101 172.16.101.0/24, deny ip any any log-input) and apply IN on E0/0 and E0/3. Task 3: On Sw101, enable DHCP snooping VLAN 101, no Option 82, verify mac-address.',
      scenarioUz: 'Sw103: devnet (sha256, access8cli) + VTY telnet. R1: INTERNET_ACL ga 443, telnet va deny log-input qo‘shib E0/0 va E0/3 IN ga bog‘lang. Sw101: DHCP Snooping VLAN 101, no option 82, verify mac-address.',
      topology: {
        zones: [{ x: 14, y: 8, w: 572, h: 204, label: 'R1 (INTERNET_ACL E0/0 & E0/3 IN) · Sw103 (Telnet) · Sw101 (DHCP Snoop V101)', color: '#f59e0b' }],
        nodes: [
          { id: 'ISP', type: 'cloud', label: 'Internet', sub: '209.165.201.0/30', x: 115, y: 36 },
          { id: 'R1', type: 'router', label: 'R1', sub: 'INTERNET_ACL IN', x: 320, y: 36 },
          { id: 'Sw103', type: 'switch', label: 'Sw103', sub: 'user devnet (sha256)', x: 200, y: 108 },
          { id: 'Sw104', type: 'switch', label: 'Sw104 (Locked)', sub: '172.16.1.20/30', x: 440, y: 108 },
          { id: 'Sw101', type: 'switch', label: 'Sw101', sub: 'DHCP Snoop V101', x: 200, y: 178 },
          { id: 'Sw102', type: 'switch', label: 'Sw102 (Locked)', sub: '172.16.102.0/24', x: 440, y: 178 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V101 · .101.0/24', x: 65, y: 178 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V102 · .102.0/24', x: 545, y: 178 }
        ],
        links: [
          { from: 'ISP', to: 'R1', toPort: 'e0/1', label: '' },
          { from: 'R1', to: 'Sw103', fromPort: 'e0/0', label: '🛡 ACL IN', style: 'danger' },
          { from: 'R1', to: 'Sw104', fromPort: 'e0/3', label: '🛡 ACL IN', style: 'danger' },
          { from: 'Sw103', to: 'Sw101', label: '' },
          { from: 'Sw104', to: 'Sw102', label: '' },
          { from: 'Sw101', to: 'Sw102', label: '' },
          { from: 'Sw101', to: 'PC1', fromPort: 'e0/0', label: '' },
          { from: 'Sw102', to: 'PC2', fromPort: 'e0/0', label: '' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          acls: { INTERNET_ACL: { type: 'extended', entries: ['permit ospf any any', 'permit udp any any eq bootps', 'permit udp any any eq domain'] } },
          interfaces: { 'Ethernet0/0': { ip: '172.16.1.17', mask: '255.255.255.252' }, 'Ethernet0/1': { ip: '209.165.201.1', mask: '255.255.255.252' }, 'Ethernet0/3': { ip: '172.16.1.21', mask: '255.255.255.252' } }
        },
        { id: 'Sw103', hostname: 'Sw103', type: 'switch', interfaces: { 'Ethernet0/0': { ip: '172.16.1.13', mask: '255.255.255.252' }, 'Ethernet0/1': { ip: '172.16.1.18', mask: '255.255.255.252' }, 'Ethernet0/2': { ip: '172.16.1.6', mask: '255.255.255.252' } } },
        { id: 'Sw101', hostname: 'Sw101', type: 'switch', vlans: { 101: { name: 'VLAN0101' } }, interfaces: { 'Ethernet0/0': { mode: 'access', accessVlan: 101 }, 'Vlan101': { ip: '172.16.101.1', mask: '255.255.255.0' } } }
      ],
      tasks: [
        { id: 't1', text: '1. On Sw103, create user devnet (priv 15, algorithm-type sha256, secret access8cli) and VTY 0–4 telnet-only + login local.', hintUz: 'Sw103: username devnet privilege 15 algorithm-type sha256 secret access8cli; line vty 0 4 -> transport input telnet -> login local', check: d => d.Sw103.ssh.users.some(u => u.name === 'devnet' && u.privilege === 15 && u.algo === 'sha256' && u.secret && u.pass === 'access8cli') && d.Sw103.lines.vty.loginLocal && d.Sw103.lines.vty.transportInput.length === 1 && d.Sw103.lines.vty.transportInput[0] === 'telnet' },
        { id: 't2', text: '2. On R1, add HTTPS (172.16.0.0/16 -> 443), Telnet (172.16.101.0/24 -> telnet), and "deny ip any any log-input" to INTERNET_ACL, and apply IN on E0/0 and E0/3.', hintUz: 'R1: ip access-list extended INTERNET_ACL -> permit tcp 172.16.0.0 0.0.255.255 any eq 443 -> permit tcp 172.16.101.0 0.0.0.255 any eq telnet -> deny ip any any log-input; int e0/0 & e0/3 -> ip access-group INTERNET_ACL in', check: d => hasAclRule(d.R1, 'INTERNET_ACL', /^permit ospf any any$/) && hasAclRule(d.R1, 'INTERNET_ACL', /^permit tcp 172\.16\.0\.0 0\.0\.255\.255 any eq 443$/) && hasAclRule(d.R1, 'INTERNET_ACL', /^permit tcp 172\.16\.101\.0 0\.0\.0\.255 any eq (telnet|23)$/) && hasAclRule(d.R1, 'INTERNET_ACL', /^deny ip any any log-input$/) && d.R1.interfaces['Ethernet0/0']?.aclIn === 'INTERNET_ACL' && d.R1.interfaces['Ethernet0/3']?.aclIn === 'INTERNET_ACL' },
        { id: 't3', text: '3. On Sw101, enable DHCP Snooping for VLAN 101, disable Option 82, and enable MAC address verification.', hintUz: 'Sw101: ip dhcp snooping; ip dhcp snooping vlan 101; no ip dhcp snooping information option; ip dhcp snooping verify mac-address', check: d => d.Sw101.dhcpSnooping.enabled && d.Sw101.dhcpSnooping.vlans.includes(101) && d.Sw101.dhcpSnooping.infoOption === false && d.Sw101.dhcpSnooping.verifyMac === true },
        { id: 't4', text: '4. Save configurations on R1, Sw101, and Sw103.', hintUz: 'copy running-config startup-config', check: d => d.R1.saved && d.Sw101.saved && d.Sw103.saved && d.R1.dirty && d.Sw101.dirty && d.Sw103.dirty }
      ],
      cheatSheet: {
        trapsUz: ['Mavjud INTERNET_ACL ni o‘chirmang — ichiga yangi 3 ta qatorni qo‘shing va R1 da ham E0/0, ham E0/3 ga IN qilib bog‘lang!'],
        commands: `! === Sw103 ===\nenable\nconfigure terminal\nusername devnet privilege 15 algorithm-type sha256 secret access8cli\nline vty 0 4\n transport input telnet\n login local\nend\ncopy running-config startup-config\n\n! === R1 ===\nenable\nconfigure terminal\nip access-list extended INTERNET_ACL\n permit tcp 172.16.0.0 0.0.255.255 any eq 443\n permit tcp 172.16.101.0 0.0.0.255 any eq telnet\n deny ip any any log-input\nexit\ninterface e0/0\n ip access-group INTERNET_ACL in\ninterface e0/3\n ip access-group INTERNET_ACL in\nend\ncopy running-config startup-config\n\n! === Sw101 ===\nenable\nconfigure terminal\nip dhcp snooping\nip dhcp snooping vlan 101\nno ip dhcp snooping information option\nip dhcp snooping verify mac-address\nend\ncopy running-config startup-config`
      }
    },

    // ==================== 14. IP SERVICES SIM VERSION 2 ====================
    {
      id: 'ip-services-v2',
      num: 14,
      title: 'IP Services Sim Version 2',
      category: '5. IP Services',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/ip-services-v2.jpg',
      scenario: 'Services must be configured in the order presented on R1, R2, and R3: (1) Dynamic one-to-one NAT on R2 using ACL XLATE and pool test_pool (10.10.10.0/24), (2) DHCP client on R3 E0/2, (3) NTP server on R1 and NTP client on R2 (10.1.2.1), (4) SSH-only access on R3 with user root / s3cret using RSA.',
      scenarioUz: '9tut asl sharti: R2 da dinamik 1-to-1 NAT (ACL XLATE + pool test_pool 10.10.10.0/24), R3 E0/2 da DHCP client, R1 NTP server / R2 NTP client (10.1.2.1), R3 da faqat SSH (root / s3cret, RSA).',
      topology: {
        zones: [{ x: 18, y: 12, w: 564, h: 196, label: 'IP Services Sim Version 2 (R1 · R2 · R3) — 9tut Asl Topologiya', color: '#00bceb' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'Lo1: 192.168.100.1', x: 165, y: 74 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'Lo1: 192.168.2.1', x: 435, y: 74 },
          { id: 'R3', type: 'router', label: 'R3', sub: 'Lo1: 192.168.3.1', x: 300, y: 166 }
        ],
        links: [
          { from: 'R1', to: 'R2', fromPort: 'E0/0 10.1.2.1', toPort: 'E0/0 10.1.2.2', label: 'NTP: 10.1.2.1', style: 'trunk' },
          { from: 'R1', to: 'R3', fromPort: 'E0/2 10.1.3.1', toPort: 'E0/2 (DHCP)', label: 'DHCP + SSH', style: 'warn' },
          { from: 'R2', to: 'R3', fromPort: 'E0/1 10.2.3.2', toPort: 'E0/1 10.2.3.3', label: 'NAT Inside' }
        ]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', interfaces: { 'Ethernet0/0': { ip: '10.1.2.1', mask: '255.255.255.0' }, 'Ethernet0/2': { ip: '10.1.3.1', mask: '255.255.255.0' }, 'Loopback1': { ip: '192.168.100.1', mask: '255.255.255.255' } } },
        { id: 'R2', hostname: 'R2', type: 'router', interfaces: { 'Ethernet0/0': { ip: '10.1.2.2', mask: '255.255.255.0' }, 'Ethernet0/1': { ip: '10.2.3.2', mask: '255.255.255.0' }, 'Loopback1': { ip: '192.168.2.1', mask: '255.255.255.255' } } },
        { id: 'R3', hostname: 'R3', type: 'router', ssh: { domainName: 'xyz.com', version: null, rsaBits: null, users: [] }, interfaces: { 'Ethernet0/1': { ip: '10.2.3.3', mask: '255.255.255.0' }, 'Ethernet0/2': { ip: null, mask: null, shutdown: false }, 'Loopback1': { ip: '192.168.3.1', mask: '255.255.255.255' } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. On R2, configure dynamic one-to-one NAT: standard ACL "XLATE", pool "test_pool" (10.10.10.0/24), inside source list XLATE pool test_pool, E0/1 ip nat inside, E0/0 ip nat outside.',
          hintUz: 'R2: ip access-list standard XLATE -> permit 10.2.3.3 / 192.168.3.1 / 10.1.3.11 (yoki permit any); ip nat pool test_pool 10.10.10.1 10.10.10.254 netmask 255.255.255.0; ip nat inside source list XLATE pool test_pool; int e0/1 ip nat inside; int e0/0 ip nat outside',
          check: d => d.R2.interfaces['Ethernet0/1']?.natDirection === 'inside' &&
                      d.R2.interfaces['Ethernet0/0']?.natDirection === 'outside' &&
                      d.R2.acls['XLATE']?.type === 'standard' &&
                      (hasAclRule(d.R2, 'XLATE', /^permit any$/) || (hasAclRule(d.R2, 'XLATE', /10\.2\.3\.3/) && hasAclRule(d.R2, 'XLATE', /192\.168\.3\.1/) && hasAclRule(d.R2, 'XLATE', /10\.1\.3\.11/))) &&
                      Boolean(d.R2.nat.pools['test_pool']) &&
                      /^10\.10\.10\./.test(d.R2.nat.pools['test_pool'].start || '') &&
                      d.R2.nat.pools['test_pool'].netmask === '255.255.255.0' &&
                      d.R2.nat.rules.some(r => /inside source list XLATE pool test_pool/i.test(r))
        },
        {
          id: 't2',
          text: '2. Configure R3 to dynamically receive an IP address on Ethernet0/2 from the DHCP server.',
          hintUz: 'R3: int e0/2 -> ip address dhcp',
          check: d => d.R3.interfaces['Ethernet0/2']?.ip === 'dhcp' && !d.R3.interfaces['Ethernet0/2']?.shutdown
        },
        {
          id: 't3',
          text: '3. Configure R1 as an NTP server (ntp master 1) and R2 as an NTP client pointing to 10.1.2.1.',
          hintUz: 'R1: ntp master 1; R2: ntp server 10.1.2.1',
          check: d => Boolean(d.R1.ntp.master) && d.R2.ntp.servers.includes('10.1.2.1')
        },
        {
          id: 't4',
          text: '4. On R3, configure SSH-only access using user "root" and password/secret "s3cret", RSA keys, and VTY login local + transport input ssh.',
          hintUz: 'R3: username root password s3cret; crypto key generate rsa modulus 1024; line vty 0 4 -> login local -> transport input ssh',
          check: d => Boolean(d.R3.ssh.domainName) && Boolean(d.R3.ssh.rsaBits) &&
                      d.R3.ssh.users.some(u => u.name === 'root' && u.pass === 's3cret') &&
                      d.R3.lines.vty.loginLocal &&
                      d.R3.lines.vty.transportInput.length === 1 &&
                      d.R3.lines.vty.transportInput[0] === 'ssh'
        },
        {
          id: 't5',
          text: '5. Save configurations to NVRAM on R1, R2, and R3.',
          hintUz: 'R1, R2 va R3 da: copy running-config startup-config',
          check: d => d.R1.saved && d.R2.saved && d.R3.saved && d.R1.dirty && d.R2.dirty && d.R3.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '1-topshiriq: "dynamic one-to-one" so‘ralgan — oxiriga "overload" YOZMANG!',
          '3-topshiriq: R2 da "ntp peer" EMAS, "ntp server 10.1.2.1" yoziladi!',
          '4-topshiriq: faqat "transport input ssh" (telnet bo‘lmasin!).'
        ],
        commands: `! === R1 ===\nenable\nconfigure terminal\nntp master 1\nend\ncopy running-config startup-config\n\n! === R2 ===\nenable\nconfigure terminal\nip access-list standard XLATE\n permit 10.2.3.3\n permit 192.168.3.1\n permit 10.1.3.11\nexit\ninterface e0/1\n ip nat inside\ninterface e0/0\n ip nat outside\nexit\nip nat pool test_pool 10.10.10.1 10.10.10.254 netmask 255.255.255.0\nip nat inside source list XLATE pool test_pool\nntp server 10.1.2.1\nend\ncopy running-config startup-config\n\n! === R3 ===\nenable\nconfigure terminal\ninterface e0/2\n ip address dhcp\nexit\nline vty 0 4\n transport input ssh\n login local\nexit\nusername root password s3cret\ncrypto key generate rsa modulus 1024\nend\ncopy running-config startup-config`
      }
    }
  ];

  global.CCNA_LABS = CCNA_LABS;
})(window);
