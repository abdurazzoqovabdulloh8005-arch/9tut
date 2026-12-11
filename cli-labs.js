// Interactive Packet-Tracer-style multi-device lab definitions for all 21 CCNA labs
window.CLI_LABS_DATA = [
  {
    "num": 1,
    "title": "Lab 1: Voice VLAN, Access Port, LLDP & CDP",
    "topics": "switchport access/voice vlan, lldp run, no cdp enable",
    "intro": "R1 is pre-configured. All physical cabling is in place and verified.",
    "image": "images/lab_1_image1.jpeg",
    "defaultDevice": "SW-1",
    "tasks": [
      {
        "en": "1. Configure SW-1 switch port E0/1 to carry traffic for the Cisco IP phone and PC",
        "uz": "SW-1 E0/1 portini Cisco IP telefon (Voice VLAN 11) va PC (Access VLAN 10) trafigi uchun sozlang."
      },
      {
        "en": "2. Configure SW-2 E0/1 to carry traffic for PC2",
        "uz": "SW-2 E0/1 portini PC2 (VLAN 30) uchun access qilib sozlang."
      },
      {
        "en": "3. Configure VLAN 10 with the name \"Engineering\" on SW-1",
        "uz": "SW-1 da VLAN 10 ni \"Engineering\" nomi bilan yarating."
      },
      {
        "en": "4. Configure the link between SW-1 and SW-2 to use the vendor neutral neighbor discovery protocol",
        "uz": "SW-1 va SW-2 orasidagi linkda vendor-neutral qo'shni aniqlash protokolini (LLDP) yoqing."
      },
      {
        "en": "5. Configure the link on SW-1 to R1 so that it does not allow the Cisco neighbor discovery protocol to pass",
        "uz": "SW-1 dan R1 ga boruvchi linkda (E0/2) Cisco qo'shni aniqlash protokolini (CDP) o'chiring."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 140,
        "y": 95,
        "accessible": false,
        "subtitle": "Pre-configured",
        "note": "R1 oldindan sozlangan (imtihonda kirish yopiq)."
      },
      {
        "id": "SW-1",
        "label": "SW-1",
        "type": "switch",
        "x": 360,
        "y": 115,
        "accessible": true,
        "subtitle": "VLAN 10 / 11 • No CDP on E0/2",
        "showRunBase": "hostname SW-1\n!\ninterface Ethernet0/0\n!\ninterface Ethernet0/1\n!\ninterface Ethernet0/2"
      },
      {
        "id": "SW-2",
        "label": "SW-2",
        "type": "switch",
        "x": 620,
        "y": 115,
        "accessible": true,
        "subtitle": "VLAN 30 • LLDP on E0/0",
        "showRunBase": "hostname SW-2\n!\ninterface Ethernet0/0\n!\ninterface Ethernet0/1"
      },
      {
        "id": "Phone1",
        "label": "IP Phone + PC1",
        "type": "phone",
        "x": 360,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "Data VLAN 10 / Voice 11",
        "ip": "10.0.10.10",
        "mask": "255.255.255.0",
        "gw": "10.0.10.1"
      },
      {
        "id": "PC2",
        "label": "PC2",
        "type": "pc",
        "x": 620,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "VLAN 30",
        "ip": "10.0.30.10",
        "mask": "255.255.255.0",
        "gw": "10.0.30.1"
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "SW-1",
        "fromPort": "E0/0",
        "toPort": "E0/2",
        "label": "No CDP"
      },
      {
        "from": "SW-1",
        "to": "SW-2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "LLDP"
      },
      {
        "from": "SW-1",
        "to": "Phone1",
        "fromPort": "E0/1",
        "toPort": ""
      },
      {
        "from": "SW-2",
        "to": "PC2",
        "fromPort": "E0/1",
        "toPort": ""
      }
    ],
    "deviceSteps": {
      "SW-1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC rejimiga o'tish: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global konfiguratsiya rejimiga o'tish: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 portiga kirish: interface e0/1"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Portni access rejimiga o'tkazish: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 10",
          "tip": "PC uchun Data VLAN 10 biriktirish: switchport access vlan 10"
        },
        {
          "cmd": "switchport voice vlan 11",
          "tip": "IP Phone uchun Voice VLAN 11 sozlash: switchport voice vlan 11"
        },
        {
          "cmd": "exit",
          "tip": "Interfeys rejimidan chiqish: exit"
        },
        {
          "cmd": "vlan 10",
          "tip": "VLAN 10 ni yaratish/ochish: vlan 10"
        },
        {
          "cmd": "name Engineering",
          "tip": "VLAN 10 nomini Engineering qo'yish: name Engineering"
        },
        {
          "cmd": "exit",
          "tip": "VLAN rejimini qo'llash va chiqish: exit"
        },
        {
          "cmd": "lldp run",
          "tip": "Global LLDP protokolini yoqish: lldp run"
        },
        {
          "cmd": "interface e0/0",
          "tip": "SW-2 ga ulangan E0/0 portiga kirish: interface e0/0"
        },
        {
          "cmd": "lldp transmit",
          "tip": "LLDP yuborishni yoqish: lldp transmit"
        },
        {
          "cmd": "lldp receive",
          "tip": "LLDP qabul qilishni yoqish: lldp receive"
        },
        {
          "cmd": "interface e0/2",
          "tip": "R1 ga ulangan E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "no cdp enable",
          "tip": "E0/2 da CDP ni o'chirish: no cdp enable"
        },
        {
          "cmd": "end",
          "tip": "Privileged EXEC rejimiga qaytish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Sozlamalarni saqlash: copy running-config startup-config"
        }
      ],
      "SW-2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC rejimiga o'tish: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global konfiguratsiya rejimiga o'tish: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "PC2 ulangan E0/1 portiga kirish: interface e0/1"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Portni access rejimiga o'tkazish: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 30",
          "tip": "PC2 uchun VLAN 30 biriktirish: switchport access vlan 30"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "lldp run",
          "tip": "Global LLDP ni yoqish: lldp run"
        },
        {
          "cmd": "interface e0/0",
          "tip": "SW-1 ga ulangan E0/0 portiga kirish: interface e0/0"
        },
        {
          "cmd": "lldp transmit",
          "tip": "LLDP yuborishni yoqish: lldp transmit"
        },
        {
          "cmd": "lldp receive",
          "tip": "LLDP qabul qilishni yoqish: lldp receive"
        },
        {
          "cmd": "end",
          "tip": "Privileged rejimga qaytish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Sozlamalarni saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 2,
    "title": "Lab 2: Voice VLAN (77 / 177), Interface Range & LLDP",
    "topics": "vlan name, int range e0/1-3, access/voice vlan, lldp",
    "intro": "Ports E0/1, E0/2, and E0/3 on Sw1 & Sw2 must support voice and data capabilities.",
    "image": "images/lab_2_image1.jpeg",
    "defaultDevice": "Sw1",
    "tasks": [
      {
        "en": "1. Configure Sw1 and Sw2 with both VLANS, naming them according to the VLAN Name provided in the topology.",
        "uz": "Sw1 va Sw2 da ikkala VLAN ni (77 User_VLAN, 177 Voice_VLAN) topologiyadagi nom bilan yarating."
      },
      {
        "en": "2. Configure the E0/1, E0/2, and E0/3 ports on both switches for both VLANS and ensure that Cisco IP phones and PCs pass traffic.",
        "uz": "Ikkala switchning E0/1, E0/2, E0/3 portlarini Data (77) va Voice (177) VLAN lar uchun sozlang."
      },
      {
        "en": "3. Configure Sw1 and Sw2 to allow neighbor discovery via the vendor-neutral protocol on e0/0.",
        "uz": "Sw1 va Sw2 E0/0 portlarida vendor-neutral protokol (LLDP) orqali qo'shni aniqlashni yoqing."
      }
    ],
    "nodes": [
      {
        "id": "Sw1",
        "label": "Sw1",
        "type": "switch",
        "x": 270,
        "y": 115,
        "accessible": true,
        "subtitle": "VLAN 77 / 177 • E0/1-3"
      },
      {
        "id": "Sw2",
        "label": "Sw2",
        "type": "switch",
        "x": 590,
        "y": 115,
        "accessible": true,
        "subtitle": "VLAN 77 / 177 • E0/1-3"
      },
      {
        "id": "Phone1",
        "label": "Phones & PCs (1-3)",
        "type": "phone",
        "x": 270,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "User 77 / Voice 177",
        "ip": "10.0.77.11",
        "mask": "255.255.255.0",
        "gw": "10.0.77.1"
      },
      {
        "id": "Phone2",
        "label": "Phones & PCs (1-3)",
        "type": "phone",
        "x": 590,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "User 77 / Voice 177",
        "ip": "10.0.77.21",
        "mask": "255.255.255.0",
        "gw": "10.0.77.1"
      }
    ],
    "links": [
      {
        "from": "Sw1",
        "to": "Sw2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "LLDP"
      },
      {
        "from": "Sw1",
        "to": "Phone1",
        "fromPort": "E0/1-3",
        "toPort": ""
      },
      {
        "from": "Sw2",
        "to": "Phone2",
        "fromPort": "E0/1-3",
        "toPort": ""
      }
    ],
    "deviceSteps": {
      "Sw1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC rejimiga o'tish: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global konfiguratsiyaga o'tish: configure terminal"
        },
        {
          "cmd": "vlan 77",
          "tip": "VLAN 77 ni yaratish: vlan 77"
        },
        {
          "cmd": "name User_VLAN",
          "tip": "VLAN 77 nomini User_VLAN qo'yish: name User_VLAN"
        },
        {
          "cmd": "vlan 177",
          "tip": "VLAN 177 ni yaratish: vlan 177"
        },
        {
          "cmd": "name Voice_VLAN",
          "tip": "VLAN 177 nomini Voice_VLAN qo'yish: name Voice_VLAN"
        },
        {
          "cmd": "exit",
          "tip": "VLAN konfiguratsiyasidan chiqish: exit"
        },
        {
          "cmd": "interface range e0/1 - 3",
          "tip": "E0/1 dan E0/3 gacha portlarni tanlash: interface range e0/1 - 3"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Portlarni access rejimiga qo'yish: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 77",
          "tip": "Data VLAN 77 ni biriktirish: switchport access vlan 77"
        },
        {
          "cmd": "switchport voice vlan 177",
          "tip": "Voice VLAN 177 ni biriktirish: switchport voice vlan 177"
        },
        {
          "cmd": "exit",
          "tip": "Port range dan chiqish: exit"
        },
        {
          "cmd": "lldp run",
          "tip": "Global LLDP ni yoqish: lldp run"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 portiga kirish: interface e0/0"
        },
        {
          "cmd": "lldp transmit",
          "tip": "LLDP transmit yoqish: lldp transmit"
        },
        {
          "cmd": "lldp receive",
          "tip": "LLDP receive yoqish: lldp receive"
        },
        {
          "cmd": "end",
          "tip": "Privileged rejimga qaytish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC rejimiga o'tish: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global konfiguratsiyaga o'tish: configure terminal"
        },
        {
          "cmd": "vlan 77",
          "tip": "VLAN 77 ni yaratish: vlan 77"
        },
        {
          "cmd": "name User_VLAN",
          "tip": "VLAN 77 nomini User_VLAN qo'yish: name User_VLAN"
        },
        {
          "cmd": "vlan 177",
          "tip": "VLAN 177 ni yaratish: vlan 177"
        },
        {
          "cmd": "name Voice_VLAN",
          "tip": "VLAN 177 nomini Voice_VLAN qo'yish: name Voice_VLAN"
        },
        {
          "cmd": "exit",
          "tip": "VLAN konfiguratsiyasidan chiqish: exit"
        },
        {
          "cmd": "interface range e0/1 - 3",
          "tip": "E0/1 dan E0/3 gacha portlarni tanlash: interface range e0/1 - 3"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Portlarni access rejimiga qo'yish: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 77",
          "tip": "Data VLAN 77 ni biriktirish: switchport access vlan 77"
        },
        {
          "cmd": "switchport voice vlan 177",
          "tip": "Voice VLAN 177 ni biriktirish: switchport voice vlan 177"
        },
        {
          "cmd": "exit",
          "tip": "Port range dan chiqish: exit"
        },
        {
          "cmd": "lldp run",
          "tip": "Global LLDP ni yoqish: lldp run"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 portiga kirish: interface e0/0"
        },
        {
          "cmd": "lldp transmit",
          "tip": "LLDP transmit yoqish: lldp transmit"
        },
        {
          "cmd": "lldp receive",
          "tip": "LLDP receive yoqish: lldp receive"
        },
        {
          "cmd": "end",
          "tip": "Privileged rejimga qaytish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 3,
    "title": "Lab 3: Trunk Allowed VLAN, Native VLAN 77 & LACP (Po34)",
    "topics": "trunk allowed vlan, trunk native vlan, channel-group 34 active/passive",
    "intro": "All relevant ports are pre-configured as 802.1q trunks.",
    "image": "images/lab_3_image1.jpeg",
    "defaultDevice": "SW-1",
    "tasks": [
      {
        "en": "1. Configure SW-1 port E0/0 to permit only VLANS 5 and 6",
        "uz": "SW-1 E0/0 portida faqat VLAN 5 va 6 ga ruxsat bering."
      },
      {
        "en": "2. Configure both SW-1 and SW-2's E0/1 ports to send and receive untagged traffic over VLAN 77",
        "uz": "SW-1 va SW-2 E0/1 portlarida untagged trafik uchun VLAN 77 (Native VLAN) ni sozlang."
      },
      {
        "en": "3. Configure SW-2 E0/2 port to permit only VLAN 6",
        "uz": "SW-2 E0/2 portida faqat VLAN 6 ga ruxsat bering."
      },
      {
        "en": "4. Configure both SW-3 and SW-4 ports e0/0 and e0/1 for link aggregation using the industry standard protocol: SW-3 ports must immediately negotiate; SW-4 ports must not initiate; use designated number (Po34).",
        "uz": "SW-3 (active) va SW-4 (passive) E0/0–E0/1 portlarini standart LACP (Po34) ga birlashtiring."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 110,
        "y": 155,
        "accessible": false,
        "subtitle": "Pre-configured",
        "note": "R1 oldindan sozlangan (VLAN 5 va 6 trafiki uchun tayyor)."
      },
      {
        "id": "SW-1",
        "label": "SW-1",
        "type": "switch",
        "x": 285,
        "y": 155,
        "accessible": true,
        "subtitle": "Allowed 5,6 • Native 77"
      },
      {
        "id": "SW-2",
        "label": "SW-2",
        "type": "switch",
        "x": 470,
        "y": 155,
        "accessible": true,
        "subtitle": "Native 77 • Allowed 6"
      },
      {
        "id": "SW-3",
        "label": "SW-3",
        "type": "switch",
        "x": 670,
        "y": 85,
        "accessible": true,
        "subtitle": "LACP Active (Po34)"
      },
      {
        "id": "SW-4",
        "label": "SW-4",
        "type": "switch",
        "x": 670,
        "y": 230,
        "accessible": true,
        "subtitle": "LACP Passive (Po34)"
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "SW-1",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "VLAN 5,6"
      },
      {
        "from": "SW-1",
        "to": "SW-2",
        "fromPort": "E0/1",
        "toPort": "E0/1",
        "label": "Native 77"
      },
      {
        "from": "SW-2",
        "to": "SW-3",
        "fromPort": "E0/2",
        "toPort": "E0/2",
        "label": "VLAN 6"
      },
      {
        "from": "SW-3",
        "to": "SW-4",
        "fromPort": "E0/0-1",
        "toPort": "E0/0-1",
        "label": "Po34 (LACP)",
        "bundle": true
      }
    ],
    "deviceSteps": {
      "SW-1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 trunk portiga kirish: interface e0/0"
        },
        {
          "cmd": "switchport trunk allowed vlan 5,6",
          "tip": "Faqat VLAN 5 va 6 ga ruxsat berish: switchport trunk allowed vlan 5,6"
        },
        {
          "cmd": "interface e0/1",
          "tip": "SW-2 ga ulangan E0/1 portiga kirish: interface e0/1"
        },
        {
          "cmd": "switchport trunk native vlan 77",
          "tip": "Native VLAN 77 sozlash: switchport trunk native vlan 77"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "SW-1 ga ulangan E0/1 portiga kirish: interface e0/1"
        },
        {
          "cmd": "switchport trunk native vlan 77",
          "tip": "Native VLAN 77 sozlash: switchport trunk native vlan 77"
        },
        {
          "cmd": "interface e0/2",
          "tip": "E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "switchport trunk allowed vlan 6",
          "tip": "Faqat VLAN 6 ga ruxsat berish: switchport trunk allowed vlan 6"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0 va E0/1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "channel-group 34 mode active",
          "tip": "LACP Active (darhol muzokara) Po34: channel-group 34 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-4": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0 va E0/1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "channel-group 34 mode passive",
          "tip": "LACP Passive (boshlamaydi) Po34: channel-group 34 mode passive"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 4,
    "title": "Lab 4: Static Host Route, Floating Static (AD 254) & Default Route",
    "topics": "ip route host (/32), floating static AD 254, default route 0.0.0.0",
    "intro": "R4 and PC1 are inaccessible. (From 'show ip int brief': R2 E0/0 = 10.0.12.2, R3 E0/0 = 10.0.13.3)",
    "image": "images/lab_4_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "1. Configure static routing to ensure R1 prefers the path through R2 to reach only PC1 on R4's LAN",
        "uz": "R1 dan faqat R4 LAN dagi PC1 (10.0.41.10/32) ga R2 orqali asosiy static route yozing."
      },
      {
        "en": "2. Configure static routing that ensures traffic sourced from R1 will take an alternate path through R3 to PC1 in the event of an outage along the primary path",
        "uz": "Asosiy yo'l uzilganda R1 dan PC1 ga R3 orqali zaxira (floating static, AD 254) yo'l yarating."
      },
      {
        "en": "3. Configure default routes on R1 and R3 to the Internet using the least number of hops",
        "uz": "R1 va R3 da Internetga eng kam hop bilan chiqish uchun default route sozlang."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 150,
        "y": 155,
        "accessible": true,
        "subtitle": "Host /32 + Floating AD 254 + Default",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.12.1       YES manual up                    up\nEthernet0/1                10.0.13.1       YES manual up                    up"
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 380,
        "y": 75,
        "accessible": false,
        "subtitle": "E0/0: 10.0.12.2 (Primary)",
        "note": "R2 oldindan sozlangan (E0/0 = 10.0.12.2). R1 va R3 ni sozlang."
      },
      {
        "id": "R3",
        "label": "R3",
        "type": "router",
        "x": 380,
        "y": 235,
        "accessible": true,
        "subtitle": "E0/0: 10.0.13.3 (Backup + ISP)",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.13.3       YES manual up                    up\nEthernet0/1                209.165.201.2   YES manual up                    up\nEthernet0/2                10.0.34.3       YES manual up                    up"
      },
      {
        "id": "R4",
        "label": "R4",
        "type": "router",
        "x": 605,
        "y": 155,
        "accessible": false,
        "subtitle": "LAN 10.0.41.0/24",
        "note": "R4 kirish yopiq (shartda R4 va PC1 inaccessible)."
      },
      {
        "id": "PC1",
        "label": "PC1",
        "type": "pc",
        "x": 765,
        "y": 155,
        "accessible": false,
        "subtitle": "10.0.41.10/24",
        "note": "PC1 (10.0.41.10) test nishoni — kirish yopiq."
      },
      {
        "id": "ISP",
        "label": "ISP",
        "type": "cloud",
        "x": 380,
        "y": 292,
        "accessible": false,
        "subtitle": "209.165.201.1",
        "note": "ISP buluti — Next-hop IP: 209.165.201.1."
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "R2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "10.0.12.0/24"
      },
      {
        "from": "R1",
        "to": "R3",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "10.0.13.0/24"
      },
      {
        "from": "R2",
        "to": "R4",
        "fromPort": "E0/1",
        "toPort": "E0/0"
      },
      {
        "from": "R3",
        "to": "R4",
        "fromPort": "E0/2",
        "toPort": "E0/1"
      },
      {
        "from": "R4",
        "to": "PC1",
        "fromPort": "E0/2",
        "toPort": "",
        "label": "10.0.41.10"
      },
      {
        "from": "R3",
        "to": "ISP",
        "fromPort": "E0/1",
        "toPort": "",
        "label": "209.165.201.1"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 10.0.41.10 255.255.255.255 10.0.12.2",
          "tip": "PC1 (/32) ga R2 (10.0.12.2) orqali asosiy static route: ip route 10.0.41.10 255.255.255.255 10.0.12.2"
        },
        {
          "cmd": "ip route 10.0.41.10 255.255.255.255 10.0.13.3 254",
          "tip": "R3 orqali Floating Static zaxira yo'l (AD 254): ip route 10.0.41.10 255.255.255.255 10.0.13.3 254"
        },
        {
          "cmd": "ip route 0.0.0.0 0.0.0.0 10.0.13.3",
          "tip": "Eng kam hop bilan R3 orqali Internetga default route: ip route 0.0.0.0 0.0.0.0 10.0.13.3"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "show ip route static",
          "tip": "Static marshrutlarni tekshirish: show ip route static"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 0.0.0.0 0.0.0.0 209.165.201.1",
          "tip": "ISP (209.165.201.1) ga default route yozish: ip route 0.0.0.0 0.0.0.0 209.165.201.1"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "show ip route static",
          "tip": "Static marshrutlarni tekshirish: show ip route static"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 5,
    "title": "Lab 5: IPv4 (/28) va IPv6 (/64) Bog'lanish (R1 — R2)",
    "topics": "subnetting /28 (255.255.255.240), ipv6 address /64, ping",
    "intro": "Configure IPv4 (/28 from 192.168.180.0/24) and IPv6 (first /64 from 2001:0db8:acca::/48) between R1 and R2.",
    "image": "images/lab_5_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "1. Using Ethernet0/1 on routers R1 and R2, configure the next usable /28 from the 192.168.180.0/24 range. The network 192.168.180.0/28 is unavailable.",
        "uz": "R1 va R2 E0/1 portlariga keyingi yaroqli /28 ni sozlang (192.168.180.0/28 band -> .16/28)."
      },
      {
        "en": "2. For the IPv4 /28 subnet, router R1 must be configured with the first usable host address.",
        "uz": "R1 ga /28 tarmoqning birinchi yaroqli host manzilini (.17) bering."
      },
      {
        "en": "3. For the IPv4 /28 subnet, router R2 must be configured with the last usable host address.",
        "uz": "R2 ga /28 tarmoqning oxirgi yaroqli host manzilini (.30) bering."
      },
      {
        "en": "4. For the IPv6 /64 subnet, configure the routers with the IP addressing provided from the topology.",
        "uz": "Topologiyadagi /64 IPv6 manzillarni (::1 va ::2) R1 va R2 ga sozlang."
      },
      {
        "en": "5. A ping must work between the routers on the IPv4 and IPv6 address ranges.",
        "uz": "Routerlar orasida IPv4 va IPv6 ping ishlashini tekshiring."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 235,
        "y": 155,
        "accessible": true,
        "subtitle": "192.168.180.17/28 • ::1/64",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/1                unassigned      YES unset  administratively down down"
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 625,
        "y": 155,
        "accessible": true,
        "subtitle": "192.168.180.30/28 • ::2/64",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/1                unassigned      YES unset  administratively down down"
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "R2",
        "fromPort": "E0/1",
        "toPort": "E0/1",
        "label": "192.168.180.16/28 | 2001:db8:acca::/64"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip address 192.168.180.17 255.255.255.240",
          "tip": "1-yaroqli /28 IPv4 manzilini berish: ip address 192.168.180.17 255.255.255.240"
        },
        {
          "cmd": "ipv6 address 2001:db8:acca::1/64",
          "tip": "IPv6 manzilini berish: ipv6 address 2001:db8:acca::1/64"
        },
        {
          "cmd": "no shutdown",
          "tip": "Interfeysni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "ping 192.168.180.30",
          "tip": "R2 IPv4 manziliga ping tekshirish: ping 192.168.180.30"
        },
        {
          "cmd": "ping ipv6 2001:db8:acca::2",
          "tip": "R2 IPv6 manziliga ping tekshirish: ping ipv6 2001:db8:acca::2"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip address 192.168.180.30 255.255.255.240",
          "tip": "Oxirgi yaroqli /28 IPv4 manzilini berish: ip address 192.168.180.30 255.255.255.240"
        },
        {
          "cmd": "ipv6 address 2001:db8:acca::2/64",
          "tip": "IPv6 manzilini berish: ipv6 address 2001:db8:acca::2/64"
        },
        {
          "cmd": "no shutdown",
          "tip": "Interfeysni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 6,
    "title": "Lab 6: VLAN 99 (FINANCIAL), Access Portlar & CDP Nazorati",
    "topics": "vlan 99 FINANCIAL, switchport mode access, cdp run, no cdp enable",
    "intro": "Each port connecting to PC1, PC2 and PC3 must be configured as an end-user port allowing only its designated VLAN.",
    "image": "images/lab_6_image1.jpeg",
    "defaultDevice": "SW-1",
    "tasks": [
      {
        "en": "1. Configure VLAN 99 on all three switches and label it exactly as FINANCIAL",
        "uz": "Uchala switchda (SW-1, SW-2, SW-3) VLAN 99 ni yarating va nomini FINANCIAL qo'ying."
      },
      {
        "en": "2. Configure the switch ports connecting to PC1, PC2 and PC3",
        "uz": "PC1/PC3 portlarini VLAN 99 access, PC2 portini DEFAULT (VLAN 1) access qilib sozlang."
      },
      {
        "en": "3. Cisco's neighbor discovery protocol has been disabled on SW-1 and must be re-enabled",
        "uz": "SW-1 da o'chirilgan Cisco qo'shni aniqlash protokolini (CDP) qayta yoqing."
      },
      {
        "en": "4. PC1 must not be able to discover SW-1",
        "uz": "PC1 SW-1 ni aniqlay olmasligi uchun SW-1 E0/2 portida CDP ni o'chiring."
      }
    ],
    "nodes": [
      {
        "id": "SW-1",
        "label": "SW-1",
        "type": "switch",
        "x": 195,
        "y": 100,
        "accessible": true,
        "subtitle": "VLAN 99 • cdp run • No CDP E0/2"
      },
      {
        "id": "SW-2",
        "label": "SW-2",
        "type": "switch",
        "x": 430,
        "y": 100,
        "accessible": true,
        "subtitle": "VLAN 99 • PC2 (VLAN 1)"
      },
      {
        "id": "SW-3",
        "label": "SW-3",
        "type": "switch",
        "x": 665,
        "y": 100,
        "accessible": true,
        "subtitle": "VLAN 99 • PC3 (VLAN 99)"
      },
      {
        "id": "PC1",
        "label": "PC1",
        "type": "pc",
        "x": 195,
        "y": 235,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "FINANCIAL (VLAN 99)",
        "ip": "10.0.99.11",
        "mask": "255.255.255.0",
        "gw": "10.0.99.1"
      },
      {
        "id": "PC2",
        "label": "PC2",
        "type": "pc",
        "x": 430,
        "y": 235,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "DEFAULT (VLAN 1)",
        "ip": "10.0.1.12",
        "mask": "255.255.255.0",
        "gw": "10.0.1.1"
      },
      {
        "id": "PC3",
        "label": "PC3",
        "type": "pc",
        "x": 665,
        "y": 235,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "FINANCIAL (VLAN 99)",
        "ip": "10.0.99.13",
        "mask": "255.255.255.0",
        "gw": "10.0.99.1"
      }
    ],
    "links": [
      {
        "from": "SW-1",
        "to": "SW-2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "Trunk"
      },
      {
        "from": "SW-2",
        "to": "SW-3",
        "fromPort": "E0/1",
        "toPort": "E0/1",
        "label": "Trunk"
      },
      {
        "from": "SW-1",
        "to": "PC1",
        "fromPort": "E0/2",
        "toPort": "",
        "label": "No CDP"
      },
      {
        "from": "SW-2",
        "to": "PC2",
        "fromPort": "E0/2",
        "toPort": "",
        "label": "VLAN 1"
      },
      {
        "from": "SW-3",
        "to": "PC3",
        "fromPort": "E0/2",
        "toPort": "",
        "label": "VLAN 99"
      }
    ],
    "deviceSteps": {
      "SW-1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "vlan 99",
          "tip": "VLAN 99 ni yaratish: vlan 99"
        },
        {
          "cmd": "name FINANCIAL",
          "tip": "VLAN nomini FINANCIAL qo'yish: name FINANCIAL"
        },
        {
          "cmd": "exit",
          "tip": "VLAN rejimidan chiqish: exit"
        },
        {
          "cmd": "interface e0/2",
          "tip": "PC1 ulangan E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 99",
          "tip": "VLAN 99 ga ulash: switchport access vlan 99"
        },
        {
          "cmd": "no cdp enable",
          "tip": "PC1 SW-1 ni ko'rmasligi uchun E0/2 da CDP ni o'chirish: no cdp enable"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "cdp run",
          "tip": "SW-1 da global CDP ni qayta yoqish: cdp run"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "vlan 99",
          "tip": "VLAN 99 ni yaratish: vlan 99"
        },
        {
          "cmd": "name FINANCIAL",
          "tip": "VLAN nomini FINANCIAL qo'yish: name FINANCIAL"
        },
        {
          "cmd": "exit",
          "tip": "VLAN rejimidan chiqish: exit"
        },
        {
          "cmd": "interface e0/2",
          "tip": "PC2 ulangan E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 1",
          "tip": "PC2 DEFAULT (VLAN 1) ga ulash: switchport access vlan 1"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "vlan 99",
          "tip": "VLAN 99 ni yaratish: vlan 99"
        },
        {
          "cmd": "name FINANCIAL",
          "tip": "VLAN nomini FINANCIAL qo'yish: name FINANCIAL"
        },
        {
          "cmd": "exit",
          "tip": "VLAN rejimidan chiqish: exit"
        },
        {
          "cmd": "interface e0/2",
          "tip": "PC3 ulangan E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 99",
          "tip": "PC3 ni VLAN 99 ga ulash: switchport access vlan 99"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 7,
    "title": "Lab 7: IPv4 (/30) & IPv6 (/126, Anycast'siz) Manzil Berish",
    "topics": "subnet /30, IPv6 /126 anycast exclusion, ping",
    "intro": "IPv4: 10.0.12.4/30 | IPv6: 2001:db8:12::/126 (Version 2: 2001:db8:12::10/126).",
    "image": "images/lab_7_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "Task 1: Configure R1 with the first usable host IP address in the IPv4 network. Configure R2 with the last usable host IP address in the IPv4 network. Verify connectivity using ping.",
        "uz": "IPv4: R1 ga 1-yaroqli (.5), R2 ga oxirgi yaroqli (.6) host IP manzilini berib ping bilan tekshiring."
      },
      {
        "en": "Task 2: Do not assign the subnet router anycast address to either router. Configure R1 with the first usable host IP address and R2 with the last usable host IP address in the IPv6 network. Verify connectivity using ping.",
        "uz": "IPv6: Anycast manzilni (::0) bermang! R1 ga 1-yaroqli (::1), R2 ga oxirgi yaroqli (::3) bering va ping tekshiring."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 235,
        "y": 155,
        "accessible": true,
        "subtitle": "10.0.12.5/30 • ::1/126",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                unassigned      YES unset  administratively down down"
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 625,
        "y": 155,
        "accessible": true,
        "subtitle": "10.0.12.6/30 • ::3/126",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                unassigned      YES unset  administratively down down"
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "R2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "10.0.12.4/30 | 2001:db8:12::/126"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 interfeysiga kirish: interface e0/0"
        },
        {
          "cmd": "ip address 10.0.12.5 255.255.255.252",
          "tip": "1-yaroqli /30 IPv4 (.5) berish: ip address 10.0.12.5 255.255.255.252"
        },
        {
          "cmd": "ipv6 address 2001:db8:12::1/126",
          "tip": "Anycast (::0) siz 1-yaroqli IPv6 (::1): ipv6 address 2001:db8:12::1/126"
        },
        {
          "cmd": "no shutdown",
          "tip": "Interfeysni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "ping 10.0.12.6",
          "tip": "R2 IPv4 ga ping: ping 10.0.12.6"
        },
        {
          "cmd": "ping 2001:db8:12::3",
          "tip": "R2 IPv6 ga ping: ping 2001:db8:12::3"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 interfeysiga kirish: interface e0/0"
        },
        {
          "cmd": "ip address 10.0.12.6 255.255.255.252",
          "tip": "Oxirgi yaroqli /30 IPv4 (.6) berish: ip address 10.0.12.6 255.255.255.252"
        },
        {
          "cmd": "ipv6 address 2001:db8:12::3/126",
          "tip": "Oxirgi yaroqli IPv6 (::3/126) berish: ipv6 address 2001:db8:12::3/126"
        },
        {
          "cmd": "no shutdown",
          "tip": "Interfeysni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 9,
    "title": "Lab 9: OSPF Interface Mode (PID 110, Area 0) & DR/BDR Tanlash",
    "topics": "ip ospf 110 area 0, ip ospf priority 255/254/0, clear ip ospf process",
    "intro": "Configure OSPF on all devices (R1, R2, R3, Sw101) connected to VLAN101.",
    "image": "images/lab_9_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "Task 1. Configure OSPF Area 0 with Process ID 110 on all devices under their respective interfaces connected to VLAN101. To accomplish this, do not use the network command under the OSPF process.",
        "uz": "Barcha qurilmalarning VLAN101 ga ulangan interfeyslari ostida ('network' siz) OSPF PID 110 Area 0 ni yoqing."
      },
      {
        "en": "Task 2. Configure R1 to always be the DR and Sw101 always to be the BDR. R2 and R3 should be configured not to participate in the DR/BDR election.",
        "uz": "R1 har doim DR (priority 255), Sw101 har doim BDR (priority 254), R2 va R3 esa saylovda qatnashmasin (priority 0)."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 180,
        "y": 85,
        "accessible": true,
        "subtitle": "DR (Priority 255) • E0/2"
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 430,
        "y": 70,
        "accessible": true,
        "subtitle": "DROTHER (Priority 0) • E0/1"
      },
      {
        "id": "R3",
        "label": "R3",
        "type": "router",
        "x": 680,
        "y": 85,
        "accessible": true,
        "subtitle": "DROTHER (Priority 0) • E0/0"
      },
      {
        "id": "Sw101",
        "label": "Sw101",
        "type": "l3switch",
        "x": 430,
        "y": 230,
        "accessible": true,
        "subtitle": "BDR (Priority 254) • VLAN 101"
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "Sw101",
        "fromPort": "E0/2",
        "toPort": "E0/1",
        "label": "VLAN 101"
      },
      {
        "from": "R2",
        "to": "Sw101",
        "fromPort": "E0/1",
        "toPort": "E0/2",
        "label": "VLAN 101"
      },
      {
        "from": "R3",
        "to": "Sw101",
        "fromPort": "E0/0",
        "toPort": "E0/3",
        "label": "VLAN 101"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/2",
          "tip": "VLAN101 ga ulangan E0/2 ga kirish: interface e0/2"
        },
        {
          "cmd": "ip ospf 110 area 0",
          "tip": "Interfeysda OSPF PID 110 Area 0 yoqish: ip ospf 110 area 0"
        },
        {
          "cmd": "ip ospf priority 255",
          "tip": "R1 ni har doim DR qilish (255): ip ospf priority 255"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw101": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface vlan101",
          "tip": "SVI VLAN101 interfeysiga kirish: interface vlan101"
        },
        {
          "cmd": "ip ospf 110 area 0",
          "tip": "Interfeysda OSPF PID 110 Area 0 yoqish: ip ospf 110 area 0"
        },
        {
          "cmd": "ip ospf priority 254",
          "tip": "Sw101 ni har doim BDR qilish (254): ip ospf priority 254"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "clear ip ospf process",
          "tip": "Saylovni qayta ishga tushirish: clear ip ospf process"
        },
        {
          "cmd": "y",
          "tip": "Tasdiqlash (y): y"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "VLAN101 ga ulangan E0/1 ga kirish: interface e0/1"
        },
        {
          "cmd": "ip ospf 110 area 0",
          "tip": "Interfeysda OSPF PID 110 Area 0 yoqish: ip ospf 110 area 0"
        },
        {
          "cmd": "ip ospf priority 0",
          "tip": "DR/BDR saylovida qatnashmaslik (0): ip ospf priority 0"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "VLAN101 ga ulangan E0/0 ga kirish: interface e0/0"
        },
        {
          "cmd": "ip ospf 110 area 0",
          "tip": "Interfeysda OSPF PID 110 Area 0 yoqish: ip ospf 110 area 0"
        },
        {
          "cmd": "ip ospf priority 0",
          "tip": "DR/BDR saylovida qatnashmaslik (0): ip ospf priority 0"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 10,
    "title": "Lab 10: OSPF on R1 (PID 33, Router-ID, Interface Area 0 & DR)",
    "topics": "router ospf 33, router-id, ip ospf 33 area 0, ip ospf priority 255",
    "intro": "Routers 2 and 3 are inaccessible. Ensure R1 joins Area 0 without network statements. (E0/1 IP = 10.0.33.1)",
    "image": "images/lab_10_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "Task 1. Configure OSPF on R1 with a process ID and router-ID only as follows: use process ID 33; use E0/1 IP as the router ID.",
        "uz": "R1 da OSPF PID 33 ni sozlab, E0/1 IP manzilini ('show ip int brief' dan olib) Router-ID qilib bering."
      },
      {
        "en": "Task 2. Configure R1 to establish neighbor adjacencies with R2 and R3 (no network statement). Configure R1 to always become the DR for Area 0.",
        "uz": "'network' buyrug'isiz E0/0 va E0/1 interfeyslarida Area 0 ga qo'shing hamda R1 ni DR (priority 255) qiling."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 430,
        "y": 105,
        "accessible": true,
        "subtitle": "PID 33 • RID 10.0.33.1 • DR",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.12.1       YES manual up                    up\nEthernet0/1                10.0.33.1       YES manual up                    up"
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 220,
        "y": 235,
        "accessible": false,
        "subtitle": "Area 0 (Inaccessible)",
        "note": "R2 oldindan sozlangan va imtihonda kirish yopiq."
      },
      {
        "id": "R3",
        "label": "R3",
        "type": "router",
        "x": 640,
        "y": 235,
        "accessible": false,
        "subtitle": "Area 0 (Inaccessible)",
        "note": "R3 oldindan sozlangan va imtihonda kirish yopiq."
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "R2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "10.0.12.0/24"
      },
      {
        "from": "R1",
        "to": "R3",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "10.0.33.0/24"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "show ip interface brief",
          "tip": "E0/1 IP manzilini aniqlash: show ip interface brief"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "router ospf 33",
          "tip": "OSPF Process ID 33 yaratish: router ospf 33"
        },
        {
          "cmd": "router-id 10.0.33.1",
          "tip": "E0/1 IP (10.0.33.1) ni Router-ID berish: router-id 10.0.33.1"
        },
        {
          "cmd": "exit",
          "tip": "Router rejimidan chiqish: exit"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 interfeysiga kirish: interface e0/0"
        },
        {
          "cmd": "ip ospf 33 area 0",
          "tip": "network siz E0/0 da Area 0 yoqish: ip ospf 33 area 0"
        },
        {
          "cmd": "ip ospf priority 255",
          "tip": "E0/0 ni DR (255) qilish: ip ospf priority 255"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip ospf 33 area 0",
          "tip": "E0/1 da Area 0 yoqish: ip ospf 33 area 0"
        },
        {
          "cmd": "ip ospf priority 255",
          "tip": "E0/1 ni DR (255) qilish: ip ospf priority 255"
        },
        {
          "cmd": "end",
          "tip": "Privileged rejimga qaytish: end"
        },
        {
          "cmd": "clear ip ospf process",
          "tip": "OSPF ni yangilash: clear ip ospf process"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 11,
    "title": "Lab 11: 802.1Q Trunk (Native 45, Allowed 15,45) & LACP (Po15)",
    "topics": "dot1q trunk, native vlan 45, allowed vlan 15,45, channel-group 15 active",
    "intro": "Configure trunks and LACP EtherChannel between Sw1 and Sw2 on E0/0 and E0/1.",
    "image": "images/lab_11_image1.jpeg",
    "defaultDevice": "Sw1",
    "tasks": [
      {
        "en": "Task 1. Configure trunks between Sw1 and Sw2 on ports E0/0 and E0/1 using the IEEE standard frame tagging method. Add VLAN 45 as untagged; only extend VLAN 15 and the untagged VLAN across the trunk. Verify PC1 can ping PC2.",
        "uz": "Sw1 va Sw2 E0/0–1 da 802.1Q trunk yarating: Native VLAN 45 (untagged), faqat VLAN 15 va 45 ruxsat etilsin."
      },
      {
        "en": "Task 2. On Sw1 and Sw2, use IEEE 802.3ad link aggregation. Combine E0/0 and E0/1 into a single logical link while leaving trunk configs intact. Assign number 15; both links must negotiate aggregation.",
        "uz": "E0/0–1 portlarini IEEE 802.3ad (LACP) bilan Port-channel 15 ga birlashtiring (ikkala tomon active)."
      }
    ],
    "nodes": [
      {
        "id": "Sw1",
        "label": "Sw1",
        "type": "switch",
        "x": 270,
        "y": 115,
        "accessible": true,
        "subtitle": "Dot1q • Native 45 • Po15 Active"
      },
      {
        "id": "Sw2",
        "label": "Sw2",
        "type": "switch",
        "x": 590,
        "y": 115,
        "accessible": true,
        "subtitle": "Dot1q • Native 45 • Po15 Active"
      },
      {
        "id": "PC1",
        "label": "PC1",
        "type": "pc",
        "x": 270,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "VLAN 15",
        "ip": "10.0.15.10",
        "mask": "255.255.255.0",
        "gw": "10.0.15.1"
      },
      {
        "id": "PC2",
        "label": "PC2",
        "type": "pc",
        "x": 590,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "VLAN 15",
        "ip": "10.0.15.20",
        "mask": "255.255.255.0",
        "gw": "10.0.15.1"
      }
    ],
    "links": [
      {
        "from": "Sw1",
        "to": "Sw2",
        "fromPort": "E0/0-1",
        "toPort": "E0/0-1",
        "label": "Po15 (VLAN 15,45)",
        "bundle": true
      },
      {
        "from": "Sw1",
        "to": "PC1",
        "fromPort": "E0/2",
        "toPort": ""
      },
      {
        "from": "Sw2",
        "to": "PC2",
        "fromPort": "E0/2",
        "toPort": ""
      }
    ],
    "deviceSteps": {
      "Sw1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0 va E0/1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "IEEE 802.1Q kapsulyatsiya: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejimini yoqish: switchport mode trunk"
        },
        {
          "cmd": "switchport trunk native vlan 45",
          "tip": "Native VLAN 45 (untagged) berish: switchport trunk native vlan 45"
        },
        {
          "cmd": "switchport trunk allowed vlan 15,45",
          "tip": "Faqat VLAN 15 va 45 ruxsat berish: switchport trunk allowed vlan 15,45"
        },
        {
          "cmd": "channel-group 15 mode active",
          "tip": "LACP Port-channel 15 (Active) ga qo'shish: channel-group 15 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0 va E0/1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "IEEE 802.1Q kapsulyatsiya: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejimini yoqish: switchport mode trunk"
        },
        {
          "cmd": "switchport trunk native vlan 45",
          "tip": "Native VLAN 45 (untagged) berish: switchport trunk native vlan 45"
        },
        {
          "cmd": "switchport trunk allowed vlan 15,45",
          "tip": "Faqat VLAN 15 va 45 ruxsat berish: switchport trunk allowed vlan 15,45"
        },
        {
          "cmd": "channel-group 15 mode active",
          "tip": "LACP Port-channel 15 (Active) ga qo'shish: channel-group 15 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 12,
    "title": "Lab 12: Multi-VLAN Access/Voice (77, 88, 177, 188), LLDP & Disable CDP/LLDP",
    "topics": "4 VLANs, access + voice vlan, lldp run, no cdp enable / no lldp",
    "intro": "Connectivity on E0/1, E0/2, and E0/3 of Sw1 and Sw2 must support IT and HR voice/data VLANs.",
    "image": "images/lab_12_image1.jpeg",
    "defaultDevice": "Sw1",
    "tasks": [
      {
        "en": "1. Configure Sw1 and Sw2 with the VLAN naming as indicated.",
        "uz": "Sw1 va Sw2 da 4 ta VLAN yarating: 77 IT_User_VLAN, 88 HR_User_VLAN, 177 IT_Voice_VLAN, 188 HR_Voice_VLAN."
      },
      {
        "en": "2. Assign the VLANs to the appropriate interfaces and set a non-trunking, non-tagged, single-VLAN for each interface according to the topology.",
        "uz": "Topologiyaga ko'ra E0/1–3 portlarini access rejimga qo'yib, kerakli data va voice VLAN larni biriktiring."
      },
      {
        "en": "(Optional) 3. Configure both switches to use the L2 vendor-neutral discovery protocol to broadcast device information, including the native VLAN across the e0/0 interfaces.",
        "uz": "E0/0 interfeysida vendor-neutral protokol (LLDP) ni yoqing."
      },
      {
        "en": "(Optional) 4. Configure interfaces E0/1, E0/2, and E0/3 so the interfaces do not pass the configured neighbor discovery protocol.",
        "uz": "E0/1, E0/2, E0/3 portlarida qo'shni aniqlash protokollarini (CDP va LLDP) o'chiring."
      }
    ],
    "nodes": [
      {
        "id": "Sw1",
        "label": "Sw1",
        "type": "switch",
        "x": 270,
        "y": 110,
        "accessible": true,
        "subtitle": "IT 77/177 • HR 88/188"
      },
      {
        "id": "Sw2",
        "label": "Sw2",
        "type": "switch",
        "x": 590,
        "y": 110,
        "accessible": true,
        "subtitle": "IT 77/177 • HR 88/188"
      },
      {
        "id": "IT_Dev",
        "label": "IT PCs & Phones",
        "type": "phone",
        "x": 270,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "E0/1-2 (77/177) • E0/3 HR",
        "ip": "10.0.77.10",
        "mask": "255.255.255.0",
        "gw": "10.0.77.1"
      },
      {
        "id": "HR_Dev",
        "label": "HR & IT Devices",
        "type": "phone",
        "x": 590,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "E0/1 HR • E0/2-3 IT",
        "ip": "10.0.88.20",
        "mask": "255.255.255.0",
        "gw": "10.0.88.1"
      }
    ],
    "links": [
      {
        "from": "Sw1",
        "to": "Sw2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "LLDP"
      },
      {
        "from": "Sw1",
        "to": "IT_Dev",
        "fromPort": "E0/1-3",
        "toPort": "",
        "label": "No CDP/LLDP"
      },
      {
        "from": "Sw2",
        "to": "HR_Dev",
        "fromPort": "E0/1-3",
        "toPort": "",
        "label": "No CDP/LLDP"
      }
    ],
    "deviceSteps": {
      "Sw1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "vlan 77",
          "tip": "VLAN 77 yaratish: vlan 77"
        },
        {
          "cmd": "name IT_User_VLAN",
          "tip": "Nomi IT_User_VLAN: name IT_User_VLAN"
        },
        {
          "cmd": "vlan 88",
          "tip": "VLAN 88 yaratish: vlan 88"
        },
        {
          "cmd": "name HR_User_VLAN",
          "tip": "Nomi HR_User_VLAN: name HR_User_VLAN"
        },
        {
          "cmd": "vlan 177",
          "tip": "VLAN 177 yaratish: vlan 177"
        },
        {
          "cmd": "name IT_Voice_VLAN",
          "tip": "Nomi IT_Voice_VLAN: name IT_Voice_VLAN"
        },
        {
          "cmd": "vlan 188",
          "tip": "VLAN 188 yaratish: vlan 188"
        },
        {
          "cmd": "name HR_Voice_VLAN",
          "tip": "Nomi HR_Voice_VLAN: name HR_Voice_VLAN"
        },
        {
          "cmd": "exit",
          "tip": "VLAN rejimidan chiqish: exit"
        },
        {
          "cmd": "interface range e0/1 - 2",
          "tip": "IT portlari E0/1-2 ga kirish: interface range e0/1 - 2"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 77",
          "tip": "IT User VLAN 77 biriktirish: switchport access vlan 77"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 ga kirish (IP Phone): interface e0/1"
        },
        {
          "cmd": "switchport voice vlan 177",
          "tip": "IT Voice VLAN 177 biriktirish: switchport voice vlan 177"
        },
        {
          "cmd": "interface e0/3",
          "tip": "HR porti E0/3 ga kirish: interface e0/3"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 88",
          "tip": "HR User VLAN 88 biriktirish: switchport access vlan 88"
        },
        {
          "cmd": "switchport voice vlan 188",
          "tip": "HR Voice VLAN 188 biriktirish: switchport voice vlan 188"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "lldp run",
          "tip": "Global LLDP yoqish: lldp run"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 portiga kirish: interface e0/0"
        },
        {
          "cmd": "lldp transmit",
          "tip": "LLDP transmit yoqish: lldp transmit"
        },
        {
          "cmd": "lldp receive",
          "tip": "LLDP receive yoqish: lldp receive"
        },
        {
          "cmd": "interface range e0/1 - 3",
          "tip": "E0/1-3 portlarida discovery ni o'chirish: interface range e0/1 - 3"
        },
        {
          "cmd": "no cdp enable",
          "tip": "CDP o'chirish: no cdp enable"
        },
        {
          "cmd": "no lldp transmit",
          "tip": "LLDP transmit o'chirish: no lldp transmit"
        },
        {
          "cmd": "no lldp receive",
          "tip": "LLDP receive o'chirish: no lldp receive"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "vlan 77",
          "tip": "VLAN 77 yaratish: vlan 77"
        },
        {
          "cmd": "name IT_User_VLAN",
          "tip": "Nomi IT_User_VLAN: name IT_User_VLAN"
        },
        {
          "cmd": "vlan 88",
          "tip": "VLAN 88 yaratish: vlan 88"
        },
        {
          "cmd": "name HR_User_VLAN",
          "tip": "Nomi HR_User_VLAN: name HR_User_VLAN"
        },
        {
          "cmd": "vlan 177",
          "tip": "VLAN 177 yaratish: vlan 177"
        },
        {
          "cmd": "name IT_Voice_VLAN",
          "tip": "Nomi IT_Voice_VLAN: name IT_Voice_VLAN"
        },
        {
          "cmd": "vlan 188",
          "tip": "VLAN 188 yaratish: vlan 188"
        },
        {
          "cmd": "name HR_Voice_VLAN",
          "tip": "Nomi HR_Voice_VLAN: name HR_Voice_VLAN"
        },
        {
          "cmd": "exit",
          "tip": "VLAN rejimidan chiqish: exit"
        },
        {
          "cmd": "interface e0/3",
          "tip": "Sw2 E0/3 portiga kirish: interface e0/3"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 77",
          "tip": "IT User VLAN 77 biriktirish: switchport access vlan 77"
        },
        {
          "cmd": "interface e0/1",
          "tip": "Sw2 E0/1 portiga kirish (HR): interface e0/1"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 88",
          "tip": "HR User VLAN 88 biriktirish: switchport access vlan 88"
        },
        {
          "cmd": "switchport voice vlan 188",
          "tip": "HR Voice VLAN 188 biriktirish: switchport voice vlan 188"
        },
        {
          "cmd": "interface e0/2",
          "tip": "Sw2 E0/2 portiga kirish (IT Phone+PC): interface e0/2"
        },
        {
          "cmd": "switchport mode access",
          "tip": "Access rejim: switchport mode access"
        },
        {
          "cmd": "switchport access vlan 77",
          "tip": "IT User VLAN 77 biriktirish: switchport access vlan 77"
        },
        {
          "cmd": "switchport voice vlan 177",
          "tip": "IT Voice VLAN 177 biriktirish: switchport voice vlan 177"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "lldp run",
          "tip": "Global LLDP yoqish: lldp run"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 portiga kirish: interface e0/0"
        },
        {
          "cmd": "lldp transmit",
          "tip": "LLDP transmit yoqish: lldp transmit"
        },
        {
          "cmd": "lldp receive",
          "tip": "LLDP receive yoqish: lldp receive"
        },
        {
          "cmd": "interface range e0/1 - 3",
          "tip": "E0/1-3 portlarida discovery ni o'chirish: interface range e0/1 - 3"
        },
        {
          "cmd": "no cdp enable",
          "tip": "CDP o'chirish: no cdp enable"
        },
        {
          "cmd": "no lldp transmit",
          "tip": "LLDP transmit o'chirish: no lldp transmit"
        },
        {
          "cmd": "no lldp receive",
          "tip": "LLDP receive o'chirish: no lldp receive"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 13,
    "title": "Lab 13: Trunk Allowed VLAN (56,77), Native 99 & LACP (Po34)",
    "topics": "allowed vlan 56,77, native vlan 99, channel-group 34 active",
    "intro": "All ports are pre-configured as 802.1q trunks.",
    "image": "images/lab_13_image1.jpeg",
    "defaultDevice": "SW-1",
    "tasks": [
      {
        "en": "1. Configure both SW-1 and SW-2 ports e0/1 and e0/2 to permit only the allowed VLANs",
        "uz": "SW-1 va SW-2 ning E0/1 va E0/2 portlarida faqat ruxsat etilgan VLAN larni (56, 77) qoldiring."
      },
      {
        "en": "2. Configure both SW-3 and SW-4 ports e0/2 to permit only the allowed VLANs",
        "uz": "SW-3 va SW-4 ning E0/2 portlarida faqat ruxsat etilgan VLAN larni (56, 77) qoldiring."
      },
      {
        "en": "3. Configure both SW-1 and SW-2 e0/1 ports to send and receive untagged traffic over VLAN 99",
        "uz": "SW-1 va SW-2 E0/1 portlarida untagged trafik uchun VLAN 99 (Native VLAN) ni sozlang."
      },
      {
        "en": "4. Configure both SW-3 and SW-4 ports e0/0 and e0/1 for link aggregation using the industry standard protocol. All ports must immediately negotiate the link aggregation",
        "uz": "SW-3 va SW-4 E0/0–1 portlarida LACP (Po34) ni ikkala tomonda active qilib sozlang."
      }
    ],
    "nodes": [
      {
        "id": "SW-1",
        "label": "SW-1",
        "type": "switch",
        "x": 165,
        "y": 155,
        "accessible": true,
        "subtitle": "E0/1-2 Allowed 56,77 • Native 99"
      },
      {
        "id": "SW-2",
        "label": "SW-2",
        "type": "switch",
        "x": 385,
        "y": 155,
        "accessible": true,
        "subtitle": "E0/1-2 Allowed 56,77 • Native 99"
      },
      {
        "id": "SW-3",
        "label": "SW-3",
        "type": "switch",
        "x": 640,
        "y": 85,
        "accessible": true,
        "subtitle": "E0/2 Allowed 56,77 • Po34 Active"
      },
      {
        "id": "SW-4",
        "label": "SW-4",
        "type": "switch",
        "x": 640,
        "y": 230,
        "accessible": true,
        "subtitle": "E0/2 Allowed 56,77 • Po34 Active"
      }
    ],
    "links": [
      {
        "from": "SW-1",
        "to": "SW-2",
        "fromPort": "E0/1",
        "toPort": "E0/1",
        "label": "Native 99 (56,77)"
      },
      {
        "from": "SW-2",
        "to": "SW-3",
        "fromPort": "E0/2",
        "toPort": "E0/2",
        "label": "VLAN 56,77"
      },
      {
        "from": "SW-1",
        "to": "SW-4",
        "fromPort": "E0/2",
        "toPort": "E0/2",
        "label": "VLAN 56,77"
      },
      {
        "from": "SW-3",
        "to": "SW-4",
        "fromPort": "E0/0-1",
        "toPort": "E0/0-1",
        "label": "Po34 (LACP)",
        "bundle": true
      }
    ],
    "deviceSteps": {
      "SW-1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/1 - 2",
          "tip": "E0/1-2 portlarini tanlash: interface range e0/1 - 2"
        },
        {
          "cmd": "switchport trunk allowed vlan 56,77",
          "tip": "Faqat VLAN 56,77 ga ruxsat: switchport trunk allowed vlan 56,77"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 portiga kirish: interface e0/1"
        },
        {
          "cmd": "switchport trunk native vlan 99",
          "tip": "Native VLAN 99 sozlash: switchport trunk native vlan 99"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/1 - 2",
          "tip": "E0/1-2 portlarini tanlash: interface range e0/1 - 2"
        },
        {
          "cmd": "switchport trunk allowed vlan 56,77",
          "tip": "Faqat VLAN 56,77 ga ruxsat: switchport trunk allowed vlan 56,77"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 portiga kirish: interface e0/1"
        },
        {
          "cmd": "switchport trunk native vlan 99",
          "tip": "Native VLAN 99 sozlash: switchport trunk native vlan 99"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/2",
          "tip": "E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "switchport trunk allowed vlan 56,77",
          "tip": "Faqat VLAN 56,77 ga ruxsat: switchport trunk allowed vlan 56,77"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0-1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "channel-group 34 mode active",
          "tip": "LACP Po34 Active sozlash: channel-group 34 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-4": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/2",
          "tip": "E0/2 portiga kirish: interface e0/2"
        },
        {
          "cmd": "switchport trunk allowed vlan 56,77",
          "tip": "Faqat VLAN 56,77 ga ruxsat: switchport trunk allowed vlan 56,77"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0-1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "channel-group 34 mode active",
          "tip": "LACP Po34 Active sozlash: channel-group 34 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 14,
    "title": "Lab 14: 802.1Q Trunk (VLAN 10,30) & LACP EtherChannel (Po10)",
    "topics": "dot1q trunk, allowed vlan 10,30, channel-group 10 active",
    "intro": "Routers are simulated as PCs (VLAN 10 and 30) and preconfigured with IP addresses.",
    "image": "images/lab_14_image1.jpeg",
    "defaultDevice": "SW1",
    "tasks": [
      {
        "en": "Task 1. Configure the trunks between SW1 and Sw2 on ports E0/0 and E0/1 using the IEEE standard frame tagging method. Only the VLANs for the PCs should be permitted across the trunks. PC configurations must remain unchanged.",
        "uz": "SW1 va SW2 E0/0–1 portlarida 802.1Q trunk sozlab, faqat PC VLAN lariga (10, 30) ruxsat bering."
      },
      {
        "en": "Task 2. On SW1 and SW2, use IEEE 802.3ad link aggregation. Assign number 10 to the link. Combine E0/0 and E0/1 into a single logical link. Both links must negotiate aggregation.",
        "uz": "E0/0–1 portlarini IEEE 802.3ad (LACP) bilan Port-channel 10 ga birlashtiring (ikkala tomon active)."
      }
    ],
    "nodes": [
      {
        "id": "SW1",
        "label": "SW1",
        "type": "switch",
        "x": 270,
        "y": 115,
        "accessible": true,
        "subtitle": "Dot1q • Allowed 10,30 • Po10 Active"
      },
      {
        "id": "SW2",
        "label": "SW2",
        "type": "switch",
        "x": 590,
        "y": 115,
        "accessible": true,
        "subtitle": "Dot1q • Allowed 10,30 • Po10 Active"
      },
      {
        "id": "PC1",
        "label": "PC1 (R1)",
        "type": "pc",
        "x": 270,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "VLAN 10",
        "ip": "10.0.10.1",
        "mask": "255.255.255.0",
        "gw": "10.0.10.254"
      },
      {
        "id": "PC2",
        "label": "PC2 (R2)",
        "type": "pc",
        "x": 590,
        "y": 245,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "VLAN 30",
        "ip": "10.0.30.1",
        "mask": "255.255.255.0",
        "gw": "10.0.30.254"
      }
    ],
    "links": [
      {
        "from": "SW1",
        "to": "SW2",
        "fromPort": "E0/0-1",
        "toPort": "E0/0-1",
        "label": "Po10 (VLAN 10,30)",
        "bundle": true
      },
      {
        "from": "SW1",
        "to": "PC1",
        "fromPort": "E0/2",
        "toPort": ""
      },
      {
        "from": "SW2",
        "to": "PC2",
        "fromPort": "E0/2",
        "toPort": ""
      }
    ],
    "deviceSteps": {
      "SW1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0-1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "IEEE 802.1Q kapsulyatsiya: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejimini yoqish: switchport mode trunk"
        },
        {
          "cmd": "switchport trunk allowed vlan 10,30",
          "tip": "Faqat VLAN 10 va 30 ga ruxsat: switchport trunk allowed vlan 10,30"
        },
        {
          "cmd": "channel-group 10 mode active",
          "tip": "LACP Po10 Active ga birlashtirish: channel-group 10 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "E0/0-1 portlarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "IEEE 802.1Q kapsulyatsiya: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejimini yoqish: switchport mode trunk"
        },
        {
          "cmd": "switchport trunk allowed vlan 10,30",
          "tip": "Faqat VLAN 10 va 30 ga ruxsat: switchport trunk allowed vlan 10,30"
        },
        {
          "cmd": "channel-group 10 mode active",
          "tip": "LACP Po10 Active ga birlashtirish: channel-group 10 mode active"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 15,
    "title": "Lab 15: IPv4 (/28) & IPv6 (/125, Anycast'siz) Manzil Berish",
    "topics": "192.168.168.192/28, 2001:db8:12::60/125, ping",
    "intro": "IPv4 Subnet: 192.168.168.192/28 | IPv6 Subnet: 2001:db8:12::60/125 (E0/1 interfaces).",
    "image": "images/lab_15_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "Task 1: Configure R1 with the first usable host IP address in the IPv4 network. Configure R2 with the last usable host IP address in the IPv4 network. Verify connectivity using ping.",
        "uz": "IPv4 (/28): R1 ga 1-yaroqli (.193), R2 ga oxirgi yaroqli (.206) IP bering va ping bilan tekshiring."
      },
      {
        "en": "Task 2: Do not assign the subnet router anycast address to either router. Configure R1 with the first usable host IP address and R2 with the last usable host IP address in the IPv6 network. Verify connectivity using ping.",
        "uz": "IPv6 (/125): Anycast manzilni (::60) bermang! R1 ga 1-yaroqli (::61), R2 ga oxirgi yaroqli (::67) bering va ping tekshiring."
      }
    ],
    "nodes": [
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 235,
        "y": 155,
        "accessible": true,
        "subtitle": "192.168.168.193/28 • ::61/125",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/1                unassigned      YES unset  administratively down down"
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 625,
        "y": 155,
        "accessible": true,
        "subtitle": "192.168.168.206/28 • ::67/125",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/1                unassigned      YES unset  administratively down down"
      }
    ],
    "links": [
      {
        "from": "R1",
        "to": "R2",
        "fromPort": "E0/1",
        "toPort": "E0/1",
        "label": "192.168.168.192/28 | 2001:db8:12::60/125"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip address 192.168.168.193 255.255.255.240",
          "tip": "1-yaroqli /28 IPv4 (.193) berish: ip address 192.168.168.193 255.255.255.240"
        },
        {
          "cmd": "ipv6 address 2001:db8:12::61/125",
          "tip": "Anycast (::60) siz 1-yaroqli IPv6 (::61): ipv6 address 2001:db8:12::61/125"
        },
        {
          "cmd": "no shutdown",
          "tip": "Interfeysni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "ping 192.168.168.206",
          "tip": "R2 IPv4 ga ping: ping 192.168.168.206"
        },
        {
          "cmd": "ping 2001:db8:12::67",
          "tip": "R2 IPv6 ga ping: ping 2001:db8:12::67"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip address 192.168.168.206 255.255.255.240",
          "tip": "Oxirgi yaroqli /28 IPv4 (.206) berish: ip address 192.168.168.206 255.255.255.240"
        },
        {
          "cmd": "ipv6 address 2001:db8:12::67/125",
          "tip": "Oxirgi yaroqli IPv6 (::67/125) berish: ipv6 address 2001:db8:12::67/125"
        },
        {
          "cmd": "no shutdown",
          "tip": "Interfeysni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 16,
    "title": "Lab 16: Trunk Tag Native VLAN & LACP Passive/Active (Po23)",
    "topics": "vlan dot1q tag native, no switchport trunk native vlan tag, Po23",
    "intro": "Switch SW-1 is pre-configured (Native VLAN 11) and inaccessible. Configure SW-2 and SW-3.",
    "image": "images/lab_16_image1.jpeg",
    "defaultDevice": "SW-2",
    "tasks": [
      {
        "en": "1. Configure SW-2 and SW-3 ports E0/0 to use the industry standard encapsulation method for trunking and only tag VLAN 10",
        "uz": "SW-2 va SW-3 E0/0 portlarida 802.1Q trunk yoqib, faqat VLAN 10 ni taglang (allowed vlan 10)."
      },
      {
        "en": "2. Configure SW-2 and SW-3 ports E0/0 to send and receive untagged traffic over VLAN 11",
        "uz": "SW-2 va SW-3 E0/0 portlarida untagged trafik uchun Native VLAN 11 ni sozlang."
      },
      {
        "en": "3. Configure SW-2 and SW-3 ports E0/2 and E0/3 to use the industry standard encapsulation method for trunking and tag all VLANs",
        "uz": "E0/2–E0/3 portlarida 802.1Q trunk sozlab, BARCHA VLAN larni (native ni ham) taglang."
      },
      {
        "en": "4. Configure SW-2 and SW-3 ports E0/2 and E0/3 for link aggregation using the industry standard protocol: SW-2 ports must not initiate; SW-3 ports must immediately negotiate; use designated number (Po23).",
        "uz": "E0/2–E0/3 ni LACP Po23 ga birlashtiring: SW-2 passive, SW-3 active."
      }
    ],
    "nodes": [
      {
        "id": "SW-1",
        "label": "SW-1",
        "type": "switch",
        "x": 430,
        "y": 80,
        "accessible": false,
        "subtitle": "Pre-configured (Native 11)",
        "note": "SW-1 oldindan sozlangan va imtihonda kirish yopiq (Native VLAN 11)."
      },
      {
        "id": "SW-2",
        "label": "SW-2",
        "type": "switch",
        "x": 230,
        "y": 225,
        "accessible": true,
        "subtitle": "E0/0 Untagged • Po23 Passive"
      },
      {
        "id": "SW-3",
        "label": "SW-3",
        "type": "switch",
        "x": 630,
        "y": 225,
        "accessible": true,
        "subtitle": "E0/0 Untagged • Po23 Active"
      }
    ],
    "links": [
      {
        "from": "SW-1",
        "to": "SW-2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "VLAN 10, Native 11"
      },
      {
        "from": "SW-1",
        "to": "SW-3",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "VLAN 10, Native 11"
      },
      {
        "from": "SW-2",
        "to": "SW-3",
        "fromPort": "E0/2-3",
        "toPort": "E0/2-3",
        "label": "Po23 Tag All",
        "bundle": true
      }
    ],
    "deviceSteps": {
      "SW-2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "SW-1 ga ulangan E0/0 ga kirish: interface e0/0"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "802.1Q trunk: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejim: switchport mode trunk"
        },
        {
          "cmd": "switchport trunk allowed vlan 10",
          "tip": "Faqat VLAN 10 ni taglash: switchport trunk allowed vlan 10"
        },
        {
          "cmd": "switchport trunk native vlan 11",
          "tip": "Native VLAN 11 (untagged): switchport trunk native vlan 11"
        },
        {
          "cmd": "interface range e0/2 - 3",
          "tip": "SW-3 ga ulangan E0/2-3 ga kirish: interface range e0/2 - 3"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "802.1Q trunk: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejim: switchport mode trunk"
        },
        {
          "cmd": "channel-group 23 mode passive",
          "tip": "LACP Po23 Passive: channel-group 23 mode passive"
        },
        {
          "cmd": "exit",
          "tip": "Interfeys rejimidan chiqish: exit"
        },
        {
          "cmd": "vlan dot1q tag native",
          "tip": "Barcha trunklarda Native VLAN ni taglash: vlan dot1q tag native"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 ga qaytish: interface e0/0"
        },
        {
          "cmd": "no switchport trunk native vlan tag",
          "tip": "E0/0 da Native VLAN untagged qolishi uchun: no switchport trunk native vlan tag"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "SW-3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "SW-1 ga ulangan E0/0 ga kirish: interface e0/0"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "802.1Q trunk: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejim: switchport mode trunk"
        },
        {
          "cmd": "switchport trunk allowed vlan 10",
          "tip": "Faqat VLAN 10 ni taglash: switchport trunk allowed vlan 10"
        },
        {
          "cmd": "switchport trunk native vlan 11",
          "tip": "Native VLAN 11 (untagged): switchport trunk native vlan 11"
        },
        {
          "cmd": "interface range e0/2 - 3",
          "tip": "SW-2 ga ulangan E0/2-3 ga kirish: interface range e0/2 - 3"
        },
        {
          "cmd": "switchport trunk encapsulation dot1q",
          "tip": "802.1Q trunk: switchport trunk encapsulation dot1q"
        },
        {
          "cmd": "switchport mode trunk",
          "tip": "Trunk rejim: switchport mode trunk"
        },
        {
          "cmd": "channel-group 23 mode active",
          "tip": "LACP Po23 Active: channel-group 23 mode active"
        },
        {
          "cmd": "exit",
          "tip": "Interfeys rejimidan chiqish: exit"
        },
        {
          "cmd": "vlan dot1q tag native",
          "tip": "Barcha trunklarda Native VLAN ni taglash: vlan dot1q tag native"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 ga qaytish: interface e0/0"
        },
        {
          "cmd": "no switchport trunk native vlan tag",
          "tip": "E0/0 da Native VLAN untagged qolishi uchun: no switchport trunk native vlan tag"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 17,
    "title": "Lab 17: Host Route, Floating Default (AD 225) & Failover Test",
    "topics": "ip route /32, default route AD 225, return static route, shutdown test",
    "intro": "Configure primary (via R3) and floating backup (via R2, AD 225) connectivity between R5 and R6 (10.200.220.6).",
    "image": "images/lab_17_image1.jpeg",
    "defaultDevice": "R5",
    "tasks": [
      {
        "en": "Task 1: Configure a host route on R5 for the destination of 10.200.220.6. Configure a static default route on R1 preferring the path through R3 towards R6. From R5, use traceroute and ping to verify path and reachability.",
        "uz": "R5 da 10.200.220.6 uchun host route (R1 ga), R1 da R3 orqali default route yozib, R5 dan ping/traceroute tekshiring."
      },
      {
        "en": "Task 2: Configure a floating static default route on R1 preferring R2 towards R6 if the link to R3 fails (AD = 225). Configure a static route on R2 to forward return traffic towards 10.100.110.0/25. After shutting interface e0/1 on R1, verify from R5 with traceroute and ping.",
        "uz": "R1 da R2 orqali AD=225 zaxira default route, R2 da 10.100.110.0/25 ga qaytish yo'li yozing; R1 E0/1 ni o'chirib tekshiring."
      }
    ],
    "nodes": [
      {
        "id": "R5",
        "label": "R5",
        "type": "router",
        "x": 120,
        "y": 155,
        "accessible": true,
        "subtitle": "10.100.110.0/25 • Test Source"
      },
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 310,
        "y": 155,
        "accessible": true,
        "subtitle": "Default R3 • Float R2 (AD 225)"
      },
      {
        "id": "R3",
        "label": "R3",
        "type": "router",
        "x": 500,
        "y": 80,
        "accessible": false,
        "subtitle": "10.133.13.3 (Primary)",
        "note": "R3 oldindan sozlangan va kirish yopiq."
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 500,
        "y": 230,
        "accessible": true,
        "subtitle": "10.122.12.2 (Backup Return /25)"
      },
      {
        "id": "R6",
        "label": "R6",
        "type": "router",
        "x": 720,
        "y": 155,
        "accessible": false,
        "subtitle": "Target: 10.200.220.6",
        "note": "R6 kirish yopiq (Target: 10.200.220.6)."
      }
    ],
    "links": [
      {
        "from": "R5",
        "to": "R1",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "10.100.110.0/25"
      },
      {
        "from": "R1",
        "to": "R3",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "10.133.13.0/24"
      },
      {
        "from": "R1",
        "to": "R2",
        "fromPort": "E0/2",
        "toPort": "E0/0",
        "label": "10.122.12.0/24"
      },
      {
        "from": "R3",
        "to": "R6",
        "fromPort": "E0/1",
        "toPort": "E0/0"
      },
      {
        "from": "R2",
        "to": "R6",
        "fromPort": "E0/1",
        "toPort": "E0/1"
      }
    ],
    "deviceSteps": {
      "R5": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 10.200.220.6 255.255.255.255 10.100.110.1",
          "tip": "R6 (/32) uchun R1 ga host route yozish: ip route 10.200.220.6 255.255.255.255 10.100.110.1"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "ping 10.200.220.6",
          "tip": "R6 ga ping tekshirish: ping 10.200.220.6"
        },
        {
          "cmd": "traceroute 10.200.220.6",
          "tip": "Yo'lni traceroute bilan tekshirish: traceroute 10.200.220.6"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 0.0.0.0 0.0.0.0 10.133.13.3",
          "tip": "Asosiy default route (R3 orqali): ip route 0.0.0.0 0.0.0.0 10.133.13.3"
        },
        {
          "cmd": "ip route 0.0.0.0 0.0.0.0 10.122.12.2 225",
          "tip": "Floating zaxira default route (R2, AD 225): ip route 0.0.0.0 0.0.0.0 10.122.12.2 225"
        },
        {
          "cmd": "interface e0/1",
          "tip": "R3 linkini sinov uchun o'chirish (E0/1): interface e0/1"
        },
        {
          "cmd": "shutdown",
          "tip": "E0/1 ni o'chirish (Failover testi): shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 10.100.110.0 255.255.255.128 10.122.12.1",
          "tip": "10.100.110.0/25 ga qaytish marshruti (R1): ip route 10.100.110.0 255.255.255.128 10.122.12.1"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 18,
    "title": "Lab 18: ISP Default Routes & Exit-Interface Static Routes",
    "topics": "ip route 0.0.0.0, exit-interface static route (e0/1)",
    "intro": "Routers R3 and R4 are fully configured and inaccessible (use exit-interface for routes towards them).",
    "image": "images/lab_18_image1.jpeg",
    "defaultDevice": "R2",
    "tasks": [
      {
        "en": "1. Configure a default route on R2 to the ISP",
        "uz": "R2 da ISP (209.165.200.225) ga default route yozing."
      },
      {
        "en": "2. Configure a default route on R1 to the ISP",
        "uz": "R1 da R2 (10.0.12.2) orqali ISP ga default route yozing."
      },
      {
        "en": "3. Configure R2 with a route to the Server at 10.0.41.10",
        "uz": "R2 da 10.0.41.10 Serverga static route (exit-interface e0/1 orqali) yozing."
      },
      {
        "en": "4. Configure R1 with a route to the LAN that prefers R3 as the primary path to the LAN",
        "uz": "R1 da LAN (10.0.41.0/24) ga R3 tomonga (e0/1) static route yozing."
      }
    ],
    "nodes": [
      {
        "id": "ISP",
        "label": "ISP",
        "type": "cloud",
        "x": 130,
        "y": 155,
        "accessible": false,
        "subtitle": "209.165.200.225",
        "note": "ISP buluti — Next-hop IP: 209.165.200.225."
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 310,
        "y": 95,
        "accessible": true,
        "subtitle": "E0/0: 10.0.12.2 • Server /32",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.12.2       YES manual up                    up\nEthernet0/1                10.0.24.2       YES manual up                    up\nEthernet0/2                209.165.200.226 YES manual up                    up"
      },
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 310,
        "y": 230,
        "accessible": true,
        "subtitle": "Default 10.0.12.2 • LAN /24",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.12.1       YES manual up                    up\nEthernet0/1                10.0.13.1       YES manual up                    up"
      },
      {
        "id": "R4",
        "label": "R4",
        "type": "router",
        "x": 540,
        "y": 95,
        "accessible": false,
        "subtitle": "Inaccessible",
        "note": "R4 oldindan sozlangan (kirish yopiq). E0/1 exit-interface ishlating."
      },
      {
        "id": "R3",
        "label": "R3",
        "type": "router",
        "x": 540,
        "y": 230,
        "accessible": false,
        "subtitle": "Inaccessible",
        "note": "R3 oldindan sozlangan (kirish yopiq). E0/1 exit-interface ishlating."
      },
      {
        "id": "Server",
        "label": "Server & LAN",
        "type": "server",
        "x": 740,
        "y": 160,
        "accessible": false,
        "subtitle": "10.0.41.10 (10.0.41.0/24)",
        "note": "Server (10.0.41.10) — R3/R4 orqasidagi LAN tarmog'i."
      }
    ],
    "links": [
      {
        "from": "ISP",
        "to": "R2",
        "fromPort": "",
        "toPort": "E0/2",
        "label": "209.165.200.225"
      },
      {
        "from": "R2",
        "to": "R1",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "10.0.12.0/24"
      },
      {
        "from": "R2",
        "to": "R4",
        "fromPort": "E0/1",
        "toPort": "E0/0"
      },
      {
        "from": "R1",
        "to": "R3",
        "fromPort": "E0/1",
        "toPort": "E0/0"
      },
      {
        "from": "R4",
        "to": "Server",
        "fromPort": "E0/1",
        "toPort": ""
      },
      {
        "from": "R3",
        "to": "Server",
        "fromPort": "E0/1",
        "toPort": ""
      }
    ],
    "deviceSteps": {
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "show ip interface brief",
          "tip": "R2 E0/0 IP manzilini (10.0.12.2) ko'rish: show ip interface brief"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 0.0.0.0 0.0.0.0 209.165.200.225",
          "tip": "ISP ga default route yozish: ip route 0.0.0.0 0.0.0.0 209.165.200.225"
        },
        {
          "cmd": "ip route 10.0.41.10 255.255.255.255 e0/1",
          "tip": "Serverga (/32) exit-interface e0/1 orqali route: ip route 10.0.41.10 255.255.255.255 e0/1"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip route 0.0.0.0 0.0.0.0 10.0.12.2",
          "tip": "R2 (10.0.12.2) orqali ISP ga default route: ip route 0.0.0.0 0.0.0.0 10.0.12.2"
        },
        {
          "cmd": "ip route 10.0.41.0 255.255.255.0 e0/1",
          "tip": "LAN (10.0.41.0/24) ga R3 (e0/1) orqali static route: ip route 10.0.41.0 255.255.255.0 e0/1"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 19,
    "title": "Lab 19: IP Services: PAT, NTP Client, DHCP Relay & SSH v2",
    "topics": "ip nat overload, ntp server, ip helper-address, ssh v2 / rsa 2048",
    "intro": "R2 Initial Config: Loopback0 = 10.2.2.2, E0/1 = 10.0.12.2.",
    "image": "images/lab_19_image1.jpeg",
    "defaultDevice": "R2",
    "tasks": [
      {
        "en": "Task 1: R2 is partially configured for PAT for IP 10.0.12.1. Configure PAT so that 10.0.12.1 uses the IP address of E0/0 as the Public routable IP. A ping from SW1 to 209.165.200.224 should verify translation.",
        "uz": "R2 da 10.0.12.1 uchun E0/0 public IP orqali PAT sozlang va SW1 dan 209.165.200.224 ga ping bilan tekshiring."
      },
      {
        "en": "Task 2: Configure an NTP client on SW1 using the NTP server configured on R2. Do not use 'ntp broadcast client' or 'ntp broadcast'; use the R2 loopback address.",
        "uz": "SW1 da R2 ning Loopback0 (10.2.2.2) manziliga NTP client sozlang."
      },
      {
        "en": "Task 3: Configure a DHCP Relay Agent on Sw1.",
        "uz": "Sw1 (VLAN 101) da DHCP Relay Agent sozlang va R3 E0/0 portini yoqing (no shut)."
      },
      {
        "en": "Task 4: Configure SSH server on Sw1 VTY lines 0 to 4. Use 2048-bit RSA keys and SSH version 2. Virtual terminal Exec sessions should timeout after 300 seconds of inactivity.",
        "uz": "Sw1 VTY 0–4 da 2048-bit RSA kalitli SSH v2 va 300 soniya (5 min) timeout sozlang."
      }
    ],
    "nodes": [
      {
        "id": "ISP",
        "label": "ISP",
        "type": "cloud",
        "x": 140,
        "y": 155,
        "accessible": false,
        "subtitle": "209.165.200.224",
        "note": "Ping testi manzili: 209.165.200.224."
      },
      {
        "id": "R2",
        "label": "R2",
        "type": "router",
        "x": 355,
        "y": 155,
        "accessible": true,
        "subtitle": "PAT • Lo0 10.2.2.2 • E0/1 10.0.12.2",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                209.165.200.225 YES manual up                    up\nEthernet0/1                10.0.12.2       YES manual up                    up\nLoopback0                  10.2.2.2        YES manual up                    up"
      },
      {
        "id": "Sw1",
        "label": "Sw1",
        "type": "l3switch",
        "x": 570,
        "y": 155,
        "accessible": true,
        "subtitle": "NTP Client • DHCP Relay • SSH v2"
      },
      {
        "id": "R3",
        "label": "R3",
        "type": "router",
        "x": 755,
        "y": 155,
        "accessible": true,
        "subtitle": "DHCP Client (E0/0 no shut)",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                unassigned      YES DHCP   administratively down down"
      }
    ],
    "links": [
      {
        "from": "ISP",
        "to": "R2",
        "fromPort": "",
        "toPort": "E0/0",
        "label": "Outside"
      },
      {
        "from": "R2",
        "to": "Sw1",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "10.0.12.0/30"
      },
      {
        "from": "Sw1",
        "to": "R3",
        "fromPort": "VLAN101",
        "toPort": "E0/0",
        "label": "DHCP Relay"
      }
    ],
    "deviceSteps": {
      "R2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "Tashqi E0/0 interfeysiga kirish: interface e0/0"
        },
        {
          "cmd": "ip nat outside",
          "tip": "Outside NAT belgilash: ip nat outside"
        },
        {
          "cmd": "interface e0/1",
          "tip": "Ichki E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip nat inside",
          "tip": "Inside NAT belgilash: ip nat inside"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "access-list 1 permit 10.0.12.1 0.0.0.0",
          "tip": "10.0.12.1 uchun ACL 1 yaratish: access-list 1 permit 10.0.12.1 0.0.0.0"
        },
        {
          "cmd": "ip nat inside source list 1 interface e0/0 overload",
          "tip": "PAT (Overload) yoqish: ip nat inside source list 1 interface e0/0 overload"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ntp server 10.2.2.2",
          "tip": "R2 Lo0 ga NTP client sozlash: ntp server 10.2.2.2"
        },
        {
          "cmd": "interface vlan 101",
          "tip": "VLAN 101 interfeysiga kirish: interface vlan 101"
        },
        {
          "cmd": "ip helper-address 10.0.12.2",
          "tip": "DHCP Relay Agent sozlash: ip helper-address 10.0.12.2"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "hostname Sw1",
          "tip": "Hostname belgilash: hostname Sw1"
        },
        {
          "cmd": "ip domain-name abcxyz.com",
          "tip": "Domain name berish: ip domain-name abcxyz.com"
        },
        {
          "cmd": "crypto key generate rsa modulus 2048",
          "tip": "2048-bit RSA kalit yaratish: crypto key generate rsa modulus 2048"
        },
        {
          "cmd": "ip ssh version 2",
          "tip": "SSH v2 ni yoqish: ip ssh version 2"
        },
        {
          "cmd": "username admin privilege 15 secret StrongPass!",
          "tip": "Lokal user yaratish: username admin privilege 15 secret StrongPass!"
        },
        {
          "cmd": "line vty 0 4",
          "tip": "VTY 0–4 liniyasiga kirish: line vty 0 4"
        },
        {
          "cmd": "login local",
          "tip": "Lokal login yoqish: login local"
        },
        {
          "cmd": "transport input ssh",
          "tip": "Faqat SSH ruxsat berish: transport input ssh"
        },
        {
          "cmd": "exec-timeout 5 0",
          "tip": "300 soniya (5 min 0 sek) timeout: exec-timeout 5 0"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "ping 209.165.200.224",
          "tip": "PAT orqali tashqariga ping: ping 209.165.200.224"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "R3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "interface e0/0",
          "tip": "E0/0 interfeysiga kirish: interface e0/0"
        },
        {
          "cmd": "no shutdown",
          "tip": "DHCP IP olishi uchun E0/0 ni yoqish: no shutdown"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 20,
    "title": "Lab 20: OSPF Network Wildcard Statements (PID 111) & DR (HQ1)",
    "topics": "router ospf 111, router-id, wildcard masks, ip ospf priority 255",
    "intro": "Routers HQ2 and HQ3 are inaccessible. HQ1 interfaces ('show run'): Lo0 = 10.110.110.110/32, E0/0 = 10.0.112.1/30, E0/1 = 10.0.113.1/29.",
    "image": "images/lab_20_image1.jpeg",
    "defaultDevice": "HQ1",
    "tasks": [
      {
        "en": "Task 1. Configure OSPF on HQ1 and ensure HQ2 and HQ3 become neighbors: use process ID 111; use Lo0 IP as the router ID; advertise connected networks using an inverted subnet mask to match the exact prefixes used.",
        "uz": "HQ1 da OSPF PID 111 sozlang: Lo0 IP ni Router-ID qiling va ulangan tarmoqlarni aniq wildcard maska bilan Area 0 da e'lon qiling."
      },
      {
        "en": "Task 2. Ensure HQ1 always becomes the DR for Area 0 on all links.",
        "uz": "HQ1 barcha linklarda Area 0 uchun har doim DR bo'lishini (priority 255) ta'minlang."
      }
    ],
    "nodes": [
      {
        "id": "HQ1",
        "label": "HQ1",
        "type": "router",
        "x": 430,
        "y": 100,
        "accessible": true,
        "subtitle": "PID 111 • Lo0 10.110.110.110 • DR",
        "showRunBase": "hostname HQ1\n!\ninterface Loopback0\n ip address 10.110.110.110 255.255.255.255\n!\ninterface Ethernet0/0\n ip address 10.0.112.1 255.255.255.252\n!\ninterface Ethernet0/1\n ip address 10.0.113.1 255.255.255.248",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.112.1      YES manual up                    up\nEthernet0/1                10.0.113.1      YES manual up                    up\nLoopback0                  10.110.110.110  YES manual up                    up"
      },
      {
        "id": "HQ2",
        "label": "HQ2",
        "type": "router",
        "x": 220,
        "y": 235,
        "accessible": false,
        "subtitle": "Inaccessible",
        "note": "HQ2 oldindan sozlangan va imtihonda kirish yopiq."
      },
      {
        "id": "HQ3",
        "label": "HQ3",
        "type": "router",
        "x": 640,
        "y": 235,
        "accessible": false,
        "subtitle": "Inaccessible",
        "note": "HQ3 oldindan sozlangan va imtihonda kirish yopiq."
      }
    ],
    "links": [
      {
        "from": "HQ1",
        "to": "HQ2",
        "fromPort": "E0/0",
        "toPort": "E0/0",
        "label": "10.0.112.0/30"
      },
      {
        "from": "HQ1",
        "to": "HQ3",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "10.0.113.0/29"
      }
    ],
    "deviceSteps": {
      "HQ1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "show running-config",
          "tip": "Lo0, E0/0, E0/1 IP va maskalarni ko'rish: show running-config"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "router ospf 111",
          "tip": "OSPF Process ID 111 yaratish: router ospf 111"
        },
        {
          "cmd": "router-id 10.110.110.110",
          "tip": "Lo0 IP ni Router-ID berish: router-id 10.110.110.110"
        },
        {
          "cmd": "network 10.110.110.110 0.0.0.0 area 0",
          "tip": "Loopback0 (/32) e'lon qilish: network 10.110.110.110 0.0.0.0 area 0"
        },
        {
          "cmd": "network 10.0.112.0 0.0.0.3 area 0",
          "tip": "E0/0 (/30 -> wildcard 0.0.0.3): network 10.0.112.0 0.0.0.3 area 0"
        },
        {
          "cmd": "network 10.0.113.0 0.0.0.7 area 0",
          "tip": "E0/1 (/29 -> wildcard 0.0.0.7): network 10.0.113.0 0.0.0.7 area 0"
        },
        {
          "cmd": "exit",
          "tip": "Router rejimidan chiqish: exit"
        },
        {
          "cmd": "interface range e0/0 - 1",
          "tip": "Barcha link interfeyslarini tanlash: interface range e0/0 - 1"
        },
        {
          "cmd": "ip ospf priority 255",
          "tip": "HQ1 ni har doim DR qilish (255): ip ospf priority 255"
        },
        {
          "cmd": "end",
          "tip": "Privileged rejimga qaytish: end"
        },
        {
          "cmd": "clear ip ospf process",
          "tip": "OSPF ni yangilash: clear ip ospf process"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 21,
    "title": "Lab 21: Extended Named ACL (WWW_ACL), Scrypt Login & DHCP Snooping",
    "topics": "ip access-list extended WWW_ACL, algorithm-type scrypt, ip dhcp snooping",
    "intro": "Routing protocol is preconfigured on all network devices.",
    "image": "images/lab_21_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "Task 1. Using the minimum number of ACEs, configure an extended named ACL and place it within the topology to conserve as many resources as possible: ACL name = WWW_ACL; Allow HTTP traffic only from VLAN 202; Block telnet only for PC1; Allow all other traffic.",
        "uz": "R1 E0/1 (in) da minimal ACE lar bilan 'WWW_ACL' sozlang: faqat VLAN 202 (10.101.1.0/24) dan HTTP ruxsat, faqat PC1 (10.101.0.2) dan Telnet blok, qolganiga ruxsat."
      },
      {
        "en": "Task 2. Configure a local account on Sw2 with telnet access only on virtual ports 0-4: Username: AdminGroup; Password: BumBL3d; Algorithm type: Scrypt; Privilege level: Exec mode.",
        "uz": "Sw2 da scrypt va priv 15 bilan AdminGroup foydalanuvchisini yaratib, VTY 0–4 da faqat telnet ruxsat bering."
      },
      {
        "en": "Task 3. Configure Sw3: Enable DHCP Snooping for VLANs 102 and 202; Enable DHCP Snooping MAC address verification.",
        "uz": "Sw3 da VLAN 102 va 202 uchun DHCP Snooping hamda MAC manzil tekshiruvini yoqing."
      }
    ],
    "nodes": [
      {
        "id": "ISP",
        "label": "ISP",
        "type": "cloud",
        "x": 125,
        "y": 145,
        "accessible": false,
        "subtitle": "External HTTP",
        "note": "Tashqi tarmoq (ISP)."
      },
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 310,
        "y": 145,
        "accessible": true,
        "subtitle": "WWW_ACL on E0/1 (in)",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                209.165.202.2   YES manual up                    up\nEthernet0/1                10.1.0.2        YES manual up                    up\nLoopback0                  10.10.10.10     YES manual up                    up"
      },
      {
        "id": "Sw1",
        "label": "Sw1",
        "type": "l3switch",
        "x": 495,
        "y": 145,
        "accessible": false,
        "subtitle": "Core Switch",
        "note": "Sw1 oldindan sozlangan (ACL R1 E0/1 ga qo'yiladi)."
      },
      {
        "id": "Sw2",
        "label": "Sw2",
        "type": "switch",
        "x": 680,
        "y": 75,
        "accessible": true,
        "subtitle": "Scrypt User + VTY Telnet"
      },
      {
        "id": "Sw3",
        "label": "Sw3",
        "type": "switch",
        "x": 680,
        "y": 215,
        "accessible": true,
        "subtitle": "DHCP Snooping 102,202"
      },
      {
        "id": "PC1",
        "label": "PC1",
        "type": "pc",
        "x": 795,
        "y": 275,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "10.101.0.2 (Telnet Blocked)",
        "ip": "10.101.0.2",
        "mask": "255.255.255.0",
        "gw": "10.101.0.1"
      }
    ],
    "links": [
      {
        "from": "ISP",
        "to": "R1",
        "fromPort": "",
        "toPort": "E0/0"
      },
      {
        "from": "R1",
        "to": "Sw1",
        "fromPort": "E0/1",
        "toPort": "E0/0",
        "label": "WWW_ACL in"
      },
      {
        "from": "Sw1",
        "to": "Sw2",
        "fromPort": "E0/1",
        "toPort": "E0/0"
      },
      {
        "from": "Sw1",
        "to": "Sw3",
        "fromPort": "E0/2",
        "toPort": "E0/0"
      },
      {
        "from": "Sw3",
        "to": "PC1",
        "fromPort": "E0/1",
        "toPort": ""
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip access-list extended WWW_ACL",
          "tip": "Extended nomli ACL yaratish: ip access-list extended WWW_ACL"
        },
        {
          "cmd": "permit tcp 10.101.1.0 0.0.0.255 any eq www",
          "tip": "Faqat VLAN 202 dan HTTP ruxsat: permit tcp 10.101.1.0 0.0.0.255 any eq www"
        },
        {
          "cmd": "deny tcp any any eq www",
          "tip": "Boshqa barcha HTTP ni bloklash: deny tcp any any eq www"
        },
        {
          "cmd": "deny tcp host 10.101.0.2 any eq telnet",
          "tip": "PC1 dan Telnet bloklash: deny tcp host 10.101.0.2 any eq telnet"
        },
        {
          "cmd": "permit ip any any",
          "tip": "Qolgan barcha trafikka ruxsat: permit ip any any"
        },
        {
          "cmd": "exit",
          "tip": "ACL rejimidan chiqish: exit"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip access-group WWW_ACL in",
          "tip": "ACL ni E0/1 (in) ga ulash: ip access-group WWW_ACL in"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw2": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "username AdminGroup privilege 15 algorithm-type scrypt secret BumBL3d",
          "tip": "Scrypt va priv 15 bilan AdminGroup yaratish: username AdminGroup privilege 15 algorithm-type scrypt secret BumBL3d"
        },
        {
          "cmd": "line vty 0 4",
          "tip": "VTY 0–4 liniyalariga kirish: line vty 0 4"
        },
        {
          "cmd": "transport input telnet",
          "tip": "Faqat Telnet ruxsat berish: transport input telnet"
        },
        {
          "cmd": "login local",
          "tip": "Lokal login yoqish: login local"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw3": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip dhcp snooping",
          "tip": "Global DHCP Snooping yoqish: ip dhcp snooping"
        },
        {
          "cmd": "ip dhcp snooping vlan 102,202",
          "tip": "VLAN 102 va 202 da snooping yoqish: ip dhcp snooping vlan 102,202"
        },
        {
          "cmd": "ip dhcp snooping verify mac-address",
          "tip": "MAC manzil tekshiruvini yoqish: ip dhcp snooping verify mac-address"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  },
  {
    "num": 22,
    "title": "Lab 22: PAT Overload, NTP Server/Client, DHCP Relay & SSH v2",
    "topics": "ip nat overload, ntp master/source-interface, ip helper-address, ssh keys",
    "intro": "R1 Predefined Config: e0/0 ip nat outside, e0/1 ip nat inside, access-list 192 permit ip 192.168.0.0 0.0.3.255 any.",
    "image": "images/lab_22_image1.jpeg",
    "defaultDevice": "R1",
    "tasks": [
      {
        "en": "Task 1. Complete the configuration of NAT/PAT on the R1 router using the predefined configuration.",
        "uz": "R1 da oldindan tayyor ACL 192 va E0/0 asosida PAT (overload) ni yakunlang."
      },
      {
        "en": "Task 2. Configure NTP on R1 and Sw1: NTP server = R1; Source = Loopback 0; Client = Sw1.",
        "uz": "R1 ni Loopback0 (209.165.202.134) dan NTP server qilib, Sw1 ni unga NTP client qilib ulang."
      },
      {
        "en": "Task 3. R1 is preconfigured with a DHCP pool and associated information. PC1 is configured to obtain an IP address automatically. Configure a relay agent on Sw1.",
        "uz": "Sw1 E0/1 interfeysida DHCP Relay Agent (172.16.0.9) sozlang."
      },
      {
        "en": "Task 4. Sw1 is preconfigured with a local user account and a domain name. Complete the SSH configuration on Sw1: RSA Key = 2048 bits; SSH Version = 2.",
        "uz": "Sw1 da 2048-bit RSA kalit yaratib, SSH v2 ni yoqing."
      }
    ],
    "nodes": [
      {
        "id": "ISP",
        "label": "ISP",
        "type": "cloud",
        "x": 140,
        "y": 155,
        "accessible": false,
        "subtitle": "209.165.202.129",
        "note": "Tashqi ISP tarmog'i."
      },
      {
        "id": "R1",
        "label": "R1",
        "type": "router",
        "x": 355,
        "y": 155,
        "accessible": true,
        "subtitle": "PAT (ACL 192) • NTP Master Lo0",
        "showIpIntBrief": "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                209.165.202.130 YES manual up                    up\nEthernet0/1                172.16.0.9      YES manual up                    up\nLoopback0                  209.165.202.134 YES manual up                    up",
        "showRunBase": "hostname R1\n!\ninterface Loopback0\n ip address 209.165.202.134 255.255.255.255\n!\ninterface Ethernet0/0\n ip nat outside\n!\ninterface Ethernet0/1\n ip nat inside\n!\naccess-list 192 permit ip 192.168.0.0 0.0.3.255 any"
      },
      {
        "id": "Sw1",
        "label": "Sw1",
        "type": "l3switch",
        "x": 570,
        "y": 155,
        "accessible": true,
        "subtitle": "NTP Client • DHCP Relay • SSH v2",
        "showRunBase": "hostname Sw1\nip domain-name abcxyz.com\nusername admin privilege 15 secret cisco"
      },
      {
        "id": "PC1",
        "label": "PC1",
        "type": "pc",
        "x": 755,
        "y": 155,
        "accessible": true,
        "cliType": "pc",
        "subtitle": "DHCP Client",
        "ip": "192.168.1.11 (DHCP)",
        "mask": "255.255.255.0",
        "gw": "192.168.1.1"
      }
    ],
    "links": [
      {
        "from": "ISP",
        "to": "R1",
        "fromPort": "",
        "toPort": "E0/0",
        "label": "Outside"
      },
      {
        "from": "R1",
        "to": "Sw1",
        "fromPort": "E0/1",
        "toPort": "E0/1",
        "label": "172.16.0.9 (Relay)"
      },
      {
        "from": "Sw1",
        "to": "PC1",
        "fromPort": "E0/2",
        "toPort": "",
        "label": "DHCP"
      }
    ],
    "deviceSteps": {
      "R1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ip nat inside source list 192 interface e0/0 overload",
          "tip": "ACL 192 va E0/0 bilan PAT yoqish: ip nat inside source list 192 interface e0/0 overload"
        },
        {
          "cmd": "ntp master",
          "tip": "R1 ni NTP Master qilish: ntp master"
        },
        {
          "cmd": "ntp source-interface Loopback0",
          "tip": "NTP source manzili Loopback0: ntp source-interface Loopback0"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "show ntp status",
          "tip": "NTP holatini tekshirish: show ntp status"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ],
      "Sw1": [
        {
          "cmd": "enable",
          "tip": "Privileged EXEC: enable"
        },
        {
          "cmd": "configure terminal",
          "tip": "Global config: configure terminal"
        },
        {
          "cmd": "ntp server 209.165.202.134",
          "tip": "R1 Lo0 ga NTP client sozlash: ntp server 209.165.202.134"
        },
        {
          "cmd": "interface e0/1",
          "tip": "E0/1 interfeysiga kirish: interface e0/1"
        },
        {
          "cmd": "ip helper-address 172.16.0.9",
          "tip": "DHCP Relay Agent (172.16.0.9) sozlash: ip helper-address 172.16.0.9"
        },
        {
          "cmd": "exit",
          "tip": "Interfeysdan chiqish: exit"
        },
        {
          "cmd": "crypto key generate rsa modulus 2048",
          "tip": "2048-bit RSA kalit yaratish: crypto key generate rsa modulus 2048"
        },
        {
          "cmd": "ip ssh version 2",
          "tip": "SSH v2 ni yoqish: ip ssh version 2"
        },
        {
          "cmd": "end",
          "tip": "Chiqish: end"
        },
        {
          "cmd": "copy running-config startup-config",
          "tip": "Saqlash: copy running-config startup-config"
        }
      ]
    }
  }
];
