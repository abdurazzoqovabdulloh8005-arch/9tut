// ============================================================
// All 22 New CCNA v1.1 Lab Sims (Very Important)
// Prepended before the 14 Classic Labs => 36 Total Active Labs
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

  const CCNA_V11_LABS = [
    // 1. Voice VLAN Configuration Sim 2 (Exact 9tut v1.1)
    {
      id: 'v11-voice-vlan-2',
      edition: 'v1.1',
      title: 'Voice VLAN Configuration Sim 2',
      category: '★ v1.1 · Switching & Voice',
      difficulty: 'Oson',
      timeMinutes: 15,
      referenceImage: 'images/v11-voice-vlan-2.png',
      scenario: 'R1 has been pre-configured with all the necessary commands. All physical cabling is in place and verified. Connectivity to the end devices must be configured on SW-1 and SW-2.',
      scenarioUz: 'R1 oldindan sozlangan. SW-1 va SW-2 da: PC1 (VLAN 10 Engineering) + IP Phone (VLAN 11), PC2 (VLAN 30), SW-1↔SW-2 o‘rtasida LLDP, SW-1→R1 portida (E0/2) CDP ni o‘chirish kerak.',
      topology: {
        zones: [
          { x: 14, y: 6, w: 320, h: 208, label: 'SW-1 · VLAN 10 (Engineering) & VLAN 11 (Voice)', color: '#38bdf8' },
          { x: 365, y: 6, w: 220, h: 208, label: 'SW-2 · VLAN 30 (192.168.30.0/24)', color: '#22c55e' }
        ],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'V10: .1.1 | V30: .30.1', x: 140, y: 36 },
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'e0/1: V10 + V11', x: 140, y: 108 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'e0/1: V30', x: 475, y: 108 },
          { id: 'PHONE', type: 'phone', label: 'IP Phone', sub: 'V11 · 10.11.1.10', x: 105, y: 182 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V10 · 10.10.1.10', x: 255, y: 182 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V30 · 192.168.30.10', x: 475, y: 182 }
        ],
        links: [
          { from: 'R1', to: 'SW-1', fromPort: 'e0/0', toPort: 'e0/2', label: 'no cdp', style: 'danger' },
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/0', toPort: 'e0/0', label: 'LLDP (tx/rx)', style: 'trunk' },
          { from: 'SW-1', to: 'PHONE', fromPort: 'e0/1', label: 'V11' },
          { from: 'PHONE', to: 'PC1', label: 'V10' },
          { from: 'SW-2', to: 'PC2', fromPort: 'e0/1', label: 'V30' }
        ]
      },
      devices: [
        {
          id: 'SW-1', hostname: 'SW-1', type: 'switch', cdpRun: true, lldpRun: false,
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', lldpTransmit: false, lldpReceive: false },
            'Ethernet0/1': {},
            'Ethernet0/2': { mode: 'trunk', cdpEnable: true }
          }
        },
        {
          id: 'SW-2', hostname: 'SW-2', type: 'switch', cdpRun: true, lldpRun: false,
          vlans: { 30: { name: 'VLAN0030' } },
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', lldpTransmit: false, lldpReceive: false },
            'Ethernet0/1': {}
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure SW-1 switch port E0/1 to carry traffic for the Cisco IP phone (VLAN 11) and PC1 (VLAN 10).',
          hintUz: 'SW-1: int e0/1 -> switchport mode access -> switchport access vlan 10 -> switchport voice vlan 11',
          check: d => {
            const i = d['SW-1'].interfaces['Ethernet0/1'];
            return i && i.mode === 'access' && i.accessVlan === 10 && i.voiceVlan === 11;
          }
        },
        {
          id: 't2',
          text: '2. Configure SW-2 E0/1 to carry traffic for PC2 (VLAN 30).',
          hintUz: 'SW-2: int e0/1 -> switchport mode access -> switchport access vlan 30',
          check: d => {
            const i = d['SW-2'].interfaces['Ethernet0/1'];
            return i && i.mode === 'access' && i.accessVlan === 30;
          }
        },
        {
          id: 't3',
          text: '3. Configure VLAN 10 with the name "Engineering" on SW-1.',
          hintUz: 'SW-1: vlan 10 -> name Engineering -> exit',
          check: d => hasVlan(d['SW-1'], 10, /^engineering$/i)
        },
        {
          id: 't4',
          text: '4. Configure the link between SW-1 and SW-2 (E0/0) to use the vendor neutral neighbor discovery protocol (LLDP).',
          hintUz: 'SW-1 va SW-2 da: lldp run; int e0/0 -> lldp transmit -> lldp receive',
          check: d => ['SW-1', 'SW-2'].every(id => {
            const s = d[id];
            const i = s.interfaces['Ethernet0/0'];
            return s.lldpRun === true && i && i.lldpTransmit === true && i.lldpReceive === true;
          })
        },
        {
          id: 't5',
          text: '5. Configure the link on SW-1 to R1 (E0/2) so that it does not allow the Cisco neighbor discovery protocol (CDP) to pass.',
          hintUz: 'SW-1: int e0/2 -> no cdp enable',
          check: d => d['SW-1'].cdpRun === true && d['SW-1'].interfaces['Ethernet0/2']?.cdpEnable === false
        },
        {
          id: 't6',
          text: '6. Save the configuration on both SW-1 and SW-2.',
          hintUz: 'SW-1 va SW-2 da: copy running-config startup-config',
          check: d => d['SW-1'].saved && d['SW-2'].saved && d['SW-1'].dirty && d['SW-2'].dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'VLAN 10 nomi aniq katta harf bilan "Engineering" bo‘lsin!',
          '"vendor neutral neighbor discovery protocol" = LLDP (avval global "lldp run", keyin E0/0 da "lldp transmit" va "lldp receive").',
          '"Cisco neighbor discovery protocol" = CDP — R1 ga qaragan SW-1 E0/2 portida "no cdp enable" yozing (global o‘chirmang!).'
        ],
        commands: `! === SW-1 ===
enable
configure terminal
vlan 10
 name Engineering
exit
interface e0/1
 switchport mode access
 switchport access vlan 10
 switchport voice vlan 11
exit
lldp run
interface e0/0
 lldp transmit
 lldp receive
interface e0/2
 no cdp enable
end
copy running-config startup-config

! === SW-2 ===
enable
configure terminal
interface e0/1
 switchport mode access
 switchport access vlan 30
exit
lldp run
interface e0/0
 lldp transmit
 lldp receive
end
copy running-config startup-config`
      }
    },

    // 2. Voice VLAN & LLDP Sim (Exact 9tut v1.1)
    {
      id: 'v11-voice-vlan-lldp',
      edition: 'v1.1',
      title: 'Voice VLAN & LLDP Sim',
      category: '★ v1.1 · Switching & Voice',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-voice-vlan-lldp.png',
      scenario: 'All physical cabling is in place and verified. Connectivity for Sw1 and Sw2 on ports E0/1, E0/2, and E0/3 must be configured and available for voice (VLAN 177 Voice_VLAN) and data (VLAN 77 User_VLAN) capabilities, with LLDP enabled on E0/0.',
      scenarioUz: 'Sw1 va Sw2 da VLAN 77 (User_VLAN) va VLAN 177 (Voice_VLAN) yarating, E0/1–3 portlariga Data 77 + Voice 177 bering, va E0/0 da LLDP (lldp run + transmit/receive) yoqing.',
      topology: {
        zones: [{ x: 40, y: 18, w: 520, h: 184, label: 'Data VLAN 77 (User_VLAN) · Voice VLAN 177 (Voice_VLAN) · E0/1–3', color: '#00bceb' }],
        nodes: [
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'E0/1–3: V77 + V177', x: 165, y: 112 },
          { id: 'Sw2', type: 'switch', label: 'Sw2', sub: 'E0/1–3: V77 + V177', x: 435, y: 112 }
        ],
        links: [
          { from: 'Sw1', to: 'Sw2', fromPort: 'e0/0', toPort: 'e0/0', label: 'LLDP (tx/rx)', style: 'trunk' }
        ]
      },
      devices: [
        {
          id: 'Sw1', hostname: 'Sw1', type: 'switch', cdpRun: true, lldpRun: false,
          lldpNeighbors: [{ deviceId: 'Sw2', localInt: 'E0/0', capability: 'B', portId: 'E0/0', ip: '' }],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', lldpTransmit: false, lldpReceive: false },
            'Ethernet0/1': {}, 'Ethernet0/2': {}, 'Ethernet0/3': {}
          }
        },
        {
          id: 'Sw2', hostname: 'Sw2', type: 'switch', cdpRun: true, lldpRun: false,
          lldpNeighbors: [{ deviceId: 'Sw1', localInt: 'E0/0', capability: 'B', portId: 'E0/0', ip: '' }],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', lldpTransmit: false, lldpReceive: false },
            'Ethernet0/1': {}, 'Ethernet0/2': {}, 'Ethernet0/3': {}
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure Sw1 and Sw2 with both VLANs: VLAN 77 (name User_VLAN) and VLAN 177 (name Voice_VLAN).',
          hintUz: 'Sw1 va Sw2 da: vlan 77 -> name User_VLAN; vlan 177 -> name Voice_VLAN -> exit',
          check: d => ['Sw1', 'Sw2'].every(id => hasVlan(d[id], 77, /^User_VLAN$/) && hasVlan(d[id], 177, /^Voice_VLAN$/))
        },
        {
          id: 't2',
          text: '2. Configure E0/1, E0/2, and E0/3 on both switches for Data VLAN 77 and Voice VLAN 177.',
          hintUz: 'Sw1 va Sw2 da: int range e0/1 - 3 -> switchport mode access -> switchport access vlan 77 -> switchport voice vlan 177',
          check: d => ['Sw1', 'Sw2'].every(id => ['Ethernet0/1', 'Ethernet0/2', 'Ethernet0/3'].every(p => {
            const i = d[id].interfaces[p];
            return i && i.mode === 'access' && i.accessVlan === 77 && i.voiceVlan === 177;
          }))
        },
        {
          id: 't3',
          text: '3. Configure Sw1 and Sw2 to allow neighbor discovery via the vendor-neutral protocol (LLDP) on E0/0.',
          hintUz: 'Sw1 va Sw2 da: lldp run; int e0/0 -> lldp transmit -> lldp receive',
          check: d => ['Sw1', 'Sw2'].every(id => {
            const s = d[id];
            const i = s.interfaces['Ethernet0/0'];
            return s.lldpRun === true && i && i.lldpTransmit === true && i.lldpReceive === true;
          })
        },
        {
          id: 't4',
          text: '4. Save the configuration on both Sw1 and Sw2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.Sw1.saved && d.Sw2.saved && d.Sw1.dirty && d.Sw2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'VLAN nomlari katta-kichik harfgacha aniq bo‘lsin: "User_VLAN" va "Voice_VLAN"!',
          'E0/1 - 3 portlarini "int range e0/1 - 3" bilan ikkala switchda ham sozlang.',
          'LLDP uchun avval global "lldp run", keyin E0/0 da "lldp transmit" va "lldp receive" yozing.'
        ],
        commands: `! === Sw1 & Sw2 ===
enable
configure terminal
vlan 77
 name User_VLAN
vlan 177
 name Voice_VLAN
exit
interface range e0/1 - 3
 switchport mode access
 switchport access vlan 77
 switchport voice vlan 177
exit
lldp run
interface e0/0
 lldp transmit
 lldp receive
end
copy running-config startup-config`
      }
    },

    // 3. VLAN & CDP Sim 2 (Exact 9tut v1.1)
    {
      id: 'v11-vlan-cdp-2',
      edition: 'v1.1',
      title: 'VLAN & CDP Sim 2',
      category: '★ v1.1 · Switching & Voice',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-vlan-cdp-2.png',
      scenario: 'All physical cabling is in place and verified. Connectivity for PC1 (VLAN 99), PC2 (VLAN DEFAULT), and PC3 (VLAN 99) must be established to SW-1, SW-2, and SW-3. Each PC port must be configured as an access port, VLAN 99 must be named FINANCIAL, CDP must be re-enabled on SW-1, and PC1 must not discover SW-1.',
      scenarioUz: '3 ta switchda VLAN 99 (FINANCIAL) yarating, E0/2 portlarni access qilib PC1/PC3 ni VLAN 99 ga, PC2 ni VLAN 1 (DEFAULT) ga biriktiring. SW-1 da CDP ni global yoqing (cdp run) va faqat E0/2 da o‘chiring (no cdp enable).',
      topology: {
        zones: [{ x: 20, y: 8, w: 560, h: 204, label: 'VLAN 99 = FINANCIAL · SW-1/SW-2/SW-3 Triangle · CDP', color: '#22c55e' }],
        nodes: [
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'cdp run + E0/2 no cdp', x: 115, y: 58 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'VLAN 99 · .99.11', x: 280, y: 36 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'E0/2 DEFAULT (V1)', x: 325, y: 112 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'DEFAULT · .10.22', x: 505, y: 112 },
          { id: 'SW-3', type: 'switch', label: 'SW-3', sub: 'E0/2 VLAN 99', x: 115, y: 168 },
          { id: 'PC3', type: 'pc', label: 'PC3', sub: 'VLAN 99 · .99.33', x: 280, y: 184 }
        ],
        links: [
          { from: 'SW-1', to: 'PC1', fromPort: 'e0/2', label: 'no cdp', style: 'danger' },
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/0', toPort: 'e0/0', label: '', style: 'trunk' },
          { from: 'SW-1', to: 'SW-3', fromPort: 'e0/1', toPort: 'e0/0', label: '', style: 'trunk' },
          { from: 'SW-2', to: 'SW-3', fromPort: 'e0/1', toPort: 'e0/1', label: '', style: 'trunk' },
          { from: 'SW-2', to: 'PC2', fromPort: 'e0/2', label: 'VLAN 1' },
          { from: 'SW-3', to: 'PC3', fromPort: 'e0/2', label: 'VLAN 99' }
        ]
      },
      devices: [
        {
          id: 'SW-1', hostname: 'SW-1', type: 'switch', cdpRun: false,
          cdpNeighbors: [
            { deviceId: 'SW-2', localInt: 'Et 0/0', capability: 'S I', platform: '3560', portId: 'Et 0/0', ip: '' },
            { deviceId: 'SW-3', localInt: 'Et 0/1', capability: 'S I', platform: '3560', portId: 'Et 0/0', ip: '' }
          ],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk' },
            'Ethernet0/1': { mode: 'trunk' },
            'Ethernet0/2': { cdpEnable: true }
          }
        },
        {
          id: 'SW-2', hostname: 'SW-2', type: 'switch', cdpRun: true,
          cdpNeighbors: [
            { deviceId: 'SW-1', localInt: 'Et 0/0', capability: 'S I', platform: '3560', portId: 'Et 0/0', ip: '' },
            { deviceId: 'SW-3', localInt: 'Et 0/1', capability: 'S I', platform: '3560', portId: 'Et 0/1', ip: '' }
          ],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk' },
            'Ethernet0/1': { mode: 'trunk' },
            'Ethernet0/2': { cdpEnable: true }
          }
        },
        {
          id: 'SW-3', hostname: 'SW-3', type: 'switch', cdpRun: true,
          cdpNeighbors: [
            { deviceId: 'SW-1', localInt: 'Et 0/0', capability: 'S I', platform: '3560', portId: 'Et 0/1', ip: '' },
            { deviceId: 'SW-2', localInt: 'Et 0/1', capability: 'S I', platform: '3560', portId: 'Et 0/1', ip: '' }
          ],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk' },
            'Ethernet0/1': { mode: 'trunk' },
            'Ethernet0/2': { cdpEnable: true }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure VLAN 99 on all three switches (SW-1, SW-2, SW-3) and label it exactly as FINANCIAL.',
          hintUz: 'SW-1, SW-2, SW-3 da: vlan 99 -> name FINANCIAL -> exit',
          check: d => ['SW-1', 'SW-2', 'SW-3'].every(id => hasVlan(d[id], 99, /^FINANCIAL$/))
        },
        {
          id: 't2',
          text: '2. Configure the switch ports connecting to PC1 (SW-1 E0/2 -> VLAN 99), PC2 (SW-2 E0/2 -> VLAN 1), and PC3 (SW-3 E0/2 -> VLAN 99) as access ports.',
          hintUz: 'SW-1 va SW-3 int e0/2: switchport mode access + switchport access vlan 99; SW-2 int e0/2: switchport mode access (+ vlan 1)',
          check: d => d['SW-1'].interfaces['Ethernet0/2']?.mode === 'access' && d['SW-1'].interfaces['Ethernet0/2']?.accessVlan === 99 &&
                      d['SW-2'].interfaces['Ethernet0/2']?.mode === 'access' && d['SW-2'].interfaces['Ethernet0/2']?.accessVlan === 1 &&
                      d['SW-3'].interfaces['Ethernet0/2']?.mode === 'access' && d['SW-3'].interfaces['Ethernet0/2']?.accessVlan === 99
        },
        {
          id: 't3',
          text: '3. Re-enable Cisco’s neighbor discovery protocol (CDP) globally on SW-1.',
          hintUz: 'SW-1(config)# cdp run',
          check: d => d['SW-1'].cdpRun === true
        },
        {
          id: 't4',
          text: '4. Configure SW-1 E0/2 so that PC1 cannot discover SW-1 (disable CDP on E0/2 only).',
          hintUz: 'SW-1: int e0/2 -> no cdp enable',
          check: d => d['SW-1'].interfaces['Ethernet0/2']?.cdpEnable === false
        },
        {
          id: 't5',
          text: '5. Save configurations on SW-1, SW-2, and SW-3.',
          hintUz: 'Barcha 3 ta switchda: copy running-config startup-config',
          check: d => ['SW-1', 'SW-2', 'SW-3'].every(id => d[id].saved && d[id].dirty)
        }
      ],
      cheatSheet: {
        trapsUz: [
          'VLAN 99 nomi katta harflar bilan aniq "FINANCIAL" bo‘lishi shart (3 ta switchda ham!).',
          'SW-2 E0/2 (PC2) uchun "switchport mode access" yozishni unutmang (VLAN DEFAULT = VLAN 1).',
          'SW-1 da avval "cdp run" qilib global yoqing, so‘ng faqat E0/2 da "no cdp enable" bering.'
        ],
        commands: `! === SW-1 ===
enable
configure terminal
vlan 99
 name FINANCIAL
exit
interface e0/2
 switchport mode access
 switchport access vlan 99
 no cdp enable
exit
cdp run
end
copy running-config startup-config

! === SW-2 ===
enable
configure terminal
vlan 99
 name FINANCIAL
exit
interface e0/2
 switchport mode access
 switchport access vlan 1
end
copy running-config startup-config

! === SW-3 ===
enable
configure terminal
vlan 99
 name FINANCIAL
exit
interface e0/2
 switchport mode access
 switchport access vlan 99
end
copy running-config startup-config`
      }
    },

    // 4. VLAN CDP & LLDP Sim (Exact 9tut v1.1)
    {
      id: 'v11-vlan-cdp-lldp',
      edition: 'v1.1',
      title: 'VLAN CDP & LLDP Sim',
      category: '★ v1.1 · Switching & Voice',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-vlan-cdp-lldp.jpg',
      scenario: 'R1 and R2 are pre-configured. Configure SW-1 (VLAN 15 OPS, PC1 on E0/1) and SW-2 (VLAN 66 ENGINEERING, PC2 on E0/1). On BOTH switches, configure E0/2 for LLDP only (no CDP) and E0/0 for CDP only (no LLDP).',
      scenarioUz: 'SW-1 da VLAN 15 (OPS) + E0/1 PC1, SW-2 da VLAN 66 (ENGINEERING) + E0/1 PC2 sozlang. Ikkala switchda: E0/2 da faqat LLDP (no cdp enable), E0/0 da faqat CDP (no lldp transmit/receive).',
      topology: {
        zones: [
          { x: 25, y: 8, w: 235, h: 204, label: 'SW-1 · VLAN 15 (OPS)', color: '#38bdf8' },
          { x: 340, y: 8, w: 235, h: 204, label: 'SW-2 · VLAN 66 (ENGINEERING)', color: '#a78bfa' }
        ],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'V15: 172.16.15.1', x: 142, y: 36 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'V66: 192.168.66.1', x: 458, y: 36 },
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'E0/1 PC1 | E0/2 LLDP', x: 142, y: 108 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'E0/1 PC2 | E0/2 LLDP', x: 458, y: 108 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V15 · 172.16.15.10', x: 142, y: 180 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V66 · 192.168.66.50', x: 458, y: 180 }
        ],
        links: [
          { from: 'R1', to: 'SW-1', fromPort: 'e0/0', toPort: 'e0/2', label: 'LLDP only', style: 'warn' },
          { from: 'R2', to: 'SW-2', fromPort: 'e0/0', toPort: 'e0/2', label: 'LLDP only', style: 'warn' },
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/0', toPort: 'e0/0', label: 'CDP only', style: 'trunk' },
          { from: 'SW-1', to: 'PC1', fromPort: 'e0/1', label: 'VLAN 15' },
          { from: 'SW-2', to: 'PC2', fromPort: 'e0/1', label: 'VLAN 66' }
        ]
      },
      devices: [
        {
          id: 'SW-1', hostname: 'SW-1', type: 'switch', cdpRun: true, lldpRun: false,
          cdpNeighbors: [{ deviceId: 'SW-2', localInt: 'Et 0/0', capability: 'S I', platform: '3560', portId: 'Et 0/0', ip: '' }],
          lldpNeighbors: [{ deviceId: 'R1', localInt: 'Et0/2', capability: 'R', portId: 'Et0/0', ip: '172.16.15.1' }],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', cdpEnable: true, lldpTransmit: true, lldpReceive: true },
            'Ethernet0/1': {},
            'Ethernet0/2': { mode: 'trunk', cdpEnable: true, lldpTransmit: false, lldpReceive: false }
          }
        },
        {
          id: 'SW-2', hostname: 'SW-2', type: 'switch', cdpRun: true, lldpRun: false,
          cdpNeighbors: [{ deviceId: 'SW-1', localInt: 'Et 0/0', capability: 'S I', platform: '3560', portId: 'Et 0/0', ip: '' }],
          lldpNeighbors: [{ deviceId: 'R2', localInt: 'Et0/2', capability: 'R', portId: 'Et0/0', ip: '192.168.66.1' }],
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', cdpEnable: true, lldpTransmit: true, lldpReceive: true },
            'Ethernet0/1': {},
            'Ethernet0/2': { mode: 'trunk', cdpEnable: true, lldpTransmit: false, lldpReceive: false }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure SW-1 with VLAN 15 and label it exactly as OPS.',
          hintUz: 'SW-1: vlan 15 -> name OPS -> exit',
          check: d => hasVlan(d['SW-1'], 15, /^OPS$/)
        },
        {
          id: 't2',
          text: '2. Configure SW-2 with VLAN 66 and label it exactly as ENGINEERING.',
          hintUz: 'SW-2: vlan 66 -> name ENGINEERING -> exit',
          check: d => hasVlan(d['SW-2'], 66, /^ENGINEERING$/)
        },
        {
          id: 't3',
          text: '3. Configure SW-1 E0/1 (PC1) as access VLAN 15 and SW-2 E0/1 (PC2) as access VLAN 66.',
          hintUz: 'SW-1 int e0/1: switchport mode access + switchport access vlan 15; SW-2 int e0/1: vlan 66',
          check: d => d['SW-1'].interfaces['Ethernet0/1']?.mode === 'access' && d['SW-1'].interfaces['Ethernet0/1']?.accessVlan === 15 &&
                      d['SW-2'].interfaces['Ethernet0/1']?.mode === 'access' && d['SW-2'].interfaces['Ethernet0/1']?.accessVlan === 66
        },
        {
          id: 't4',
          text: '4. On BOTH SW-1 and SW-2: enable LLDP & CDP globally; configure E0/2 for LLDP only (no cdp enable) and E0/0 for CDP only (no lldp transmit/receive).',
          hintUz: 'SW-1, SW-2: lldp run; cdp run; int e0/2 -> lldp transmit, lldp receive, no cdp enable; int e0/0 -> no lldp transmit, no lldp receive, cdp enable',
          check: d => ['SW-1', 'SW-2'].every(id => {
            const s = d[id];
            const e2 = s.interfaces['Ethernet0/2'];
            const e0 = s.interfaces['Ethernet0/0'];
            return s.lldpRun && s.cdpRun &&
              e2 && e2.lldpTransmit && e2.lldpReceive && !e2.cdpEnable &&
              e0 && !e0.lldpTransmit && !e0.lldpReceive && e0.cdpEnable;
          })
        },
        {
          id: 't5',
          text: '5. Save configurations on both SW-1 and SW-2.',
          hintUz: 'copy running-config startup-config',
          check: d => d['SW-1'].saved && d['SW-2'].saved && d['SW-1'].dirty && d['SW-2'].dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'VLAN nomlari katta harf bilan aniq bo‘lsin: "OPS" (SW-1) va "ENGINEERING" (SW-2).',
          'E0/2 da CDP sukut bo‘yicha yoqiq turadi -> albatta "no cdp enable" yozing!',
          'E0/0 da esa "lldp run" qilinganda LLDP yoqilib qoladi -> albatta "no lldp transmit" va "no lldp receive" yozing!'
        ],
        commands: `! === SW-1 ===
enable
configure terminal
vlan 15
 name OPS
exit
interface e0/1
 switchport mode access
 switchport access vlan 15
exit
lldp run
cdp run
interface e0/2
 lldp transmit
 lldp receive
 no cdp enable
interface e0/0
 no lldp transmit
 no lldp receive
 cdp enable
end
copy running-config startup-config

! === SW-2 ===
enable
configure terminal
vlan 66
 name ENGINEERING
exit
interface e0/1
 switchport mode access
 switchport access vlan 66
exit
lldp run
cdp run
interface e0/2
 lldp transmit
 lldp receive
 no cdp enable
interface e0/0
 no lldp transmit
 no lldp receive
 cdp enable
end
copy running-config startup-config`
      }
    },

    // 5. VLAN Configuration Sim (Exact 9tut v1.1)
    {
      id: 'v11-vlan-config',
      edition: 'v1.1',
      title: 'VLAN Configuration Sim',
      category: '★ v1.1 · Switching & Voice',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-vlan-config.png',
      scenario: 'Configure Sw1 and Sw2 with VLANs 77 (IT_User_VLAN), 88 (HR_User_VLAN), 177 (IT_Voice_VLAN), and 188 (HR_Voice_VLAN). Assign access & voice VLANs to E0/1–3 per the table, enable LLDP on E0/0, and disable CDP/LLDP on E0/1–3.',
      scenarioUz: 'Sw1 va Sw2 da 4 ta VLAN (77, 88, 177, 188) yarating, jadval bo‘yicha E0/1–3 portlarga Data/Voice bering, E0/0 da LLDP yoqing va E0/1–3 da CDP hamda LLDP ni o‘chiring.',
      topology: {
        zones: [{ x: 30, y: 18, w: 540, h: 184, label: '77 IT_User · 88 HR_User · 177 IT_Voice · 188 HR_Voice', color: '#38bdf8' }],
        nodes: [
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'E0/1:77+177 | E0/2:77 | E0/3:88+188', x: 165, y: 112 },
          { id: 'Sw2', type: 'switch', label: 'Sw2', sub: 'E0/1:88+188 | E0/2:177 | E0/3:77', x: 435, y: 112 }
        ],
        links: [{ from: 'Sw1', to: 'Sw2', fromPort: 'e0/0', toPort: 'e0/0', label: 'LLDP (tx/rx)', style: 'trunk' }]
      },
      devices: [
        {
          id: 'Sw1', hostname: 'Sw1', type: 'switch', cdpRun: true, lldpRun: false,
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', lldpTransmit: false, lldpReceive: false },
            'Ethernet0/1': { cdpEnable: true, lldpTransmit: true, lldpReceive: true },
            'Ethernet0/2': { cdpEnable: true, lldpTransmit: true, lldpReceive: true },
            'Ethernet0/3': { cdpEnable: true, lldpTransmit: true, lldpReceive: true }
          }
        },
        {
          id: 'Sw2', hostname: 'Sw2', type: 'switch', cdpRun: true, lldpRun: false,
          interfaces: {
            'Ethernet0/0': { mode: 'trunk', lldpTransmit: false, lldpReceive: false },
            'Ethernet0/1': { cdpEnable: true, lldpTransmit: true, lldpReceive: true },
            'Ethernet0/2': { cdpEnable: true, lldpTransmit: true, lldpReceive: true },
            'Ethernet0/3': { cdpEnable: true, lldpTransmit: true, lldpReceive: true }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure Sw1 and Sw2 with VLANs 77 (IT_User_VLAN), 88 (HR_User_VLAN), 177 (IT_Voice_VLAN), and 188 (HR_Voice_VLAN).',
          hintUz: 'Sw1 & Sw2: vlan 77 name IT_User_VLAN; vlan 88 name HR_User_VLAN; vlan 177 name IT_Voice_VLAN; vlan 188 name HR_Voice_VLAN',
          check: d => ['Sw1', 'Sw2'].every(id =>
            hasVlan(d[id], 77, /^IT_User_VLAN$/) && hasVlan(d[id], 88, /^HR_User_VLAN$/) &&
            hasVlan(d[id], 177, /^IT_Voice_VLAN$/) && hasVlan(d[id], 188, /^HR_Voice_VLAN$/)
          )
        },
        {
          id: 't2',
          text: '2. Assign access & voice VLANs on Sw1 (E0/1: 77+177, E0/2: 77, E0/3: 88+188) and Sw2 (E0/1: 88+188, E0/2: voice 177, E0/3: 77).',
          hintUz: 'Jadval bo‘yicha switchport mode access, switchport access vlan ... va switchport voice vlan ... bering.',
          check: d => {
            const s1 = d.Sw1.interfaces, s2 = d.Sw2.interfaces;
            return s1['Ethernet0/1']?.mode === 'access' && s1['Ethernet0/1']?.accessVlan === 77 && s1['Ethernet0/1']?.voiceVlan === 177 &&
                   s1['Ethernet0/2']?.mode === 'access' && s1['Ethernet0/2']?.accessVlan === 77 &&
                   s1['Ethernet0/3']?.mode === 'access' && s1['Ethernet0/3']?.accessVlan === 88 && s1['Ethernet0/3']?.voiceVlan === 188 &&
                   s2['Ethernet0/1']?.mode === 'access' && s2['Ethernet0/1']?.accessVlan === 88 && s2['Ethernet0/1']?.voiceVlan === 188 &&
                   s2['Ethernet0/2']?.voiceVlan === 177 &&
                   s2['Ethernet0/3']?.mode === 'access' && s2['Ethernet0/3']?.accessVlan === 77;
          }
        },
        {
          id: 't3',
          text: '3. Enable LLDP globally and on E0/0 (lldp transmit & receive) on both Sw1 and Sw2.',
          hintUz: 'Sw1 & Sw2: lldp run; int e0/0 -> lldp transmit -> lldp receive',
          check: d => ['Sw1', 'Sw2'].every(id => d[id].lldpRun && d[id].interfaces['Ethernet0/0']?.lldpTransmit && d[id].interfaces['Ethernet0/0']?.lldpReceive)
        },
        {
          id: 't4',
          text: '4. Disable neighbor discovery (no cdp enable, no lldp transmit, no lldp receive) on E0/1, E0/2, and E0/3 on both switches.',
          hintUz: 'Sw1 & Sw2: int range e0/1 - 3 -> no cdp enable -> no lldp transmit -> no lldp receive',
          check: d => ['Sw1', 'Sw2'].every(id => ['Ethernet0/1', 'Ethernet0/2', 'Ethernet0/3'].every(p =>
            d[id].interfaces[p]?.cdpEnable === false && d[id].interfaces[p]?.lldpTransmit === false && d[id].interfaces[p]?.lldpReceive === false
          ))
        },
        {
          id: 't5',
          text: '5. Save configurations on both Sw1 and Sw2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.Sw1.saved && d.Sw2.saved && d.Sw1.dirty && d.Sw2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Sw1 va Sw2 da portlar bir xil EMAS! Jadvalga diqqat bilan qarang (Sw2 da E0/1=88+188, E0/2=177, E0/3=77).',
          'E0/1–3 da ham CDP, ham LLDP ni o‘chiring (no cdp enable, no lldp transmit, no lldp receive).'
        ],
        commands: `! === Sw1 ===
enable
configure terminal
vlan 77
 name IT_User_VLAN
vlan 88
 name HR_User_VLAN
vlan 177
 name IT_Voice_VLAN
vlan 188
 name HR_Voice_VLAN
exit
interface range e0/1 - 2
 switchport mode access
 switchport access vlan 77
interface e0/1
 switchport voice vlan 177
interface e0/3
 switchport mode access
 switchport access vlan 88
 switchport voice vlan 188
exit
lldp run
interface e0/0
 lldp transmit
 lldp receive
interface range e0/1 - 3
 no cdp enable
 no lldp transmit
 no lldp receive
end
copy running-config startup-config

! === Sw2 ===
enable
configure terminal
vlan 77
 name IT_User_VLAN
vlan 88
 name HR_User_VLAN
vlan 177
 name IT_Voice_VLAN
vlan 188
 name HR_Voice_VLAN
exit
interface e0/3
 switchport mode access
 switchport access vlan 77
interface e0/1
 switchport mode access
 switchport access vlan 88
 switchport voice vlan 188
interface e0/2
 switchport mode access
 switchport voice vlan 177
exit
lldp run
interface e0/0
 lldp transmit
 lldp receive
interface range e0/1 - 3
 no cdp enable
 no lldp transmit
 no lldp receive
end
copy running-config startup-config`
      }
    },

    // 6. Allowed, Native VLAN & LACP Sim (Exact 9tut v1.1)
    {
      id: 'v11-allowed-native-lacp-1',
      edition: 'v1.1',
      title: 'Allowed, Native VLAN & LACP Sim',
      category: '★ v1.1 · Trunking & LACP',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-allowed-native-lacp-1.png',
      scenario: 'All physical cabling is in place and verified. Router R1 is configured and passing traffic for VLANs 5 and 6. All relevant ports are pre-configured as 802.1q trunks. Configure allowed VLANs, Native VLAN 77, and LACP Port-channel 34 across SW-1, SW-2, SW-3, and SW-4.',
      scenarioUz: 'Barcha trunklar oldindan 802.1q qilib sozlangan. SW-1 E0/0 ga faqat VLAN 5,6; SW-1/SW-2 E0/1 ga Native VLAN 77; SW-2 E0/2 ga faqat VLAN 6; SW-3 (active) va SW-4 (passive) E0/0-1 da Po34 LACP sozlang.',
      topology: {
        zones: [{ x: 40, y: 8, w: 520, h: 204, label: '802.1Q Trunks Pre-Configured · Native VLAN 77 · Po34 (LACP)', color: '#00bceb' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'VLAN 5, 6', x: 145, y: 34 },
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'E0/0: 5,6 | E0/1: N77', x: 145, y: 95 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'E0/1: N77 | E0/2: 6', x: 455, y: 95 },
          { id: 'SW-3', type: 'switch', label: 'SW-3', sub: 'Po34 Active', x: 145, y: 175 },
          { id: 'SW-4', type: 'switch', label: 'SW-4', sub: 'Po34 Passive', x: 455, y: 175 }
        ],
        links: [
          { from: 'R1', to: 'SW-1', toPort: 'e0/0', label: 'VLAN 5,6' },
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/1', toPort: 'e0/1', label: 'Native 77', style: 'trunk' },
          { from: 'SW-1', to: 'SW-3', fromPort: 'e0/2', toPort: 'e0/2', label: '' },
          { from: 'SW-2', to: 'SW-4', fromPort: 'e0/2', toPort: 'e0/2', label: 'VLAN 6' },
          { from: 'SW-3', to: 'SW-4', fromPort: 'e0/0-1', toPort: 'e0/0-1', label: 'Po34 (LACP)', style: 'bundle' }
        ]
      },
      devices: [
        {
          id: 'SW-1', hostname: 'SW-1', type: 'switch',
          vlans: { 5: { name: 'VLAN0005' }, 6: { name: 'VLAN0006' }, 77: { name: 'VLAN0077' } },
          interfaces: {
            'Ethernet0/0': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' }
          }
        },
        {
          id: 'SW-2', hostname: 'SW-2', type: 'switch',
          vlans: { 5: { name: 'VLAN0005' }, 6: { name: 'VLAN0006' }, 77: { name: 'VLAN0077' } },
          interfaces: {
            'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' }
          }
        },
        {
          id: 'SW-3', hostname: 'SW-3', type: 'switch',
          interfaces: {
            'Ethernet0/0': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' }
          }
        },
        {
          id: 'SW-4', hostname: 'SW-4', type: 'switch',
          interfaces: {
            'Ethernet0/0': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' },
            'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure SW-1 port E0/0 to permit only VLANs 5 and 6.',
          hintUz: 'SW-1: int e0/0 -> switchport trunk allowed vlan 5,6',
          check: d => {
            const a = d['SW-1'].interfaces['Ethernet0/0']?.allowedVlans;
            return hasAllowedVlan(a, 5) && hasAllowedVlan(a, 6) && !hasAllowedVlan(a, 1) && !hasAllowedVlan(a, 77);
          }
        },
        {
          id: 't2',
          text: '2. Configure both SW-1 and SW-2 E0/1 ports to send and receive untagged traffic over VLAN 77.',
          hintUz: 'SW-1 va SW-2 da: int e0/1 -> switchport trunk native vlan 77',
          check: d => d['SW-1'].interfaces['Ethernet0/1']?.nativeVlan === 77 && d['SW-2'].interfaces['Ethernet0/1']?.nativeVlan === 77
        },
        {
          id: 't3',
          text: '3. Configure SW-2 E0/2 port to permit only VLAN 6.',
          hintUz: 'SW-2: int e0/2 -> switchport trunk allowed vlan 6',
          check: d => {
            const a = d['SW-2'].interfaces['Ethernet0/2']?.allowedVlans;
            return hasAllowedVlan(a, 6) && !hasAllowedVlan(a, 5) && !hasAllowedVlan(a, 1);
          }
        },
        {
          id: 't4',
          text: '4. Configure SW-3 (active) and SW-4 (passive) ports E0/0 and E0/1 for LACP using designated Port-channel 34.',
          hintUz: 'SW-3: int range e0/0 - 1 -> channel-group 34 mode active; SW-4: channel-group 34 mode passive',
          check: d => ['Ethernet0/0', 'Ethernet0/1'].every(p =>
            d['SW-3'].interfaces[p]?.channelGroup?.id === 34 && d['SW-3'].interfaces[p]?.channelGroup?.mode === 'active' &&
            d['SW-4'].interfaces[p]?.channelGroup?.id === 34 && d['SW-4'].interfaces[p]?.channelGroup?.mode === 'passive'
          )
        },
        {
          id: 't5',
          text: '5. Save configurations on SW-1, SW-2, SW-3, and SW-4.',
          hintUz: 'Barcha 4 ta switchda: copy running-config startup-config',
          check: d => ['SW-1', 'SW-2', 'SW-3', 'SW-4'].every(id => d[id].saved && d[id].dirty)
        }
      ],
      cheatSheet: {
        trapsUz: [
          '"untagged traffic over VLAN 77" = Native VLAN 77 ("switchport trunk native vlan 77") — SW-1 va SW-2 ikkalasida ham!',
          '"immediately negotiate" = active (SW-3), "must not initiate" = passive (SW-4).',
          '"designated number assignment" = rasmdagi Po34 (channel-group 34).'
        ],
        commands: `! === SW-1 ===
enable
configure terminal
interface e0/0
 switchport trunk allowed vlan 5,6
interface e0/1
 switchport trunk native vlan 77
end
copy running-config startup-config

! === SW-2 ===
enable
configure terminal
interface e0/1
 switchport trunk native vlan 77
interface e0/2
 switchport trunk allowed vlan 6
end
copy running-config startup-config

! === SW-3 ===
enable
configure terminal
interface range e0/0 - 1
 channel-group 34 mode active
end
copy running-config startup-config

! === SW-4 ===
enable
configure terminal
interface range e0/0 - 1
 channel-group 34 mode passive
end
copy running-config startup-config`
      }
    },

    // 7. Allowed, Native VLAN & LACP Sim 2 (Exact 9tut v1.1)
    {
      id: 'v11-allowed-native-lacp-2',
      edition: 'v1.1',
      title: 'Allowed, Native VLAN & LACP Sim 2',
      category: '★ v1.1 · Trunking & LACP',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-allowed-native-lacp-2.png',
      scenario: 'All ports on SW-1, SW-2, SW-3, and SW-4 are pre-configured as 802.1q trunks. Permit only allowed VLANs 56,77 on SW-1/SW-2 (E0/1–2) and SW-3/SW-4 (E0/2), set Native VLAN 99 on SW-1/SW-2 E0/1, and bundle SW-3/SW-4 E0/0–1 into LACP Po34 (both active).',
      scenarioUz: 'Barcha portlar oldindan 802.1q trunk. SW-1/SW-2 (E0/1–2) va SW-3/SW-4 (E0/2) da allowed vlan 56,77; SW-1/SW-2 E0/1 da native vlan 99; SW-3/SW-4 E0/0–1 da Po34 (ikkala tomon active) sozlang.',
      topology: {
        zones: [{ x: 40, y: 8, w: 520, h: 204, label: 'Allowed: 56, 77 · Untagged (Native): 99 · Po34 (LACP Active/Active)', color: '#38bdf8' }],
        nodes: [
          { id: 'SW-1', type: 'switch', label: 'SW-1', sub: 'E0/1-2: 56,77 | E0/1: N99', x: 150, y: 58 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'E0/1-2: 56,77 | E0/1: N99', x: 450, y: 58 },
          { id: 'SW-3', type: 'switch', label: 'SW-3', sub: 'E0/2: 56,77 | Po34 Active', x: 150, y: 164 },
          { id: 'SW-4', type: 'switch', label: 'SW-4', sub: 'E0/2: 56,77 | Po34 Active', x: 450, y: 164 }
        ],
        links: [
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/1', toPort: 'e0/1', label: '56,77 + Native 99', style: 'trunk' },
          { from: 'SW-1', to: 'SW-3', fromPort: 'e0/2', toPort: 'e0/2', label: 'VLAN 56,77' },
          { from: 'SW-2', to: 'SW-4', fromPort: 'e0/2', toPort: 'e0/2', label: 'VLAN 56,77' },
          { from: 'SW-3', to: 'SW-4', fromPort: 'e0/0-1', toPort: 'e0/0-1', label: 'Po34 (Active/Active)', style: 'bundle' }
        ]
      },
      devices: [
        { id: 'SW-1', hostname: 'SW-1', type: 'switch', vlans: { 56: { name: 'V56' }, 77: { name: 'V77' }, 99: { name: 'V99' } }, interfaces: { 'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' }, 'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' } } },
        { id: 'SW-2', hostname: 'SW-2', type: 'switch', vlans: { 56: { name: 'V56' }, 77: { name: 'V77' }, 99: { name: 'V99' } }, interfaces: { 'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' }, 'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' } } },
        { id: 'SW-3', hostname: 'SW-3', type: 'switch', interfaces: { 'Ethernet0/0': { trunkEncap: 'dot1q', mode: 'trunk' }, 'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' }, 'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' } } },
        { id: 'SW-4', hostname: 'SW-4', type: 'switch', interfaces: { 'Ethernet0/0': { trunkEncap: 'dot1q', mode: 'trunk' }, 'Ethernet0/1': { trunkEncap: 'dot1q', mode: 'trunk' }, 'Ethernet0/2': { trunkEncap: 'dot1q', mode: 'trunk' } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure both SW-1 and SW-2 ports E0/1 and E0/2 to permit only VLANs 56 and 77.',
          hintUz: 'SW-1 va SW-2 da: int range e0/1 - 2 -> switchport trunk allowed vlan 56,77',
          check: d => ['SW-1', 'SW-2'].every(id => ['Ethernet0/1', 'Ethernet0/2'].every(p => {
            const a = d[id].interfaces[p]?.allowedVlans;
            return hasAllowedVlan(a, 56) && hasAllowedVlan(a, 77) && !hasAllowedVlan(a, 1);
          }))
        },
        {
          id: 't2',
          text: '2. Configure both SW-3 and SW-4 ports E0/2 to permit only VLANs 56 and 77.',
          hintUz: 'SW-3 va SW-4 da: int e0/2 -> switchport trunk allowed vlan 56,77',
          check: d => ['SW-3', 'SW-4'].every(id => {
            const a = d[id].interfaces['Ethernet0/2']?.allowedVlans;
            return hasAllowedVlan(a, 56) && hasAllowedVlan(a, 77) && !hasAllowedVlan(a, 1);
          })
        },
        {
          id: 't3',
          text: '3. Configure both SW-1 and SW-2 E0/1 ports to send and receive untagged traffic over VLAN 99.',
          hintUz: 'SW-1 va SW-2 da: int e0/1 -> switchport trunk native vlan 99',
          check: d => d['SW-1'].interfaces['Ethernet0/1']?.nativeVlan === 99 && d['SW-2'].interfaces['Ethernet0/1']?.nativeVlan === 99
        },
        {
          id: 't4',
          text: '4. Configure both SW-3 and SW-4 ports E0/0 and E0/1 for LACP Port-channel 34 with ALL ports immediately negotiating (mode active).',
          hintUz: 'SW-3 va SW-4 da: int range e0/0 - 1 -> channel-group 34 mode active',
          check: d => ['SW-3', 'SW-4'].every(id => ['Ethernet0/0', 'Ethernet0/1'].every(p =>
            d[id].interfaces[p]?.channelGroup?.id === 34 && d[id].interfaces[p]?.channelGroup?.mode === 'active'
          ))
        },
        {
          id: 't5',
          text: '5. Save configurations on SW-1, SW-2, SW-3, and SW-4.',
          hintUz: 'Barcha 4 ta switchda: copy running-config startup-config',
          check: d => ['SW-1', 'SW-2', 'SW-3', 'SW-4'].every(id => d[id].saved && d[id].dirty)
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Bu versiyada (Sim 2) "All ports must immediately negotiate" deyilgan — ya’ni SW-3 VA SW-4 ikkalasi ham "mode active"!',
          'SW-1 va SW-2 da E0/1 ham allowed 56,77, ham native vlan 99 oladi.'
        ],
        commands: `! === SW-1 & SW-2 ===
enable
configure terminal
interface range e0/1 - 2
 switchport trunk allowed vlan 56,77
interface e0/1
 switchport trunk native vlan 99
end
copy running-config startup-config

! === SW-3 & SW-4 ===
enable
configure terminal
interface e0/2
 switchport trunk allowed vlan 56,77
interface range e0/0 - 1
 channel-group 34 mode active
end
copy running-config startup-config`
      }
    },

    // 8. Trunking & LACP Sim (Exact 9tut v1.1)
    {
      id: 'v11-trunking-lacp',
      edition: 'v1.1',
      title: 'Trunking & LACP Sim',
      category: '★ v1.1 · Trunking & LACP',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-trunking-lacp.png',
      scenario: 'Task 1: Configure 802.1Q trunks between Sw1 and Sw2 on E0/0 and E0/1 with Native VLAN 45 and allowed VLANs 15,45. Task 2: Bundle E0/0 and E0/1 into LACP Port-channel 15 with both sides actively negotiating.',
      scenarioUz: 'Sw1 va Sw2 da E0/0-1 portlarini 802.1Q trunk (Native VLAN 45, Allowed VLAN 15,45) qiling va ikkala tomonda ham "channel-group 15 mode active" bilan Po15 yarating.',
      topology: {
        zones: [{ x: 35, y: 8, w: 530, h: 204, label: 'Po 15 (LACP Active/Active) · 802.1Q · Native 45 · Allowed 15,45', color: '#00bceb' }],
        nodes: [
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'VLAN 15 · 10.15.15.10', x: 155, y: 50 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'VLAN 15 · 10.15.15.20', x: 445, y: 50 },
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'E0/0-1 Active', x: 155, y: 158 },
          { id: 'Sw2', type: 'switch', label: 'Sw2', sub: 'E0/0-1 Active', x: 445, y: 158 }
        ],
        links: [
          { from: 'PC1', to: 'Sw1', toPort: 'e0/2', label: 'VLAN 15' },
          { from: 'PC2', to: 'Sw2', toPort: 'e0/2', label: 'VLAN 15' },
          { from: 'Sw1', to: 'Sw2', fromPort: 'e0/0-1', toPort: 'e0/0-1', label: 'Po 15 (LACP)', style: 'bundle' }
        ]
      },
      devices: [
        { id: 'Sw1', hostname: 'Sw1', type: 'switch', vlans: { 15: { name: 'VLAN0015' }, 45: { name: 'VLAN0045' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/2': { mode: 'access', accessVlan: 15 } } },
        { id: 'Sw2', hostname: 'Sw2', type: 'switch', vlans: { 15: { name: 'VLAN0015' }, 45: { name: 'VLAN0045' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/2': { mode: 'access', accessVlan: 15 } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure 802.1Q trunks on E0/0 and E0/1 (or Po15) on BOTH Sw1 and Sw2: Native VLAN 45 and allowed VLANs 15 and 45 only.',
          hintUz: 'Sw1 & Sw2: int range e0/0 - 1 -> switchport trunk encapsulation dot1q -> switchport mode trunk -> switchport trunk native vlan 45 -> switchport trunk allowed vlan 15,45',
          check: d => [d.Sw1, d.Sw2].every(s => {
            const checkIf = (i) => i && i.trunkEncap === 'dot1q' && i.mode === 'trunk' && i.nativeVlan === 45 && hasAllowedVlan(i.allowedVlans, 15) && hasAllowedVlan(i.allowedVlans, 45) && !hasAllowedVlan(i.allowedVlans, 1);
            return (checkIf(s.interfaces['Ethernet0/0']) && checkIf(s.interfaces['Ethernet0/1'])) || checkIf(s.interfaces['Port-channel15']);
          })
        },
        {
          id: 't2',
          text: '2. Combine E0/0 and E0/1 into IEEE 802.3ad (LACP) Port-channel 15 with BOTH Sw1 and Sw2 negotiating (mode active).',
          hintUz: 'Sw1 & Sw2: int range e0/0 - 1 -> channel-group 15 mode active',
          check: d => [d.Sw1, d.Sw2].every(s => ['Ethernet0/0', 'Ethernet0/1'].every(p => s.interfaces[p]?.channelGroup?.id === 15 && s.interfaces[p]?.channelGroup?.mode === 'active'))
        },
        {
          id: 't3',
          text: '3. Save configurations on both Sw1 and Sw2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.Sw1.saved && d.Sw2.saved && d.Sw1.dirty && d.Sw2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '"IEEE standard frame tagging method" = 802.1Q ("switchport trunk encapsulation dot1q").',
          '"untagged VLAN 45" = Native VLAN 45 ("switchport trunk native vlan 45"), va allowed ro‘yxatiga 15,45 ikkalasini kiriting!',
          '"Both links must negotiate aggregation" = ikkala switchda ham "channel-group 15 mode active".'
        ],
        commands: `! === Sw1 & Sw2 ===
enable
configure terminal
interface range e0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 45
 switchport trunk allowed vlan 15,45
 channel-group 15 mode active
end
copy running-config startup-config`
      }
    },

    // 9. 802.1Q Trunking & LACP (Exact 9tut v1.1)
    {
      id: 'v11-8021q-lacp',
      edition: 'v1.1',
      title: '802.1Q Trunking & LACP',
      category: '★ v1.1 · Trunking & LACP',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-8021q-lacp.png',
      scenario: 'Task 1: Configure 802.1Q trunks between SW1 and SW2 on E0/0 and E0/1 allowing only the PC VLANs (10 and 30). Task 2: Bundle E0/0 and E0/1 into IEEE 802.3ad (LACP) Port-channel 10 with both sides actively negotiating.',
      scenarioUz: 'SW1 va SW2 da E0/0-1 portlarini 802.1Q trunk (faqat PC VLANlari: 10,30) qiling va ikkala switchda "channel-group 10 mode active" bilan PO 10 yarating.',
      topology: {
        zones: [{ x: 35, y: 8, w: 530, h: 204, label: 'PO 10 (LACP Active/Active) · 802.1Q Trunk · Allowed VLANs 10, 30', color: '#22c55e' }],
        nodes: [
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V10 · 10.2.2.10', x: 145, y: 36 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V10 · 10.2.2.20', x: 455, y: 36 },
          { id: 'SW1', type: 'switch', label: 'SW1', sub: 'E0/0-1 Active', x: 145, y: 110 },
          { id: 'SW2', type: 'switch', label: 'SW2', sub: 'E0/0-1 Active', x: 455, y: 110 },
          { id: 'PC3', type: 'pc', label: 'PC3', sub: 'V30 · 10.3.3.10', x: 145, y: 184 },
          { id: 'PC4', type: 'pc', label: 'PC4', sub: 'V30 · 10.3.3.20', x: 455, y: 184 }
        ],
        links: [
          { from: 'PC1', to: 'SW1', toPort: 'e0/2', label: 'VLAN 10' },
          { from: 'PC2', to: 'SW2', toPort: 'e0/2', label: 'VLAN 10' },
          { from: 'SW1', to: 'SW2', fromPort: 'e0/0-1', toPort: 'e0/0-1', label: 'PO 10 (LACP)', style: 'bundle' },
          { from: 'SW1', to: 'PC3', fromPort: 'e0/3', label: 'VLAN 30' },
          { from: 'SW2', to: 'PC4', fromPort: 'e0/3', label: 'VLAN 30' }
        ]
      },
      devices: [
        { id: 'SW1', hostname: 'SW1', type: 'switch', vlans: { 10: { name: 'VLAN0010' }, 30: { name: 'VLAN0030' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/2': { mode: 'access', accessVlan: 10 }, 'Ethernet0/3': { mode: 'access', accessVlan: 30 } } },
        { id: 'SW2', hostname: 'SW2', type: 'switch', vlans: { 10: { name: 'VLAN0010' }, 30: { name: 'VLAN0030' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/1': {}, 'Ethernet0/2': { mode: 'access', accessVlan: 10 }, 'Ethernet0/3': { mode: 'access', accessVlan: 30 } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure 802.1Q trunks on E0/0 and E0/1 (or Po10) on BOTH SW1 and SW2, allowing ONLY VLANs 10 and 30.',
          hintUz: 'SW1 & SW2: int range e0/0 - 1 -> switchport trunk encapsulation dot1q -> switchport mode trunk -> switchport trunk allowed vlan 10,30',
          check: d => [d.SW1, d.SW2].every(s => {
            const ok = (i) => i && i.trunkEncap === 'dot1q' && i.mode === 'trunk' && hasAllowedVlan(i.allowedVlans, 10) && hasAllowedVlan(i.allowedVlans, 30) && !hasAllowedVlan(i.allowedVlans, 1);
            return (ok(s.interfaces['Ethernet0/0']) && ok(s.interfaces['Ethernet0/1'])) || ok(s.interfaces['Port-channel10']);
          })
        },
        {
          id: 't2',
          text: '2. Combine E0/0 and E0/1 into IEEE 802.3ad (LACP) Port-channel 10 with BOTH SW1 and SW2 negotiating (mode active).',
          hintUz: 'SW1 & SW2: int range e0/0 - 1 -> channel-group 10 mode active',
          check: d => [d.SW1, d.SW2].every(s => ['Ethernet0/0', 'Ethernet0/1'].every(p => s.interfaces[p]?.channelGroup?.id === 10 && s.interfaces[p]?.channelGroup?.mode === 'active'))
        },
        {
          id: 't3',
          text: '3. Save configurations on both SW1 and SW2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.SW1.saved && d.SW2.saved && d.SW1.dirty && d.SW2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '"Only the VLANs for the PCs" = faqat VLAN 10 va 30 ("switchport trunk allowed vlan 10,30").',
          '"Both links must negotiate aggregation" = SW1 va SW2 ikkalasida ham "channel-group 10 mode active".'
        ],
        commands: `! === SW1 & SW2 ===
enable
configure terminal
interface range e0/0 - 1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10,30
 channel-group 10 mode active
end
copy running-config startup-config`
      }
    },

    // 10. 802.1Q Trunking, Native VLAN & LACP (Exact 9tut v1.1)
    {
      id: 'v11-8021q-native-lacp',
      edition: 'v1.1',
      title: '802.1Q Trunking, Native VLAN & LACP',
      category: '★ v1.1 · Trunking & LACP',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-8021q-native-lacp.png',
      scenario: 'SW-1 is pre-configured and inaccessible. On SW-2 and SW-3: (1) Configure E0/0 as 802.1Q trunk allowing VLAN 10 with untagged Native VLAN 11, (2) Configure E0/2 and E0/3 as 802.1Q trunks tagging all VLANs, (3) Bundle E0/2–3 into LACP Po23 (SW-2 passive, SW-3 active).',
      scenarioUz: 'SW-1 yopiq. SW-2 va SW-3 da: E0/0 ni 802.1Q trunk (allowed 10, native 11, untagged), E0/2–3 ni 802.1Q trunk (barcha VLANlar tagged: vlan dot1q tag native) va Po23 LACP (SW-2 passive, SW-3 active) qiling.',
      topology: {
        zones: [{ x: 40, y: 8, w: 520, h: 204, label: 'SW-1 (Locked) · E0/0: V10 + Native 11 · Po23: SW-2 Passive / SW-3 Active', color: '#a78bfa' }],
        nodes: [
          { id: 'SW-1', type: 'switch', label: 'SW-1 (Locked)', sub: 'Native VLAN 11', x: 300, y: 46 },
          { id: 'SW-2', type: 'switch', label: 'SW-2', sub: 'Po23 Passive', x: 145, y: 162 },
          { id: 'SW-3', type: 'switch', label: 'SW-3', sub: 'Po23 Active', x: 455, y: 162 }
        ],
        links: [
          { from: 'SW-1', to: 'SW-2', fromPort: 'e0/0', toPort: 'e0/0', label: 'V10 + Native 11' },
          { from: 'SW-1', to: 'SW-3', fromPort: 'e0/1', toPort: 'e0/0', label: 'V10 + Native 11' },
          { from: 'SW-2', to: 'SW-3', fromPort: 'e0/2-3', toPort: 'e0/2-3', label: 'Po23 (LACP)', style: 'bundle' }
        ]
      },
      devices: [
        { id: 'SW-2', hostname: 'SW-2', type: 'switch', vlans: { 10: { name: 'VLAN0010' }, 11: { name: 'VLAN0011' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/2': {}, 'Ethernet0/3': {} } },
        { id: 'SW-3', hostname: 'SW-3', type: 'switch', vlans: { 10: { name: 'VLAN0010' }, 11: { name: 'VLAN0011' } }, interfaces: { 'Ethernet0/0': {}, 'Ethernet0/2': {}, 'Ethernet0/3': {} } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure SW-2 and SW-3 E0/0 as 802.1Q trunks allowing VLAN 10 (only tag VLAN 10).',
          hintUz: 'SW-2 & SW-3: int e0/0 -> switchport trunk encapsulation dot1q -> switchport mode trunk -> switchport trunk allowed vlan 10',
          check: d => ['SW-2', 'SW-3'].every(id => {
            const i = d[id].interfaces['Ethernet0/0'];
            return i && i.trunkEncap === 'dot1q' && i.mode === 'trunk' && hasAllowedVlan(i.allowedVlans, 10);
          })
        },
        {
          id: 't2',
          text: '2. Configure SW-2 and SW-3 E0/0 to send and receive untagged traffic over Native VLAN 11.',
          hintUz: 'SW-2 & SW-3: int e0/0 -> switchport trunk native vlan 11 (va agar global vlan dot1q tag native yoqilgan bo‘lsa: no switchport trunk native vlan tag)',
          check: d => ['SW-2', 'SW-3'].every(id => d[id].interfaces['Ethernet0/0']?.nativeVlan === 11)
        },
        {
          id: 't3',
          text: '3. Configure SW-2 and SW-3 E0/2 and E0/3 as 802.1Q trunks tagging all VLANs (vlan dot1q tag native + no switchport trunk native vlan tag on E0/0).',
          hintUz: 'int range e0/2 - 3 -> sw t e dot1q -> sw m t; global: vlan dot1q tag native; int e0/0 -> no switchport trunk native vlan tag',
          check: d => ['SW-2', 'SW-3'].every(id => {
            const s = d[id];
            const trunkOk = ['Ethernet0/2', 'Ethernet0/3'].every(p => s.interfaces[p]?.trunkEncap === 'dot1q' && s.interfaces[p]?.mode === 'trunk');
            const tagOk = (s.vlanDot1qTagNative && s.interfaces['Ethernet0/0']?.nativeVlanTag === false) ||
                          ['Ethernet0/2', 'Ethernet0/3'].every(p => s.interfaces[p]?.nativeVlanTag === true);
            return trunkOk && tagOk;
          })
        },
        {
          id: 't4',
          text: '4. Configure LACP Port-channel 23 on E0/2 and E0/3: SW-2 must NOT initiate (passive), SW-3 must immediately negotiate (active).',
          hintUz: 'SW-2: int range e0/2 - 3 -> channel-group 23 mode passive; SW-3: channel-group 23 mode active',
          check: d => ['Ethernet0/2', 'Ethernet0/3'].every(p =>
            d['SW-2'].interfaces[p]?.channelGroup?.id === 23 && d['SW-2'].interfaces[p]?.channelGroup?.mode === 'passive' &&
            d['SW-3'].interfaces[p]?.channelGroup?.id === 23 && d['SW-3'].interfaces[p]?.channelGroup?.mode === 'active'
          )
        },
        {
          id: 't5',
          text: '5. Save configurations on both SW-2 and SW-3.',
          hintUz: 'copy running-config startup-config',
          check: d => d['SW-2'].saved && d['SW-3'].saved && d['SW-2'].dirty && d['SW-3'].dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Global "vlan dot1q tag native" barcha trunklarda native VLAN ni teglaydi — shuning uchun E0/0 da "no switchport trunk native vlan tag" yozish shart!',
          'SW-2 = passive ("must not initiate"), SW-3 = active ("immediately negotiate"), Po23.'
        ],
        commands: `! === SW-2 ===
enable
configure terminal
vlan dot1q tag native
interface e0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10
 switchport trunk native vlan 11
 no switchport trunk native vlan tag
interface range e0/2 - 3
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 23 mode passive
end
copy running-config startup-config

! === SW-3 ===
enable
configure terminal
vlan dot1q tag native
interface e0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk allowed vlan 10
 switchport trunk native vlan 11
 no switchport trunk native vlan tag
interface range e0/2 - 3
 switchport trunk encapsulation dot1q
 switchport mode trunk
 channel-group 23 mode active
end
copy running-config startup-config`
      }
    },

    // 11. IPv4 and IPv6 Connectivity Sim (Exact 9tut v1.1)
    {
      id: 'v11-ipv4-ipv6-conn',
      edition: 'v1.1',
      title: 'IPv4 and IPv6 Connectivity Sim',
      category: '★ v1.1 · IPv4/IPv6 & Static',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-ipv4-ipv6-conn.png',
      scenario: 'Configure IPv4 and IPv6 connectivity between R1 and R2 on Ethernet0/1. Use the next usable /28 from 192.168.180.0/24 (192.168.180.0/28 is unavailable): R1 gets the first usable host, R2 gets the last usable host. Configure IPv6 2001:db8:acca::1/64 on R1 and ::2/64 on R2, and verify ping.',
      scenarioUz: 'R1 va R2 E0/1 portlariga 192.168.180.0/28 dan KEYINGI /28 tarmoq (192.168.180.16/28) dan R1 ga 1-host (.17), R2 ga oxirgi host (.30) hamda IPv6 (2001:db8:acca::1/64 va ::2/64) bering va no shutdown qiling.',
      topology: {
        zones: [{ x: 35, y: 18, w: 530, h: 184, label: 'Next /28: 192.168.180.16/28 (.17 – .30) · IPv6: 2001:db8:acca::/64', color: '#38bdf8' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: '.180.x/28 · acca::1/64', x: 160, y: 112 },
          { id: 'R2', type: 'router', label: 'R2', sub: '.180.x/28 · acca::2/64', x: 440, y: 112 }
        ],
        links: [{ from: 'R1', to: 'R2', fromPort: 'e0/1', toPort: 'e0/1', label: 'IPv4 /28 + IPv6 /64', style: 'trunk' }]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/1': { shutdown: true } } },
        { id: 'R2', hostname: 'R2', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/1': { shutdown: true } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure R1 E0/1 with the first usable host of the next /28 subnet (192.168.180.17 255.255.255.240) and bring it up (no shutdown).',
          hintUz: '192.168.180.0/28 band -> keyingi subnet 192.168.180.16/28. 1-host = 192.168.180.17, mask 255.255.255.240.',
          check: d => { const i = d.R1.interfaces['Ethernet0/1']; return i && i.ip === '192.168.180.17' && i.mask === '255.255.255.240' && !i.shutdown; }
        },
        {
          id: 't2',
          text: '2. Configure R2 E0/1 with the last usable host of the /28 subnet (192.168.180.30 255.255.255.240) and bring it up (no shutdown).',
          hintUz: '192.168.180.16..31 oralig‘ida broadcast = .31, oxirgi usable host = 192.168.180.30.',
          check: d => { const i = d.R2.interfaces['Ethernet0/1']; return i && i.ip === '192.168.180.30' && i.mask === '255.255.255.240' && !i.shutdown; }
        },
        {
          id: 't3',
          text: '3. Configure IPv6 2001:db8:acca::1/64 on R1 E0/1 and 2001:db8:acca::2/64 on R2 E0/1.',
          hintUz: 'R1 int e0/1: ipv6 address 2001:db8:acca::1/64; R2 int e0/1: ipv6 address 2001:db8:acca::2/64',
          check: d => d.R1.interfaces['Ethernet0/1']?.ipv6.some(a => /^2001:0?DB8:ACCA::1\/64$/i.test(a)) &&
                      d.R2.interfaces['Ethernet0/1']?.ipv6.some(a => /^2001:0?DB8:ACCA::2\/64$/i.test(a))
        },
        {
          id: 't4',
          text: '4. Save configurations on both R1 and R2.',
          hintUz: 'R1 va R2 da: copy running-config startup-config',
          check: d => d.R1.saved && d.R2.saved && d.R1.dirty && d.R2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '192.168.180.0/28 ishlatib bo‘lmaydi! /28 qadami = 16 -> keyingi subnet 192.168.180.16/28 (16..31).',
          '1-host = .17, oxirgi host = .30, maska = 255.255.255.240.',
          'Ikkala routerda ham "no shutdown" yozishni unutmang!'
        ],
        commands: `! === R1 ===
enable
configure terminal
interface e0/1
 ip address 192.168.180.17 255.255.255.240
 ipv6 address 2001:db8:acca::1/64
 no shutdown
end
copy running-config startup-config

! === R2 ===
enable
configure terminal
interface e0/1
 ip address 192.168.180.30 255.255.255.240
 ipv6 address 2001:db8:acca::2/64
 no shutdown
end
copy running-config startup-config`
      }
    },

    // 12. IPv4 and IPv6 Assignment Sim (Exact 9tut v1.1)
    {
      id: 'v11-ipv4-ipv6-assign-1',
      edition: 'v1.1',
      title: 'IPv4 and IPv6 Assignment Sim',
      category: '★ v1.1 · IPv4/IPv6 & Static',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-ipv4-ipv6-assign-1.png',
      scenario: 'Configure IPv4 (10.0.12.4/30) and IPv6 (2001:db8:12::/126) on E0/0 between R1 and R2. R1 gets the first usable host address and R2 gets the last usable host address for both IPv4 and IPv6 (do NOT assign the IPv6 subnet-router anycast address ::0). Verify connectivity with ping.',
      scenarioUz: 'R1 va R2 E0/0 portlariga IPv4 (10.0.12.4/30 -> R1 .5, R2 .6) va IPv6 (2001:db8:12::/126 -> R1 ::1, R2 ::3, chunki IPv6 da broadcast yo‘q!) bering va no shutdown qiling.',
      topology: {
        zones: [{ x: 35, y: 18, w: 530, h: 184, label: 'IPv4: 10.0.12.4/30 (.5 – .6) · IPv6: 2001:db8:12::/126 (::1 – ::3)', color: '#38bdf8' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'First Usable (.5 / ::1)', x: 160, y: 112 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'Last Usable (.6 / ::3)', x: 440, y: 112 }
        ],
        links: [{ from: 'R1', to: 'R2', fromPort: 'e0/0', toPort: 'e0/0', label: '10.0.12.4/30 + ::/126', style: 'trunk' }]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { shutdown: true } } },
        { id: 'R2', hostname: 'R2', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/0': { shutdown: true } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure IPv4 on E0/0: R1 with first usable host (10.0.12.5 255.255.255.252) and R2 with last usable host (10.0.12.6 255.255.255.252), both no shutdown.',
          hintUz: '10.0.12.4/30 -> network .4, broadcast .7. R1 = 10.0.12.5, R2 = 10.0.12.6, mask 255.255.255.252 + no shut.',
          check: d => d.R1.interfaces['Ethernet0/0']?.ip === '10.0.12.5' && d.R1.interfaces['Ethernet0/0']?.mask === '255.255.255.252' && !d.R1.interfaces['Ethernet0/0']?.shutdown &&
                      d.R2.interfaces['Ethernet0/0']?.ip === '10.0.12.6' && d.R2.interfaces['Ethernet0/0']?.mask === '255.255.255.252' && !d.R2.interfaces['Ethernet0/0']?.shutdown
        },
        {
          id: 't2',
          text: '2. Configure IPv6 on E0/0 (no anycast ::0): R1 with first usable host (2001:db8:12::1/126) and R2 with last usable host (2001:db8:12::3/126).',
          hintUz: '2001:db8:12::/126 da 4 ta manzil bor: ::0 (anycast), ::1, ::2, ::3. IPv6 da broadcast yo‘q -> oxirgisi ::3!',
          check: d => d.R1.interfaces['Ethernet0/0']?.ipv6.some(a => /^2001:0?DB8:12::1\/126$/i.test(a)) &&
                      d.R2.interfaces['Ethernet0/0']?.ipv6.some(a => /^2001:0?DB8:12::3\/126$/i.test(a))
        },
        {
          id: 't3',
          text: '3. Save configurations on both R1 and R2.',
          hintUz: 'R1 va R2 da: copy running-config startup-config',
          check: d => d.R1.saved && d.R2.saved && d.R1.dirty && d.R2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Katta tuzoq! IPv6 da broadcast manzil YO‘Q — shuning uchun /126 ning oxirgi usable manzili ::2 EMAS, balki ::3!',
          '::0 — subnet-router anycast manzili, uni bermang.',
          'Version 2 da 2001:db8:12::10/126 berilsa: 1-host ::11, oxirgi host ::13 bo‘ladi.'
        ],
        commands: `! === R1 ===
enable
configure terminal
interface e0/0
 ip address 10.0.12.5 255.255.255.252
 ipv6 address 2001:db8:12::1/126
 no shutdown
end
copy running-config startup-config

! === R2 ===
enable
configure terminal
interface e0/0
 ip address 10.0.12.6 255.255.255.252
 ipv6 address 2001:db8:12::3/126
 no shutdown
end
copy running-config startup-config`
      }
    },

    // 13. IPv4 and IPv6 Assignment Sim 2 (Exact 9tut v1.1)
    {
      id: 'v11-ipv4-ipv6-assign-2',
      edition: 'v1.1',
      title: 'IPv4 and IPv6 Assignment Sim 2',
      category: '★ v1.1 · IPv4/IPv6 & Static',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-ipv4-ipv6-assign-2.png',
      scenario: 'Configure IPv4 (192.168.168.192/28) and IPv6 (2001:db8:12::60/125) on E0/1 between R1 and R2. R1 gets the first usable host and R2 gets the last usable host for both IPv4 and IPv6 (do NOT assign subnet-router anycast ::60). Verify with ping.',
      scenarioUz: 'R1 va R2 E0/1 portlariga IPv4 (192.168.168.192/28 -> R1 .193, R2 .206) va IPv6 (2001:db8:12::60/125 -> R1 ::61, R2 ::67) bering va no shutdown qiling.',
      topology: {
        zones: [{ x: 35, y: 18, w: 530, h: 184, label: 'IPv4: 192.168.168.192/28 (.193–.206) · IPv6: 2001:db8:12::60/125 (::61–::67)', color: '#a78bfa' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'First (.193 / ::61)', x: 160, y: 112 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'Last (.206 / ::67)', x: 440, y: 112 }
        ],
        links: [{ from: 'R1', to: 'R2', fromPort: 'e0/1', toPort: 'e0/1', label: '/28 + /125', style: 'trunk' }]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/1': { shutdown: true } } },
        { id: 'R2', hostname: 'R2', type: 'router', ipv6UnicastRouting: true, interfaces: { 'Ethernet0/1': { shutdown: true } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure IPv4 on E0/1: R1 = 192.168.168.193 255.255.255.240, R2 = 192.168.168.206 255.255.255.240, both no shutdown.',
          hintUz: '192.168.168.192/28 -> 192..207 (.192 network, .207 broadcast). 1-host = .193, oxirgisi = .206, maska 255.255.255.240.',
          check: d => d.R1.interfaces['Ethernet0/1']?.ip === '192.168.168.193' && d.R1.interfaces['Ethernet0/1']?.mask === '255.255.255.240' && !d.R1.interfaces['Ethernet0/1']?.shutdown &&
                      d.R2.interfaces['Ethernet0/1']?.ip === '192.168.168.206' && d.R2.interfaces['Ethernet0/1']?.mask === '255.255.255.240' && !d.R2.interfaces['Ethernet0/1']?.shutdown
        },
        {
          id: 't2',
          text: '2. Configure IPv6 on E0/1 (no anycast ::60): R1 = 2001:db8:12::61/125 and R2 = 2001:db8:12::67/125.',
          hintUz: '/125 da 2^3 = 8 ta manzil bor: ::60 (anycast) .. ::67. 1-host = ::61, oxirgisi = ::67!',
          check: d => d.R1.interfaces['Ethernet0/1']?.ipv6.some(a => /^2001:0?DB8:12::61\/125$/i.test(a)) &&
                      d.R2.interfaces['Ethernet0/1']?.ipv6.some(a => /^2001:0?DB8:12::67\/125$/i.test(a))
        },
        {
          id: 't3',
          text: '3. Save configurations on both R1 and R2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.R1.saved && d.R2.saved && d.R1.dirty && d.R2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '/125 = 8 ta manzil (::60 dan ::67 gacha). IPv6 da broadcast yo‘q, shuning uchun oxirgi host = ::67!',
          'IPv4 /28 = 255.255.255.240 (192..207), oxirgi usable = .206.'
        ],
        commands: `! === R1 ===
enable
configure terminal
interface e0/1
 ip address 192.168.168.193 255.255.255.240
 ipv6 address 2001:db8:12::61/125
 no shutdown
end
copy running-config startup-config

! === R2 ===
enable
configure terminal
interface e0/1
 ip address 192.168.168.206 255.255.255.240
 ipv6 address 2001:db8:12::67/125
 no shutdown
end
copy running-config startup-config`
      }
    },

    // 14. Static Routing Configuration Sim 4 (Exact 9tut v1.1)
    {
      id: 'v11-static-4',
      edition: 'v1.1',
      title: 'Static Routing Configuration Sim 4',
      category: '★ v1.1 · IPv4/IPv6 & Static',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-static-4.jpg',
      scenario: 'All physical cabling is in place. Router R4 and PC1 (10.0.41.10) are fully configured and inaccessible. Configure host static routing (primary via R2, floating backup via R3) on R1 to reach ONLY PC1, and default routes on R1 and R3 to ISP (209.165.201.1) using the least number of hops.',
      scenarioUz: 'R4 va PC1 (10.0.41.10) yopiq. R1 da faqat PC1 (/32) uchun R2 orqali asosiy va R3 orqali zaxira (floating) marshrut, R1 va R3 da esa Internet (ISP 209.165.201.1) ga eng qisqa default marshrut yozing.',
      topology: {
        zones: [{ x: 25, y: 8, w: 550, h: 204, label: 'ISP: 209.165.201.1 · R3 E0/2: .3 · PC1: 10.0.41.10/32', color: '#38bdf8' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'E0/0 .12.1 | E0/1 .13.1', x: 145, y: 42 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'E0/0 10.0.12.2', x: 455, y: 42 },
          { id: 'R3', type: 'router', label: 'R3', sub: 'E0/0 10.0.13.3', x: 145, y: 122 },
          { id: 'R4', type: 'router', label: 'R4 (Locked)', sub: '10.0.41.0/24', x: 455, y: 122 },
          { id: 'ISP', type: 'cloud', label: 'ISP', sub: '209.165.201.1', x: 145, y: 186 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: '10.0.41.10', x: 455, y: 186 }
        ],
        links: [
          { from: 'R1', to: 'R2', fromPort: 'e0/0', toPort: 'e0/0', label: '10.0.12.0/30', style: 'trunk' },
          { from: 'R1', to: 'R3', fromPort: 'e0/1', toPort: 'e0/0', label: '10.0.13.0/27', style: 'dashed' },
          { from: 'R2', to: 'R4', fromPort: 'e0/1', toPort: 'e0/0', label: '10.0.24.0/29' },
          { from: 'R3', to: 'R4', fromPort: 'e0/1', toPort: 'e0/1', label: '10.0.34.0/28' },
          { from: 'R3', to: 'ISP', fromPort: 'e0/2', label: '209.165.201.0/27' },
          { from: 'R4', to: 'PC1', fromPort: 'e0/2', label: '' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.0.12.1', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.0.13.1', mask: '255.255.255.224' }
          }
        },
        {
          id: 'R2', hostname: 'R2', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.0.12.2', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.0.24.2', mask: '255.255.255.248' }
          }
        },
        {
          id: 'R3', hostname: 'R3', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.0.13.3', mask: '255.255.255.224' },
            'Ethernet0/1': { ip: '10.0.34.3', mask: '255.255.255.240' },
            'Ethernet0/2': { ip: '209.165.201.3', mask: '255.255.255.224' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure static routing to ensure R1 prefers the path through R2 (10.0.12.2) to reach ONLY PC1 (10.0.41.10/32).',
          hintUz: 'R1: ip route 10.0.41.10 255.255.255.255 10.0.12.2 ("only PC1" = /32 maska!)',
          check: d => d.R1.ipRoutes.some(r => r.dest === '10.0.41.10' && r.mask === '255.255.255.255' && r.nextHop === '10.0.12.2' && (!r.ad || r.ad === 1))
        },
        {
          id: 't2',
          text: '2. Configure a floating static backup route on R1 through R3 (10.0.13.3) to PC1 (AD > 1, e.g. 254).',
          hintUz: 'R1: ip route 10.0.41.10 255.255.255.255 10.0.13.3 254',
          check: d => d.R1.ipRoutes.some(r => r.dest === '10.0.41.10' && r.mask === '255.255.255.255' && r.nextHop === '10.0.13.3' && r.ad && r.ad > 1 && r.ad <= 254)
        },
        {
          id: 't3',
          text: '3. Configure default routes on R1 (via 10.0.13.3) and R3 (via 209.165.201.1) to the Internet using the least number of hops.',
          hintUz: 'R1: ip route 0.0.0.0 0.0.0.0 10.0.13.3; R3: ip route 0.0.0.0 0.0.0.0 209.165.201.1',
          check: d => d.R1.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && r.nextHop === '10.0.13.3') &&
                      d.R3.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && r.nextHop === '209.165.201.1')
        },
        {
          id: 't4',
          text: '4. Save configurations on R1 and R3.',
          hintUz: 'R1 va R3 da: copy running-config startup-config',
          check: d => d.R1.saved && d.R3.saved && d.R1.dirty && d.R3.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '"only PC1" = host route (255.255.255.255), 10.0.41.0 255.255.255.0 EMAS!',
          'R2 va R3 ning IP manzillarini tekshirish uchun "show ip interface brief" ishlating (R2=10.0.12.2, R3=10.0.13.3).',
          'Backup marshrut uchun oxiriga AD > 1 (masalan 254) qo‘shing.'
        ],
        commands: `! === R1 ===
enable
configure terminal
ip route 10.0.41.10 255.255.255.255 10.0.12.2
ip route 10.0.41.10 255.255.255.255 10.0.13.3 254
ip route 0.0.0.0 0.0.0.0 10.0.13.3
end
copy running-config startup-config

! === R3 ===
enable
configure terminal
ip route 0.0.0.0 0.0.0.0 209.165.201.1
end
copy running-config startup-config`
      }
    },

    // 15. Static Routing Configuration Sim 5 (Exact 9tut v1.1)
    {
      id: 'v11-static-5',
      edition: 'v1.1',
      title: 'Static Routing Configuration Sim 5',
      category: '★ v1.1 · IPv4/IPv6 & Static',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-static-5.png',
      scenario: 'Task 1: Configure a host route on R5 to 10.200.220.6/32 via R1 (10.100.110.1) and a primary default route on R1 via R3 (10.133.13.3). Task 2: Configure a floating default route on R1 via R2 (10.122.12.2) with AD 225, a return route on R2 to 10.100.110.0/25 via 10.122.12.1, and shut down R1 E0/1.',
      scenarioUz: 'R5 da 10.200.220.6/32 host route (10.100.110.1 orqali); R1 da R3 (10.133.13.3) orqali asosiy va R2 (10.122.12.2, AD 225) orqali zaxira default route; R2 da 10.100.110.0/25 qaytish marshruti; R1 E0/1 ni shutdown qiling.',
      topology: {
        zones: [{ x: 25, y: 8, w: 550, h: 204, label: 'R5 -> R1 -> (R3 Primary / R2 Backup AD 225) -> R4 -> R6 (10.200.220.6)', color: '#22c55e' }],
        nodes: [
          { id: 'R6', type: 'router', label: 'R6 (Locked)', sub: '10.200.220.6', x: 115, y: 36 },
          { id: 'R4', type: 'router', label: 'R4 (Locked)', sub: '.4', x: 475, y: 36 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'e0/0 .12.2', x: 290, y: 108 },
          { id: 'R3', type: 'router', label: 'R3 (Locked)', sub: 'e0/0 .13.3', x: 475, y: 108 },
          { id: 'R5', type: 'router', label: 'R5', sub: '10.100.110.5', x: 115, y: 180 },
          { id: 'R1', type: 'router', label: 'R1', sub: 'e0/1 shut | AD 225', x: 475, y: 180 }
        ],
        links: [
          { from: 'R6', to: 'R4', label: '10.200.220.0/24' },
          { from: 'R2', to: 'R4', label: '10.240.24.0/29' },
          { from: 'R3', to: 'R4', label: '10.34.34.0/29' },
          { from: 'R1', to: 'R2', fromPort: 'e0/0', label: '10.122.12.0/30', style: 'dashed' },
          { from: 'R1', to: 'R3', fromPort: 'e0/1', label: '10.133.13.0/28', style: 'trunk' },
          { from: 'R5', to: 'R1', fromPort: 'e0/0', toPort: 'e0/2', label: '10.100.110.0/25' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.122.12.1', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.133.13.1', mask: '255.255.255.240', shutdown: false },
            'Ethernet0/2': { ip: '10.100.110.1', mask: '255.255.255.128' }
          }
        },
        {
          id: 'R2', hostname: 'R2', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.122.12.2', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.240.24.2', mask: '255.255.255.248' }
          }
        },
        {
          id: 'R5', hostname: 'R5', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.100.110.5', mask: '255.255.255.128' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure a host route on R5 for destination 10.200.220.6/32 via 10.100.110.1.',
          hintUz: 'R5: ip route 10.200.220.6 255.255.255.255 10.100.110.1',
          check: d => d.R5.ipRoutes.some(r => r.dest === '10.200.220.6' && r.mask === '255.255.255.255' && r.nextHop === '10.100.110.1')
        },
        {
          id: 't2',
          text: '2. Configure a primary static default route on R1 preferring R3 (10.133.13.3).',
          hintUz: 'R1: ip route 0.0.0.0 0.0.0.0 10.133.13.3',
          check: d => d.R1.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && r.nextHop === '10.133.13.3' && (!r.ad || r.ad === 1))
        },
        {
          id: 't3',
          text: '3. Configure a floating static default route on R1 preferring R2 (10.122.12.2) with AD 225.',
          hintUz: 'R1: ip route 0.0.0.0 0.0.0.0 10.122.12.2 225',
          check: d => d.R1.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && r.nextHop === '10.122.12.2' && r.ad === 225)
        },
        {
          id: 't4',
          text: '4. Configure a static return route on R2 towards 10.100.110.0/25 (255.255.255.128) via 10.122.12.1.',
          hintUz: 'R2: ip route 10.100.110.0 255.255.255.128 10.122.12.1',
          check: d => d.R2.ipRoutes.some(r => r.dest === '10.100.110.0' && r.mask === '255.255.255.128' && r.nextHop === '10.122.12.1')
        },
        {
          id: 't5',
          text: '5. Shut down R1 E0/1 and save configurations on R1, R2, and R5.',
          hintUz: 'R1: int e0/1 -> shutdown; R1, R2, R5 da: copy running-config startup-config',
          check: d => d.R1.interfaces['Ethernet0/1']?.shutdown === true && d.R1.saved && d.R2.saved && d.R5.saved && d.R1.dirty && d.R2.dirty && d.R5.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Host route = 255.255.255.255 (/32).',
          '/25 subnet maskasi = 255.255.255.128.',
          'Oxirida R1 E0/1 ni "shutdown" qilish va R1, R2, R5 da "copy run start" qilishni unutmang!'
        ],
        commands: `! === R5 ===
enable
configure terminal
ip route 10.200.220.6 255.255.255.255 10.100.110.1
end
copy running-config startup-config

! === R1 ===
enable
configure terminal
ip route 0.0.0.0 0.0.0.0 10.133.13.3
ip route 0.0.0.0 0.0.0.0 10.122.12.2 225
interface e0/1
 shutdown
end
copy running-config startup-config

! === R2 ===
enable
configure terminal
ip route 10.100.110.0 255.255.255.128 10.122.12.1
end
copy running-config startup-config`
      }
    },

    // 16. Static Routing Configuration Sim 6 (Exact 9tut v1.1)
    {
      id: 'v11-static-6',
      edition: 'v1.1',
      title: 'Static Routing Configuration Sim 6',
      category: '★ v1.1 · IPv4/IPv6 & Static',
      difficulty: 'O‘rtacha',
      timeMinutes: 15,
      referenceImage: 'images/v11-static-6.jpg',
      scenario: 'Routers R3 and R4 are fully configured and inaccessible. Configure: (1) default route on R2 to ISP (209.165.200.225), (2) default route on R1 to ISP via R2 (10.0.12.2), (3) host route on R2 to Server 10.0.41.10/32 via e0/1, (4) LAN route on R1 to 10.0.41.0/24 preferring R3 via e0/1.',
      scenarioUz: 'R3 va R4 yopiq. R2 va R1 da ISP ga default route, R2 da Server (10.0.41.10/32) ga e0/1 orqali host route, R1 da esa LAN (10.0.41.0/24) ga R3 (e0/1) orqali marshrut yozing.',
      topology: {
        zones: [{ x: 25, y: 8, w: 550, h: 204, label: 'ISP: 209.165.200.225 · R2 E0/2: .226 · Server: 10.0.41.10', color: '#a78bfa' }],
        nodes: [
          { id: 'ISP', type: 'cloud', label: 'ISP', sub: '209.165.200.225', x: 515, y: 34 },
          { id: 'R1', type: 'router', label: 'R1', sub: 'e0/0 .12.1 | e0/1 .13.1', x: 135, y: 78 },
          { id: 'R2', type: 'router', label: 'R2', sub: 'e0/0 .12.2 | e0/2 .226', x: 385, y: 78 },
          { id: 'R3', type: 'router', label: 'R3 (Locked)', sub: '10.0.34.0/28', x: 135, y: 170 },
          { id: 'R4', type: 'router', label: 'R4 (Locked)', sub: '10.0.41.0/24', x: 385, y: 170 },
          { id: 'SRV', type: 'server', label: 'Server', sub: '10.0.41.10', x: 525, y: 170 }
        ],
        links: [
          { from: 'R2', to: 'ISP', fromPort: 'e0/2', label: '.224/27', style: 'trunk' },
          { from: 'R1', to: 'R2', fromPort: 'e0/0', toPort: 'e0/0', label: '10.0.12.0/30' },
          { from: 'R1', to: 'R3', fromPort: 'e0/1', toPort: 'e0/0', label: '10.0.13.0/27', style: 'warn' },
          { from: 'R2', to: 'R4', fromPort: 'e0/1', toPort: 'e0/0', label: '10.0.24.0/29' },
          { from: 'R3', to: 'R4', fromPort: 'e0/1', toPort: 'e0/1', label: '10.0.34.0/28' },
          { from: 'R4', to: 'SRV', fromPort: 'e0/2', label: '' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.0.12.1', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.0.13.1', mask: '255.255.255.224' }
          }
        },
        {
          id: 'R2', hostname: 'R2', type: 'router',
          ospf: { 1: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false } },
          interfaces: {
            'Ethernet0/0': { ip: '10.0.12.2', mask: '255.255.255.252', ospfProcess: 1, ospfArea: 0 },
            'Ethernet0/1': { ip: '10.0.24.2', mask: '255.255.255.248', ospfProcess: 1, ospfArea: 0 },
            'Ethernet0/2': { ip: '209.165.200.226', mask: '255.255.255.248' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure a default route on R2 to the ISP (209.165.200.225).',
          hintUz: 'R2: ip route 0.0.0.0 0.0.0.0 209.165.200.225',
          check: d => d.R2.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && (r.nextHop === '209.165.200.225' || /^e(t|th|thernet)?0\/2$/i.test(r.nextHop)))
        },
        {
          id: 't2',
          text: '2. Configure a default route on R1 to the ISP via R2 (10.0.12.2).',
          hintUz: 'R1: ip route 0.0.0.0 0.0.0.0 10.0.12.2',
          check: d => d.R1.ipRoutes.some(r => r.dest === '0.0.0.0' && r.mask === '0.0.0.0' && (r.nextHop === '10.0.12.2' || /^e(t|th|thernet)?0\/0$/i.test(r.nextHop)))
        },
        {
          id: 't3',
          text: '3. Configure R2 with a host route to the Server at 10.0.41.10/32 via exit interface e0/1.',
          hintUz: 'R4 yopiq bo‘lgani uchun chiqish interfeysi ishlatiladi: R2: ip route 10.0.41.10 255.255.255.255 e0/1',
          check: d => d.R2.ipRoutes.some(r => r.dest === '10.0.41.10' && r.mask === '255.255.255.255' && (/^e(t|th|thernet)?0\/1$/i.test(r.nextHop) || r.nextHop === '10.0.24.4'))
        },
        {
          id: 't4',
          text: '4. Configure R1 with a route to the LAN (10.0.41.0/24) preferring R3 via exit interface e0/1.',
          hintUz: 'R3 yopiq bo‘lgani uchun: R1: ip route 10.0.41.0 255.255.255.0 e0/1',
          check: d => d.R1.ipRoutes.some(r => r.dest === '10.0.41.0' && r.mask === '255.255.255.0' && (/^e(t|th|thernet)?0\/1$/i.test(r.nextHop) || r.nextHop === '10.0.13.3'))
        },
        {
          id: 't5',
          text: '5. Save configurations on both R1 and R2.',
          hintUz: 'copy running-config startup-config',
          check: d => d.R1.saved && d.R2.saved && d.R1.dirty && d.R2.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'R3 va R4 yopiq bo‘lgani uchun ularning IP sini bilolmaymiz -> shuning uchun exit interface ("e0/1") yoziladi!',
          'Server uchun host route (255.255.255.255), LAN uchun esa /24 (255.255.255.0) ishlatiladi.'
        ],
        commands: `! === R2 ===
enable
configure terminal
ip route 0.0.0.0 0.0.0.0 209.165.200.225
ip route 10.0.41.10 255.255.255.255 e0/1
end
copy running-config startup-config

! === R1 ===
enable
configure terminal
ip route 0.0.0.0 0.0.0.0 10.0.12.2
ip route 10.0.41.0 255.255.255.0 e0/1
end
copy running-config startup-config`
      }
    },

    // 17. OSPF Configuration Sim 2 (Exact 9tut v1.1)
    {
      id: 'v11-ospf-2',
      edition: 'v1.1',
      title: 'OSPF Configuration Sim 2',
      category: '★ v1.1 · OSPF',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-ospf-2.png',
      scenario: 'Task 1: Configure OSPF Area 0 with Process ID 110 on R1 (e0/2), R2 (e0/1), R3 (e0/0), and Sw101 (Vlan101) directly under their interfaces (do NOT use the network command). Task 2: Configure R1 to always be DR (priority 255), Sw101 always BDR (priority 1–254, e.g. 254), and R2 & R3 not to participate (priority 0).',
      scenarioUz: 'Barcha 4 ta qurilmada (R1 e0/2, R2 e0/1, R3 e0/0, Sw101 vlan101) interfeys ichida "ip ospf 110 area 0" bering (network buyrug‘isiz!). R1 priority 255 (DR), Sw101 priority 254 (BDR), R2 va R3 priority 0.',
      topology: {
        zones: [{ x: 35, y: 8, w: 530, h: 204, label: 'OSPF Process 110 · Area 0 · VLAN 101 (10.101.101.0/24)', color: '#22c55e' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1 (DR)', sub: 'e0/2 · Pri 255', x: 150, y: 52 },
          { id: 'R2', type: 'router', label: 'R2 (DROTHER)', sub: 'e0/1 · Pri 0', x: 450, y: 52 },
          { id: 'R3', type: 'router', label: 'R3 (DROTHER)', sub: 'e0/0 · Pri 0', x: 150, y: 164 },
          { id: 'Sw101', type: 'switch', label: 'Sw101 (BDR)', sub: 'Vlan101 · Pri 254', x: 450, y: 164 }
        ],
        links: [
          { from: 'R1', to: 'R2', label: '10.112.0.0/30' },
          { from: 'R1', to: 'R3', label: '10.114.0.0/30' },
          { from: 'R1', to: 'Sw101', fromPort: 'e0/2', label: 'Access VLAN101', style: 'trunk' },
          { from: 'R2', to: 'Sw101', fromPort: 'e0/1', label: 'Access' },
          { from: 'R3', to: 'Sw101', fromPort: 'e0/0', label: 'Access' }
        ]
      },
      devices: [
        { id: 'R1', hostname: 'R1', type: 'router', interfaces: { 'Ethernet0/2': { ip: '10.101.101.1', mask: '255.255.255.0' }, 'Loopback0': { ip: '10.1.1.1', mask: '255.255.255.255' } } },
        { id: 'R2', hostname: 'R2', type: 'router', interfaces: { 'Ethernet0/1': { ip: '10.101.101.2', mask: '255.255.255.0' }, 'Loopback0': { ip: '10.2.2.2', mask: '255.255.255.255' } } },
        { id: 'R3', hostname: 'R3', type: 'router', interfaces: { 'Ethernet0/0': { ip: '10.101.101.3', mask: '255.255.255.0' }, 'Loopback0': { ip: '10.3.3.3', mask: '255.255.255.255' } } },
        { id: 'Sw101', hostname: 'Sw101', type: 'switch', vlans: { 101: { name: 'VLAN0101' } }, interfaces: { 'Vlan101': { ip: '10.101.101.1', mask: '255.255.255.0' }, 'Loopback0': { ip: '10.101.1.1', mask: '255.255.255.255' } } }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure OSPF Area 0 with Process ID 110 under interfaces: R1 e0/2, R2 e0/1, R3 e0/0, and Sw101 Vlan101 (do NOT use the network command).',
          hintUz: 'Har bir qurilmaning tegishli interfeysida: ip ospf 110 area 0',
          check: d => d.R1.interfaces['Ethernet0/2']?.ospfProcess === 110 && d.R1.interfaces['Ethernet0/2']?.ospfArea === 0 &&
                      d.R2.interfaces['Ethernet0/1']?.ospfProcess === 110 && d.R2.interfaces['Ethernet0/1']?.ospfArea === 0 &&
                      d.R3.interfaces['Ethernet0/0']?.ospfProcess === 110 && d.R3.interfaces['Ethernet0/0']?.ospfArea === 0 &&
                      d.Sw101.interfaces['Vlan101']?.ospfProcess === 110 && d.Sw101.interfaces['Vlan101']?.ospfArea === 0 &&
                      [d.R1, d.R2, d.R3, d.Sw101].every(x => !(x.ospf[110]?.networks?.length))
        },
        {
          id: 't2',
          text: '2. Set OSPF priorities: R1 e0/2 = 255 (always DR), Sw101 Vlan101 = 1–254 (e.g. 254, always BDR), R2 e0/1 = 0, and R3 e0/0 = 0.',
          hintUz: 'R1: ip ospf priority 255; Sw101: ip ospf priority 254; R2 & R3: ip ospf priority 0',
          check: d => d.R1.interfaces['Ethernet0/2']?.ospfPriority === 255 &&
                      d.Sw101.interfaces['Vlan101']?.ospfPriority >= 1 && d.Sw101.interfaces['Vlan101']?.ospfPriority <= 254 &&
                      d.R2.interfaces['Ethernet0/1']?.ospfPriority === 0 &&
                      d.R3.interfaces['Ethernet0/0']?.ospfPriority === 0
        },
        {
          id: 't3',
          text: '3. Save configurations on R1, R2, R3, and Sw101.',
          hintUz: 'Barcha 4 ta qurilmada: copy running-config startup-config',
          check: d => ['R1', 'R2', 'R3', 'Sw101'].every(id => d[id].saved && d[id].dirty)
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Shartda "do not use the network command" deyilgan — faqat interfeys ichida "ip ospf 110 area 0" yozing!',
          'R1 = 255 (eng yuqori -> doim DR), Sw101 = 254 (doim BDR), R2 va R3 = 0 (saylovda qatnashmaydi).'
        ],
        commands: `! === R1 ===
enable
configure terminal
interface e0/2
 ip ospf 110 area 0
 ip ospf priority 255
end
copy running-config startup-config

! === R2 ===
enable
configure terminal
interface e0/1
 ip ospf 110 area 0
 ip ospf priority 0
end
copy running-config startup-config

! === R3 ===
enable
configure terminal
interface e0/0
 ip ospf 110 area 0
 ip ospf priority 0
end
copy running-config startup-config

! === Sw101 ===
enable
configure terminal
interface vlan101
 ip ospf 110 area 0
 ip ospf priority 254
end
clear ip ospf process
copy running-config startup-config`
      }
    },

    // 18. OSPF Configuration Sim 3 (Exact 9tut v1.1)
    {
      id: 'v11-ospf-3',
      edition: 'v1.1',
      title: 'OSPF Configuration Sim 3',
      category: '★ v1.1 · OSPF',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-ospf-3.png',
      scenario: 'Routers R2 and R3 are inaccessible. On R1, configure OSPF Process ID 33 using E0/1 IP as Router-ID (check via "show ip interface brief"), enable Area 0 on E0/0 and E0/1 WITHOUT network statements, and ensure R1 is ALWAYS elected DR (priority 255).',
      scenarioUz: 'R2 va R3 yopiq. R1 da "show ip interface brief" bilan E0/1 IP sini (10.0.33.1) toping, OSPF 33 da router-id qilib bering, network buyrug‘isiz E0/0 va E0/1 da "ip ospf 33 area 0" + "ip ospf priority 255" sozlang.',
      topology: {
        zones: [{ x: 40, y: 8, w: 520, h: 204, label: 'OSPF Process 33 · Area 0 · R1 Always DR (Priority 255)', color: '#22c55e' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1 (DR)', sub: 'E0/0 .22.1 | E0/1 .33.1', x: 300, y: 52 },
          { id: 'R3', type: 'router', label: 'R3 (Locked)', sub: 'Lo0: 10.3.3.3/32', x: 145, y: 164 },
          { id: 'R2', type: 'router', label: 'R2 (Locked)', sub: 'Lo0: 10.2.2.2/32', x: 455, y: 164 }
        ],
        links: [
          { from: 'R1', to: 'R3', fromPort: 'e0/1', label: '10.0.33.0/29', style: 'trunk' },
          { from: 'R1', to: 'R2', fromPort: 'e0/0', label: '10.0.22.0/30', style: 'trunk' },
          { from: 'R3', to: 'R2', label: '10.0.233.0/28' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          interfaces: {
            'Ethernet0/0': { ip: '10.0.22.1', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.0.33.1', mask: '255.255.255.248' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure OSPF on R1 with Process ID 33 and Router-ID set to E0/1 IP (10.0.33.1) — do NOT use network statements.',
          hintUz: 'R1: show ip int br -> E0/1 = 10.0.33.1. router ospf 33 -> router-id 10.0.33.1',
          check: d => d.R1.ospf[33]?.routerId === '10.0.33.1' && !(d.R1.ospf[33]?.networks?.length)
        },
        {
          id: 't2',
          text: '2. Configure R1 E0/0 and E0/1 to join OSPF Area 0 (ip ospf 33 area 0) and always become DR (ip ospf priority 255).',
          hintUz: 'int range e0/0 - 1 -> ip ospf 33 area 0 -> ip ospf priority 255',
          check: d => ['Ethernet0/0', 'Ethernet0/1'].every(p =>
            d.R1.interfaces[p]?.ospfProcess === 33 &&
            d.R1.interfaces[p]?.ospfArea === 0 &&
            d.R1.interfaces[p]?.ospfPriority === 255
          )
        },
        {
          id: 't3',
          text: '3. Save configuration on R1.',
          hintUz: 'copy running-config startup-config',
          check: d => d.R1.saved && d.R1.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'Avval "show ip interface brief" bilan E0/1 IP sini tekshiring (10.0.33.1).',
          '"without using network statements" = faqat interfeys ichida "ip ospf 33 area 0" yoziladi!',
          'Ikkala interfeysda ham (E0/0 va E0/1) "ip ospf priority 255" bering, keyin "clear ip ospf process" qiling.'
        ],
        commands: `enable
show ip interface brief
configure terminal
router ospf 33
 router-id 10.0.33.1
exit
interface range e0/0 - 1
 ip ospf 33 area 0
 ip ospf priority 255
end
clear ip ospf process
copy running-config startup-config`
      }
    },

    // 19. OSPF DR Sim (Exact 9tut v1.1)
    {
      id: 'v11-ospf-dr',
      edition: 'v1.1',
      title: 'OSPF DR Sim',
      category: '★ v1.1 · OSPF',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-ospf-dr.png',
      scenario: 'Routers HQ2 and HQ3 are inaccessible. On HQ1, configure OSPF Process ID 111 using Lo0 IP (10.110.110.110) as Router-ID, advertise all connected networks in Area 0 with exact wildcard masks (inverted subnet masks), and ensure HQ1 ALWAYS becomes the DR on all links (priority 255).',
      scenarioUz: 'HQ2 va HQ3 yopiq. HQ1 da "show run" bilan interfeys IP/maskalarini tekshiring, OSPF 111 da Lo0 (10.110.110.110) ni router-id qiling, 3 ta tarmoqni aniq wildcard mask bilan Area 0 da e’lon qiling va E0/0-1 da priority 255 bering.',
      topology: {
        zones: [{ x: 40, y: 8, w: 520, h: 204, label: 'OSPF Process 111 · Area 0 · HQ1 Always DR (Priority 255)', color: '#f59e0b' }],
        nodes: [
          { id: 'HQ3', type: 'router', label: 'HQ3 (Locked)', sub: '10.0.113.0/29', x: 145, y: 52 },
          { id: 'HQ2', type: 'router', label: 'HQ2 (Locked)', sub: '10.0.112.0/30', x: 455, y: 52 },
          { id: 'HQ1', type: 'router', label: 'HQ1 (DR)', sub: 'Lo0: 10.110.110.110', x: 300, y: 164 }
        ],
        links: [
          { from: 'HQ3', to: 'HQ2', label: '10.0.213.0/28' },
          { from: 'HQ1', to: 'HQ3', fromPort: 'e0/1', label: '10.0.113.0/29', style: 'trunk' },
          { from: 'HQ1', to: 'HQ2', fromPort: 'e0/0', label: '10.0.112.0/30', style: 'trunk' }
        ]
      },
      devices: [
        {
          id: 'HQ1', hostname: 'HQ1', type: 'router',
          interfaces: {
            'Loopback0': { ip: '10.110.110.110', mask: '255.255.255.255' },
            'Ethernet0/0': { ip: '10.0.112.1', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.0.113.1', mask: '255.255.255.248' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Configure OSPF Process ID 111 on HQ1 with Router-ID set to Lo0 IP (10.110.110.110).',
          hintUz: 'HQ1: router ospf 111 -> router-id 10.110.110.110',
          check: d => d.HQ1.ospf[111]?.routerId === '10.110.110.110'
        },
        {
          id: 't2',
          text: '2. Advertise connected networks in Area 0 with exact wildcard masks: 10.110.110.110 0.0.0.0, 10.0.112.0 0.0.0.3, and 10.0.113.0 0.0.0.7.',
          hintUz: 'network 10.110.110.110 0.0.0.0 area 0; network 10.0.112.0 0.0.0.3 area 0; network 10.0.113.0 0.0.0.7 area 0',
          check: d => {
            const nets = d.HQ1.ospf[111]?.networks || [];
            return nets.some(n => n.ip === '10.110.110.110' && n.wildcard === '0.0.0.0' && n.area === 0) &&
                   nets.some(n => n.ip === '10.0.112.0' && n.wildcard === '0.0.0.3' && n.area === 0) &&
                   nets.some(n => n.ip === '10.0.113.0' && n.wildcard === '0.0.0.7' && n.area === 0);
          }
        },
        {
          id: 't3',
          text: '3. Ensure HQ1 always becomes the DR for Area 0 on all links (set ip ospf priority 255 on E0/0 and E0/1).',
          hintUz: 'int range e0/0 - 1 -> ip ospf priority 255',
          check: d => d.HQ1.interfaces['Ethernet0/0']?.ospfPriority === 255 && d.HQ1.interfaces['Ethernet0/1']?.ospfPriority === 255
        },
        {
          id: 't4',
          text: '4. Save configuration on HQ1.',
          hintUz: 'copy running-config startup-config',
          check: d => d.HQ1.saved && d.HQ1.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '/32 wildcard = 0.0.0.0, /30 wildcard = 0.0.0.3, /29 wildcard = 0.0.0.7!',
          'Loopback0 uchun 10.110.110.0 EMAS, aynan 10.110.110.110 0.0.0.0 yozing.',
          'Barcha fizik portlarda (E0/0 va E0/1) "ip ospf priority 255" bering va "clear ip ospf process" qiling.'
        ],
        commands: `enable
show running-config
configure terminal
router ospf 111
 router-id 10.110.110.110
 network 10.110.110.110 0.0.0.0 area 0
 network 10.0.112.0 0.0.0.3 area 0
 network 10.0.113.0 0.0.0.7 area 0
exit
interface range e0/0 - 1
 ip ospf priority 255
end
clear ip ospf process
copy running-config startup-config`
      }
    },

    // 20. NACL DHCP Snooping 3 (Exact 9tut v1.1)
    {
      id: 'v11-nacl-dhcp-3',
      edition: 'v1.1',
      title: 'NACL DHCP Snooping 3',
      category: '★ v1.1 · Security & IP Services',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-nacl-dhcp-3.png',
      scenario: 'Task 1: On R1, configure extended Named ACL WWW_ACL (allow HTTP only from VLAN 202 10.101.1.0/24, block telnet only for PC1 10.101.0.2, allow all other IP traffic) and apply inbound on E0/1. Task 2: On Sw2, create user AdminGroup (priv 15, algorithm-type scrypt, secret BumBL3d) with telnet-only on VTY 0-4. Task 3: On Sw3, enable DHCP Snooping for VLANs 102 and 202 and enable MAC address verification.',
      scenarioUz: 'R1 da WWW_ACL (faqat VLAN 202 HTTP, PC1 10.101.0.2 telnet blok, qolgani permit) -> E0/1 IN; Sw2 da AdminGroup (priv 15, scrypt, secret BumBL3d) + VTY 0-4 faqat telnet; Sw3 da DHCP Snooping (VLAN 102,202 + verify mac-address).',
      topology: {
        zones: [{ x: 20, y: 8, w: 560, h: 204, label: 'R1 (WWW_ACL E0/1 IN) · Sw2 (Telnet+Scrypt) · Sw3 (DHCP Snoop 102,202)', color: '#ef4444' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'WWW_ACL E0/1 IN', x: 145, y: 36 },
          { id: 'ISP', type: 'cloud', label: 'Internet', sub: '209.165.202.1', x: 455, y: 36 },
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: '10.1.0.1', x: 145, y: 108 },
          { id: 'Sw2', type: 'switch', label: 'Sw2', sub: 'AdminGroup Telnet', x: 455, y: 108 },
          { id: 'Sw3', type: 'switch', label: 'Sw3', sub: 'DHCP Snoop 102,202', x: 300, y: 158 },
          { id: 'PC2', type: 'pc', label: 'PC2', sub: 'V202 · 10.101.1.2', x: 115, y: 184 },
          { id: 'PC1', type: 'pc', label: 'PC1', sub: 'V102 · 10.101.0.2', x: 485, y: 184 }
        ],
        links: [
          { from: 'R1', to: 'ISP', fromPort: 'e0/0', label: '.202.0/30' },
          { from: 'R1', to: 'Sw1', fromPort: 'e0/1', toPort: 'e0/1', label: '🛡 WWW_ACL IN', style: 'danger' },
          { from: 'Sw1', to: 'Sw2', fromPort: 'e0/0', toPort: 'e0/0', label: '10.2.0.0/30' },
          { from: 'Sw1', to: 'Sw3', fromPort: 'e0/2', toPort: 'e0/2', label: '' },
          { from: 'Sw2', to: 'Sw3', fromPort: 'e0/1', toPort: 'e0/1', label: '' },
          { from: 'Sw3', to: 'PC2', fromPort: 'e0/3', label: 'V202' },
          { from: 'Sw3', to: 'PC1', fromPort: 'e0/0', label: 'V102' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          ospf: { 10: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: true } },
          interfaces: {
            'Loopback0': { ip: '10.10.10.10', mask: '255.255.255.255', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/0': { ip: '209.165.202.2', mask: '255.255.255.252', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/1': { ip: '10.1.0.2', mask: '255.255.255.252', ospfProcess: 10, ospfArea: 0 }
          }
        },
        {
          id: 'Sw2', hostname: 'Sw2', type: 'switch',
          ospf: { 10: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false } },
          interfaces: {
            'Loopback0': { ip: '10.10.10.2', mask: '255.255.255.255', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/0': { ip: '10.2.0.2', mask: '255.255.255.252', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/1': { ip: '10.3.0.2', mask: '255.255.255.252', ospfProcess: 10, ospfArea: 0 }
          }
        },
        {
          id: 'Sw3', hostname: 'Sw3', type: 'switch',
          vlans: { 102: { name: 'VLAN0102' }, 202: { name: 'VLAN0202' } },
          ospf: { 10: { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false } },
          interfaces: {
            'Loopback0': { ip: '10.10.10.3', mask: '255.255.255.255', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/0': { mode: 'access', accessVlan: 102 },
            'Ethernet0/1': { ip: '10.3.0.1', mask: '255.255.255.252', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/2': { ip: '10.4.0.2', mask: '255.255.255.252', ospfProcess: 10, ospfArea: 0 },
            'Ethernet0/3': { mode: 'access', accessVlan: 202 },
            'Vlan102': { ip: '10.101.0.1', mask: '255.255.255.0', ospfProcess: 10, ospfArea: 0 },
            'Vlan202': { ip: '10.101.1.1', mask: '255.255.255.0', ospfProcess: 10, ospfArea: 0 }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. On R1, configure extended ACL WWW_ACL (permit HTTP from 10.101.1.0/24, deny HTTP from any, deny telnet from PC1 10.101.0.2, permit ip any any) and apply inbound on E0/1.',
          hintUz: 'R1: ip access-list extended WWW_ACL -> permit tcp 10.101.1.0 0.0.0.255 any eq www -> deny tcp any any eq www -> deny tcp host 10.101.0.2 any eq telnet -> permit ip any any; int e0/1 -> ip access-group WWW_ACL in',
          check: d => hasAclRule(d.R1, 'WWW_ACL', /^permit tcp 10\.101\.1\.0 0\.0\.0\.255 any eq (www|80)$/) &&
                      hasAclRule(d.R1, 'WWW_ACL', /^deny tcp any any eq (www|80)$/) &&
                      hasAclRule(d.R1, 'WWW_ACL', /^deny tcp host 10\.101\.0\.2 any eq (telnet|23)$/) &&
                      hasAclRule(d.R1, 'WWW_ACL', /^permit ip any any$/) &&
                      d.R1.interfaces['Ethernet0/1']?.aclIn === 'WWW_ACL'
        },
        {
          id: 't2',
          text: '2. On Sw2, configure local user AdminGroup (privilege 15, algorithm-type scrypt, secret BumBL3d) and VTY 0–4 telnet-only + login local.',
          hintUz: 'Sw2: username AdminGroup privilege 15 algorithm-type scrypt secret BumBL3d; line vty 0 4 -> transport input telnet -> login local',
          check: d => d.Sw2.ssh.users.some(u => u.name === 'AdminGroup' && u.privilege === 15 && u.algo === 'scrypt' && u.secret && u.pass === 'BumBL3d') &&
                      d.Sw2.lines.vty.loginLocal &&
                      d.Sw2.lines.vty.transportInput.length === 1 && d.Sw2.lines.vty.transportInput[0] === 'telnet'
        },
        {
          id: 't3',
          text: '3. On Sw3, enable DHCP Snooping globally for VLANs 102 and 202 and enable DHCP Snooping MAC address verification.',
          hintUz: 'Sw3: ip dhcp snooping; ip dhcp snooping vlan 102,202; ip dhcp snooping verify mac-address',
          check: d => d.Sw3.dhcpSnooping.enabled && d.Sw3.dhcpSnooping.vlans.includes(102) && d.Sw3.dhcpSnooping.vlans.includes(202) && d.Sw3.dhcpSnooping.verifyMac === true
        },
        {
          id: 't4',
          text: '4. Save configurations on R1, Sw2, and Sw3.',
          hintUz: 'copy running-config startup-config',
          check: d => d.R1.saved && d.Sw2.saved && d.Sw3.saved && d.R1.dirty && d.Sw2.dirty && d.Sw3.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '"Allow HTTP traffic only from VLAN 202" uchun 2 ta qator shart: permit tcp 10.101.1.0 0.0.0.255 any eq www VA deny tcp any any eq www!',
          'Scrypt bilan "password" EMAS, "secret" yoziladi: username AdminGroup privilege 15 algorithm-type scrypt secret BumBL3d.',
          'Sw3 da 3 ta buyruq: ip dhcp snooping, ip dhcp snooping vlan 102,202, ip dhcp snooping verify mac-address.'
        ],
        commands: `! === R1 ===
enable
configure terminal
ip access-list extended WWW_ACL
 permit tcp 10.101.1.0 0.0.0.255 any eq www
 deny tcp any any eq www
 deny tcp host 10.101.0.2 any eq telnet
 permit ip any any
exit
interface e0/1
 ip access-group WWW_ACL in
end
copy running-config startup-config

! === Sw2 ===
enable
configure terminal
username AdminGroup privilege 15 algorithm-type scrypt secret BumBL3d
line vty 0 4
 transport input telnet
 login local
end
copy running-config startup-config

! === Sw3 ===
enable
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 102,202
ip dhcp snooping verify mac-address
end
copy running-config startup-config`
      }
    },

    // 21. PAT, NTP & DHCP Relay Sim (Exact 9tut v1.1)
    {
      id: 'v11-pat-ntp-relay',
      edition: 'v1.1',
      title: 'PAT, NTP & DHCP Relay Sim',
      category: '★ v1.1 · Security & IP Services',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-pat-ntp-relay.png',
      scenario: 'Task 1: On R2, configure PAT for 10.0.12.1 using E0/0 as the public IP (E0/0 outside, E0/1 inside). Task 2: Configure Sw1 NTP client pointing to R2 Loopback0 (10.2.2.2). Task 3: Configure DHCP Relay on Sw1 Vlan101 (10.0.12.2) and bring up R3 E0/0. Task 4: Configure SSHv2 on Sw1 (2048-bit RSA, VTY 0-4 ssh-only, exec-timeout 5 0 = 300s).',
      scenarioUz: 'R2 da 10.0.12.1 uchun PAT (E0/0 outside, E0/1 inside); Sw1 da NTP client (10.2.2.2), Vlan101 da DHCP Relay (10.0.12.2) va R3 E0/0 no shutdown; Sw1 da SSHv2 (2048-bit RSA, VTY exec-timeout 5 0).',
      topology: {
        zones: [{ x: 25, y: 8, w: 550, h: 204, label: 'R2 Lo0: 10.2.2.2 · R1 Lo0: 209.165.200.224 · Sw1 Vlan101: 10.101.20.1', color: '#38bdf8' }],
        nodes: [
          { id: 'R2', type: 'router', label: 'R2', sub: 'PAT + DHCP + NTP (10.2.2.2)', x: 145, y: 52 },
          { id: 'R1', type: 'cloud', label: 'R1 (ISP)', sub: '209.165.200.224', x: 455, y: 52 },
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'NTP + Relay + SSHv2', x: 145, y: 164 },
          { id: 'R3', type: 'router', label: 'R3', sub: 'E0/0 DHCP (no shut)', x: 455, y: 164 }
        ],
        links: [
          { from: 'R2', to: 'R1', fromPort: 'e0/0 (.2)', toPort: 'e0/0 (.1)', label: '209.165.210.0/30', style: 'trunk' },
          { from: 'R2', to: 'Sw1', fromPort: 'e0/1 (.2)', toPort: 'e0/0 (.1)', label: '10.0.12.0/30' },
          { from: 'Sw1', to: 'R3', fromPort: 'e0/1', toPort: 'e0/0', label: 'VLAN 101: 10.101.20.0/24', style: 'warn' }
        ]
      },
      devices: [
        {
          id: 'R2', hostname: 'R2', type: 'router',
          ntp: { servers: [], master: 8 },
          dhcpExcluded: [{ start: '10.101.20.1', end: '10.101.20.2' }],
          dhcpPools: { CLIENTS_VLAN101: { network: '10.101.20.0', mask: '255.255.255.0', defaultRouter: '10.101.20.1', dnsServer: null } },
          ipRoutes: [
            { dest: '209.165.200.0', mask: '255.255.255.0', nextHop: '209.165.210.1', ad: null },
            { dest: '10.101.20.0', mask: '255.255.255.0', nextHop: '10.0.12.1', ad: null }
          ],
          interfaces: {
            'Loopback0': { ip: '10.2.2.2', mask: '255.255.255.255' },
            'Ethernet0/0': { ip: '209.165.210.2', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '10.0.12.2', mask: '255.255.255.252' }
          }
        },
        {
          id: 'Sw1', hostname: 'Sw1', type: 'switch',
          vlans: { 101: { name: 'VLAN0101' } },
          ipRoutes: [{ dest: '0.0.0.0', mask: '0.0.0.0', nextHop: '10.0.12.2', ad: null }],
          interfaces: {
            'Loopback0': { ip: '10.1.1.1', mask: '255.255.255.255' },
            'Ethernet0/0': { ip: '10.0.12.1', mask: '255.255.255.252' },
            'Ethernet0/1': { mode: 'access', accessVlan: 101 },
            'Vlan101': { ip: '10.101.20.1', mask: '255.255.255.0' }
          }
        },
        {
          id: 'R3', hostname: 'R3', type: 'router',
          interfaces: { 'Ethernet0/0': { ip: 'dhcp', shutdown: true } }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. On R2, configure PAT for 10.0.12.1 using E0/0 (outside) and E0/1 (inside) with ACL + overload.',
          hintUz: 'R2: int e0/0 ip nat outside; int e0/1 ip nat inside; access-list 1 permit 10.0.12.1 0.0.0.0; ip nat inside source list 1 interface e0/0 overload',
          check: d => d.R2.interfaces['Ethernet0/0']?.natDirection === 'outside' &&
                      d.R2.interfaces['Ethernet0/1']?.natDirection === 'inside' &&
                      Object.values(d.R2.acls).some(a => a.entries.some(e => /permit (host )?10\.0\.12\.1/i.test(e))) &&
                      d.R2.nat.rules.some(r => /inside source list \S+ interface e(t|th|thernet)?0\/0 overload/i.test(r))
        },
        {
          id: 't2',
          text: '2. Configure NTP client on Sw1 using R2 Loopback0 address (10.2.2.2).',
          hintUz: 'Sw1: ntp server 10.2.2.2',
          check: d => d.Sw1.ntp.servers.includes('10.2.2.2')
        },
        {
          id: 't3',
          text: '3. Configure DHCP Relay Agent on Sw1 Vlan101 (ip helper-address 10.0.12.2) and enable R3 E0/0 (no shutdown).',
          hintUz: 'Sw1: int vlan 101 -> ip helper-address 10.0.12.2; R3: int e0/0 -> no shutdown',
          check: d => d.Sw1.interfaces['Vlan101']?.helperAddress === '10.0.12.2' && !d.R3.interfaces['Ethernet0/0']?.shutdown
        },
        {
          id: 't4',
          text: '4. Configure SSHv2 on Sw1 VTY 0–4: 2048-bit RSA keys, SSH version 2, local user, transport input ssh, and exec-timeout 5 0 (300 seconds).',
          hintUz: 'Sw1: ip domain-name ...; username admin secret ...; crypto key generate rsa modulus 2048; ip ssh version 2; line vty 0 4 -> login local, transport input ssh, exec-timeout 5 0',
          check: d => Boolean(d.Sw1.ssh.domainName) && d.Sw1.ssh.rsaBits >= 2048 && d.Sw1.ssh.version === 2 &&
                      d.Sw1.ssh.users.length > 0 && d.Sw1.lines.vty.loginLocal &&
                      d.Sw1.lines.vty.transportInput.includes('ssh') && d.Sw1.lines.vty.execTimeoutSec === 300
        },
        {
          id: 't5',
          text: '5. Save configurations on Sw1, R2, and R3.',
          hintUz: 'copy running-config startup-config',
          check: d => d.Sw1.saved && d.R2.saved && d.R3.saved && d.Sw1.dirty && d.R2.dirty && d.R3.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          '300 soniya = 5 daqiqa 0 soniya -> "exec-timeout 5 0"!',
          'RSA kaliti 2048 bit bo‘lishi shart: "crypto key generate rsa modulus 2048".',
          'NTP server manzili R2 Loopback0 = 10.2.2.2; DHCP Relay esa Sw1 Vlan101 ichida 10.0.12.2.'
        ],
        commands: `! === R2 ===
enable
configure terminal
interface e0/0
 ip nat outside
interface e0/1
 ip nat inside
exit
access-list 1 permit 10.0.12.1 0.0.0.0
ip nat inside source list 1 interface e0/0 overload
end
copy running-config startup-config

! === Sw1 ===
enable
configure terminal
ntp server 10.2.2.2
interface vlan 101
 ip helper-address 10.0.12.2
exit
ip domain-name abcxyz.com
username admin secret StrongPass!
crypto key generate rsa modulus 2048
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
end
copy running-config startup-config

! === R3 ===
enable
configure terminal
interface e0/0
 no shutdown
end
copy running-config startup-config`
      }
    },

    // 22. NAT DHCP SSH Sim (Exact 9tut v1.1)
    {
      id: 'v11-nat-dhcp-ssh',
      edition: 'v1.1',
      title: 'NAT DHCP SSH Sim',
      category: '★ v1.1 · Security & IP Services',
      difficulty: 'Qiyin',
      timeMinutes: 15,
      referenceImage: 'images/v11-nat-dhcp-ssh.png',
      scenario: 'Task 1: Complete PAT on R1 using predefined ACL 192 and E0/0 (outside) / E0/1 (inside). Task 2: Configure NTP server on R1 sourced from Loopback0 (209.165.202.134) and NTP client on Sw1. Task 3: Configure DHCP Relay Agent on Sw1 E0/1 pointing to R1 (172.16.0.9). Task 4: Complete SSHv2 on Sw1 (2048-bit RSA key, SSH version 2).',
      scenarioUz: 'R1 da PAT (ACL 192 -> E0/0 overload) va NTP server (ntp master + ntp source Loopback0); Sw1 da NTP client (209.165.202.134), E0/1 da DHCP Relay (172.16.0.9), va SSHv2 (2048-bit RSA + ip ssh version 2).',
      topology: {
        zones: [{ x: 25, y: 8, w: 550, h: 204, label: 'R1 Lo0: 209.165.202.134 · R1 E0/1: 172.16.0.9 · Sales: 192.168.1.0/24', color: '#22c55e' }],
        nodes: [
          { id: 'R1', type: 'router', label: 'R1', sub: 'PAT + DHCP + NTP (Lo0)', x: 145, y: 40 },
          { id: 'ISP', type: 'cloud', label: 'ISP', sub: '10.0.18.10', x: 455, y: 40 },
          { id: 'Sw1', type: 'switch', label: 'Sw1', sub: 'Relay + NTP + SSHv2', x: 300, y: 112 },
          { id: 'PC1', type: 'pc', label: 'PC1 (Sales)', sub: '192.168.1.0/24 DHCP', x: 145, y: 182 },
          { id: 'PC2', type: 'pc', label: 'PC2 (Mktg)', sub: '192.168.2.0/24', x: 455, y: 182 }
        ],
        links: [
          { from: 'R1', to: 'ISP', fromPort: 'e0/0 (.9)', label: '10.0.18.8/30', style: 'trunk' },
          { from: 'R1', to: 'Sw1', fromPort: 'e0/1 (.9)', toPort: 'e0/0 (.10)', label: '172.16.0.8/30' },
          { from: 'Sw1', to: 'PC1', fromPort: 'e0/1 (.1)', label: 'DHCP Relay', style: 'warn' },
          { from: 'Sw1', to: 'PC2', fromPort: 'e0/2 (.1)', label: '192.168.2.0/24' }
        ]
      },
      devices: [
        {
          id: 'R1', hostname: 'R1', type: 'router',
          acls: { '192': { type: 'extended', entries: ['permit ip 192.168.0.0 0.0.3.255 any'] } },
          dhcpExcluded: [{ start: '192.168.1.1', end: '192.168.1.10' }],
          dhcpPools: { SALES: { network: '192.168.1.0', mask: '255.255.255.0', defaultRouter: '192.168.1.1', dnsServer: '209.165.202.129' } },
          interfaces: {
            'Loopback0': { ip: '209.165.202.134', mask: '255.255.255.255' },
            'Ethernet0/0': { ip: '10.0.18.9', mask: '255.255.255.252', natDirection: 'outside' },
            'Ethernet0/1': { ip: '172.16.0.9', mask: '255.255.255.252', natDirection: 'inside' }
          }
        },
        {
          id: 'Sw1', hostname: 'Sw1', type: 'switch',
          ssh: { domainName: 'abcxyz.com', version: null, rsaBits: null, users: [{ name: 'CCNA', privilege: 15, algo: null, secret: false, pass: 'CCNA' }] },
          ipRoutes: [{ dest: '0.0.0.0', mask: '0.0.0.0', nextHop: '172.16.0.9', ad: null }],
          interfaces: {
            'Ethernet0/0': { ip: '172.16.0.10', mask: '255.255.255.252' },
            'Ethernet0/1': { ip: '192.168.1.1', mask: '255.255.255.0' },
            'Ethernet0/2': { ip: '192.168.2.1', mask: '255.255.255.0' }
          }
        }
      ],
      tasks: [
        {
          id: 't1',
          text: '1. Complete NAT/PAT on R1 using predefined ACL 192 and Ethernet0/0 (overload).',
          hintUz: 'R1: ip nat inside source list 192 interface e0/0 overload',
          check: d => d.R1.nat.rules.some(r => /inside source list 192 interface e(t|th|thernet)?0\/0 overload/i.test(r))
        },
        {
          id: 't2',
          text: '2. Configure NTP server on R1 (ntp master + ntp source Loopback0) and NTP client on Sw1 (209.165.202.134).',
          hintUz: 'R1: ntp master; ntp source-interface Loopback0 (yoki ntp source Loopback0); Sw1: ntp server 209.165.202.134',
          check: d => Boolean(d.R1.ntp.master) && d.R1.ntp.source === 'Loopback0' && d.Sw1.ntp.servers.includes('209.165.202.134')
        },
        {
          id: 't3',
          text: '3. Configure a DHCP Relay Agent on Sw1 E0/1 pointing to R1 (172.16.0.9).',
          hintUz: 'Sw1: int e0/1 -> ip helper-address 172.16.0.9',
          check: d => d.Sw1.interfaces['Ethernet0/1']?.helperAddress === '172.16.0.9'
        },
        {
          id: 't4',
          text: '4. Complete SSH configuration on Sw1: 2048-bit RSA keys and SSH version 2.',
          hintUz: 'Sw1: crypto key generate rsa modulus 2048; ip ssh version 2',
          check: d => d.Sw1.ssh.rsaBits >= 2048 && d.Sw1.ssh.version === 2
        },
        {
          id: 't5',
          text: '5. Save configurations on both R1 and Sw1.',
          hintUz: 'copy running-config startup-config',
          check: d => d.R1.saved && d.Sw1.saved && d.R1.dirty && d.Sw1.dirty
        }
      ],
      cheatSheet: {
        trapsUz: [
          'R1 da ACL 192, inside va outside allaqachon bor — faqat "ip nat inside source list 192 interface e0/0 overload" yetishmaydi!',
          'R1 da NTP source uchun Loopback0 bering ("ntp source Loopback0" yoki "ntp source-interface Loopback0").',
          'Sw1 da user va domain-name allaqachon bor — faqat 2048-bit RSA va "ip ssh version 2" qo‘shing!'
        ],
        commands: `! === R1 ===
enable
configure terminal
ip nat inside source list 192 interface e0/0 overload
ntp master
ntp source-interface Loopback0
end
copy running-config startup-config

! === Sw1 ===
enable
configure terminal
ntp server 209.165.202.134
interface e0/1
 ip helper-address 172.16.0.9
exit
crypto key generate rsa modulus 2048
ip ssh version 2
end
copy running-config startup-config`
      }
    }
  ];

  // Combine: 22 New v1.1 Labs FIRST + 14 Classic Labs => 36 Total Labs
  const classic = (global.CCNA_LABS || []).map(l => Object.assign({}, l, { edition: 'classic', category: 'Klassik · ' + l.category.replace(/^\d+\.\s*/, '') }));
  const combined = [...CCNA_V11_LABS, ...classic].map((lab, idx) => Object.assign({}, lab, { num: idx + 1 }));
  global.CCNA_LABS = combined;
})(window);
