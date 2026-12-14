// ============================================================
// Cisco IOS CLI Simulator Engine for CCNA Lab Exam Simulator
// Supports Router & Switch modes, abbreviations, ?, Tab, show,
// do, interface range, VLAN, Trunk, LACP, OSPF, Static v4/v6,
// Named ACL, Port Security, DHCP Snooping, CDP/LLDP, NAT/NTP/DHCP/SSH
// ============================================================

(function (global) {
  'use strict';

  function normalizeInterface(raw) {
    if (!raw) return null;
    const s = raw.trim().replace(/\s+/g, '');
    const m = s.match(/^([a-zA-Z\-]+)(\d+(?:\/\d+)*(?:\.\d+)?)$/);
    if (!m) return null;
    const prefix = m[1].toLowerCase();
    const num = m[2];
    if ('gigabitethernet'.startsWith(prefix) && prefix.startsWith('g')) return 'GigabitEthernet' + num;
    if ('fastethernet'.startsWith(prefix) && prefix.startsWith('f')) return 'FastEthernet' + num;
    if ('ethernet'.startsWith(prefix) && prefix.startsWith('e')) return 'Ethernet' + num;
    if ('serial'.startsWith(prefix) && prefix.startsWith('s')) return 'Serial' + num;
    if ('loopback'.startsWith(prefix) && prefix.startsWith('l')) return 'Loopback' + num;
    if ('vlan'.startsWith(prefix) && prefix.startsWith('v')) return 'Vlan' + num;
    if (('port-channel'.startsWith(prefix) || 'portchannel'.startsWith(prefix)) && prefix.startsWith('p')) return 'Port-channel' + num;
    return null;
  }

  function expandInterfaceRange(expr) {
    // Supports "g0/1 - 2", "fa0/1-4", "g0/1, g0/2", "e0/0 - 1, e0/2"
    const parts = expr.split(',').map(p => p.trim()).filter(Boolean);
    const result = [];
    for (const part of parts) {
      const rangeMatch = part.match(/^([a-zA-Z\-]+\s*\d+(?:\/\d+)*\/)(\d+)\s*-\s*(\d+)$/);
      if (rangeMatch) {
        const base = rangeMatch[1].replace(/\s+/g, '');
        const start = parseInt(rangeMatch[2], 10);
        const end = parseInt(rangeMatch[3], 10);
        if (end >= start && end - start <= 48) {
          for (let i = start; i <= end; i++) {
            const norm = normalizeInterface(base + i);
            if (norm) result.push(norm);
          }
          continue;
        }
      }
      // Also handle "po1 - 2" or "vlan 10 - 12"
      const simpleRange = part.match(/^([a-zA-Z\-]+)\s*(\d+)\s*-\s*(\d+)$/);
      if (simpleRange) {
        const base = simpleRange[1];
        const start = parseInt(simpleRange[2], 10);
        const end = parseInt(simpleRange[3], 10);
        if (end >= start && end - start <= 48) {
          for (let i = start; i <= end; i++) {
            const norm = normalizeInterface(base + i);
            if (norm) result.push(norm);
          }
          continue;
        }
      }
      const single = normalizeInterface(part);
      if (single) result.push(single);
      else return null;
    }
    return result.length ? result : null;
  }

  function defaultInterfaceState(name) {
    return {
      name,
      description: '',
      ip: null,
      mask: null,
      ipv6: [],
      shutdown: false,
      mode: null, // 'access' | 'trunk' | 'dynamic auto' | 'dynamic desirable'
      accessVlan: 1,
      voiceVlan: null,
      trunkEncap: null, // 'dot1q' | 'isl' | 'negotiate'
      nativeVlan: 1,
      nativeVlanTag: null, // true | false | null
      allowedVlans: 'all',
      channelGroup: null, // { id: number, mode: 'active'|'passive'|'on'|'desirable'|'auto' }
      portSecurity: {
        enabled: false,
        max: 1,
        sticky: false,
        violation: 'shutdown',
        macs: []
      },
      dhcpSnoopingTrust: false,
      dhcpSnoopingLimitRate: null,
      cdpEnable: true,
      lldpTransmit: true,
      lldpReceive: true,
      aclIn: null,
      aclOut: null,
      natDirection: null, // 'inside' | 'outside'
      ospfArea: null,
      ospfProcess: null,
      ospfPriority: null,
      ospfCost: null,
      ospfNetworkType: null,
      helperAddress: null
    };
  }

  function createDevice(spec) {
    const dev = {
      id: spec.id,
      hostname: spec.hostname || spec.id,
      type: spec.type || 'switch', // 'router' | 'switch'
      mode: 'user', // user | priv | config | if | if-range | vlan | router-ospf | ext-nacl | std-nacl | dhcp | line
      ctx: {},
      saved: true,
      dirty: false,
      vlans: { 1: { name: 'default' } },
      interfaces: {},
      ipRoutes: [],
      ipv6UnicastRouting: false,
      ipv6Routes: [],
      ospf: {},
      acls: {},
      dhcpSnooping: { enabled: false, vlans: [], infoOption: true, verifyMac: false },
      dhcpPools: {},
      dhcpExcluded: [],
      nat: { rules: [], pools: {}, staticRules: [] },
      ntp: { servers: [], master: null, source: null },
      ssh: { domainName: null, version: null, rsaBits: null, users: [] },
      cdpRun: true,
      lldpRun: false,
      vlanDot1qTagNative: false,
      lines: { vty: { transportInput: [], loginLocal: false, execTimeoutSec: null } },
      cdpNeighbors: spec.cdpNeighbors || [],
      lldpNeighbors: spec.lldpNeighbors || [],
      history: [],
      outputLog: [
        `Cisco IOS Software, ${spec.type === 'router' ? 'ISR4300' : 'C2960/C3560'} Software, Version 15.2(4)M`,
        `Press RETURN to get started!`,
        ``
      ]
    };

    // Seed initial VLANs
    if (spec.vlans) {
      for (const [vid, vinfo] of Object.entries(spec.vlans)) {
        dev.vlans[Number(vid)] = { name: vinfo.name || `VLAN${String(vid).padStart(4, '0')}` };
      }
    }
    // Seed initial interfaces
    if (spec.interfaces) {
      for (const [ifName, ifSpec] of Object.entries(spec.interfaces)) {
        const norm = normalizeInterface(ifName) || ifName;
        const base = defaultInterfaceState(norm);
        dev.interfaces[norm] = Object.assign(base, ifSpec, {
          name: norm,
          ipv6: ifSpec.ipv6 ? [...ifSpec.ipv6] : [],
          portSecurity: Object.assign({}, base.portSecurity, ifSpec.portSecurity || {})
        });
      }
    }
    // Seed other initial states
    if (spec.ipRoutes) dev.ipRoutes = spec.ipRoutes.map(r => ({ ...r }));
    if (spec.ipv6UnicastRouting) dev.ipv6UnicastRouting = true;
    if (spec.ipv6Routes) dev.ipv6Routes = spec.ipv6Routes.map(r => ({ ...r }));
    if (spec.ospf) dev.ospf = JSON.parse(JSON.stringify(spec.ospf));
    if (spec.acls) dev.acls = JSON.parse(JSON.stringify(spec.acls));
    if (spec.dhcpSnooping) dev.dhcpSnooping = JSON.parse(JSON.stringify(spec.dhcpSnooping));
    if (spec.cdpRun !== undefined) dev.cdpRun = spec.cdpRun;
    if (spec.lldpRun !== undefined) dev.lldpRun = spec.lldpRun;
    if (spec.ntp) dev.ntp = JSON.parse(JSON.stringify(spec.ntp));
    if (spec.ssh) dev.ssh = JSON.parse(JSON.stringify(spec.ssh));
    if (spec.nat) dev.nat = JSON.parse(JSON.stringify(spec.nat));
    if (spec.dhcpPools) dev.dhcpPools = JSON.parse(JSON.stringify(spec.dhcpPools));
    if (spec.dhcpExcluded) dev.dhcpExcluded = JSON.parse(JSON.stringify(spec.dhcpExcluded));

    return dev;
  }

  function getPrompt(dev) {
    const h = dev.hostname;
    switch (dev.mode) {
      case 'user': return `${h}>`;
      case 'priv': return `${h}#`;
      case 'config': return `${h}(config)#`;
      case 'if': return `${h}(config-if)#`;
      case 'if-range': return `${h}(config-if-range)#`;
      case 'vlan': return `${h}(config-vlan)#`;
      case 'router-ospf': return `${h}(config-router)#`;
      case 'ext-nacl': return `${h}(config-ext-nacl)#`;
      case 'std-nacl': return `${h}(config-std-nacl)#`;
      case 'dhcp': return `${h}(dhcp-config)#`;
      case 'line': return `${h}(config-line)#`;
      default: return `${h}#`;
    }
  }

  function matchPrefix(token, full) {
    if (!token) return false;
    return full.toLowerCase().startsWith(token.toLowerCase());
  }

  function ensureInterface(dev, name) {
    if (!dev.interfaces[name]) {
      dev.interfaces[name] = defaultInterfaceState(name);
    }
    return dev.interfaces[name];
  }

  function markDirty(dev) {
    dev.dirty = true;
    dev.saved = false;
  }

  // ---------------- SHOW COMMANDS ----------------
  function renderRunningConfig(dev) {
    const lines = ['Building configuration...', '', 'Current configuration :', '!', `hostname ${dev.hostname}`, '!'];
    if (dev.ssh.domainName) lines.push(`ip domain-name ${dev.ssh.domainName}`);
    if (dev.ssh.version) lines.push(`ip ssh version ${dev.ssh.version}`);
    for (const u of dev.ssh.users) {
      const privStr = u.privilege ? ` privilege ${u.privilege}` : '';
      const algoStr = u.algo ? ` algorithm-type ${u.algo}` : '';
      lines.push(`username ${u.name}${privStr}${algoStr} ${u.secret ? 'secret' : 'password'} ${u.pass}`);
    }
    if (dev.ipv6UnicastRouting) lines.push('ipv6 unicast-routing');
    if (!dev.cdpRun) lines.push('no cdp run');
    if (dev.lldpRun) lines.push('lldp run');
    if (dev.vlanDot1qTagNative) lines.push('vlan dot1q tag native');
    if (dev.dhcpSnooping.enabled) {
      lines.push('ip dhcp snooping');
      if (dev.dhcpSnooping.vlans.length) {
        lines.push(`ip dhcp snooping vlan ${dev.dhcpSnooping.vlans.join(',')}`);
      }
      if (!dev.dhcpSnooping.infoOption) lines.push('no ip dhcp snooping information option');
      if (dev.dhcpSnooping.verifyMac) lines.push('ip dhcp snooping verify mac-address');
    }
    for (const ex of dev.dhcpExcluded) {
      lines.push(`ip dhcp excluded-address ${ex.start}${ex.end ? ' ' + ex.end : ''}`);
    }
    for (const [pname, pool] of Object.entries(dev.dhcpPools)) {
      lines.push(`ip dhcp pool ${pname}`);
      if (pool.network) lines.push(` network ${pool.network} ${pool.mask}`);
      if (pool.defaultRouter) lines.push(` default-router ${pool.defaultRouter}`);
      if (pool.dnsServer) lines.push(` dns-server ${pool.dnsServer}`);
    }
    lines.push('!');
    // Interfaces
    const ifNames = Object.keys(dev.interfaces).sort();
    for (const name of ifNames) {
      const i = dev.interfaces[name];
      lines.push(`interface ${name}`);
      if (i.description) lines.push(` description ${i.description}`);
      if (i.noSwitchport) lines.push(' no switchport');
      if (i.trunkEncap) lines.push(` switchport trunk encapsulation ${i.trunkEncap}`);
      if (i.nativeVlan && i.nativeVlan !== 1) lines.push(` switchport trunk native vlan ${i.nativeVlan}`);
      if (i.nativeVlanTag === true) lines.push(' switchport trunk native vlan tag');
      if (i.nativeVlanTag === false) lines.push(' no switchport trunk native vlan tag');
      if (i.allowedVlans && i.allowedVlans !== 'all') lines.push(` switchport trunk allowed vlan ${i.allowedVlans}`);
      if (i.mode) lines.push(` switchport mode ${i.mode}`);
      if (i.accessVlan && i.accessVlan !== 1) lines.push(` switchport access vlan ${i.accessVlan}`);
      if (i.voiceVlan) lines.push(` switchport voice vlan ${i.voiceVlan}`);
      if (i.portSecurity.enabled) {
        lines.push(' switchport port-security');
        if (i.portSecurity.max !== 1) lines.push(` switchport port-security maximum ${i.portSecurity.max}`);
        if (i.portSecurity.sticky) lines.push(' switchport port-security mac-address sticky');
        for (const m of i.portSecurity.macs) lines.push(` switchport port-security mac-address ${m}`);
        if (i.portSecurity.violation !== 'shutdown') lines.push(` switchport port-security violation ${i.portSecurity.violation}`);
      }
      if (i.channelGroup) lines.push(` channel-group ${i.channelGroup.id} mode ${i.channelGroup.mode}`);
      if (i.dhcpSnoopingTrust) lines.push(' ip dhcp snooping trust');
      if (i.dhcpSnoopingLimitRate) lines.push(` ip dhcp snooping limit rate ${i.dhcpSnoopingLimitRate}`);
      if (i.ip === 'dhcp') lines.push(' ip address dhcp');
      else if (i.ip) lines.push(` ip address ${i.ip} ${i.mask}`);
      for (const v6 of i.ipv6) lines.push(` ipv6 address ${v6}`);
      if (i.aclIn) lines.push(` ip access-group ${i.aclIn} in`);
      if (i.aclOut) lines.push(` ip access-group ${i.aclOut} out`);
      if (i.natDirection) lines.push(` ip nat ${i.natDirection}`);
      if (i.helperAddress) lines.push(` ip helper-address ${i.helperAddress}`);
      if (i.ospfProcess && i.ospfArea !== null) lines.push(` ip ospf ${i.ospfProcess} area ${i.ospfArea}`);
      if (i.ospfNetworkType) lines.push(` ip ospf network ${i.ospfNetworkType}`);
      if (i.ospfPriority !== null) lines.push(` ip ospf priority ${i.ospfPriority}`);
      if (i.ospfCost !== null) lines.push(` ip ospf cost ${i.ospfCost}`);
      if (!i.cdpEnable) lines.push(' no cdp enable');
      if (!i.lldpTransmit) lines.push(' no lldp transmit');
      if (!i.lldpReceive) lines.push(' no lldp receive');
      if (i.shutdown) lines.push(' shutdown');
      lines.push('!');
    }
    // OSPF
    for (const [pid, o] of Object.entries(dev.ospf)) {
      lines.push(`router ospf ${pid}`);
      if (o.routerId) lines.push(` router-id ${o.routerId}`);
      for (const p of (o.passiveInterfaces || [])) lines.push(` passive-interface ${p}`);
      for (const n of (o.networks || [])) lines.push(` network ${n.ip} ${n.wildcard} area ${n.area}`);
      if (o.defaultOriginate) lines.push(' default-information originate');
      lines.push('!');
    }
    // Static routes
    for (const r of dev.ipRoutes) {
      lines.push(`ip route ${r.dest} ${r.mask} ${r.nextHop}${r.ad ? ' ' + r.ad : ''}`);
    }
    for (const r of dev.ipv6Routes) {
      lines.push(`ipv6 route ${r.prefix} ${r.nextHop}${r.ad ? ' ' + r.ad : ''}`);
    }
    // NAT
    for (const [pname, p] of Object.entries(dev.nat.pools)) {
      lines.push(`ip nat pool ${pname} ${p.start} ${p.end} netmask ${p.netmask}`);
    }
    for (const r of dev.nat.rules) lines.push(r);
    for (const r of dev.nat.staticRules) lines.push(r);
    // ACLs
    for (const [aname, acl] of Object.entries(dev.acls)) {
      lines.push(`ip access-list ${acl.type} ${aname}`);
      for (const e of acl.entries) lines.push(` ${e}`);
      lines.push('!');
    }
    // NTP
    for (const s of dev.ntp.servers) lines.push(`ntp server ${s}`);
    if (dev.ntp.master) lines.push(`ntp master ${dev.ntp.master}`);
    if (dev.ntp.source) lines.push(`ntp source ${dev.ntp.source}`);
    // Lines
    if (dev.lines.vty.transportInput.length || dev.lines.vty.loginLocal || dev.lines.vty.execTimeoutSec !== null) {
      lines.push('line vty 0 4');
      if (dev.lines.vty.loginLocal) lines.push(' login local');
      if (dev.lines.vty.transportInput.length) lines.push(` transport input ${dev.lines.vty.transportInput.join(' ')}`);
      if (dev.lines.vty.execTimeoutSec !== null) {
        const m = Math.floor(dev.lines.vty.execTimeoutSec / 60);
        const s = dev.lines.vty.execTimeoutSec % 60;
        lines.push(` exec-timeout ${m} ${s}`);
      }
      lines.push('!');
    }
    lines.push('end');
    return lines.join('\n');
  }

  function renderShowVlanBrief(dev) {
    const lines = [
      'VLAN Name                             Status    Ports',
      '---- -------------------------------- --------- -------------------------------'
    ];
    const vids = Object.keys(dev.vlans).map(Number).sort((a, b) => a - b);
    for (const vid of vids) {
      const v = dev.vlans[vid];
      const ports = Object.values(dev.interfaces)
        .filter(i => i.mode !== 'trunk' && !i.name.startsWith('Vlan') && !i.name.startsWith('Port-channel') && (i.accessVlan === vid || i.voiceVlan === vid))
        .map(i => i.name.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Ethernet', 'Et'));
      lines.push(`${String(vid).padEnd(4)} ${v.name.padEnd(32)} active    ${ports.join(', ')}`);
    }
    return lines.join('\n');
  }

  function renderShowInterfacesTrunk(dev) {
    const trunks = Object.values(dev.interfaces).filter(i => i.mode === 'trunk');
    if (!trunks.length) return '';
    const lines = [
      'Port        Mode         Encapsulation  Status        Native vlan',
    ];
    for (const t of trunks) {
      const p = t.name.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Ethernet', 'Et').replace('Port-channel', 'Po');
      const enc = t.trunkEncap === 'isl' ? 'isl' : '802.1q';
      lines.push(`${p.padEnd(11)} on           ${enc.padEnd(14)} trunking      ${t.nativeVlan || 1}`);
    }
    lines.push('', 'Port        Vlans allowed on trunk');
    for (const t of trunks) {
      const p = t.name.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Ethernet', 'Et').replace('Port-channel', 'Po');
      lines.push(`${p.padEnd(11)} ${t.allowedVlans === 'all' ? '1-4094' : t.allowedVlans}`);
    }
    return lines.join('\n');
  }

  function renderShowIpIntBrief(dev) {
    const lines = ['Interface              IP-Address      OK? Method Status                Protocol'];
    for (const i of Object.values(dev.interfaces)) {
      const ip = i.ip || 'unassigned';
      const st = i.shutdown ? 'administratively down' : 'up';
      const pr = i.shutdown ? 'down' : 'up';
      lines.push(`${i.name.padEnd(22)} ${ip.padEnd(15)} YES manual ${st.padEnd(21)} ${pr}`);
    }
    return lines.join('\n');
  }

  function renderShowIpv6IntBrief(dev) {
    const lines = [];
    for (const i of Object.values(dev.interfaces)) {
      const st = i.shutdown ? 'administratively down/down' : 'up/up';
      lines.push(`${i.name} [${st}]`);
      if (i.ipv6.length) {
        for (const a of i.ipv6) lines.push(`    ${a}`);
      } else {
        lines.push('    unassigned');
      }
    }
    return lines.join('\n');
  }

  function renderShowIpRoute(dev) {
    const lines = [
      'Codes: C - connected, S - static, O - OSPF, * - candidate default',
      ''
    ];
    for (const i of Object.values(dev.interfaces)) {
      if (i.ip && !i.shutdown) {
        lines.push(`C    ${i.ip} (${i.mask}) is directly connected, ${i.name}`);
      }
    }
    for (const r of dev.ipRoutes) {
      const star = r.dest === '0.0.0.0' && r.mask === '0.0.0.0' ? 'S*  ' : 'S   ';
      lines.push(`${star} ${r.dest} ${r.mask} [${r.ad || 1}/0] via ${r.nextHop}`);
    }
    if (Object.keys(dev.ospf).length) {
      lines.push('O    (OSPF process active — run "show running-config" to inspect networks)');
    }
    return lines.join('\n');
  }

  function renderShowIpv6Route(dev) {
    const lines = ['IPv6 Routing Table - default', `IPv6 unicast-routing: ${dev.ipv6UnicastRouting ? 'ENABLED' : 'DISABLED'}`, ''];
    for (const i of Object.values(dev.interfaces)) {
      if (i.ipv6.length && !i.shutdown) {
        for (const v6 of i.ipv6) lines.push(`C   ${v6} [0/0] via ${i.name}, directly connected`);
      }
    }
    for (const r of dev.ipv6Routes) {
      lines.push(`S   ${r.prefix} [${r.ad || 1}/0] via ${r.nextHop}`);
    }
    return lines.join('\n');
  }

  function renderShowEtherchannelSummary(dev) {
    const groups = {};
    for (const i of Object.values(dev.interfaces)) {
      if (i.channelGroup) {
        const gid = i.channelGroup.id;
        if (!groups[gid]) groups[gid] = { proto: (i.channelGroup.mode === 'active' || i.channelGroup.mode === 'passive') ? 'LACP' : (i.channelGroup.mode === 'on' ? '-' : 'PAgP'), ports: [] };
        const shortName = i.name.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Ethernet', 'Et');
        groups[gid].ports.push(`${shortName}(P)`);
      }
    }
    const lines = [
      'Flags:  D - down        P - bundled in port-channel',
      '        U - in use      S - Layer2',
      'Group  Port-channel  Protocol    Ports',
      '------+-------------+-----------+-----------------------------------------------'
    ];
    for (const [gid, g] of Object.entries(groups)) {
      lines.push(`${String(gid).padEnd(6)} Po${gid}(SU)       ${g.proto.padEnd(11)} ${g.ports.join(' ')}`);
    }
    if (!Object.keys(groups).length) lines.push('(No EtherChannels configured)');
    return lines.join('\n');
  }

  function renderShowAccessLists(dev) {
    const lines = [];
    for (const [name, acl] of Object.entries(dev.acls)) {
      lines.push(`${acl.type === 'extended' ? 'Extended' : 'Standard'} IP access list ${name}`);
      acl.entries.forEach((e, idx) => lines.push(`    ${(idx + 1) * 10} ${e}`));
    }
    return lines.length ? lines.join('\n') : '(No access lists configured)';
  }

  function renderShowPortSecurity(dev) {
    const lines = [
      'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action',
      '                (Count)       (Count)          (Count)',
      '---------------------------------------------------------------------------'
    ];
    for (const i of Object.values(dev.interfaces)) {
      if (i.portSecurity.enabled) {
        const p = i.name.replace('GigabitEthernet', 'Gi').replace('FastEthernet', 'Fa').replace('Ethernet', 'Et');
        lines.push(`${p.padEnd(12)} ${String(i.portSecurity.max).padEnd(14)} ${String(i.portSecurity.macs.length).padEnd(12)} 0                  ${i.portSecurity.violation}`);
      }
    }
    return lines.join('\n');
  }

  function renderShowDhcpSnooping(dev) {
    const lines = [
      `Switch DHCP snooping is ${dev.dhcpSnooping.enabled ? 'enabled' : 'disabled'}`,
      `DHCP snooping is configured on following VLANs:`,
      dev.dhcpSnooping.vlans.length ? dev.dhcpSnooping.vlans.join(',') : 'none',
      `Insertion of option 82 is ${dev.dhcpSnooping.infoOption ? 'enabled' : 'disabled'}`,
      '',
      'Interface                  Trusted    Rate limit (pps)',
      '-----------------------    -------    ----------------'
    ];
    for (const i of Object.values(dev.interfaces)) {
      if (i.dhcpSnoopingTrust) {
        lines.push(`${i.name.padEnd(26)} yes        unlimited`);
      }
    }
    return lines.join('\n');
  }

  function renderShowCdpNeighbors(dev, detail) {
    if (!dev.cdpRun) return '% CDP is not enabled';
    if (!dev.cdpNeighbors.length) return 'Capability Codes: R - Router, S - Switch\nDevice ID        Local Intrfce     Holdtme    Capability  Platform  Port ID\n(No neighbors)';
    if (detail) {
      return dev.cdpNeighbors.map(n =>
        `-------------------------\nDevice ID: ${n.deviceId}\nEntry address(es):\n  IP address: ${n.ip || 'N/A'}\nPlatform: ${n.platform},  Capabilities: ${n.capability}\nInterface: ${n.localInt},  Port ID (outgoing port): ${n.portId}`
      ).join('\n');
    }
    const lines = ['Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID'];
    for (const n of dev.cdpNeighbors) {
      lines.push(`${n.deviceId.padEnd(16)} ${n.localInt.padEnd(17)} 155        ${n.capability.padEnd(11)} ${n.platform.padEnd(9)} ${n.portId}`);
    }
    return lines.join('\n');
  }

  function renderShowLldpNeighbors(dev, detail) {
    if (!dev.lldpRun) return '% LLDP is not enabled';
    if (!dev.lldpNeighbors.length) return 'Device ID           Local Intf     Hold-time  Capability      Port ID\n(No neighbors)';
    if (detail) {
      return dev.lldpNeighbors.map(n =>
        `------------------------------------------------\nLocal Intf: ${n.localInt}\nChassis id: ${n.chassis || '0011.2233.4455'}\nPort id: ${n.portId}\nSystem Name: ${n.deviceId}\nManagement Addresses:\n    IP: ${n.ip || 'N/A'}`
      ).join('\n');
    }
    const lines = ['Device ID           Local Intf     Hold-time  Capability      Port ID'];
    for (const n of dev.lldpNeighbors) {
      lines.push(`${n.deviceId.padEnd(19)} ${n.localInt.padEnd(14)} 120        ${n.capability.padEnd(15)} ${n.portId}`);
    }
    return lines.join('\n');
  }

  function handleShow(dev, args) {
    if (!args.length) return '% Incomplete command.';
    const sub = args[0].toLowerCase();
    const sub2 = (args[1] || '').toLowerCase();
    const sub3 = (args[2] || '').toLowerCase();

    if (matchPrefix(sub, 'running-config')) return renderRunningConfig(dev);
    if (matchPrefix(sub, 'startup-config')) return dev.saved ? renderRunningConfig(dev) : 'startup-config is not present (or out of date — run "copy run start")';
    if (matchPrefix(sub, 'vlan')) return renderShowVlanBrief(dev);
    if (matchPrefix(sub, 'etherchannel')) return renderShowEtherchannelSummary(dev);
    if (matchPrefix(sub, 'access-lists')) return renderShowAccessLists(dev);
    if (matchPrefix(sub, 'port-security')) return renderShowPortSecurity(dev);
    if (matchPrefix(sub, 'cdp')) return renderShowCdpNeighbors(dev, args.some(a => matchPrefix(a, 'detail')));
    if (matchPrefix(sub, 'lldp')) return renderShowLldpNeighbors(dev, args.some(a => matchPrefix(a, 'detail')));
    if (matchPrefix(sub, 'ntp')) {
      return dev.ntp.servers.length
        ? `Clock is synchronized, stratum 3, reference is ${dev.ntp.servers[0]}`
        : (dev.ntp.master ? `Clock is synchronized, stratum ${dev.ntp.master}, reference is 127.127.1.1` : 'Clock is unsynchronized');
    }
    if (matchPrefix(sub, 'interfaces') || matchPrefix(sub, 'interface')) {
      if (matchPrefix(sub2, 'trunk')) return renderShowInterfacesTrunk(dev);
      if (sub2) {
        const norm = normalizeInterface(sub2);
        if (norm && dev.interfaces[norm]) {
          const i = dev.interfaces[norm];
          return `${i.name} is ${i.shutdown ? 'administratively down' : 'up'}, line protocol is ${i.shutdown ? 'down' : 'up'}\n` +
            `  Operational Mode: ${i.mode || 'dynamic auto'}\n` +
            `  Access Mode VLAN: ${i.accessVlan} | Voice VLAN: ${i.voiceVlan || 'none'}\n` +
            `  Trunking Native Mode VLAN: ${i.nativeVlan} | Encapsulation: ${i.trunkEncap || 'dot1q'}\n` +
            `  IPv4: ${i.ip ? i.ip + ' ' + i.mask : 'unassigned'} | IPv6: ${i.ipv6.join(', ') || 'none'}`;
        }
      }
      return renderShowIpIntBrief(dev);
    }
    if (sub === 'ip') {
      if (matchPrefix(sub2, 'interface')) return renderShowIpIntBrief(dev);
      if (matchPrefix(sub2, 'route')) return renderShowIpRoute(dev);
      if (matchPrefix(sub2, 'dhcp')) {
        if (!sub3) return `% Incomplete command.`;
        if (matchPrefix(sub3, 'snooping')) return renderShowDhcpSnooping(dev);
        if (matchPrefix(sub3, 'pool')) {
          const poolEntries = Object.entries(dev.dhcpPools || {});
          if (!poolEntries.length) return 'No DHCP pools configured.';
          const exclLines = (dev.dhcpExcluded || []).length
            ? `\nExcluded addresses:\n` + dev.dhcpExcluded.map(ex => `  ${ex.start}${ex.end ? ' - ' + ex.end : ''}`).join('\n')
            : '';
          return poolEntries.map(([name, p]) =>
            `Pool ${name} :\n` +
            ` Utilization mark (high/low)    : 100 / 0\n` +
            ` Subnet size (first/next)       : 0 / 0\n` +
            ` Total addresses                : 254\n` +
            ` Leased addresses               : 0\n` +
            ` Network                        : ${p.network || '0.0.0.0'} ${p.mask || '0.0.0.0'}\n` +
            ` Default-router                 : ${p.defaultRouter || 'none'}\n` +
            ` DNS-server                     : ${p.dnsServer || 'none'}`
          ).join('\n\n') + exclLines;
        }
        if (matchPrefix(sub3, 'binding')) {
          const poolEntries = Object.entries(dev.dhcpPools || {});
          const header = `Bindings from all pools not associated with VRF:\nIP address          Client-ID/              Lease expiration        Type\n                    Hardware address/\n                    User name`;
          if (!poolEntries.length) return header + `\n(No active DHCP bindings)`;
          return header + `\n(No active DHCP bindings - ${poolEntries.length} pool(s) configured: ${poolEntries.map(([n]) => n).join(', ')})`;
        }
        return `% Invalid input detected at '^' marker. Try "show ip dhcp ?"`;
      }
      if (matchPrefix(sub2, 'ssh')) {
        const ver = dev.ssh && dev.ssh.version ? `${dev.ssh.version}.0` : '1.99';
        const enabled = !!(dev.ssh && (dev.ssh.rsaBits || dev.ssh.version));
        return `SSH ${enabled ? 'Enabled' : 'Disabled'} - version ${ver}\n` +
          `Authentication timeout: 120 secs; Authentication retries: 3\n` +
          (dev.ssh && dev.ssh.domainName ? `Domain name: ${dev.ssh.domainName}\n` : '') +
          (dev.ssh && dev.ssh.rsaBits ? `RSA key modulus: ${dev.ssh.rsaBits} bits` : 'RSA keys: not generated');
      }
      if (matchPrefix(sub2, 'ospf')) {
        const pids = Object.keys(dev.ospf);
        if (!pids.length) return '% OSPF is not enabled';
        return pids.map(pid => {
          const o = dev.ospf[pid];
          return `OSPF Process ${pid} | Router-ID: ${o.routerId || 'auto'}\nNetworks:\n` +
            (o.networks.map(n => `  ${n.ip} ${n.wildcard} area ${n.area}`).join('\n') || '  (interface-level or none)') +
            (o.passiveInterfaces.length ? `\nPassive interfaces: ${o.passiveInterfaces.join(', ')}` : '');
        }).join('\n');
      }
      if (matchPrefix(sub2, 'nat')) {
        return dev.nat.rules.length || dev.nat.staticRules.length
          ? [...dev.nat.rules, ...dev.nat.staticRules].join('\n')
          : '(No NAT translations/rules)';
      }
      if (matchPrefix(sub2, 'access-lists')) return renderShowAccessLists(dev);
    }
    if (sub === 'ipv6') {
      if (matchPrefix(sub2, 'interface')) return renderShowIpv6IntBrief(dev);
      if (matchPrefix(sub2, 'route')) return renderShowIpv6Route(dev);
    }
    return `% Invalid input detected at '^' marker. Try "show ?"`;
  }

  // ---------------- HELP (?) ----------------
  function getHelp(dev) {
    return getContextHelp(dev, '?');
  }

  // ---------------- INTERFACE SUB-COMMANDS ----------------
  function execInterfaceCmd(dev, ifList, raw, tokens) {
    const isNo = tokens[0].toLowerCase() === 'no';
    const t = isNo ? tokens.slice(1) : tokens;
    if (!t.length) return '% Incomplete command.';
    const cmd = t[0].toLowerCase();

    for (const ifName of ifList) {
      const iface = ensureInterface(dev, ifName);

      if (matchPrefix(cmd, 'shutdown')) {
        iface.shutdown = !isNo;
      } else if (matchPrefix(cmd, 'description')) {
        iface.description = isNo ? '' : t.slice(1).join(' ');
      } else if (matchPrefix(cmd, 'switchport')) {
        if (t.length === 1) {
          iface.noSwitchport = isNo;
          markDirty(dev);
          return '';
        }
        const sub = (t[1] || '').toLowerCase();
        if (matchPrefix(sub, 'mode')) {
          const m = (t[2] || '').toLowerCase();
          if (matchPrefix(m, 'access')) iface.mode = 'access';
          else if (matchPrefix(m, 'trunk')) iface.mode = 'trunk';
          else if (matchPrefix(m, 'dynamic')) iface.mode = 'dynamic ' + (t[3] || 'auto').toLowerCase();
          else return '% Invalid switchport mode.';
        } else if (matchPrefix(sub, 'access') && matchPrefix(t[2] || '', 'vlan')) {
          const vid = parseInt(t[3], 10);
          if (isNaN(vid)) return '% Invalid VLAN ID.';
          iface.accessVlan = isNo ? 1 : vid;
          if (!isNo && !dev.vlans[vid]) dev.vlans[vid] = { name: `VLAN${String(vid).padStart(4, '0')}` };
        } else if (matchPrefix(sub, 'voice') && matchPrefix(t[2] || '', 'vlan')) {
          const vid = parseInt(t[3], 10);
          if (isNaN(vid)) return '% Invalid VLAN ID.';
          iface.voiceVlan = isNo ? null : vid;
          if (!isNo && !dev.vlans[vid]) dev.vlans[vid] = { name: `VLAN${String(vid).padStart(4, '0')}` };
        } else if (matchPrefix(sub, 'trunk')) {
          const sub2 = (t[2] || '').toLowerCase();
          if (matchPrefix(sub2, 'encapsulation')) {
            const enc = (t[3] || '').toLowerCase();
            if (matchPrefix(enc, 'dot1q')) iface.trunkEncap = 'dot1q';
            else if (matchPrefix(enc, 'isl')) iface.trunkEncap = 'isl';
            else if (matchPrefix(enc, 'negotiate')) iface.trunkEncap = 'negotiate';
            else return '% Invalid trunk encapsulation (use dot1q or isl).';
          } else if (matchPrefix(sub2, 'native') && matchPrefix(t[3] || '', 'vlan')) {
            if (matchPrefix(t[4] || '', 'tag')) {
              iface.nativeVlanTag = !isNo;
            } else {
              const vid = parseInt(t[4], 10);
              if (isNaN(vid)) return '% Invalid VLAN ID.';
              iface.nativeVlan = isNo ? 1 : vid;
            }
          } else if (matchPrefix(sub2, 'tag') && matchPrefix(t[3] || '', 'native-vlan')) {
            iface.nativeVlanTag = !isNo;
          } else if (matchPrefix(sub2, 'allowed') && matchPrefix(t[3] || '', 'vlan')) {
            if (isNo) {
              iface.allowedVlans = 'all';
            } else {
              const rest = t.slice(4);
              if (rest[0] && rest[0].toLowerCase() === 'add') {
                iface.allowedVlans = iface.allowedVlans === 'all' ? rest.slice(1).join('') : iface.allowedVlans + ',' + rest.slice(1).join('');
              } else {
                iface.allowedVlans = rest.join('');
              }
            }
          } else {
            return '% Incomplete or invalid switchport trunk command.';
          }
        } else if (matchPrefix(sub, 'port-security')) {
          const ps = iface.portSecurity;
          if (t.length === 2) {
            ps.enabled = !isNo;
          } else {
            const psub = (t[2] || '').toLowerCase();
            if (matchPrefix(psub, 'maximum')) {
              const mx = parseInt(t[3], 10);
              if (isNaN(mx)) return '% Invalid maximum value.';
              ps.max = isNo ? 1 : mx;
            } else if (matchPrefix(psub, 'mac-address')) {
              const val = (t[3] || '').toLowerCase();
              if (matchPrefix(val, 'sticky')) {
                ps.sticky = !isNo;
              } else if (val) {
                if (!isNo && !ps.macs.includes(val)) ps.macs.push(val);
                if (isNo) ps.macs = ps.macs.filter(m => m !== val);
              } else return '% Incomplete command.';
            } else if (matchPrefix(psub, 'violation')) {
              const v = (t[3] || '').toLowerCase();
              if (matchPrefix(v, 'restrict')) ps.violation = 'restrict';
              else if (matchPrefix(v, 'protect')) ps.violation = 'protect';
              else if (matchPrefix(v, 'shutdown')) ps.violation = 'shutdown';
              else return '% Invalid violation mode (protect|restrict|shutdown).';
            } else {
              return '% Invalid port-security option.';
            }
          }
        } else {
          return '% Invalid switchport command.';
        }
      } else if (matchPrefix(cmd, 'channel-group')) {
        const gid = parseInt(t[1], 10);
        if (isNaN(gid)) return '% Invalid channel-group number.';
        if (isNo) {
          iface.channelGroup = null;
        } else {
          if (!matchPrefix(t[2] || '', 'mode') || !t[3]) return '% Incomplete command. Expected: channel-group <id> mode <active|passive|on>';
          const modeVal = t[3].toLowerCase();
          let normMode = null;
          if (matchPrefix(modeVal, 'active')) normMode = 'active';
          else if (matchPrefix(modeVal, 'passive')) normMode = 'passive';
          else if (matchPrefix(modeVal, 'on')) normMode = 'on';
          else if (matchPrefix(modeVal, 'desirable')) normMode = 'desirable';
          else if (matchPrefix(modeVal, 'auto')) normMode = 'auto';
          if (!normMode) return '% Invalid channel-group mode.';
          iface.channelGroup = { id: gid, mode: normMode };
          ensureInterface(dev, 'Port-channel' + gid);
        }
      } else if (cmd === 'ip') {
        const sub = (t[1] || '').toLowerCase();
        if (matchPrefix(sub, 'address')) {
          if (isNo) { iface.ip = null; iface.mask = null; }
          else if (matchPrefix(t[2] || '', 'dhcp')) {
            iface.ip = 'dhcp';
            iface.mask = null;
          } else {
            if (!t[2] || !t[3]) return '% Incomplete command. Expected: ip address <ip> <mask> | dhcp';
            iface.ip = t[2];
            iface.mask = t[3];
          }
        } else if (matchPrefix(sub, 'access-group')) {
          const aclName = t[2];
          const dir = (t[3] || '').toLowerCase();
          if (!aclName || (dir !== 'in' && dir !== 'out')) return '% Expected: ip access-group <name> <in|out>';
          if (dir === 'in') iface.aclIn = isNo ? null : aclName;
          if (dir === 'out') iface.aclOut = isNo ? null : aclName;
        } else if (matchPrefix(sub, 'dhcp') && matchPrefix(t[2] || '', 'snooping') && matchPrefix(t[3] || '', 'trust')) {
          iface.dhcpSnoopingTrust = !isNo;
        } else if (matchPrefix(sub, 'dhcp') && matchPrefix(t[2] || '', 'snooping') && matchPrefix(t[3] || '', 'limit') && matchPrefix(t[4] || '', 'rate')) {
          iface.dhcpSnoopingLimitRate = isNo ? null : parseInt(t[5], 10);
        } else if (matchPrefix(sub, 'nat')) {
          const dir = (t[2] || '').toLowerCase();
          if (matchPrefix(dir, 'inside')) iface.natDirection = isNo ? null : 'inside';
          else if (matchPrefix(dir, 'outside')) iface.natDirection = isNo ? null : 'outside';
          else return '% Expected: ip nat inside|outside';
        } else if (matchPrefix(sub, 'helper-address')) {
          iface.helperAddress = isNo ? null : t[2];
        } else if (matchPrefix(sub, 'ospf')) {
          if (!isNaN(parseInt(t[2], 10)) && matchPrefix(t[3] || '', 'area')) {
            iface.ospfProcess = isNo ? null : parseInt(t[2], 10);
            iface.ospfArea = isNo ? null : parseInt(t[4], 10);
            if (!isNo && !dev.ospf[iface.ospfProcess]) {
              dev.ospf[iface.ospfProcess] = { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false };
            }
          } else if (matchPrefix(t[2] || '', 'network')) {
            iface.ospfNetworkType = isNo ? null : t[3];
          } else if (matchPrefix(t[2] || '', 'priority')) {
            iface.ospfPriority = isNo ? null : parseInt(t[3], 10);
          } else if (matchPrefix(t[2] || '', 'cost')) {
            iface.ospfCost = isNo ? null : parseInt(t[3], 10);
          } else {
            return '% Invalid ip ospf command.';
          }
        } else {
          return '% Invalid ip interface command.';
        }
      } else if (cmd === 'ipv6') {
        const sub = (t[1] || '').toLowerCase();
        if (matchPrefix(sub, 'address')) {
          if (!t[2]) return '% Incomplete command. Expected: ipv6 address <addr/prefix>';
          const addr = t.slice(2).join(' ').toUpperCase();
          if (isNo) iface.ipv6 = iface.ipv6.filter(a => a.toUpperCase() !== addr);
          else if (!iface.ipv6.some(a => a.toUpperCase() === addr)) iface.ipv6.push(addr);
        } else if (matchPrefix(sub, 'enable')) {
          // allowed
        } else {
          return '% Invalid ipv6 interface command.';
        }
      } else if (matchPrefix(cmd, 'cdp') && matchPrefix(t[1] || '', 'enable')) {
        iface.cdpEnable = !isNo;
      } else if (matchPrefix(cmd, 'lldp')) {
        if (matchPrefix(t[1] || '', 'transmit')) iface.lldpTransmit = !isNo;
        else if (matchPrefix(t[1] || '', 'receive')) iface.lldpReceive = !isNo;
        else return '% Expected: lldp transmit | lldp receive';
      } else {
        return `% Invalid input detected at '^' marker.`;
      }
    }
    markDirty(dev);
    return '';
  }

  // ---------------- STATEFUL PING (IPv4 & IPv6) ----------------
  function isValidIpv4(ip) {
    if (typeof ip !== 'string') return false;
    const parts = ip.trim().split('.');
    if (parts.length !== 4) return false;
    return parts.every(p => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
  }

  function ipv4ToInt(ip) {
    return ip.trim().split('.').reduce((acc, oct) => ((acc << 8) | Number(oct)) >>> 0, 0);
  }

  function ipv4InSubnet(ip, netIp, mask) {
    if (!isValidIpv4(ip) || !isValidIpv4(netIp) || !isValidIpv4(mask)) return false;
    const m = ipv4ToInt(mask);
    return ((ipv4ToInt(ip) & m) >>> 0) === ((ipv4ToInt(netIp) & m) >>> 0);
  }

  function parseIpv6(raw) {
    if (typeof raw !== 'string') return null;
    const addrPart = raw.trim().split(/\s+/)[0].split('/')[0];
    if (!addrPart || !addrPart.includes(':') || addrPart.includes(':::')) return null;
    const dblParts = addrPart.split('::');
    if (dblParts.length > 2) return null;

    let groups;
    if (dblParts.length === 2) {
      const left = dblParts[0] ? dblParts[0].split(':') : [];
      const right = dblParts[1] ? dblParts[1].split(':') : [];
      const missing = 8 - (left.length + right.length);
      if (missing < 1) return null;
      groups = [...left, ...Array(missing).fill('0'), ...right];
    } else {
      groups = addrPart.split(':');
      if (groups.length !== 8) return null;
    }

    if (!groups.every(g => /^[0-9a-fA-F]{1,4}$/.test(g))) return null;
    return groups.map(g => parseInt(g, 16));
  }

  function ipv6Equal(a, b) {
    if (!a || !b || a.length !== 8 || b.length !== 8) return false;
    for (let i = 0; i < 8; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function ipv6MatchPrefixLen(a, b, prefixLen) {
    if (!a || !b || prefixLen < 0 || prefixLen > 128) return false;
    if (prefixLen === 0) return true;
    const fullGroups = Math.floor(prefixLen / 16);
    for (let i = 0; i < fullGroups; i++) {
      if (a[i] !== b[i]) return false;
    }
    const rem = prefixLen % 16;
    if (rem > 0) {
      const mask = (0xffff << (16 - rem)) & 0xffff;
      if ((a[fullGroups] & mask) !== (b[fullGroups] & mask)) return false;
    }
    return true;
  }

  function getInterfaceIpv6Entries(ifc) {
    if (!ifc || !Array.isArray(ifc.ipv6)) return [];
    const entries = [];
    for (const raw of ifc.ipv6) {
      const token = String(raw || '').trim().split(/\s+/)[0];
      const addr = parseIpv6(token);
      if (!addr) continue;
      const m = token.match(/\/(\d{1,3})$/);
      const plen = m ? Math.min(128, Math.max(0, Number(m[1]))) : 64;
      entries.push({ addr, plen });
    }
    return entries;
  }

  function hasAnyUpIpv4Interface(dev) {
    return Object.values(dev.interfaces || {}).some(i => !i.shutdown && isValidIpv4(i.ip) && isValidIpv4(i.mask));
  }

  function deviceHasUpInterfaceInIpv4Subnet(dev, targetIp) {
    return Object.values(dev.interfaces || {}).some(i => !i.shutdown && i.ip && i.mask && ipv4InSubnet(targetIp, i.ip, i.mask));
  }

  function deviceHasIpv4Route(dev, targetIp) {
    if (deviceHasUpInterfaceInIpv4Subnet(dev, targetIp)) return true;
    if (!hasAnyUpIpv4Interface(dev)) return false;

    const routes = dev.ipRoutes || [];
    for (const r of routes) {
      if (ipv4InSubnet(targetIp, r.dest, r.mask)) {
        if (!r.nextHop) return true;
        if (isValidIpv4(r.nextHop) && deviceHasUpInterfaceInIpv4Subnet(dev, r.nextHop)) return true;
        const exitIf = dev.interfaces && dev.interfaces[r.nextHop];
        if (exitIf && !exitIf.shutdown && isValidIpv4(exitIf.ip)) return true;
      }
    }
    if (Object.keys(dev.ospf || {}).length > 0) return true;
    return false;
  }

  function hasAnyUpIpv6Interface(dev) {
    return Object.values(dev.interfaces || {}).some(i => !i.shutdown && getInterfaceIpv6Entries(i).length > 0);
  }

  function deviceHasUpInterfaceInIpv6Prefix(dev, targetArr) {
    return Object.values(dev.interfaces || {}).some(i => {
      if (i.shutdown) return false;
      return getInterfaceIpv6Entries(i).some(e => ipv6MatchPrefixLen(targetArr, e.addr, e.plen));
    });
  }

  function deviceHasIpv6Route(dev, targetArr) {
    if (deviceHasUpInterfaceInIpv6Prefix(dev, targetArr)) return true;
    if (!hasAnyUpIpv6Interface(dev)) return false;

    for (const r of (dev.ipv6Routes || [])) {
      const pParts = String(r.prefix || '').split('/');
      const pArr = parseIpv6(pParts[0]);
      const pLen = pParts[1] !== undefined ? Number(pParts[1]) : 64;
      if (pArr && ipv6MatchPrefixLen(targetArr, pArr, pLen)) {
        return true;
      }
    }
    return false;
  }

  function labTopologyMentionsIpv4(lab, targetIp) {
    if (!lab) return false;
    const text = [JSON.stringify(lab.topology || {}), lab.scenario || ''].join(' ');
    const escaped = targetIp.replace(/\./g, '\\.');
    const re = new RegExp(`(^|[^.\\d])${escaped}(?![.\\d/])`);
    return re.test(text);
  }

  function labTopologyMentionsIpv6(lab, targetArr) {
    if (!lab) return false;
    const text = [JSON.stringify(lab.topology || {}), lab.scenario || ''].join(' ');
    const candidates = text.match(/[0-9a-fA-F:]*:[0-9a-fA-F:]+(?:\/\d{1,3})?/g) || [];
    for (const tok of candidates) {
      if (/::\/\d+$/.test(tok)) continue;
      const arr = parseIpv6(tok);
      if (arr && ipv6Equal(arr, targetArr)) return true;
    }
    return false;
  }

  function checkPingReachability(srcDev, target, env) {
    const t = String(target || '').trim();
    if (!t) return { valid: false, reachable: false };

    const isV4 = isValidIpv4(t);
    const v6Arr = isV4 ? null : parseIpv6(t);
    if (!isV4 && !v6Arr) return { valid: false, reachable: false };

    const allDevs = (env && env.devices) ? Object.values(env.devices) : [srcDev];
    const lab = env ? env.lab : null;

    if (isV4) {
      // 1. Self-ping on UP interface
      const selfHit = Object.values(srcDev.interfaces || {}).some(i => !i.shutdown && i.ip === t);
      if (selfHit) return { valid: true, reachable: true };

      // 2. Check other configurable lab devices
      let matchedOther = null;
      let matchedIf = null;
      for (const d of allDevs) {
        if (d === srcDev) continue;
        for (const ifc of Object.values(d.interfaces || {})) {
          if (ifc.ip === t) {
            matchedOther = d;
            matchedIf = ifc;
            break;
          }
        }
        if (matchedOther) break;
      }

      if (matchedOther && matchedIf) {
        if (matchedIf.shutdown) return { valid: true, reachable: false };
        // Direct L2/same-subnet connectivity
        const sameSubnet = Object.values(srcDev.interfaces || {}).some(sIf => {
          if (sIf.shutdown || !sIf.ip || !sIf.mask) return false;
          return ipv4InSubnet(t, sIf.ip, sIf.mask) && (!matchedIf.mask || ipv4InSubnet(sIf.ip, t, matchedIf.mask));
        });
        if (sameSubnet) return { valid: true, reachable: true };

        // Multi-hop routed check
        const srcUpIps = Object.values(srcDev.interfaces || {}).filter(i => !i.shutdown && isValidIpv4(i.ip)).map(i => i.ip);
        const canSend = deviceHasIpv4Route(srcDev, t);
        const canReturn = srcUpIps.some(sIp => deviceHasIpv4Route(matchedOther, sIp));
        return { valid: true, reachable: canSend && canReturn };
      }

      // 3. Locked / pre-configured topology endpoint check
      if (labTopologyMentionsIpv4(lab, t) && deviceHasIpv4Route(srcDev, t)) {
        return { valid: true, reachable: true };
      }
      return { valid: true, reachable: false };
    }

    // IPv6 reachability
    const selfV6 = Object.values(srcDev.interfaces || {}).some(i => {
      if (i.shutdown) return false;
      return getInterfaceIpv6Entries(i).some(e => ipv6Equal(e.addr, v6Arr));
    });
    if (selfV6) return { valid: true, reachable: true };

    let matchedV6Dev = null;
    let matchedV6If = null;
    let matchedV6Entry = null;
    for (const d of allDevs) {
      if (d === srcDev) continue;
      for (const ifc of Object.values(d.interfaces || {})) {
        const hit = getInterfaceIpv6Entries(ifc).find(e => ipv6Equal(e.addr, v6Arr));
        if (hit) {
          matchedV6Dev = d;
          matchedV6If = ifc;
          matchedV6Entry = hit;
          break;
        }
      }
      if (matchedV6Dev) break;
    }

    if (matchedV6Dev && matchedV6If) {
      if (matchedV6If.shutdown) return { valid: true, reachable: false };
      const samePrefix = Object.values(srcDev.interfaces || {}).some(sIf => {
        if (sIf.shutdown) return false;
        return getInterfaceIpv6Entries(sIf).some(e =>
          ipv6MatchPrefixLen(v6Arr, e.addr, e.plen) && ipv6MatchPrefixLen(e.addr, v6Arr, matchedV6Entry.plen)
        );
      });
      if (samePrefix) return { valid: true, reachable: true };

      const srcUpV6 = Object.values(srcDev.interfaces || {})
        .filter(i => !i.shutdown)
        .flatMap(i => getInterfaceIpv6Entries(i).map(e => e.addr));
      const canSend = deviceHasIpv6Route(srcDev, v6Arr);
      const canReturn = srcUpV6.some(sArr => deviceHasIpv6Route(matchedV6Dev, sArr));
      return { valid: true, reachable: canSend && canReturn };
    }

    if (labTopologyMentionsIpv6(lab, v6Arr) && deviceHasIpv6Route(srcDev, v6Arr)) {
      return { valid: true, reachable: true };
    }
    return { valid: true, reachable: false };
  }

  function handlePing(dev, args, env) {
    let idx = 0;
    if (args[0] && args[0].toLowerCase() === 'ipv6') idx = 1;
    const target = args[idx] || '';
    if (!target) return '% Incomplete command.';
    const res = checkPingReachability(dev, target, env);
    if (!res.valid) return '% Unrecognized host or address, or protocol not running.';
    if (res.reachable) {
      return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${target}, timeout is 2 seconds:\n!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms`;
    }
    return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${target}, timeout is 2 seconds:\n.....\nSuccess rate is 0 percent (0/5)`;
  }

  // ---------------- MAIN COMMAND EXECUTOR ----------------
  function executeCommand(dev, inputLine, env) {
    const raw = (inputLine || '').trim();
    if (!raw) return '';
    if (raw.endsWith('?')) return getContextHelp(dev, inputLine);

    const tokens = raw.split(/\s+/);
    const cmd = tokens[0].toLowerCase();

    // Global shortcuts in config modes
    if (dev.mode !== 'user' && dev.mode !== 'priv') {
      if (cmd === 'end') {
        dev.mode = 'priv';
        dev.ctx = {};
        return '';
      }
      if (matchPrefix(cmd, 'write') || (matchPrefix(cmd, 'copy') && tokens.length >= 2)) {
        return '% Config rejimida saqlash uchun "do wr" (yoki avval "end", keyin "copy run start") yozing.';
      }
      if (cmd === 'do') {
        const rest = tokens.slice(1);
        if (!rest.length) return '% Incomplete command.';
        if (matchPrefix(rest[0], 'show')) return handleShow(dev, rest.slice(1));
        if (matchPrefix(rest[0], 'write') || matchPrefix(rest[0], 'copy')) {
          dev.saved = true;
          return 'Building configuration...\n[OK]';
        }
        if (matchPrefix(rest[0], 'ping')) return handlePing(dev, rest.slice(1), env);
        if (matchPrefix(rest[0], 'clear')) return 'Reset ALL OSPF processes? [no]: yes\n[OK]';
        return '% Invalid "do" command.';
      }
    }

    // USER EXEC
    if (dev.mode === 'user') {
      if (matchPrefix(cmd, 'enable')) { dev.mode = 'priv'; return ''; }
      if (matchPrefix(cmd, 'show')) return handleShow(dev, tokens.slice(1));
      if (matchPrefix(cmd, 'ping')) return handlePing(dev, tokens.slice(1), env);
      if (matchPrefix(cmd, 'exit')) return '';
      return `% Invalid input detected at '^' marker.`;
    }

    // PRIVILEGED EXEC
    if (dev.mode === 'priv') {
      if (matchPrefix(cmd, 'configure') && (tokens.length === 1 || matchPrefix(tokens[1], 'terminal'))) {
        dev.mode = 'config';
        return 'Enter configuration commands, one per line.  End with CNTL/Z.';
      }
      if (matchPrefix(cmd, 'show')) return handleShow(dev, tokens.slice(1));
      if (matchPrefix(cmd, 'write') || (matchPrefix(cmd, 'copy') && matchPrefix(tokens[1] || '', 'running-config') && matchPrefix(tokens[2] || '', 'startup-config'))) {
        dev.saved = true;
        return 'Destination filename [startup-config]?\nBuilding configuration...\n[OK]';
      }
      if (matchPrefix(cmd, 'ping')) return handlePing(dev, tokens.slice(1), env);
      if (matchPrefix(cmd, 'clear')) return 'Reset ALL OSPF processes? [no]: yes\n[OK]';
      if (matchPrefix(cmd, 'disable') || matchPrefix(cmd, 'exit')) { dev.mode = 'user'; return ''; }
      return `% Invalid input detected at '^' marker.`;
    }

    // GLOBAL CONFIG
    if (dev.mode === 'config') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'priv'; dev.ctx = {}; return ''; }
      const isNo = cmd === 'no';
      const t = isNo ? tokens.slice(1) : tokens;
      if (!t.length) return '% Incomplete command.';
      const c = t[0].toLowerCase();

      if (matchPrefix(c, 'hostname') && t[1]) {
        dev.hostname = t[1];
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'interface')) {
        if (matchPrefix(t[1] || '', 'range')) {
          const expr = t.slice(2).join(' ');
          const list = expandInterfaceRange(expr);
          if (!list) return '% Invalid interface range.';
          list.forEach(n => ensureInterface(dev, n));
          dev.mode = 'if-range';
          dev.ctx = { ifList: list };
          return '';
        }
        const ifRaw = t.slice(1).join('');
        const norm = normalizeInterface(ifRaw);
        if (!norm) return '% Invalid interface name.';
        ensureInterface(dev, norm);
        dev.mode = 'if';
        dev.ctx = { ifList: [norm] };
        return '';
      }
      if (matchPrefix(c, 'vlan') && t[1]) {
        if (matchPrefix(t[1], 'dot1q') && matchPrefix(t[2] || '', 'tag') && matchPrefix(t[3] || '', 'native')) {
          dev.vlanDot1qTagNative = !isNo;
          markDirty(dev);
          return '';
        }
        const vids = t[1].split(',').map(x => parseInt(x.trim(), 10)).filter(x => !isNaN(x));
        if (!vids.length) return '% Invalid VLAN ID.';
        if (isNo) {
          vids.forEach(v => delete dev.vlans[v]);
          markDirty(dev);
          return '';
        }
        vids.forEach(v => { if (!dev.vlans[v]) dev.vlans[v] = { name: `VLAN${String(v).padStart(4, '0')}` }; });
        markDirty(dev);
        if (vids.length === 1) {
          dev.mode = 'vlan';
          dev.ctx = { vlanId: vids[0] };
        }
        return '';
      }
      if (matchPrefix(c, 'router') && matchPrefix(t[1] || '', 'ospf') && t[2]) {
        const pid = parseInt(t[2], 10);
        if (isNaN(pid)) return '% Invalid OSPF process ID.';
        if (isNo) { delete dev.ospf[pid]; markDirty(dev); return ''; }
        if (!dev.ospf[pid]) dev.ospf[pid] = { routerId: null, networks: [], passiveInterfaces: [], defaultOriginate: false };
        dev.mode = 'router-ospf';
        dev.ctx = { ospfPid: pid };
        markDirty(dev);
        return '';
      }
      if (c === 'ip') {
        const sub = (t[1] || '').toLowerCase();
        if (matchPrefix(sub, 'route')) {
          if (t.length < 5) return '% Incomplete command. Expected: ip route <dest> <mask> <next-hop> [ad]';
          const r = { dest: t[2], mask: t[3], nextHop: t[4], ad: t[5] ? parseInt(t[5], 10) : null };
          if (isNo) {
            dev.ipRoutes = dev.ipRoutes.filter(x => !(x.dest === r.dest && x.mask === r.mask && x.nextHop === r.nextHop));
          } else {
            if (!dev.ipRoutes.some(x => x.dest === r.dest && x.mask === r.mask && x.nextHop === r.nextHop && x.ad === r.ad)) {
              dev.ipRoutes.push(r);
            }
          }
          markDirty(dev);
          return '';
        }
        if (matchPrefix(sub, 'access-list')) {
          const type = (t[2] || '').toLowerCase();
          const name = t[3];
          if (!name || (!matchPrefix(type, 'extended') && !matchPrefix(type, 'standard'))) {
            return '% Expected: ip access-list extended|standard <name>';
          }
          const fullType = matchPrefix(type, 'extended') ? 'extended' : 'standard';
          if (isNo) { delete dev.acls[name]; markDirty(dev); return ''; }
          if (!dev.acls[name]) dev.acls[name] = { type: fullType, entries: [] };
          dev.mode = fullType === 'extended' ? 'ext-nacl' : 'std-nacl';
          dev.ctx = { aclName: name };
          markDirty(dev);
          return '';
        }
        if (matchPrefix(sub, 'dhcp')) {
          const sub2 = (t[2] || '').toLowerCase();
          if (matchPrefix(sub2, 'snooping')) {
            if (t.length === 3) {
              dev.dhcpSnooping.enabled = !isNo;
              markDirty(dev);
              return '';
            }
            if (matchPrefix(t[3] || '', 'vlan') && t[4]) {
              const vlist = t.slice(4).join('').split(',').flatMap(part => {
                if (part.includes('-')) {
                  const [a, b] = part.split('-').map(Number);
                  const arr = [];
                  for (let i = a; i <= b; i++) arr.push(i);
                  return arr;
                }
                return [parseInt(part, 10)];
              }).filter(x => !isNaN(x));
              if (isNo) dev.dhcpSnooping.vlans = dev.dhcpSnooping.vlans.filter(v => !vlist.includes(v));
              else vlist.forEach(v => { if (!dev.dhcpSnooping.vlans.includes(v)) dev.dhcpSnooping.vlans.push(v); });
              markDirty(dev);
              return '';
            }
            if (matchPrefix(t[3] || '', 'information') && matchPrefix(t[4] || '', 'option')) {
              dev.dhcpSnooping.infoOption = !isNo;
              markDirty(dev);
              return '';
            }
            if (matchPrefix(t[3] || '', 'verify') && matchPrefix(t[4] || '', 'mac-address')) {
              dev.dhcpSnooping.verifyMac = !isNo;
              markDirty(dev);
              return '';
            }
          } else if (matchPrefix(sub2, 'excluded-address') && t[3]) {
            const ex = { start: t[3], end: t[4] || null };
            if (isNo) dev.dhcpExcluded = dev.dhcpExcluded.filter(x => x.start !== ex.start);
            else dev.dhcpExcluded.push(ex);
            markDirty(dev);
            return '';
          } else if (matchPrefix(sub2, 'pool') && t[3]) {
            const pname = t[3];
            if (isNo) { delete dev.dhcpPools[pname]; markDirty(dev); return ''; }
            if (!dev.dhcpPools[pname]) dev.dhcpPools[pname] = { network: null, mask: null, defaultRouter: null, dnsServer: null };
            dev.mode = 'dhcp';
            dev.ctx = { poolName: pname };
            markDirty(dev);
            return '';
          }
        }
        if (matchPrefix(sub, 'nat')) {
          const rest = t.slice(2).join(' ');
          if (matchPrefix(t[2] || '', 'pool') && t[3]) {
            const pname = t[3];
            if (isNo) delete dev.nat.pools[pname];
            else dev.nat.pools[pname] = { start: t[4], end: t[5], netmask: t[7] || t[6] };
            markDirty(dev);
            return '';
          }
          const full = 'ip nat ' + rest;
          if (rest.includes('static')) {
            if (isNo) dev.nat.staticRules = dev.nat.staticRules.filter(r => r !== full);
            else if (!dev.nat.staticRules.includes(full)) dev.nat.staticRules.push(full);
          } else {
            if (isNo) dev.nat.rules = dev.nat.rules.filter(r => r !== full);
            else if (!dev.nat.rules.includes(full)) dev.nat.rules.push(full);
          }
          markDirty(dev);
          return '';
        }
        if (matchPrefix(sub, 'domain-name') || matchPrefix(sub, 'domain')) {
          const dname = t[2] === 'name' ? t[3] : t[2];
          dev.ssh.domainName = isNo ? null : dname;
          markDirty(dev);
          return '';
        }
        if (matchPrefix(sub, 'ssh') && matchPrefix(t[2] || '', 'version') && t[3]) {
          dev.ssh.version = isNo ? null : parseInt(t[3], 10);
          markDirty(dev);
          return '';
        }
      }
      if (c === 'ipv6') {
        const sub = (t[1] || '').toLowerCase();
        if (matchPrefix(sub, 'unicast-routing')) {
          dev.ipv6UnicastRouting = !isNo;
          markDirty(dev);
          return '';
        }
        if (matchPrefix(sub, 'route') && t.length >= 4) {
          const r = { prefix: t[2].toUpperCase(), nextHop: t[3].toUpperCase(), ad: t[4] ? parseInt(t[4], 10) : null };
          if (isNo) dev.ipv6Routes = dev.ipv6Routes.filter(x => !(x.prefix === r.prefix && x.nextHop === r.nextHop));
          else if (!dev.ipv6Routes.some(x => x.prefix === r.prefix && x.nextHop === r.nextHop)) dev.ipv6Routes.push(r);
          markDirty(dev);
          return '';
        }
      }
      if (matchPrefix(c, 'ntp')) {
        if (matchPrefix(t[1] || '', 'server') && t[2]) {
          if (isNo) dev.ntp.servers = dev.ntp.servers.filter(s => s !== t[2]);
          else if (!dev.ntp.servers.includes(t[2])) dev.ntp.servers.push(t[2]);
          markDirty(dev);
          return '';
        }
        if (matchPrefix(t[1] || '', 'master')) {
          dev.ntp.master = isNo ? null : (parseInt(t[2], 10) || 8);
          markDirty(dev);
          return '';
        }
        if (matchPrefix(t[1] || '', 'source-interface') || matchPrefix(t[1] || '', 'source')) {
          const norm = normalizeInterface(t.slice(2).join('')) || t[2];
          dev.ntp.source = isNo ? null : norm;
          markDirty(dev);
          return '';
        }
      }
      if (matchPrefix(c, 'cdp') && matchPrefix(t[1] || '', 'run')) {
        dev.cdpRun = !isNo;
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'lldp') && matchPrefix(t[1] || '', 'run')) {
        dev.lldpRun = !isNo;
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'username') && t[1]) {
        const uname = t[1];
        const privIdx = t.findIndex(x => matchPrefix(x, 'privilege'));
        const privilege = privIdx !== -1 ? parseInt(t[privIdx + 1], 10) : null;
        const algoIdx = t.findIndex(x => matchPrefix(x, 'algorithm-type'));
        const algo = algoIdx !== -1 ? (t[algoIdx + 1] || '').toLowerCase() : null;
        const passIdx = t.findIndex(x => matchPrefix(x, 'secret') || matchPrefix(x, 'password'));
        const secret = passIdx !== -1 && matchPrefix(t[passIdx], 'secret');
        const pass = passIdx !== -1 ? t[passIdx + 1] : '';
        if (isNo) dev.ssh.users = dev.ssh.users.filter(u => u.name !== uname);
        else {
          dev.ssh.users = dev.ssh.users.filter(u => u.name !== uname);
          dev.ssh.users.push({ name: uname, privilege, algo, secret, pass });
        }
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'crypto') && matchPrefix(t[1] || '', 'key')) {
        const modIdx = t.findIndex(x => matchPrefix(x, 'modulus'));
        const bits = modIdx !== -1 ? parseInt(t[modIdx + 1], 10) : 1024;
        dev.ssh.rsaBits = bits || 1024;
        markDirty(dev);
        return `% Generating ${dev.ssh.rsaBits} bit RSA keys, keys will be non-exportable...\n[OK]`;
      }
      if (matchPrefix(c, 'access-list') && t[1] && t[2]) {
        const num = t[1];
        const rule = t.slice(2).join(' ');
        if (isNo) { delete dev.acls[num]; markDirty(dev); return ''; }
        const type = Number(num) >= 100 ? 'extended' : 'standard';
        if (!dev.acls[num]) dev.acls[num] = { type, entries: [] };
        dev.acls[num].entries.push(rule);
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'line') && matchPrefix(t[1] || '', 'vty')) {
        dev.mode = 'line';
        dev.ctx = { lineType: 'vty' };
        return '';
      }
      return `% Invalid input detected at '^' marker.`;
    }

    // INTERFACE / INTERFACE-RANGE
    if (dev.mode === 'if' || dev.mode === 'if-range') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'config'; dev.ctx = {}; return ''; }
      if (matchPrefix(cmd, 'interface')) {
        // Allow jumping directly to another interface
        dev.mode = 'config';
        return executeCommand(dev, raw, env);
      }
      return execInterfaceCmd(dev, dev.ctx.ifList, raw, tokens);
    }

    // VLAN CONFIG
    if (dev.mode === 'vlan') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'config'; dev.ctx = {}; return ''; }
      if (matchPrefix(cmd, 'name') && tokens[1]) {
        dev.vlans[dev.ctx.vlanId].name = tokens.slice(1).join('_');
        markDirty(dev);
        return '';
      }
      if (matchPrefix(cmd, 'vlan')) {
        dev.mode = 'config';
        return executeCommand(dev, raw, env);
      }
      return `% Invalid input detected at '^' marker.`;
    }

    // ROUTER OSPF
    if (dev.mode === 'router-ospf') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'config'; dev.ctx = {}; return ''; }
      const o = dev.ospf[dev.ctx.ospfPid];
      const isNo = cmd === 'no';
      const t = isNo ? tokens.slice(1) : tokens;
      const c = (t[0] || '').toLowerCase();
      if (matchPrefix(c, 'router-id') && t[1]) {
        o.routerId = isNo ? null : t[1];
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'network') && t.length >= 5 && matchPrefix(t[3], 'area')) {
        const net = { ip: t[1], wildcard: t[2], area: parseInt(t[4], 10) };
        if (isNo) o.networks = o.networks.filter(n => !(n.ip === net.ip && n.wildcard === net.wildcard && n.area === net.area));
        else if (!o.networks.some(n => n.ip === net.ip && n.wildcard === net.wildcard && n.area === net.area)) o.networks.push(net);
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'passive-interface') && t[1]) {
        const target = t[1].toLowerCase() === 'default' ? 'default' : (normalizeInterface(t.slice(1).join('')) || t[1]);
        if (isNo) o.passiveInterfaces = o.passiveInterfaces.filter(p => p !== target);
        else if (!o.passiveInterfaces.includes(target)) o.passiveInterfaces.push(target);
        markDirty(dev);
        return '';
      }
      if (matchPrefix(c, 'default-information') && matchPrefix(t[1] || '', 'originate')) {
        o.defaultOriginate = !isNo;
        markDirty(dev);
        return '';
      }
      return `% Invalid input detected at '^' marker.`;
    }

    // EXTENDED / STANDARD NAMED ACL
    if (dev.mode === 'ext-nacl' || dev.mode === 'std-nacl') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'config'; dev.ctx = {}; return ''; }
      const acl = dev.acls[dev.ctx.aclName];
      const isNo = cmd === 'no';
      const rule = (isNo ? tokens.slice(1) : tokens).join(' ').replace(/\s+/g, ' ').trim();
      if (matchPrefix(rule.split(' ')[0], 'permit') || matchPrefix(rule.split(' ')[0], 'deny')) {
        const normRule = rule.replace(/^per\S*/i, 'permit').replace(/^den\S*/i, 'deny');
        if (isNo) acl.entries = acl.entries.filter(e => e.toLowerCase() !== normRule.toLowerCase());
        else acl.entries.push(normRule);
        markDirty(dev);
        return '';
      }
      if (matchPrefix(cmd, 'remark')) return '';
      return `% Invalid ACL entry. Start with permit or deny.`;
    }

    // DHCP POOL
    if (dev.mode === 'dhcp') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'config'; dev.ctx = {}; return ''; }
      const pool = dev.dhcpPools[dev.ctx.poolName];
      if (matchPrefix(cmd, 'network') && tokens[1] && tokens[2]) {
        pool.network = tokens[1];
        pool.mask = tokens[2];
        markDirty(dev);
        return '';
      }
      if (matchPrefix(cmd, 'default-router') && tokens[1]) {
        pool.defaultRouter = tokens[1];
        markDirty(dev);
        return '';
      }
      if (matchPrefix(cmd, 'dns-server') && tokens[1]) {
        pool.dnsServer = tokens[1];
        markDirty(dev);
        return '';
      }
      return `% Invalid DHCP pool command.`;
    }

    // LINE VTY
    if (dev.mode === 'line') {
      if (matchPrefix(cmd, 'exit')) { dev.mode = 'config'; dev.ctx = {}; return ''; }
      if (matchPrefix(cmd, 'login') && matchPrefix(tokens[1] || '', 'local')) {
        dev.lines.vty.loginLocal = true;
        markDirty(dev);
        return '';
      }
      if (matchPrefix(cmd, 'transport') && matchPrefix(tokens[1] || '', 'input')) {
        dev.lines.vty.transportInput = tokens.slice(2).map(x => x.toLowerCase());
        markDirty(dev);
        return '';
      }
      if (matchPrefix(cmd, 'exec-timeout') && tokens[1] !== undefined) {
        const mins = parseInt(tokens[1], 10) || 0;
        const secs = tokens[2] !== undefined ? (parseInt(tokens[2], 10) || 0) : 0;
        dev.lines.vty.execTimeoutSec = mins * 60 + secs;
        markDirty(dev);
        return '';
      }
      return `% Invalid line command.`;
    }

    return `% Invalid input detected at '^' marker.`;
  }

  // ---------------- TOKEN-BY-TOKEN TAB COMPLETION ----------------
  const ARG = '__arg__';

  function buildIfNameTree() {
    return {
      Ethernet: { _noSpace: true },
      FastEthernet: { _noSpace: true },
      GigabitEthernet: { _noSpace: true },
      Serial: { _noSpace: true },
      Loopback: { _noSpace: true },
      'Port-channel': { _noSpace: true },
      Vlan: { _noSpace: true },
      [ARG]: null
    };
  }

  function buildShowTree() {
    return {
      'running-config': null,
      'startup-config': null,
      vlan: { brief: null },
      interfaces: {
        trunk: null,
        switchport: null,
        status: null,
        [ARG]: null
      },
      ip: {
        interface: { brief: null },
        route: { static: null, ospf: null, connected: null },
        ospf: { neighbor: null, interface: null, database: null },
        nat: { translations: null, statistics: null },
        'access-lists': null,
        dhcp: {
          snooping: { binding: null },
          binding: null,
          pool: null
        },
        ssh: null
      },
      ipv6: {
        interface: { brief: null },
        route: null
      },
      etherchannel: { summary: null },
      'access-lists': null,
      'port-security': { interface: buildIfNameTree(), address: null },
      cdp: { neighbors: { detail: null } },
      lldp: { neighbors: { detail: null } },
      ntp: { status: null, associations: null }
    };
  }

  const CMD_TREES = {
    user: {
      enable: null,
      show: buildShowTree(),
      ping: { ipv6: null, [ARG]: null },
      traceroute: { [ARG]: null },
      exit: null
    },
    priv: {
      configure: { terminal: null },
      show: buildShowTree(),
      copy: { 'running-config': { 'startup-config': null } },
      write: { memory: null },
      clear: { ip: { ospf: { process: null } } },
      ping: { ipv6: null, [ARG]: null },
      traceroute: { [ARG]: null },
      disable: null,
      exit: null
    },
    config: {
      hostname: { [ARG]: null },
      interface: Object.assign({ range: buildIfNameTree() }, buildIfNameTree()),
      vlan: {
        dot1q: { tag: { native: null } },
        [ARG]: null
      },
      router: { ospf: { [ARG]: null } },
      ip: {
        route: { [ARG]: { [ARG]: { [ARG]: { [ARG]: null } } } },
        'access-list': {
          extended: { [ARG]: null },
          standard: { [ARG]: null }
        },
        dhcp: {
          snooping: {
            vlan: { [ARG]: null },
            verify: { 'mac-address': null },
            information: { option: null }
          },
          pool: { [ARG]: null },
          'excluded-address': { [ARG]: { [ARG]: null } }
        },
        nat: {
          pool: { [ARG]: { [ARG]: { [ARG]: { netmask: { [ARG]: null } } } } },
          inside: {
            source: {
              list: { [ARG]: { interface: Object.assign(buildIfNameTree(), { [ARG]: { overload: null } }), pool: { [ARG]: { overload: null } } } },
              static: { [ARG]: { [ARG]: null } }
            }
          }
        },
        'domain-name': { [ARG]: null },
        ssh: { version: { 2: null } }
      },
      ipv6: {
        'unicast-routing': null,
        route: { [ARG]: { [ARG]: { [ARG]: null } } }
      },
      ntp: {
        server: { [ARG]: null },
        master: { [ARG]: null },
        'source-interface': buildIfNameTree()
      },
      username: {
        [ARG]: {
          privilege: { [ARG]: { 'algorithm-type': { scrypt: { secret: null } }, secret: null, password: null } },
          'algorithm-type': { scrypt: { secret: null } },
          secret: null,
          password: null
        }
      },
      crypto: { key: { generate: { rsa: { modulus: { 2048: null, [ARG]: null } } } } },
      cdp: { run: null },
      lldp: { run: null },
      'access-list': { [ARG]: { permit: null, deny: null } },
      line: { vty: { 0: { 4: null, [ARG]: null }, [ARG]: null } },
      end: null,
      exit: null
    },
    if: {
      interface: Object.assign({ range: buildIfNameTree() }, buildIfNameTree()),
      switchport: {
        mode: { access: null, trunk: null, dynamic: { auto: null, desirable: null } },
        access: { vlan: { [ARG]: null } },
        voice: { vlan: { [ARG]: null } },
        trunk: {
          encapsulation: { dot1q: null, isl: null, negotiate: null },
          native: { vlan: { tag: null, [ARG]: null } },
          allowed: { vlan: { add: null, remove: null, all: null, except: null, none: null, [ARG]: null } }
        },
        'port-security': {
          maximum: { [ARG]: null },
          'mac-address': { sticky: null },
          violation: { protect: null, restrict: null, shutdown: null }
        },
        nonegotiate: null
      },
      'channel-group': {
        [ARG]: {
          mode: { active: null, passive: null, on: null, desirable: null, auto: null }
        }
      },
      ip: {
        address: { [ARG]: { [ARG]: null }, dhcp: null },
        ospf: {
          [ARG]: { area: { [ARG]: null } },
          priority: { [ARG]: null },
          cost: { [ARG]: null },
          network: { 'point-to-point': null, broadcast: null }
        },
        'helper-address': { [ARG]: null },
        'access-group': { [ARG]: { in: null, out: null } },
        nat: { inside: null, outside: null },
        dhcp: { snooping: { trust: null, limit: { rate: { [ARG]: null } } } }
      },
      ipv6: { address: { [ARG]: null } },
      lldp: { transmit: null, receive: null },
      cdp: { enable: null },
      shutdown: null,
      description: { [ARG]: null },
      end: null,
      exit: null
    },
    vlan: {
      name: { [ARG]: null },
      vlan: { [ARG]: null },
      interface: Object.assign({ range: buildIfNameTree() }, buildIfNameTree()),
      end: null,
      exit: null
    },
    'router-ospf': {
      'router-id': { [ARG]: null },
      network: { [ARG]: { [ARG]: { area: { [ARG]: null } } } },
      'passive-interface': Object.assign({ default: null }, buildIfNameTree()),
      'default-information': { originate: null },
      'auto-cost': { 'reference-bandwidth': { [ARG]: null } },
      end: null,
      exit: null
    },
    'ext-nacl': {
      permit: { tcp: { any: { any: { eq: null } }, host: null, [ARG]: null }, udp: null, ip: { any: { any: null } }, icmp: null },
      deny: { tcp: { any: { any: { eq: null } }, host: null, [ARG]: null }, udp: null, ip: { any: { any: null } }, icmp: null },
      remark: { [ARG]: null },
      end: null,
      exit: null
    },
    'std-nacl': {
      permit: { any: null, host: null, [ARG]: null },
      deny: { any: null, host: null, [ARG]: null },
      remark: { [ARG]: null },
      end: null,
      exit: null
    },
    dhcp: {
      network: { [ARG]: { [ARG]: null } },
      'default-router': { [ARG]: null },
      'dns-server': { [ARG]: null },
      'domain-name': { [ARG]: null },
      end: null,
      exit: null
    },
    line: {
      login: { local: null },
      transport: { input: { ssh: null, telnet: null, all: null, none: null } },
      'exec-timeout': {
        _argLabel: '<0-35791>',
        _argDesc: 'Timeout in minutes',
        _noCr: true,
        [ARG]: {
          _argLabel: '<0-2147483>',
          _argDesc: 'Timeout in seconds',
          _cr: true,
          [ARG]: null
        }
      },
      password: { [ARG]: null },
      end: null,
      exit: null
    }
  };
  CMD_TREES['if-range'] = CMD_TREES.if;

  // Wire `do` (privileged commands) and `no` across all config submodes
  ['config', 'if', 'vlan', 'router-ospf', 'ext-nacl', 'std-nacl', 'dhcp', 'line'].forEach(modeKey => {
    const t = CMD_TREES[modeKey];
    const noClone = {};
    Object.keys(t).forEach(k => {
      if (k !== 'end' && k !== 'exit' && k !== 'do' && k !== 'no') {
        noClone[k] = t[k];
      }
    });
    t.no = noClone;
    t.do = CMD_TREES.priv;
  });

  function longestCommonPrefix(arr) {
    if (!arr.length) return '';
    let p = arr[0];
    for (const s of arr.slice(1)) {
      while (p && !s.toLowerCase().startsWith(p.toLowerCase())) {
        p = p.slice(0, -1);
      }
    }
    return p;
  }

  const MODE_HELP_HEADERS = {
    user: 'Exec commands:',
    priv: 'Exec commands:',
    config: 'Configure commands:',
    if: 'Interface configuration commands:',
    'if-range': 'Interface range configuration commands:',
    vlan: 'VLAN configuration commands:',
    'router-ospf': 'Router configuration commands:',
    'ext-nacl': 'Extended Access List configuration commands:',
    'std-nacl': 'Standard Access List configuration commands:',
    dhcp: 'DHCP pool configuration commands:',
    line: 'Line configuration commands:'
  };

  const HELP_DESC = {
    'access-group': 'Specify access control for packets',
    'access-list': 'Add an access list entry / Named access-list',
    'access-lists': 'List access lists',
    access: 'Set access mode characteristics of the interface',
    active: 'Enable LACP unconditionally',
    add: 'Add VLANs to the current list',
    address: 'Set the IP address of an interface',
    'algorithm-type': 'Encrypt user password using specified algorithm',
    all: 'All VLANs / All protocols',
    allowed: 'Set allowed VLAN characteristics when in trunking mode',
    any: 'Any source or destination host',
    area: 'Set the OSPF area ID',
    associations: 'Display NTP associations',
    auto: 'Enable PAgP/mode auto negotiation',
    'auto-cost': 'Calculate OSPF interface cost according to bandwidth',
    binding: 'Display binding table',
    brief: 'Brief summary of status and configuration',
    broadcast: 'Specify OSPF broadcast multi-access network',
    cdp: 'CDP configuration subcommands',
    'channel-group': 'Etherchannel/port bundling configuration',
    clear: 'Reset functions',
    configure: 'Enter configuration mode',
    copy: 'Copy from one file to another',
    cost: 'Interface cost',
    crypto: 'Encryption module',
    database: 'Database summary',
    default: 'Set a command to its defaults',
    'default-information': 'Control distribution of default information',
    'default-router': 'Default routers',
    deny: 'Specify packets to reject',
    description: 'Interface specific description',
    desirable: 'Enable PAgP unconditionally',
    detail: 'Display detailed neighbor information',
    dhcp: 'Configure DHCP parameters',
    disable: 'Turn off privileged commands',
    'dns-server': 'DNS servers',
    do: 'To run exec commands in config mode',
    'domain-name': 'Define the default domain name',
    dot1q: 'Interface uses only 802.1q trunking encapsulation',
    dynamic: 'Set trunking mode to dynamically negotiate access or trunk',
    enable: 'Turn on privileged commands / Enable feature on interface',
    encapsulation: 'Set trunking encapsulation when interface is in trunking mode',
    end: 'Exit from configure mode',
    eq: 'Match only packets on a given port number',
    Ethernet: 'IEEE 802.3 Ethernet interface',
    etherchannel: 'EtherChannel information',
    except: 'All VLANs except the following',
    'excluded-address': 'Prevent DHCP from assigning certain addresses',
    'exec-timeout': 'Set the EXEC timeout',
    exit: 'Exit from current mode',
    extended: 'Extended Access List',
    FastEthernet: 'FastEthernet IEEE 802.3 interface',
    generate: 'Generate new keys',
    GigabitEthernet: 'GigabitEthernet IEEE 802.3 interface',
    helper: 'Specify a destination address for UDP broadcasts',
    'helper-address': 'Specify a destination address for UDP broadcasts',
    host: 'A single host address',
    hostname: 'Set system\'s network name',
    icmp: 'Internet Control Message Protocol',
    in: 'Inbound packets',
    information: 'Configure DHCP Snooping information option',
    input: 'Define which protocols to use when connecting to the terminal',
    inside: 'Inside interface for address translation',
    interface: 'Select an interface to configure',
    interfaces: 'Interface status and configuration',
    ip: 'Global IP configuration / Interface Internet Protocol commands',
    ipv6: 'IPv6 configuration commands',
    isl: 'Interface uses only ISL trunking encapsulation',
    key: 'Key management',
    limit: 'Configure a limit for the rate of incoming packets',
    line: 'Configure a terminal line',
    list: 'Specify access list',
    lldp: 'LLDP configuration subcommands',
    local: 'Local password checking',
    login: 'Enable password checking',
    Loopback: 'Loopback interface',
    'mac-address': 'MAC address verification / sticky learning',
    master: 'Act as NTP master clock',
    maximum: 'Max secure addresses',
    memory: 'Write running configuration to NVRAM',
    mode: 'Set trunking or EtherChannel mode',
    modulus: 'Provide number of modulus bits on the key pair',
    name: 'Ascii name of the VLAN',
    nat: 'NAT configuration commands',
    native: 'Set trunking native characteristics',
    negotiate: 'Device will negotiate encapsulation',
    neighbor: 'Neighbor list',
    neighbors: 'CDP/LLDP neighbor entries',
    netmask: 'Specify the network mask',
    network: 'Enable routing on an IP network / Configure DHCP pool network',
    no: 'Negate a command or set its defaults',
    none: 'Allow no VLANs / No protocols',
    nonegotiate: 'Device will not engage in negotiation protocol',
    ntp: 'Configure NTP',
    on: 'Enable Etherchannel only',
    option: 'DHCP option',
    originate: 'Distribute a default route',
    ospf: 'Open Shortest Path First (OSPF)',
    out: 'Outbound packets',
    outside: 'Outside interface for address translation',
    passive: 'Enable LACP only if a LACP device is detected',
    'passive-interface': 'Suppress routing updates on an interface',
    password: 'Assign the password for the line',
    permit: 'Specify packets to forward',
    ping: 'Send echo messages',
    'point-to-point': 'Specify OSPF point-to-point network',
    pool: 'Configure IP address / DHCP pool',
    'Port-channel': 'Ethernet Channel of interfaces',
    'port-security': 'Security related command',
    priority: 'Router priority',
    privilege: 'Set privilege level for user',
    process: 'Reset OSPF process',
    protect: 'Security violation protect mode',
    range: 'Interface range command',
    rate: 'Packets per second',
    receive: 'Enable LLDP reception on interface',
    'reference-bandwidth': 'Use reference bandwidth method to assign OSPF cost',
    remark: 'Access list entry comment',
    remove: 'Remove VLANs from the current list',
    restrict: 'Security violation restrict mode',
    route: 'Establish static routes / Show IP routing table',
    router: 'Enable a routing process',
    'router-id': 'Router-id for this OSPF process',
    rsa: 'RSA keypair',
    run: 'Enable protocol globally',
    'running-config': 'Current operating configuration',
    scrypt: 'Use scrypt hashing algorithm',
    secret: 'Specify an encrypted password',
    Serial: 'Serial interface',
    server: 'Configure NTP server',
    show: 'Show running system information',
    shutdown: 'Shutdown the selected interface',
    snooping: 'DHCP Snooping',
    source: 'Specify source address or interface',
    'source-interface': 'Specify interface for source address',
    ssh: 'Configure SSH options',
    standard: 'Standard Access List',
    'startup-config': 'Contents of startup configuration',
    static: 'Static route / Static NAT translation',
    statistics: 'Translation statistics',
    status: 'Interface / NTP status',
    sticky: 'Configure dynamic secure addresses as sticky',
    summary: 'Summary of status',
    switchport: 'Set switching mode characteristics',
    tag: 'Tag native VLAN traffic',
    tcp: 'Transmission Control Protocol',
    telnet: 'Allow Telnet connections',
    terminal: 'Configure from the terminal',
    traceroute: 'Trace route to destination',
    translations: 'Translation entries',
    transmit: 'Enable LLDP transmission on interface',
    transport: 'Define transport protocols for line',
    trunk: 'Set trunking characteristics of the interface',
    trust: 'DHCP Snooping trust config',
    udp: 'User Datagram Protocol',
    'unicast-routing': 'Enable unicast routing',
    username: 'Establish User Name Authentication',
    verify: 'Verify fields',
    version: 'Specify SSH protocol version',
    violation: 'Security violation mode',
    Vlan: 'Catalyst VLAN SVI interface',
    vlan: 'VTP VLAN / Configure VLAN parameters',
    voice: 'Voice appliance attributes',
    vty: 'Virtual terminal',
    write: 'Write running configuration to memory'
  };

  function walkCmdTree(root, prevTokens) {
    let node = root;
    for (const tok of prevTokens) {
      if (!node || typeof node !== 'object') return { ok: false, node: null };
      const keys = Object.keys(node).filter(k => k !== ARG && !k.startsWith('_'));
      const low = tok.toLowerCase();
      const exact = keys.find(k => k.toLowerCase() === low);
      if (exact) {
        node = node[exact];
        continue;
      }
      const matches = keys.filter(k => k.toLowerCase().startsWith(low));
      if (matches.length === 1) {
        node = node[matches[0]];
      } else if (node[ARG] !== undefined) {
        node = node[ARG];
      } else {
        return { ok: false, node: null };
      }
    }
    return { ok: true, node };
  }

  function formatHelpLines(words, extras) {
    const sorted = [...words].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    const allRows = sorted.map(w => [w, HELP_DESC[w] || '']);
    if (extras && extras.length) allRows.push(...extras);
    const maxLen = Math.max(12, ...allRows.map(r => r[0].length));
    return allRows.map(([k, desc]) => `  ${k.padEnd(maxLen + 3, ' ')}${desc}`).join('\n');
  }

  function getContextHelp(dev, rawInput) {
    const root = CMD_TREES[dev.mode];
    if (!root) return '  <cr>';

    const raw = rawInput == null ? '?' : String(rawInput);
    const beforeQ = raw.endsWith('?') ? raw.slice(0, -1) : raw;
    const trimmed = beforeQ.trim();

    if (!trimmed) {
      const topWords = Object.keys(root).filter(k => k !== ARG && !k.startsWith('_'));
      const header = MODE_HELP_HEADERS[dev.mode] || 'Commands:';
      return header + '\n' + formatHelpLines(topWords);
    }

    const hasSpaceBeforeQ = /\s$/.test(beforeQ);
    const tokens = trimmed.split(/\s+/);
    const prevTokens = hasSpaceBeforeQ ? tokens : tokens.slice(0, -1);
    const cur = hasSpaceBeforeQ ? '' : tokens[tokens.length - 1];

    const res = walkCmdTree(root, prevTokens);
    if (!res.ok) return '% Unrecognized command';
    if (res.node === null) {
      return hasSpaceBeforeQ ? '  <cr>' : '% Unrecognized command';
    }

    const node = res.node;
    const candidates = Object.keys(node).filter(k => k !== ARG && !k.startsWith('_'));
    const curLow = cur.toLowerCase();
    const matches = cur ? candidates.filter(k => k.toLowerCase().startsWith(curLow)) : candidates;

    if (!hasSpaceBeforeQ) {
      if (!matches.length) return '% Unrecognized command';
      return formatHelpLines(matches);
    }

    const extras = [];
    if (node[ARG] !== undefined) {
      extras.push([
        node._argLabel || 'WORD / <value>',
        node._argDesc || 'Parameter value (IP, VLAN ID, name, etc.)'
      ]);
    }
    if ((!candidates.length && !node._noCr) || node._cr) extras.push(['<cr>', '']);
    if (!matches.length && !extras.length) return '% Unrecognized command';
    return formatHelpLines(matches, extras);
  }

  function tabComplete(dev, currentInput) {
    if (!currentInput || !currentInput.trim()) return currentInput;
    const root = CMD_TREES[dev.mode];
    if (!root) return currentInput;

    const leading = (currentInput.match(/^\s*/) || [''])[0];
    const body = currentInput.slice(leading.length);
    const hasTrailingSpace = /\s$/.test(body);
    const tokens = body.trim().split(/\s+/);

    const prevTokens = hasTrailingSpace ? tokens : tokens.slice(0, -1);
    const cur = hasTrailingSpace ? '' : tokens[tokens.length - 1];

    const res = walkCmdTree(root, prevTokens);
    if (!res.ok || !res.node || typeof res.node !== 'object') return currentInput;
    const node = res.node;

    const candidates = Object.keys(node).filter(k => k !== ARG && !k.startsWith('_'));
    if (!candidates.length) return currentInput;

    const curLow = cur.toLowerCase();
    const matches = cur ? candidates.filter(k => k.toLowerCase().startsWith(curLow)) : candidates;
    if (!matches.length) return currentInput;

    const prefixStr = leading + (prevTokens.length ? prevTokens.join(' ') + ' ' : '');
    if (matches.length === 1) {
      const chosen = matches[0];
      const child = node[chosen];
      const noSpace = child && typeof child === 'object' && child._noSpace;
      return prefixStr + chosen + (noSpace ? '' : ' ');
    }

    const lcp = longestCommonPrefix(matches);
    if (lcp.length > cur.length) {
      return prefixStr + lcp;
    }
    return currentInput;
  }

  global.IOSEngine = {
    createDevice,
    getPrompt,
    executeCommand,
    tabComplete,
    getContextHelp,
    normalizeInterface
  };
})(window);
