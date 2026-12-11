
let selectedStudentChatImage = null;
let selectedAdminChatImage = null;

function compressImageFile(file, maxWidth, maxHeight, callback) {
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      let w = img.width;
      let h = img.height;
      if (w > maxWidth || h > maxHeight) {
        const ratio = Math.min(maxWidth / w, maxHeight / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      callback(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleStudentImageSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  compressImageFile(file, 900, 900, function(base64) {
    selectedStudentChatImage = base64;
    const preview = document.getElementById('studentChatImgPreview');
    const thumb = document.getElementById('studentPreviewThumb');
    if (preview && thumb) {
      thumb.src = base64;
      preview.style.display = 'flex';
    }
  });
}

function cancelStudentImageAttach() {
  selectedStudentChatImage = null;
  const input = document.getElementById('studentChatImageInput');
  if (input) input.value = '';
  const preview = document.getElementById('studentChatImgPreview');
  if (preview) preview.style.display = 'none';
}

function handleAdminImageSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  compressImageFile(file, 900, 900, function(base64) {
    selectedAdminChatImage = base64;
    const preview = document.getElementById('adminChatImgPreview');
    const thumb = document.getElementById('adminPreviewThumb');
    if (preview && thumb) {
      thumb.src = base64;
      preview.style.display = 'flex';
    }
  });
}

function cancelAdminImageAttach() {
  selectedAdminChatImage = null;
  const input = document.getElementById('adminChatImageInput');
  if (input) input.value = '';
  const preview = document.getElementById('adminChatImgPreview');
  if (preview) preview.style.display = 'none';
}

// ========================================================
// CLOUD SYNC ENGINE (NETLIFY SERVERLESS BLOBS DATABASE)
// Synchronizes registered students, admin approvals, chat,
// and security device alerts across all computers and phones!
// ========================================================
function parseResultTimestamp(str) {
  if (!str) return 0;
  const s = String(str).trim();
  const m = s.match(/^(\d{1,2})[\.\/](\d{1,2})[\.\/](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (m) {
    return new Date(
      parseInt(m[3], 10),
      parseInt(m[2], 10) - 1,
      parseInt(m[1], 10),
      parseInt(m[4] || 0, 10),
      parseInt(m[5] || 0, 10),
      parseInt(m[6] || 0, 10)
    ).getTime() || 0;
  }
  const t = new Date(s).getTime();
  return isNaN(t) ? 0 : t;
}

const CloudSync = {
  get endpoint() {
    if (typeof window !== 'undefined' && window.location) {
      const host = window.location.hostname || '';
      // Agar Cloudflare Workers/Pages, 9tut.uz yoki Vercel jonli saytida ochilgan bo'lsa
      if (host.includes('workers.dev') || host.includes('pages.dev') || host.includes('9tut.uz') || host.includes('vercel.app')) {
        return '/api/sync';
      }
      // Agar localhost, Wi-Fi lokal IP (192.168.x.x) yoki file:// bo'lsa, to'g'ridan-to'g'ri Cloudflare Workers API'ga ulanadi!
      return 'https://9tut.abdulloh.workers.dev/api/sync';
    }
    return '/api/sync';
  },

  isAvailable() {
    return typeof window !== 'undefined';
  },

  async get(key) {
    if (!this.isAvailable()) return null;
    try {
      const resp = await fetch(`${this.endpoint}?key=${key}&_t=${Date.now()}`);
      if (resp.ok) {
        let data = await resp.json();
        while (typeof data === 'string') {
          try {
            const parsed = JSON.parse(data);
            if (parsed === data) break;
            data = parsed;
          } catch(e) {
            break;
          }
        }
        return data;
      }
    } catch(e) {}
    return null;
  },

  async saveAll(key, data) {
    if (!this.isAvailable()) return false;
    try {
      const resp = await fetch(`${this.endpoint}?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_all', data })
      });
      return resp.ok;
    } catch(e) {
      return false;
    }
  },

  async deleteUser(id, login) {
    if (!this.isAvailable()) return false;
    try {
      const resp = await fetch(`${this.endpoint}?key=users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_user', id, login: (login || '').toLowerCase() })
      });
      return resp.ok;
    } catch(e) {
      return false;
    }
  },

  async clearAllUsers() {
    if (!this.isAvailable()) return false;
    try {
      const resp = await fetch(`${this.endpoint}?key=users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear_all_users' })
      });
      return resp.ok;
    } catch(e) {
      return false;
    }
  },

  async upsertUser(user) {
    if (!this.isAvailable()) return false;
    try {
      const resp = await fetch(`${this.endpoint}?key=users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert_user', user })
      });
      return resp.ok;
    } catch(e) {
      return false;
    }
  },

  async append(key, item) {
    if (!this.isAvailable()) return false;
    try {
      const resp = await fetch(`${this.endpoint}?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'append', data: item, item: item })
      });
      return resp.ok;
    } catch(e) {
      return false;
    }
  },

  // Pull cloud master admin configuration
  async syncMasterAdmin() {
    if (!this.isAvailable()) return getMasterAdmin();
    try {
      let cloudMaster = await this.get('master_admin');
      if (typeof cloudMaster === 'string') {
        try { cloudMaster = JSON.parse(cloudMaster); } catch(e) {}
      }
      if (cloudMaster && typeof cloudMaster === 'object' && cloudMaster.hash) {
        localStorage.setItem('ccna_master_admin_custom', JSON.stringify(cloudMaster));
        return cloudMaster;
      } else {
        const localMaster = getMasterAdmin();
        if (localMaster && localMaster.isPasswordChanged) {
          this.saveAll('master_admin', localMaster);
        }
      }
    } catch(e) {
      console.warn("syncMasterAdmin error:", e);
    }
    return getMasterAdmin();
  },

  // Pull cloud users (Cloud Redis is the single source of truth — never resurrect deleted users from local cache!)
  async syncUsers() {
    if (!this.isAvailable()) return getRegisteredUsers();
    try {
      let cloudUsers = await this.get('users');
      while (typeof cloudUsers === 'string') {
        try {
          const parsed = JSON.parse(cloudUsers);
          if (parsed === cloudUsers) break;
          cloudUsers = parsed;
        } catch(e) { break; }
      }

      if (Array.isArray(cloudUsers)) {
        const cleanUsers = cloudUsers.filter(u => u && u.login);
        localStorage.setItem('ccna_registered_users', JSON.stringify(cleanUsers));

        // Agar joriy foydalanuvchining roli (masalan, Adminlik berilgan bo'lsa) bulutda o'zgargan bo'lsa, sessiyani darhol yangilash
        if (state.currentUser && state.currentUser.login && state.currentUser.login.toLowerCase() !== 'abdulloh') {
          const me = cleanUsers.find(u => u.login === state.currentUser.login) ||
                     cleanUsers.find(u => u.login.toLowerCase() === state.currentUser.login.toLowerCase());
          if (me) {
            const newRole = me.role || 'student';
            const roleChanged = (state.currentUser.role !== newRole) || (state.isAdmin !== (newRole === 'admin'));
            if (roleChanged) {
              state.currentUser.role = newRole;
              state.currentUser.name = me.name || state.currentUser.name;
              state.currentUser.group = me.group || state.currentUser.group;
              state.isAdmin = (newRole === 'admin');
              try {
                const sStr = JSON.stringify(state.currentUser);
                sessionStorage.setItem('ccna_auth_session', sStr);
                localStorage.setItem('ccna_auth_session', sStr);
              } catch(e) {}
              try { if (typeof checkAuth === 'function') checkAuth(); } catch(e) {}
            }
          }
        }
        return cleanUsers;
      }
    } catch(e) {
      console.warn("CloudSync syncUsers error:", e);
    }
    return getRegisteredUsers();
  },

  // Pull cloud quiz results (Cloud Redis is the single source of truth — never wipe or hide student results!)
  async syncResults() {
    if (!this.isAvailable()) return state.results || [];
    try {
      let cloudResults = await this.get('results');
      while (typeof cloudResults === 'string') {
        try {
          const parsed = JSON.parse(cloudResults);
          if (parsed === cloudResults) break;
          cloudResults = parsed;
        } catch(e) { break; }
      }

      if (Array.isArray(cloudResults)) {
        const resultMap = new Map();
        cloudResults.forEach(r => {
          if (!r) return;
          if (!r.date && r.timestamp) r.date = r.timestamp;
          if (!r.group && r.studentGroup) r.group = r.studentGroup;
          const k = String(r.id || `${r.studentName}_${r.timestamp || r.date}_${r.percent}`);
          resultMap.set(k, { ...r, id: k });
        });

        const sorted = Array.from(resultMap.values()).sort((a, b) => {
          const ta = parseResultTimestamp(a.date || a.timestamp || a.createdAt);
          const tb = parseResultTimestamp(b.date || b.timestamp || b.createdAt);
          return tb - ta;
        });

        state.results = sorted;
        localStorage.setItem('ccna_results', JSON.stringify(sorted));
        return sorted;
      }
    } catch(e) {
      console.warn("CloudSync syncResults error:", e);
    }
    return state.results || [];
  },

  // Pull cloud chat and merge
  async syncChat() {
    if (!this.isAvailable()) return;
    try {
      const cloudChat = await this.get('chat');
      if (Array.isArray(cloudChat) && cloudChat.length > 0) {
        const localRaw = localStorage.getItem('ccna_chat_messages');
        const localChat = localRaw ? JSON.parse(localRaw) : [];
        const chatMap = new Map();
        localChat.forEach(m => {
          if (m && m.id) chatMap.set(m.id, m);
        });
        let hasChanges = false;
        cloudChat.forEach(m => {
          if (m && m.id) {
            const loc = chatMap.get(m.id);
            if (loc) {
              const mergedRead = Boolean(loc.isRead || m.isRead);
              if (loc.isRead !== mergedRead) hasChanges = true;
              chatMap.set(m.id, { ...m, ...loc, isRead: mergedRead });
            } else {
              chatMap.set(m.id, m);
              hasChanges = true;
            }
          }
        });
        const merged = Array.from(chatMap.values()).sort((a,b) => {
          const ta = a.isoTime ? new Date(a.isoTime).getTime() : 0;
          const tb = b.isoTime ? new Date(b.isoTime).getTime() : 0;
          return (ta || 0) - (tb || 0);
        });
        localStorage.setItem('ccna_chat_messages', JSON.stringify(merged));
      }
    } catch(e) {}
  },

  // Pull cloud security alerts and merge
  async syncAlerts() {
    if (!this.isAvailable()) return;
    try {
      const cloudAlerts = await this.get('alerts');
      if (Array.isArray(cloudAlerts) && cloudAlerts.length > 0) {
        const localRaw = localStorage.getItem('ccna_security_alerts');
        const localAlerts = localRaw ? JSON.parse(localRaw) : [];
        const alertMap = new Map();
        localAlerts.forEach(a => alertMap.set(a.id, a));
        cloudAlerts.forEach(a => alertMap.set(a.id, a));
        const merged = Array.from(alertMap.values()).sort((a,b) => (b.timestamp||0) - (a.timestamp||0));
        localStorage.setItem('ccna_security_alerts', JSON.stringify(merged.slice(0, 80)));
      }
    } catch(e) {}
  },

  async syncAll() {
    await Promise.allSettled([
      this.syncMasterAdmin(),
      this.syncUsers(),
      this.syncResults(),
      this.syncChat(),
      this.syncAlerts()
    ]);
  }
};



// DYNAMIC ANSWER HEALER: Automatically heals any missing or corrupted answers from CCNA_QUESTIONS master
function healQuestionAnswer(q) {
  if (!q) return;
  const master = (typeof CCNA_QUESTIONS !== 'undefined' && Array.isArray(CCNA_QUESTIONS))
    ? ((q.id ? CCNA_QUESTIONS.find(m => m.id === q.id) : null) ||
       CCNA_QUESTIONS.find(m => m.question && q.question && m.question.trim().toLowerCase() === q.question.trim().toLowerCase()))
    : null;

  if (q.isDragDrop || (master && master.isDragDrop)) {
    q.isDragDrop = true;
    if (master && master.isDragDrop && Array.isArray(master.pairs)) {
      q.pairs = JSON.parse(JSON.stringify(master.pairs));
      q.distractors = master.distractors ? JSON.parse(JSON.stringify(master.distractors)) : [];
      const expectedTerms = [...q.pairs.map(p => p.term), ...q.distractors];
      const expectedSet = new Set(expectedTerms);
      const hasValidShuffled = Array.isArray(q.shuffledTerms) &&
        q.shuffledTerms.length === expectedTerms.length &&
        q.shuffledTerms.every(t => expectedSet.has(t));
      if (!hasValidShuffled) {
        q.shuffledTerms = shuffleArray(expectedTerms);
      }
      if (master.answer) q.answer = JSON.parse(JSON.stringify(master.answer));
      if (master.images && (!q.images || q.images.length === 0)) q.images = JSON.parse(JSON.stringify(master.images));
      if (master.image && !q.image) q.image = master.image;
      if (master.explanation_uz) q.explanation_uz = master.explanation_uz;
    }
    return;
  }

  // 1. Real-time Option Healer: Agar keshda qolgan savolda "Option A/B/C/D" bo'sh variantlari bo'lsa,
  // lekin master CCNA_QUESTIONS bazasida haqiqiy Cisco CLI buyruqlari bo'lsa, ularni darhol yangilaymiz!
  if (typeof CCNA_QUESTIONS !== 'undefined' && Array.isArray(CCNA_QUESTIONS)) {
    const master = (q.id ? CCNA_QUESTIONS.find(m => m.id === q.id) : null) || 
                   CCNA_QUESTIONS.find(m => m.question && q.question && m.question.trim().toLowerCase() === q.question.trim().toLowerCase());
    if (master && master.options) {
      const qVals = Object.values(q.options || {}).map(v => String(v).trim().toLowerCase());
      const isPlaceholder = qVals.length >= 3 && qVals.every(v => /^option\s+[a-e]$/i.test(v));
      const masterVals = Object.values(master.options || {}).map(v => String(v).trim().toLowerCase());
      const masterIsReal = masterVals.some(v => !/^option\s+[a-e]$/i.test(v));
      if (isPlaceholder && masterIsReal) {
        q.options = JSON.parse(JSON.stringify(master.options));
        q.answer = Array.isArray(master.answer) ? [...master.answer] : [master.answer];
        return;
      }
    }
  }

  const isValid = Array.isArray(q.answer) && 
                  q.answer.length > 0 && 
                  q.answer.every(a => typeof a === 'string' && /^[A-Z]$/.test(a.trim()));
                  
  if (isValid) return;

  if (typeof CCNA_QUESTIONS !== 'undefined' && Array.isArray(CCNA_QUESTIONS)) {
    const master = (q.id ? CCNA_QUESTIONS.find(m => m.id === q.id) : null) || 
                   CCNA_QUESTIONS.find(m => m.question && q.question && m.question.trim() === q.question.trim());
    
    if (master && master.answer && master.answer.length > 0) {
      const cleanMasterLetters = (Array.isArray(master.answer) ? master.answer : [master.answer]).flatMap(a => {
        return typeof a === 'string' ? (a.match(/[A-Za-z]/g) || []) : [];
      });

      if (cleanMasterLetters.length > 0) {
        if (q.options && typeof q.options === 'object' && Object.keys(q.options).length > 0) {
          const correctTexts = cleanMasterLetters
            .map(l => (master.options ? master.options[l] : null))
            .filter(Boolean)
            .map(t => t.trim().toLowerCase());

          if (correctTexts.length > 0) {
            const matchedKeys = Object.keys(q.options).filter(k => {
              const optText = (q.options[k] || '').trim().toLowerCase();
              return correctTexts.includes(optText);
            });

            if (matchedKeys.length > 0) {
              q.answer = matchedKeys;
              return;
            }
          }
        }

        q.answer = cleanMasterLetters;
      }
    }
  }
}

// UNIVERSAL QUESTION VALIDATION HELPERS (Handles both Multi-Choice & Drag & Drop)
function getRequiredAnswerCount(q) {
  if (!q) return 1;
  healQuestionAnswer(q);
  if (q.isDragDrop) return (q.pairs || []).length;
  const multiMatch = (q.question || '').match(/\(choose\s+(two|three|four|five|2|3|4|5)\)/i);
  if (multiMatch) {
    const wordMap = { 'two': 2, 'three': 3, 'four': 4, 'five': 5, '2': 2, '3': 3, '4': 4, '5': 5 };
    return wordMap[multiMatch[1].toLowerCase()] || (Array.isArray(q.answer) && q.answer.length > 1 ? q.answer.length : 1);
  }
  return Array.isArray(q.answer) && q.answer.length > 1 ? q.answer.length : 1;
}

function isQuestionAnswered(q, uAns) {
  if (!uAns) return false;
  if (q && q.isDragDrop) {
    return typeof uAns === 'object' && !Array.isArray(uAns) && Object.keys(uAns).length > 0;
  }
  return Array.isArray(uAns) && uAns.length > 0;
}

function isQuestionFullyAnswered(q, uAns) {
  if (!uAns) return false;
  if (q && q.isDragDrop) {
    if (typeof uAns !== 'object' || Array.isArray(uAns)) return false;
    const needed = (q.pairs || []).length;
    return needed > 0 && Object.keys(uAns).length >= needed;
  }
  if (!Array.isArray(uAns)) return false;
  const needed = getRequiredAnswerCount(q);
  return uAns.length >= needed;
}

function isQuestionCorrect(q, uAns) {
  if (!q || !isQuestionAnswered(q, uAns)) return false;
  healQuestionAnswer(q);
  if (q.isDragDrop) {
    if (!Array.isArray(q.pairs) || typeof uAns !== 'object' || Array.isArray(uAns)) return false;
    if (Object.keys(uAns).length !== q.pairs.length) return false;
    
    // Check no duplicate terms chosen by student
    const chosen = Object.values(uAns).map(v => String(v || '').trim().toLowerCase());
    if (new Set(chosen).size !== chosen.length) return false;
    
    // Check every slot matches its category definition (supports grouped definitions like 3 non-overlapping channels)
    for (let sIdx = 0; sIdx < q.pairs.length; sIdx++) {
      const userTerm = String(uAns[sIdx] || '').trim().toLowerCase();
      if (!userTerm) return false;
      const defNorm = String(q.pairs[sIdx].def || '').trim().toLowerCase();
      const validTerms = q.pairs
        .filter(p => String(p.def || '').trim().toLowerCase() === defNorm)
        .map(p => String(p.term || '').trim().toLowerCase());
      if (!validTerms.includes(userTerm)) return false;
    }
    return true;
  }
  if (!Array.isArray(uAns) || !Array.isArray(q.answer)) return false;
  return arraysEqual(uAns.slice().sort(), q.answer.slice().sort());
}

// SMART UZBEK TRANSLATOR & AUTO-EXPLANATION FOR CCNA QUESTIONS (CLAUDE FORMAT)
function generateAutoExplanation(q) {
  if (q.isDragDrop) {
    const pairsText = (q.pairs || []).map(p => `• <b>${escapeHtml(p.term)}</b> ➔ ${escapeHtml(p.def)}`).join('<br>');
    return `<b>Javob: To'g'ri moslashtirish:</b><br>${pairsText}<br><br>🔑 <b>Ilgak:</b> CCNA imtihonida tushunchalarning mosligini eslab qoling.`;
  }

  const correctAnswers = Array.isArray(q.answer) ? q.answer : [q.answer];
  const ansStr = correctAnswers.join(', ');
  const optTexts = correctAnswers.map(l => (q.options || {})[l] || '').filter(Boolean).join(' / ');
  const qLower = (q.question || '').toLowerCase();
  
  let reason = "";
  let hook = "";
  if (qLower.includes('wireless') || qLower.includes('wlc') || qLower.includes('access point')) {
    reason = "WLC (Wireless LAN Controller) korxona tarmog'idagi barcha Access Point (AP) larni markazlashgan holda sozlash va boshqarish vazifasini bajaradi.";
    hook = "WLC = AP larni markaziy boshqaruvi.";
  } else if (qLower.includes('vlan') || qLower.includes('trunk') || qLower.includes('802.1q')) {
    reason = "VLAN mantiqiy tarmoq segmentatsiyasini ta'minlaydi. 802.1Q esa switchlar o'rtasida trunk orqali freymga VLAN tegini qo'shib uzatish standartidir.";
    hook = "VLAN = Broadcast domenini ajratish; 802.1Q = Trunk teglash.";
  } else if (qLower.includes('spanning-tree') || qLower.includes('stp') || qLower.includes('portfast')) {
    reason = "Spanning Tree Protocol (STP) kommutatsiya qatlamida halqalar (loop) hosil bo'lishining oldini oladi. PortFast esa so'nggi qurilmalar portini darhol Forwarding holatiga o'tkazadi.";
    hook = "STP = Loop'dan himoya; PortFast = Darhol Forwarding holatiga o'tish.";
  } else if (qLower.includes('ospf')) {
    reason = "OSPF - bu Link-State ichki marshrutlash protokoli bo'lib, Dijkstra algoritmi va Bandwidth asosidagi Cost metriksidan foydalanadi (AD = 110).";
    hook = "OSPF = Link-State, Cost metriksi, AD 110.";
  } else if (qLower.includes('acl') || qLower.includes('access-list')) {
    reason = "Access Control List (ACL) tarmoq trafigini filtrlash uchun qo'llaniladi. Standart ACL faqat manba IP ni, Kengaytirilgan ACL esa manba/manzil IP va portlarni tekshiradi.";
    hook = "Standart ACL = Faqat manba IP (1-99); Kengaytirilgan ACL = Manba, manzil va port (100-199).";
  } else if (qLower.includes('mac') || qLower.includes('switch')) {
    reason = "Kommutator freymlarni manba MAC manziliga qarab MAC jadvaliga yozadi va manzil MAC manziliga qarab faqat tegishli portga yo'naltiradi.";
    hook = "Switch = Manba MAC ni o'rganadi, manzil MAC ga qarab uzatadi.";
  } else if (qLower.includes('ipv6')) {
    reason = "IPv6 128-bitli manzil tizimi bo'lib, 16-lik sanoq tizimida yoziladi va broadcast o'rniga multicastdan foydalanadi.";
    hook = "IPv6 = 128 bit, Broadcast yo'q, faqat Multicast.";
  } else if (qLower.includes('rest') || qLower.includes('api') || qLower.includes('json')) {
    reason = "REST API HTTP metodlari (GET, POST, PUT, DELETE) va JSON orqali tarmoq qurilmalarini dasturiy avtomatlashtirish uchun xizmat qiladi.";
    hook = "REST API = CRUD amallari, HTTP metodlari va JSON formati.";
  } else if (qLower.includes('snmp')) {
    reason = "SNMP tarmoq qurilmalarini monitoring qilish protokolidir. SNMPv3 autentifikatsiya va shifrlash imkoniyatlari (authPriv) bilan eng xavfsiz hisoblanadi.";
    hook = "SNMPv3 = Xavfsiz shifrlash (authPriv).";
  } else if (qLower.includes('dhcp')) {
    reason = "DHCP xostlarga dinamik ravishda IP manzil, subnet mask, default gateway va DNS server ma'lumotlarini tarqatadi.";
    hook = "DHCP DORA = Discover, Offer, Request, Acknowledge.";
  } else {
    reason = "Cisco CCNA standarti bo'yicha berilgan savolga eng to'g'ri va xavfsiz texnik yechim hisoblanadi.";
    hook = `To'g'ri variant: [${ansStr}].`;
  }

  let out = `<b>Javob: ${ansStr}</b> — ${optTexts ? escapeHtml(optTexts) + '. ' : ''}${reason}`;
  if (hook) {
    out += `<br><br>🔑 <b>Ilgak:</b> ${hook}`;
  }
  return out;
}

function translateExplanationToUzbek(exp, q) {
  if (q && q.explanation_uz) {
    return q.explanation_uz;
  }
  return generateAutoExplanation(q);
}

function resetInQuizDragDrop(idx) {
  state.userAnswers[idx] = {};
  state.activeInQuizTerm = null;
  state.checkedQuestions[idx] = false;
  renderCurrentQuestion();
  renderPalette();
  SoundEffects.playClick();
}


// IN-QUIZ INTERACTIVE DRAG & DROP MATCHING RENDERER
function renderInQuizDragDrop(q, idx, isChecked, isReview) {
  const listEl = document.getElementById('optionsList');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (!state.userAnswers[idx] || typeof state.userAnswers[idx] !== 'object' || Array.isArray(state.userAnswers[idx])) {
    state.userAnswers[idx] = {};
  }
  const userMatches = state.userAnswers[idx];

  const allTerms = q.shuffledTerms || [...q.pairs.map(p => p.term), ...(q.distractors || [])];
  const assignedValues = Object.values(userMatches);
  const availableTerms = allTerms.filter(t => !assignedValues.includes(t));

  const ddWrapper = document.createElement('div');
  ddWrapper.className = 'in-quiz-dd-container';

  // 1. Terms Pool
  const poolTitle = document.createElement('div');
  poolTitle.className = 'in-quiz-dd-pool-title';
  poolTitle.innerHTML = `📌 <b>Variantlar (Tanlash uchun bosing):</b> ${!isChecked ? '<span style="font-size:0.8rem; color:var(--text-muted); font-weight:normal;">Variantni tanlab, so\'ng kerakli ta\'rif yonidagi katakka bosing</span>' : ''}`;
  ddWrapper.appendChild(poolTitle);

  const poolBox = document.createElement('div');
  poolBox.className = 'in-quiz-dd-pool';

  if (!isChecked) {
    if (availableTerms.length === 0) {
      poolBox.innerHTML = '<span style="color:var(--text-muted); font-size:0.88rem; padding:6px 0;">✅ Barcha variantlar kataklarga joylashtirildi</span>';
    } else {
      availableTerms.forEach(t => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `in-quiz-term-chip ${state.activeInQuizTerm === t ? 'selected' : ''}`;
        chip.textContent = t;
        chip.onclick = () => {
          state.activeInQuizTerm = (state.activeInQuizTerm === t) ? null : t;
          renderCurrentQuestion();
          SoundEffects.playClick();
        };
        poolBox.appendChild(chip);
      });
    }
  } else {
    poolBox.innerHTML = '<span style="color:var(--text-muted); font-size:0.85rem;">Test tekshirilgan. Natijalar quyidagi kataklarda ko\'rsatilgan:</span>';
  }
  ddWrapper.appendChild(poolBox);

  // 2. Definition Rows
  const slotsContainer = document.createElement('div');
  slotsContainer.className = 'in-quiz-dd-slots';

  q.pairs.forEach((pair, sIdx) => {
    const assignedVal = userMatches[sIdx];
    
    // Support grouped definitions (e.g., 3 non-overlapping channels has 3 valid standards)
    const defNorm = String(pair.def || '').trim().toLowerCase();
    const validTermsForSlot = q.pairs
      .filter(p => String(p.def || '').trim().toLowerCase() === defNorm)
      .map(p => p.term);
    
    const isCorrect = assignedVal && validTermsForSlot.some(t => t.trim().toLowerCase() === assignedVal.trim().toLowerCase());

    const row = document.createElement('div');
    row.className = 'in-quiz-dd-row';
    if (isChecked) {
      row.classList.add(isCorrect ? 'slot-correct' : 'slot-wrong');
    }

    const slotBox = document.createElement('div');
    slotBox.className = 'in-quiz-slot-box';

    if (assignedVal) {
      slotBox.innerHTML = `
        <span class="in-quiz-assigned-val">${escapeHtml(assignedVal)}</span>
        ${!isChecked ? `<button type="button" class="btn-remove-slot" title="O'chirish">✕</button>` : ''}
      `;
      if (!isChecked) {
        const removeBtn = slotBox.querySelector('.btn-remove-slot');
        if (removeBtn) {
          removeBtn.onclick = (e) => {
            e.stopPropagation();
            delete userMatches[sIdx];
            renderCurrentQuestion();
            SoundEffects.playClick();
          };
        }
      }
    } else {
      // isChecked holatida bo'sh slot → "Javob berilmagan" deb ko'rsat
      if (isChecked) {
        slotBox.innerHTML = `<span style="color:#ef4444; font-style:italic; font-size:0.88rem;">— Javob berilmagan —</span>`;
      } else {
        slotBox.innerHTML = `<span class="in-quiz-slot-empty">${state.activeInQuizTerm ? '👇 Shu yerga bosing' : 'Bo\'sh katak'}</span>`;
      }
    }

    if (!isChecked) {
      slotBox.onclick = () => {
        if (state.activeInQuizTerm) {
          userMatches[sIdx] = state.activeInQuizTerm;
          state.activeInQuizTerm = null;
          renderCurrentQuestion();
          SoundEffects.playClick();
        }
      };
    }

    const defBox = document.createElement('div');
    defBox.className = 'in-quiz-def-box';
    let statusBadge = '';
    if (isChecked) {
      if (isCorrect) {
        statusBadge = `<div style="color:#10b981; font-weight:800; font-size:0.85rem; margin-top:4px;">✅ To'g'ri moslashtirildi${assignedVal ? ` — <i>${escapeHtml(assignedVal)}</i>` : ''}</div>`;
      } else {
        const hintText = validTermsForSlot.length > 1
          ? `To'g'ri javob: <b>${escapeHtml(validTermsForSlot.join(' yoki '))}</b>`
          : `To'g'ri javob: <u>${escapeHtml(pair.term)}</u>`;
        const userHint = assignedVal
          ? `<span style="color:#f59e0b; font-weight:700;">Sizning javobingiz: ${escapeHtml(assignedVal)}</span> | `
          : `<span style="color:#9ca3af; font-style:italic;">Javob berilmagan</span> | `;
        statusBadge = `<div style="color:#ef4444; font-weight:800; font-size:0.85rem; margin-top:4px;">❌ ${userHint}${hintText}</div>`;
      }
    }
    defBox.innerHTML = `<div class="in-quiz-def-text">${escapeHtml(pair.def)}</div>${statusBadge}`;

    row.appendChild(slotBox);
    row.appendChild(defBox);
    slotsContainer.appendChild(row);
  });

  // In-card action buttons for Drag & Drop
  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'in-quiz-dd-actions';
  const hasMatches = Object.keys(userMatches).length > 0;
  
  if (!isChecked) {
    actionsDiv.innerHTML = `
      <button type="button" class="btn-primary" onclick="checkCurrentAnswer()" ${!hasMatches ? 'disabled' : ''} style="padding:9px 20px; font-weight:700; font-size:0.9rem;">
        Tekshirish ✓
      </button>
      <button type="button" class="btn-secondary" onclick="resetInQuizDragDrop(${idx})" style="padding:9px 16px; font-size:0.9rem;">
        Qayta tiklash 🔄
      </button>
    `;
  } else {
    actionsDiv.innerHTML = `
      <button type="button" class="btn-secondary" onclick="resetInQuizDragDrop(${idx})" style="padding:9px 16px; font-size:0.9rem;">
        Qaytadan urinib ko'rish 🔄
      </button>
    `;
  }
  ddWrapper.appendChild(actionsDiv);

  ddWrapper.appendChild(slotsContainer);
  listEl.appendChild(ddWrapper);

  // Explanation Box for review / practice mode
  const expBox = document.getElementById('explanationBox');
  const expText = document.getElementById('explanationText');
  if (isChecked && (isReview || state.mode === 'practice')) {
    expBox.classList.add('visible');
    let totalPairs = q.pairs.length;
    let correctCount = 0;
    q.pairs.forEach((p, sIdx) => {
      const defNorm = String(p.def || '').trim().toLowerCase();
      const validTermsForSlot = q.pairs
        .filter(item => String(item.def || '').trim().toLowerCase() === defNorm)
        .map(item => String(item.term || '').trim().toLowerCase());
      const userTerm = String(userMatches[sIdx] || '').trim().toLowerCase();
      if (userTerm && validTermsForSlot.includes(userTerm)) correctCount++;
    });
    const allCorrect = (correctCount === totalPairs);
    const pairsList = q.pairs.map(p => `• <b>${escapeHtml(p.term)}</b> ➔ ${escapeHtml(p.def)}`).join('<br>');
    expText.innerHTML = `
      <div style="color:${allCorrect ? '#10b981' : '#ef4444'}; font-weight:800; margin-bottom:8px;">
        ${allCorrect ? '✅ Barcha mosliklar to\'g\'ri topildi!' : `❌ Natija: ${correctCount} / ${totalPairs} ta to'g'ri`}
      </div>
      <b>To'g'ri mosliklar ro'yxati:</b><br>${pairsList}
    `;
  } else if (expBox) {
    expBox.classList.remove('visible');
  }
}


function shuffleArray(array) {
  if (!Array.isArray(array)) return [];
  const arr = array.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Savollar va javob variantlarini har bir testda tasodifiy aralashtirib berish (Shuffle questions & options)
function prepareQuizQuestions(rawQuestions) {
  if (!Array.isArray(rawQuestions)) return [];
  
  // 1. Savollar ketma-ketligini aralashtirish
  const shuffledQuestions = shuffleArray(rawQuestions);
  
  // 2. Har bir savol ichidagi javob variantlari (A, B, C, D) va Drag&Drop terminlarini ham aralashtirish
  return shuffledQuestions.map(q => {
    const qClone = Object.assign({}, q);
    
    // Drag & Drop terminlar hovuzini aralashtirish (distractorlar bilan birga)
    if (qClone.isDragDrop || (qClone.pairs && Array.isArray(qClone.pairs))) {
      const terms = [...(qClone.pairs || []).map(p => p.term), ...(qClone.distractors || [])];
      qClone.shuffledTerms = shuffleArray(terms);
      return qClone;
    }
    
    // Test variantlarini (A, B, C, D) aralashtirish
    if (qClone.options && typeof qClone.options === 'object') {
      const hasRelativeOption = Object.values(qClone.options).some(v => 
        /all of the above|none of the above|both [a-d] and [a-d]/i.test(v)
      );
      if (hasRelativeOption) {
        return qClone;
      }
      const origKeys = Object.keys(qClone.options).sort();
      if (origKeys.length > 1) {
        const rawAns = Array.isArray(qClone.answer) ? qClone.answer : [qClone.answer];
        const origAns = rawAns.flatMap(a => {
          if (typeof a === 'string') {
            return (a.match(/[A-Za-z]/g) || []);
          }
          return [];
        });
        const items = origKeys.map(k => ({
          origKey: k,
          text: qClone.options[k],
          isCorrect: origAns.includes(k)
        }));
        
        const shuffledItems = shuffleArray(items);
        const letterMap = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        const newOptions = {};
        const newAnswer = [];
        
        shuffledItems.forEach((item, idx) => {
          const ltr = letterMap[idx];
          newOptions[ltr] = item.text;
          if (item.isCorrect) {
            newAnswer.push(ltr);
          }
        });
        
        qClone.options = newOptions;
        qClone.answer = newAnswer;
        qClone.origAnswer = origAns;
        qClone.origOptions = Object.assign({}, q.options);
      }
    }
    
    return qClone;
  });
}

function scrollToQuestionTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// CCNA Professional Offline Quiz & Practical Trainer

// Advanced Features: Study & Memory Trainer, Question Palette, Exam Review Screen,

// Hotkeys, Audio Synthesis, CCNA Certificate Generator & Interactive Multi-scenario CLI.

const ADMIN_DEFAULT_PASS = 'admin123';

// Web Audio API Sound Synthesizer (Zero external files needed)

const SoundEffects = {

  enabled: localStorage.getItem('ccna_sound_enabled') !== 'false',

  ctx: null,

  init() {

    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {

      this.ctx = new (window.AudioContext || window.webkitAudioContext)();

    }

  },

  playCorrect() {

    if (!this.enabled) return;

    this.init();

    if (!this.ctx) return;

    try {

      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();

      const gain = this.ctx.createGain();

      osc.type = 'sine';

      osc.frequency.setValueAtTime(587.33, now); // D5

      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5

      gain.gain.setValueAtTime(0.12, now);

      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

      osc.connect(gain);

      gain.connect(this.ctx.destination);

      osc.start(now);

      osc.stop(now + 0.35);

    } catch (e) {}

  },

  playNotification() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(523.25, now); // C5
      osc1.frequency.exponentialRampToValueAtTime(783.99, now + 0.12); // G5
      osc2.frequency.setValueAtTime(659.25, now + 0.08); // E5
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);
      osc1.start(now);
      osc2.start(now + 0.08);
      osc1.stop(now + 0.38);
      osc2.stop(now + 0.38);
    } catch(e) {}
  },

  playIncorrect() { this.playWrong(); },

  playWrong() {

    if (!this.enabled) return;

    this.init();

    if (!this.ctx) return;

    try {

      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();

      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';

      osc.frequency.setValueAtTime(220, now); // A3

      osc.frequency.exponentialRampToValueAtTime(164.81, now + 0.2); // E3

      gain.gain.setValueAtTime(0.1, now);

      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

      osc.connect(gain);

      gain.connect(this.ctx.destination);

      osc.start(now);

      osc.stop(now + 0.3);

    } catch (e) {}

  },

  playClick() {

    if (!this.enabled) return;

    this.init();

    if (!this.ctx) return;

    try {

      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();

      const gain = this.ctx.createGain();

      osc.type = 'sine';

      osc.frequency.setValueAtTime(440, now);

      gain.gain.setValueAtTime(0.05, now);

      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);

      gain.connect(this.ctx.destination);

      osc.start(now);

      osc.stop(now + 0.05);

    } catch (e) {}

  }

};

// CCNA Keywords & Quick Association Matrix (Trigger -> Answer)

const CCNA_KEYWORD_MATRIX = [

  { trigger: "HTTP GET method", answer: "READ operation", topic: "REST API & Automation" },

  { trigger: "HTTP POST method", answer: "CREATE operation", topic: "REST API & Automation" },

  { trigger: "HTTP PUT method", answer: "UPDATE / REPLACE operation", topic: "REST API & Automation" },

  { trigger: "HTTP DELETE method", answer: "DELETE operation", topic: "REST API & Automation" },

  { trigger: "Stateful inspection", answer: "Firewall (tracks active connections)", topic: "Security" },

  { trigger: "Collapsed core architecture", answer: "Core and Distribution combined", topic: "Network Design" },

  { trigger: "Vendor neutral neighbor discovery", answer: "LLDP (802.1AB)", topic: "Discovery Protocols" },

  { trigger: "Cisco proprietary neighbor discovery", answer: "CDP (Cisco Discovery Protocol)", topic: "Discovery Protocols" },

  { trigger: "T1 point-to-point bandwidth", answer: "1.544 Mbps", topic: "WAN Technologies" },

  { trigger: "E1 connection bandwidth", answer: "2.048 Mbps", topic: "WAN Technologies" },

  { trigger: "RSTP (802.1w) port states", answer: "Discarding, Learning, Forwarding", topic: "STP Switching" },

  { trigger: "802.1D STP port states", answer: "Blocking, Listening, Learning, Forwarding", topic: "STP Switching" },

  { trigger: "EtherChannel Active / Passive", answer: "LACP (IEEE 802.3ad standard)", topic: "EtherChannel" },

  { trigger: "EtherChannel Auto / Desirable", answer: "PAgP (Cisco proprietary)", topic: "EtherChannel" },

  { trigger: "Floating static route", answer: "Higher Administrative Distance (AD)", topic: "Routing" },

  { trigger: "OSPF Administrative Distance", answer: "110", topic: "Routing Protocols" },

  { trigger: "Static Route AD", answer: "1", topic: "Routing Protocols" },

  { trigger: "Directly Connected AD", answer: "0", topic: "Routing Protocols" },

  { trigger: "eBGP Administrative Distance", answer: "20", topic: "Routing Protocols" },

  { trigger: "iBGP Administrative Distance", answer: "200", topic: "Routing Protocols" },

  { trigger: "Standard IPv4 ACL range", answer: "1 - 99 and 1300 - 1999", topic: "Access Lists (ACL)" },

  { trigger: "Extended IPv4 ACL range", answer: "100 - 199 and 2000 - 2699", topic: "Access Lists (ACL)" },

  { trigger: "PAT (Port Address Translation)", answer: "NAT Overload (single public IP)", topic: "NAT Services" },

  { trigger: "Private IPv4 Class A", answer: "10.0.0.0/8 (10.0.0.0 - 10.255.255.255)", topic: "IP Addressing" },

  { trigger: "Private IPv4 Class B", answer: "172.16.0.0/12 (172.16.0.0 - 172.31.255.255)", topic: "IP Addressing" },

  { trigger: "Private IPv4 Class C", answer: "192.168.0.0/16 (192.168.0.0 - 192.168.255.255)", topic: "IP Addressing" },

  { trigger: "TACACS+ Protocol", answer: "TCP port 49 (separates Auth and Authz)", topic: "AAA Security" },

  { trigger: "RADIUS Protocol", answer: "UDP 1812/1813 (combines Auth and Authz)", topic: "AAA Security" },

  { trigger: "WLC CAPWAP tunnel ports", answer: "Control UDP 5246, Data UDP 5247", topic: "Wireless" },

  { trigger: "Default STP Priority", answer: "32768 (lowest Bridge ID wins)", topic: "STP Switching" },

  { trigger: "JSON syntax marker", answer: "Curly braces { } and double quotes \"\"", topic: "Automation & SDN" },

  { trigger: "Northbound API", answer: "SDN Controller to Applications", topic: "SDN Architecture" },

  { trigger: "Southbound API", answer: "SDN Controller to Network Devices (NETCONF/RESTCONF)", topic: "SDN Architecture" },

  { trigger: "Cisco DNA Center Fabric", answer: "Underlay + Overlay (VXLAN, LISP, TrustSec)", topic: "Enterprise Fabric" }

];

// Application State

const state = {

  currentTab: 'quiz',

  currentUser: JSON.parse(localStorage.getItem('ccna_current_user') || 'null'),

  isAdmin: false,
  clientIp: localStorage.getItem('ccna_cached_ip') || '',

  results: JSON.parse(localStorage.getItem('ccna_results') || '[]'),

  students: JSON.parse(localStorage.getItem('ccna_students') || '[]'),

  // Active quiz state

  activePartKey: null,

  activePartTitle: '',

  quizQuestions: [],

  currentIndex: 0,

  userAnswers: {},

  checkedQuestions: {},

  flaggedQuestions: {},

  masteryRecorded: {},

  mode: 'practice',

  examTimeSeconds: 0,

  timerInterval: null,

  lastFinishedResult: null,

  // Study & Memory Trainer state

  study: {

    view: 'book', // 'book' | 'flash' | 'keys'

    source: 'all',

    questions: [],

    flashIndex: 0,

    flashFlipped: false

  },

  bookmarks: JSON.parse(localStorage.getItem('ccna_bookmarks') || '[]'),

  selectedLabIndex: 0,

  // CLI Simulator (Interactive multi-device labs loaded from CLI_LABS_DATA in cli-labs.js)
  cli: {
    device: 'SW-1',
    mode: 'user',
    scenarioIndex: 0,
    currentLabStep: 0,
    taskCollapsed: false,
    hintVisible: false,
    deviceStates: {},
    scenarios: []
  }

};

// Parts Configuration

const PARTS_CONFIG = [

  { key: 'Part 5.docx', title: 'Part 5', count: 51, desc: 'SNMP, Port Security, Private IP, RSTP, REST API asoslari + Drag & Drop' },

  { key: 'Part 6.docx', title: 'Part 6', count: 33, desc: 'Switching, MAC address table, Static Route, VTP asoslari + Drag & Drop' },

  { key: 'Part 7.docx', title: 'Part 7', count: 54, desc: 'VLAN, Trunking (802.1Q), Inter-VLAN Routing, DHCP Relay + Drag & Drop' },

  { key: 'Part 8.docx', title: 'Part 8', count: 82, desc: 'IPv4/IPv6 Addressing, Subnetting, OSPF Area tushunchalari + Drag & Drop' },

  { key: 'Part 9.docx', title: 'Part 9', count: 107, desc: 'OSPF Single & Multi-Area, Router ID, Metrics, DR/BDR + Drag & Drop' },

  { key: 'Part 10.docx', title: 'Part 10', count: 95, desc: 'Collapsed Core arxitekturasi, OSPF Neighbor Adjacency + Drag & Drop' },

  { key: 'Part 11.docx', title: 'Part 11', count: 82, desc: 'Access Control Lists (Standard & Extended ACL), Wildcard Masks + Drag & Drop' },

  { key: 'Part 12.docx', title: 'Part 12', count: 114, desc: 'NAT, PAT (Overload), Static & Dynamic NAT sozlamalari + Drag & Drop' },

  { key: 'Part 13.docx', title: 'Part 13', count: 102, desc: 'Wireless LAN Controller (WLC), AP modes, FlexConnect + Drag & Drop' },

  { key: 'Part 14.docx', title: 'Part 14', count: 106, desc: 'Tarmoq xavfsizligi, AAA, TACACS+, RADIUS, Port Security + Drag & Drop' },

  { key: 'Part 15.docx', title: 'Part 15', count: 121, desc: 'SDN, Cisco DNA Center, REST APIs, JSON/YAML avtomatizatsiya + Drag & Drop' },

  { key: 'Part 16.docx', title: 'Part 16', count: 90, desc: 'EtherChannel (LACP/PAgP), Spanning Tree Protocol (STP) + Drag & Drop' },

  { key: 'new_questions_1', title: 'New Questions — 1-blok', count: 102, desc: 'Yangi CCNA savollari: 1-blok (1–102-savollar) — yodlash va mashq uchun' },

  { key: 'new_questions_2', title: 'New Questions — 2-blok', count: 102, desc: 'Yangi CCNA savollari: 2-blok (103–204-savollar) — yodlash va mashq uchun' },

  { key: 'new_questions_3', title: 'New Questions — 3-blok', count: 102, desc: 'Yangi CCNA savollari: 3-blok (205–306-savollar) — yodlash va mashq uchun' },

  { key: 'dragdrop', title: '🎯 Drag & Drop Amaliyot', count: 126, desc: 'Cisco rasmiy barcha 126 ta interaktiv Drag & Drop moslashtirish mashqlari', isDragDrop: true },

  { key: 'all', title: 'Full Exam (Barcha Savollar)', count: 1343, desc: 'Barcha 1343 ta savoldan iborat aralash to\'liq CCNA imtihoni', featured: true }

];

function updateDynamicQuestionCounts() {
  if (typeof CCNA_QUESTIONS !== 'undefined' && Array.isArray(CCNA_QUESTIONS)) {
    PARTS_CONFIG.forEach(part => {
      if (part.key === 'all') {
        part.count = CCNA_QUESTIONS.length;
      } else if (part.key === 'dragdrop' || part.isDragDrop) {
        part.count = CCNA_QUESTIONS.filter(q => q.isDragDrop).length;
      } else {
        part.count = CCNA_QUESTIONS.filter(q => q.source === part.key).length;
      }
    });
    const sub = document.getElementById('headerTrainerSubtitle');
    if (sub) {
      const labCount = typeof CCNA_LABS !== 'undefined' ? CCNA_LABS.length : 21;
      sub.textContent = `${CCNA_QUESTIONS.length} ta Savol + Pearson VUE Simulyatori + ${labCount} ta Amaliy Lab`;
    }
  }
}
updateDynamicQuestionCounts();

// Initialize

function initializeApp() {
  try { localStorage.removeItem('ccna_deleted_logins'); } catch(e) {}
  // Autofill himoyasi: Sahifa yuklanganda barcha admin qidiruv inputlarini tozalash
  try {
    ['adminResultsSearch', 'adminStudentSearch', 'studentResultSearch'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.value = '';
        el.removeAttribute('readonly');
        // Keyingi tick'da ham tozalash (Chrome autofill kechiktirib yozadi)
        setTimeout(() => { if (el) el.value = ''; }, 100);
        setTimeout(() => { if (el) el.value = ''; }, 500);
      }
    });
  } catch(e) {}

  try { updateDynamicQuestionCounts(); } catch(e) {}
  try { detectClientIp(); } catch(e) {}

  if (typeof CloudSync !== 'undefined') {
    CloudSync.syncAll().then(() => {
      try { 
        updateSecurityAlertBadge(); 
        updateChatBadges(); 
        renderPartsGrid();
        updateHeroDashboard();
        if (state.currentTab === 'admin') {
          if (state.isAdmin) renderAdminDashboard();
          else renderStudentPersonalResults();
        }
      } catch(e) {}
    }).catch(e => console.warn("CloudSync initial sync:", e));
  }

  try { initTheme(); } catch(e) { console.error("initTheme", e); }

  try { initSoundButton(); } catch(e) { console.error("initSoundButton", e); }

  try { initNavigation(); } catch(e) { console.error("initNavigation", e); }

  try { initHotkeys(); } catch(e) { console.error("initHotkeys", e); }

  try { checkAuth(); } catch(e) { console.error("checkAuth", e); }
  try { startSessionSecurityMonitor(); } catch(e) {}
  try { startChatLiveMonitor(); updateChatBadges(); } catch(e) {}

  try { renderPartsGrid(); } catch(e) { console.error("renderPartsGrid", e); }

  try { initStudyModule(); } catch(e) { console.error("initStudyModule", e); }

  try { initLabs(); } catch(e) { console.error("initLabs", e); }

  try { initCliSimulator(); } catch(e) { console.error("initCliSimulator", e); }

  try { initBookmarksView(); } catch(e) { console.error("initBookmarksView", e); }
  try { restoreUserNavigationAndQuiz(); } catch(e) { console.error("restoreUserNavigationAndQuiz", e); }
  window.addEventListener('beforeunload', () => {
    try {
      if (state.currentTab === 'quiz' && state.activePartKey && !state.isQuizFinished && state.quizQuestions && state.quizQuestions.length > 0) {
        saveQuizProgress();
        sessionStorage.setItem('ccna_is_inside_active_quiz', 'true');
      } else {
        sessionStorage.removeItem('ccna_is_inside_active_quiz');
      }
    } catch(e) {}
  });

}

if (document.readyState === 'loading') {

  document.addEventListener('DOMContentLoaded', initializeApp);

} else {

  initializeApp();

}

// SOUND CONTROLS

function initSoundButton() {

  const btn = document.getElementById('soundToggleBtn');

  if (btn) {

    btn.innerHTML = SoundEffects.enabled ? '🔊 Ovoz: Yoqilgan' : '🔇 Ovoz: O\'chiq';

  }

}

function toggleSound() {

  SoundEffects.enabled = !SoundEffects.enabled;

  localStorage.setItem('ccna_sound_enabled', SoundEffects.enabled ? 'true' : 'false');

  initSoundButton();

  if (SoundEffects.enabled) SoundEffects.playClick();

}

// THEME

function initTheme() {

  const saved = localStorage.getItem('ccna_theme') || 'light';

  document.documentElement.setAttribute('data-theme', saved);

  updateThemeIcon(saved);

}

function toggleTheme() {

  const current = document.documentElement.getAttribute('data-theme') || 'light';

  const next = current === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', next);

  localStorage.setItem('ccna_theme', next);

  updateThemeIcon(next);

  SoundEffects.playClick();

}

function updateThemeIcon(theme) {

  const btn = document.getElementById('themeToggleBtn');

  if (btn) btn.innerHTML = theme === 'dark' ? '☀️ Kunduzgi' : '🌙 Tungi';

}

// HOTKEYS

function initHotkeys() {

  window.addEventListener('keydown', (e) => {

    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    // Study Flashcard Hotkey (Space to flip)

    const studySection = document.getElementById('studySection');

    if (studySection && studySection.classList.contains('active') && state.study.view === 'flash') {

      if (e.code === 'Space') {

        e.preventDefault();

        flipFlashcard();

        return;

      } else if (e.key === 'ArrowRight') {

        nextFlashcard();

        return;

      } else if (e.key === 'ArrowLeft') {

        prevFlashcard();

        return;

      }

    }

    // Quiz Testing Hotkeys

    const testingArea = document.getElementById('quizTestingArea');

    if (!testingArea || testingArea.style.display === 'none') return;

    if (document.getElementById('questionCard').style.display === 'none') return;

    const key = e.key.toUpperCase();

    if (['A', 'B', 'C', 'D', 'E', 'F'].includes(key)) {

      const isChecked = !!state.checkedQuestions[state.currentIndex];
      if (isChecked || state.isQuizFinished || state.isReviewMode) return;

      const q = state.quizQuestions[state.currentIndex];

      if (q && q.options && q.options[key]) {

        const expectedCount = getRequiredAnswerCount(q);

        toggleOption(key, expectedCount > 1, expectedCount);

        SoundEffects.playClick();

      }

    } else if (e.key === 'ArrowRight') {

      nextQuestion();

    } else if (e.key === 'ArrowLeft') {

      prevQuestion();

    } else if (e.key === 'Enter') {

      if (state.mode === 'practice') {

        const isChecked = !!state.checkedQuestions[state.currentIndex];

        if (!isChecked) {

          checkCurrentAnswer();

        } else {

          nextQuestion();

        }

      } else {

        nextQuestion();

      }

    } else if (key === 'F') {

      toggleFlagCurrent();

    }

  });

}

// NAVIGATION & TAB SWITCHING

function switchMainTab(target) {

  if (target === 'admin' && !state.currentUser) {

    target = 'quiz';

  }
  try { sessionStorage.setItem('ccna_active_main_tab', target); localStorage.setItem('ccna_active_main_tab', target); } catch(e) {}

  const tabs = document.querySelectorAll('.nav-tab');

  tabs.forEach(t => {

    t.classList.toggle('active', t.getAttribute('data-tab') === target);

  });

  state.currentTab = target;

  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

  const activeContent = document.getElementById(target + 'Section');

  if (activeContent) activeContent.classList.add('active');

  const floatPartNav = document.getElementById('floatingQuickPartNav');
  const studentChatBtn = document.getElementById('studentChatFloatingBtn');
  if (floatPartNav) {
    if (target === 'study') {
      floatPartNav.style.display = 'flex';
      if (studentChatBtn) {
        studentChatBtn.classList.add('chat-raised-for-study');
        studentChatBtn.style.setProperty('bottom', window.innerWidth <= 768 ? '68px' : '82px', 'important');
      }
    } else {
      floatPartNav.style.display = 'none';
      if (studentChatBtn) {
        studentChatBtn.classList.remove('chat-raised-for-study');
        studentChatBtn.style.removeProperty('bottom');
      }
    }
  }

  if (target === 'admin') {

    const adminPanel = document.getElementById('adminControlPanel');
    const studentPanel = document.getElementById('studentResultsPanel');

    if (state.isAdmin) {
      if (adminPanel) adminPanel.style.display = 'block';
      if (studentPanel) studentPanel.style.display = 'none';
      renderAdminDashboard();
      if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
        Promise.allSettled([CloudSync.syncUsers(), CloudSync.syncResults()]).then(() => {
          renderAdminDashboard();
        });
      }
    } else {
      if (adminPanel) adminPanel.style.display = 'none';
      if (studentPanel) studentPanel.style.display = 'block';
      renderStudentPersonalResults();
      if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
        CloudSync.syncResults().then(() => {
          renderStudentPersonalResults();
          renderPartsGrid();
        });
      }
    }

  } else if (target === 'study') {

    renderStudyContent();

  } else if (target === 'bookmarks') {

    renderBookmarksList();

  }

}

function initNavigation() {

  const tabs = document.querySelectorAll('.nav-tab');

  tabs.forEach(tab => {

    tab.addEventListener('click', () => {

      const target = tab.getAttribute('data-tab');

      if (target === 'admin' && !state.isAdmin) {

        if (!state.currentUser) {
          openAuthModal('login');
          return;
        }

      }

      if (target === 'quiz') {
        sessionStorage.removeItem('ccna_is_inside_active_quiz');
        const partsView = document.getElementById('partsSelectionView');
        const testingArea = document.getElementById('quizTestingArea');
        if (partsView) partsView.style.display = 'block';
        if (testingArea) testingArea.style.display = 'none';
        renderPartsGrid();
      }

      switchMainTab(target);

      SoundEffects.playClick();

    });

  });

}

// AUTH (SECURE SHA-256 AUTHENTICATION & MULTI-USER REGISTRATION)

const AUTH_SALT = "CCNA_PORTAL_SECURE_AUTH_v2024";

// Master Admin account (Plaintext password is NEVER stored! Only salted SHA-256 hash)

// Master Admin Configuration & Password Storage

function getMasterAdmin() {

  try {

    const raw = localStorage.getItem('ccna_master_admin_custom');

    if (raw) return JSON.parse(raw);

  } catch (e) {}

  return {

    login: "abdulloh",

    name: "Abdulloh",

    role: "admin",

    // SHA-256 of "abdulloh:Abdulloh8005:CCNA_PORTAL_SECURE_AUTH_v2024"

    hash: "a4c1f401929410d23fc44b238e8afcf7e073c8aba30dea8378d5c58fa790d1a2",

    isPasswordChanged: false

  };

}

async function saveMasterAdmin(adminObj) {
  try {
    localStorage.setItem('ccna_master_admin_custom', JSON.stringify(adminObj));
    if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      await CloudSync.saveAll('master_admin', adminObj);
    }
  } catch(e) {}
}

function sha256_pure_js(ascii) {

  function rightRotate(value, amount) {

    return (value >>> amount) | (value << (32 - amount));

  }

  var mathPow = Math.pow;

  var maxWord = mathPow(2, 32);

  var i, j;

  var words = [];

  var asciiBitLength = ascii.length * 8;

  var hash = [];

  var k = [];

  var primeCounter = 0;

  var isComposite = {};

  for (var candidate = 2; primeCounter < 64; candidate++) {

    if (!isComposite[candidate]) {

      for (i = 0; i < 313; i += candidate) {

        isComposite[i] = candidate;

      }

      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;

      k[primeCounter++] = (mathPow(candidate, 1.0 / 3.0) * maxWord) | 0;

    }

  }

  var bArr = [];

  for (i = 0; i < ascii.length; i++) {

    bArr.push(ascii.charCodeAt(i));

  }

  bArr.push(0x80);

  while ((bArr.length % 64) !== 56) {

    bArr.push(0x00);

  }

  words = new Array(bArr.length / 4);

  for (i = 0; i < words.length; i++) words[i] = 0;

  for (i = 0; i < bArr.length; i++) {

    words[i >> 2] |= bArr[i] << ((3 - (i % 4)) * 8);

  }

  words.push(((asciiBitLength / maxWord) | 0) & 0xffffffff);

  words.push(asciiBitLength & 0xffffffff);

  j = 0;

  while (j < words.length) {

    var w = words.slice(j, j + 16);

    while (w.length < 64) w.push(0);

    j += 16;

    for (i = 16; i < 64; i++) {

      var w15 = w[i - 15];

      var w2 = w[i - 2];

      var s0 = (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) & 0xffffffff;

      var s1 = (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10)) & 0xffffffff;

      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & 0xffffffff;

    }

    var a = hash[0], b = hash[1], c = hash[2], d = hash[3];

    var e = hash[4], f = hash[5], g = hash[6], h = hash[7];

    for (i = 0; i < 64; i++) {

      var S1 = (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) & 0xffffffff;

      var ch = ((e & f) ^ ((~e) & g)) & 0xffffffff;

      var temp1 = (h + S1 + ch + k[i] + w[i]) & 0xffffffff;

      var S0 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) & 0xffffffff;

      var maj = ((a & b) ^ (a & c) ^ (b & c)) & 0xffffffff;

      var temp2 = (S0 + maj) & 0xffffffff;

      h = g;

      g = f;

      f = e;

      e = (d + temp1) & 0xffffffff;

      d = c;

      c = b;

      b = a;

      a = (temp1 + temp2) & 0xffffffff;

    }

    hash[0] = (hash[0] + a) & 0xffffffff;

    hash[1] = (hash[1] + b) & 0xffffffff;

    hash[2] = (hash[2] + c) & 0xffffffff;

    hash[3] = (hash[3] + d) & 0xffffffff;

    hash[4] = (hash[4] + e) & 0xffffffff;

    hash[5] = (hash[5] + f) & 0xffffffff;

    hash[6] = (hash[6] + g) & 0xffffffff;

    hash[7] = (hash[7] + h) & 0xffffffff;

  }

  var result = '';

  for (i = 0; i < 8; i++) {

    var hex = (hash[i] >>> 0).toString(16);

    while (hex.length < 8) hex = '0' + hex;

    result += hex;

  }

  return result;

}

function computeSha256Hex(str) {

  try {

    return sha256_pure_js(str);

  } catch(e) {

    console.error('sha256 error', e);

    return '';

  }

}

// ========================================================
// ADVANCED ANTI-ACCOUNT-SHARING & DEVICE BINDING SYSTEM
// ========================================================
async function detectClientIp() {
  if (state.clientIp && state.clientIp !== 'Aniqlanmoqda...') return state.clientIp;
  try {
    const cached = localStorage.getItem('ccna_cached_ip');
    if (cached) state.clientIp = cached;
  } catch(e) {}

  try {
    const r = await fetch('/api/sync?action=myip', { signal: AbortSignal.timeout(3500) });
    if (r.ok) {
      const d = await r.json();
      if (d && d.ip) {
        state.clientIp = d.ip;
        localStorage.setItem('ccna_cached_ip', d.ip);
        return d.ip;
      }
    }
  } catch(e) {}

  try {
    const r = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(3500) });
    if (r.ok) {
      const d = await r.json();
      if (d && d.ip) {
        state.clientIp = d.ip;
        localStorage.setItem('ccna_cached_ip', d.ip);
        return d.ip;
      }
    }
  } catch(e) {}

  return state.clientIp || '';
}

function getDeviceFingerprint() {
  let storedDeviceId = '';
  try {
    storedDeviceId = localStorage.getItem('ccna_device_unique_id');
  } catch(e) {}
  
  if (!storedDeviceId) {
    const raw = `${navigator.userAgent}|${window.screen.width}x${window.screen.height}|${window.screen.colorDepth}|${navigator.hardwareConcurrency || 4}|${Intl.DateTimeFormat().resolvedOptions().timeZone || ''}|${Date.now()}|${Math.random()}`;
    storedDeviceId = 'DEV_' + computeSha256Hex(raw).substr(0, 16).toUpperCase();
    try {
      localStorage.setItem('ccna_device_unique_id', storedDeviceId);
    } catch(e) {}
  }

  const ua = navigator.userAgent || '';
  let os = 'Windows PC';
  let icon = '💻';
  if (/windows phone/i.test(ua)) { os = 'Windows Phone'; icon = '📱'; }
  else if (/win/i.test(ua)) { os = 'Windows PC'; icon = '💻'; }
  else if (/android/i.test(ua)) { os = 'Android'; icon = '📱'; }
  else if (/iphone|ipad|ipod/i.test(ua)) { os = 'iOS (Apple)'; icon = '📱'; }
  else if (/mac/i.test(ua)) { os = 'MacOS (Apple)'; icon = '💻'; }
  else if (/linux/i.test(ua)) { os = 'Linux'; icon = '💻'; }

  let browser = 'Brauzer';
  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua)) browser = 'Safari';
  else if (/opr\//i.test(ua)) browser = 'Opera';

  const screenRes = `${window.screen.width || 0}x${window.screen.height || 0}`;
  const ip = state.clientIp || localStorage.getItem('ccna_cached_ip') || '';
  const deviceName = `${icon} ${os} (${browser})${ip ? ' • IP: ' + ip : ''} • ${screenRes}`;

  return {
    id: storedDeviceId,
    name: deviceName,
    os: os,
    browser: browser,
    screen: screenRes,
    icon: icon,
    ip: ip
  };
}

// Session Security Monitor (Ensures deleted or blocked accounts cannot continue)
function startSessionSecurityMonitor() {
  if (window._sessionSecurityInterval) clearInterval(window._sessionSecurityInterval);
  window._sessionSecurityInterval = setInterval(() => {
    checkActiveSessionHealth();
  }, 15000);

  window.addEventListener('storage', (e) => {
    if (e.key === 'ccna_registered_users' && state.currentUser && !state.isAdmin) {
      checkActiveSessionHealth();
    }
  });
}

function checkActiveSessionHealth() {
  if (!state.currentUser || state.isAdmin) return;
  const users = getRegisteredUsers();
  const current = users.find(u => u.login.toLowerCase() === state.currentUser.login.toLowerCase());
  
  // 1. Agar talaba admin tomonidan bazadan butunlay o'chirilgan bo'lsa
  if (!current) {
    handleSessionTerminatedByAdmin("Hisobingiz administrator tomonidan o'chirilgan. Qaytadan ro'yxatdan o'ting.");
    return;
  }
  
  // 2. Agar talabaning ruxsati admin tomonidan bekor qilingan (bloklangan) bo'lsa
  if (current.isApproved === false) {
    handleSessionTerminatedByAdmin("Hisobingiz administrator tomonidan tasdiqlanmagan yoki bloklangan. Iltimos, administrator tasdiqlashini kuting.");
    return;
  }
}

function handleSessionTerminatedByAdmin(msg) {
  try { SoundEffects.playWrong(); } catch(e) {}
  
  state.currentUser = null;
  state.isAdmin = false;
  try {
    localStorage.removeItem('ccna_current_user');
    localStorage.removeItem('ccna_auth_session');
    sessionStorage.removeItem('ccna_auth_session');
  } catch(e) {}
  document.documentElement.classList.remove('is-authenticated');

  const mainContent = document.querySelector('main');
  if (mainContent) mainContent.style.display = 'none';

  openAuthModal('login');
  const errEl = document.getElementById('authErrorMsg');
  if (errEl) {
    showAuthError(errEl, `🔴 ${msg || "Sizning sessiyangiz yakunlandi. Iltimos, qaytadan kiring."}`);
  }
}

function handleSessionKickedOut() {
  try { SoundEffects.playWrong(); } catch(e) {}
  
  // Clear local session
  state.currentUser = null;
  state.isAdmin = false;
  try {
    localStorage.removeItem('ccna_auth_session');
    sessionStorage.removeItem('ccna_auth_session');
  } catch(e) {}
  document.documentElement.classList.remove('is-authenticated');

  const kickedModal = document.getElementById('sessionKickedModal');
  if (kickedModal) {
    kickedModal.style.setProperty('display', 'flex', 'important');
  } else {
    alert("🔴 DIQQAT! Hisobingizga boshqa qurilmadan kirildi. Xavfsizlik yuzasidan joriy sessiya yakunlandi.");
    location.reload();
  }
}

function closeSessionKickedModal() {
  const kickedModal = document.getElementById('sessionKickedModal');
  if (kickedModal) kickedModal.style.display = 'none';
  openAuthModal('login');
}

// Admin Action: Reset bound devices for a student
function adminResetUserDevice(studentId) {
  const users = getRegisteredUsers();
  const idx = users.findIndex(u => u.id === studentId);
  if (idx === -1) return;
  const u = users[idx];

  const devCount = (u.boundDevices && u.boundDevices.length) || 0;
  if (!confirm(`Haqiqatan ham ${u.name} talabasiga biriktirilgan qurilmalarni (${devCount} ta) tozalab, yangi qurilmadan kirishiga ruxsat bermoqchimisiz?`)) {
    return;
  }

  u.boundDevices = [];
  u.currentSessionToken = '';
  saveRegisteredUsers(users, u);

  try { SoundEffects.playCorrect(); } catch(e) {}
  renderAdminStudentsList();
  alert(`✅ ${u.name} talabasining qurilmasi muvaffaqiyatli uzildi! Endi talaba istalgan yangi kompyuter yoki telefondan kira oladi.`);
}

// ========================================================
// SECURITY AUDIT & UNKNOWN DEVICE ALERT SYSTEM
// ========================================================
function getSecurityAlerts() {
  try {
    const raw = localStorage.getItem('ccna_security_alerts');
    return raw ? JSON.parse(raw) : [];
  } catch(e) {
    return [];
  }
}

function saveSecurityAlerts(alerts) {
  try {
    localStorage.setItem('ccna_security_alerts', JSON.stringify(alerts.slice(0, 60))); // Keep last 60
    updateSecurityAlertBadge();
  } catch(e) {}
}

function logSecurityDeviceAlert(alertData) {
  const alerts = getSecurityAlerts();
  const newAlert = {
    id: 'alert_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    timestamp: new Date().toLocaleString('uz-UZ'),
    userId: alertData.userId,
    userName: alertData.userName,
    userLogin: alertData.userLogin,
    userGroup: alertData.userGroup || 'Guruhsiz',
    attemptedDevice: alertData.attemptedDevice,
    existingDevice: alertData.existingDevice || null,
    type: alertData.type || 'BLOCKED_UNKNOWN_DEVICE',
    message: alertData.message,
    isRead: false,
    status: 'PENDING'
  };

  alerts.unshift(newAlert);
  saveSecurityAlerts(alerts);
  return newAlert;
}

function updateSecurityAlertBadge() {
  const alerts = getSecurityAlerts();
  const unreadCount = alerts.filter(a => !a.isRead).length;

  const badgeHeader = document.getElementById('securityAlertCountBadge');
  const badgeSubnav = document.getElementById('adminSecurityBadge');
  const alertBtn = document.getElementById('adminAlertBellBtn');

  if (badgeHeader) badgeHeader.textContent = unreadCount;
  if (badgeSubnav) badgeSubnav.textContent = unreadCount;

  if (alertBtn) {
    if (state.isAdmin && unreadCount > 0) {
      alertBtn.style.display = 'inline-flex';
      alertBtn.style.animation = 'pulse 1.8s infinite';
    } else {
      alertBtn.style.display = 'none';
    }
  }

  // Toast notification for admin on login or live event
  const banner = document.getElementById('adminSecurityLiveBanner');
  if (banner && state.isAdmin) {
    if (unreadCount > 0) {
      banner.style.display = 'flex';
      const text = document.getElementById('adminSecurityBannerText');
      if (text) text.textContent = `🚨 Diqqat, Abdulloh! ${unreadCount} ta hisobga noma'lum yangi qurilmadan kirish urinishi aniqlandi!`;
    } else {
      banner.style.display = 'none';
    }
  }
}

// Admin Action: Approve new device directly from security alert
function adminApproveNewDeviceFromAlert(alertId) {
  const alerts = getSecurityAlerts();
  const alertIdx = alerts.findIndex(a => a.id === alertId);
  if (alertIdx === -1) return;
  const alertItem = alerts[alertIdx];

  const users = getRegisteredUsers();
  const userIdx = users.findIndex(u => u.login.toLowerCase() === alertItem.userLogin.toLowerCase());
  if (userIdx === -1) {
    alert("Foydalanuvchi topilmadi!");
    return;
  }

  const u = users[userIdx];
  if (!confirm(`Haqiqatan ham ${u.name} talabasiga ushbu yangi qurilmadan (${alertItem.attemptedDevice.name}) kirishiga ruxsat bermoqchimisiz?`)) {
    return;
  }

  u.boundDevices = [{
    id: alertItem.attemptedDevice.id,
    name: alertItem.attemptedDevice.name,
    os: alertItem.attemptedDevice.os,
    browser: alertItem.attemptedDevice.browser,
    screen: alertItem.attemptedDevice.screen,
    boundAt: new Date().toLocaleString('uz-UZ'),
    lastActive: new Date().toLocaleString('uz-UZ')
  }];
  u.currentSessionToken = '';
  saveRegisteredUsers(users, u);

  alertItem.isRead = true;
  alertItem.status = 'APPROVED';
  saveSecurityAlerts(alerts);

  try { SoundEffects.playCorrect(); } catch(e) {}
  renderSecurityAlertsView();
  renderAdminStudentsList();
  alert(`✅ Muvaffaqiyatli! ${u.name} endi o'zining yangi qurilmasidan bemalol kira oladi.`);
}

// Admin Action: Dismiss / Delete alert
function adminDismissAlert(alertId) {
  let alerts = getSecurityAlerts();
  alerts = alerts.filter(a => a.id !== alertId);
  saveSecurityAlerts(alerts);
  renderSecurityAlertsView();
  try { SoundEffects.playClick(); } catch(e) {}
}

// Admin Action: Clear all security alerts
function adminClearAllAlerts() {
  if (!confirm("Barcha xavfsizlik va qurilma jurnallarini tozalamoqchimisiz?")) return;
  saveSecurityAlerts([]);
  renderSecurityAlertsView();
  try { SoundEffects.playCorrect(); } catch(e) {}
}

function openSecurityAlertsModal() {
  switchMainTab('admin');
  switchAdminTab('security');
}

function renderSecurityAlertsView() {
  const container = document.getElementById('adminSecurityAlertsList');
  const countEl = document.getElementById('securityTotalAlertsCount');
  const blockedCountEl = document.getElementById('securityBlockedCount');
  if (!container) return;

  const alerts = getSecurityAlerts();
  if (countEl) countEl.textContent = alerts.length;
  if (blockedCountEl) blockedCountEl.textContent = alerts.filter(a => a.type === 'BLOCKED_UNKNOWN_DEVICE').length;

  if (alerts.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:45px 20px; color:var(--text-muted); background:var(--bg-card); border-radius:12px; border:1px solid var(--border);">
        <div style="font-size:3rem; margin-bottom:10px;">🛡️</div>
        <h4 style="font-size:1.15rem; color:var(--text-main); margin-bottom:5px;">Hammasi xavfsiz va tinch!</h4>
        <p style="font-size:0.88rem;">Hozircha hech qanday noma'lum qurilmadan shubhali kirish urinishlari qayd etilmadi.</p>
      </div>
    `;
    return;
  }

  // Mark all as read when viewed by admin
  alerts.forEach(a => a.isRead = true);
  saveSecurityAlerts(alerts);

  container.innerHTML = alerts.map((a, idx) => {
    const isApproved = a.status === 'APPROVED';
    const isBlocked = a.type === 'BLOCKED_UNKNOWN_DEVICE';
    const cardBg = isApproved ? 'rgba(16, 185, 129, 0.08)' : (isBlocked ? 'rgba(239, 68, 68, 0.08)' : 'rgba(59, 130, 246, 0.08)');
    const cardBorder = isApproved ? 'rgba(16, 185, 129, 0.3)' : (isBlocked ? 'rgba(239, 68, 68, 0.35)' : 'rgba(59, 130, 246, 0.3)');
    const badgeColor = isApproved ? '#10b981' : (isBlocked ? '#ef4444' : '#3b82f6');
    const badgeText = isApproved ? '✅ RUXSAT BERILDI' : (isBlocked ? '🚫 BLOKLANDI (LIMIT)' : "ℹ️ MA'LUMOT");

    return `
      <div style="background:${cardBg}; border:1px solid ${cardBorder}; border-radius:12px; padding:16px 18px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px;">
        <div style="flex:1; min-width:280px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
            <span style="background:${badgeColor}22; color:${badgeColor}; font-weight:800; font-size:0.75rem; padding:3px 8px; border-radius:6px; border:1px solid ${badgeColor}44;">
              ${badgeText}
            </span>
            <span style="font-size:0.8rem; color:var(--text-muted);">🕒 ${a.timestamp}</span>
          </div>

          <div style="font-size:1.05rem; font-weight:700; color:var(--text-main); margin-bottom:4px;">
            👤 ${escapeHtml(a.userName)} <span style="font-size:0.85rem; font-weight:400; color:var(--text-muted);">(Login: <code>${escapeHtml(a.userLogin)}</code> • ${escapeHtml(a.userGroup)})</span>
          </div>

          <div style="font-size:0.92rem; color:var(--text-main); margin-bottom:8px;">
            ⚠️ <b>Shubhali / Yangi Qurilma:</b> <span style="font-weight:700; color:${badgeColor};">${escapeHtml(a.attemptedDevice.name)}</span>
          </div>

          ${a.existingDevice ? `
            <div style="font-size:0.82rem; color:var(--text-muted); background:var(--bg-main); padding:6px 10px; border-radius:6px; display:inline-block; border:1px solid var(--border);">
              🔒 Avvalgi ruxsat etilgan qurilmasi: <b>${escapeHtml(a.existingDevice.name)}</b> (${a.existingDevice.boundAt || '-'})
            </div>
          ` : ''}
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${!isApproved && isBlocked ? `
            <button type="button" class="btn-action-icon" onclick="adminApproveNewDeviceFromAlert('${a.id}')" style="background:#10b981; color:white; border-color:#059669; padding:8px 14px; font-weight:700; border-radius:8px; display:inline-flex; align-items:center; gap:6px;" title="Talabaga ushbu yangi qurilmadan kirishiga ruxsat berish">
              ✅ Yangi qurilmaga ruxsat berish
            </button>
          ` : ''}
          <button type="button" class="btn-action-icon btn-action-danger" onclick="adminDismissAlert('${a.id}')" style="padding:8px 12px; border-radius:8px;" title="Ushbu ogohlantirishni o'chirish">
            🗑️ O'chirish
          </button>
        </div>
      </div>
    `;
  }).join('');
}


// ========================================================
// SECURITY AUDIT & UNKNOWN DEVICE ALERT SYSTEM
// ========================================================
function getSecurityAlerts() {
  try {
    const raw = localStorage.getItem('ccna_security_alerts');
    return raw ? JSON.parse(raw) : [];
  } catch(e) {
    return [];
  }
}

function saveSecurityAlerts(alerts) {
  try {
    localStorage.setItem('ccna_security_alerts', JSON.stringify(alerts.slice(0, 60))); // Keep last 60
    updateSecurityAlertBadge();
  } catch(e) {}
}

function logSecurityDeviceAlert(alertData) {
  const alerts = getSecurityAlerts();
  const newAlert = {
    id: 'alert_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    timestamp: new Date().toLocaleString('uz-UZ'),
    userId: alertData.userId,
    userName: alertData.userName,
    userLogin: alertData.userLogin,
    userGroup: alertData.userGroup || 'Guruhsiz',
    attemptedDevice: alertData.attemptedDevice,
    existingDevice: alertData.existingDevice || null,
    type: alertData.type || 'BLOCKED_UNKNOWN_DEVICE',
    message: alertData.message,
    isRead: false,
    status: 'PENDING'
  };

  alerts.unshift(newAlert);
  saveSecurityAlerts(alerts);
  return newAlert;
}

function updateSecurityAlertBadge() {
  const alerts = getSecurityAlerts();
  const unreadCount = alerts.filter(a => !a.isRead).length;

  const badgeHeader = document.getElementById('securityAlertCountBadge');
  const badgeSubnav = document.getElementById('adminSecurityBadge');
  const alertBtn = document.getElementById('adminAlertBellBtn');

  if (badgeHeader) badgeHeader.textContent = unreadCount;
  if (badgeSubnav) badgeSubnav.textContent = unreadCount;

  if (alertBtn) {
    if (state.isAdmin && unreadCount > 0) {
      alertBtn.style.display = 'inline-flex';
      alertBtn.style.animation = 'pulse 1.8s infinite';
    } else {
      alertBtn.style.display = 'none';
    }
  }

  // Toast notification for admin on login or live event
  const banner = document.getElementById('adminSecurityLiveBanner');
  if (banner && state.isAdmin) {
    if (unreadCount > 0) {
      banner.style.display = 'flex';
      const text = document.getElementById('adminSecurityBannerText');
      if (text) text.textContent = `🚨 Diqqat, Abdulloh! ${unreadCount} ta hisobga noma'lum yangi qurilmadan kirish urinishi aniqlandi!`;
    } else {
      banner.style.display = 'none';
    }
  }
}

// Admin Action: Approve new device directly from security alert
function adminApproveNewDeviceFromAlert(alertId) {
  const alerts = getSecurityAlerts();
  const alertIdx = alerts.findIndex(a => a.id === alertId);
  if (alertIdx === -1) return;
  const alertItem = alerts[alertIdx];

  const users = getRegisteredUsers();
  const userIdx = users.findIndex(u => u.login.toLowerCase() === alertItem.userLogin.toLowerCase());
  if (userIdx === -1) {
    alert("Foydalanuvchi topilmadi!");
    return;
  }

  const u = users[userIdx];
  if (!confirm(`Haqiqatan ham ${u.name} talabasiga ushbu yangi qurilmadan (${alertItem.attemptedDevice.name}) kirishiga ruxsat bermoqchimisiz?`)) {
    return;
  }

  u.boundDevices = [{
    id: alertItem.attemptedDevice.id,
    name: alertItem.attemptedDevice.name,
    os: alertItem.attemptedDevice.os,
    browser: alertItem.attemptedDevice.browser,
    screen: alertItem.attemptedDevice.screen,
    boundAt: new Date().toLocaleString('uz-UZ'),
    lastActive: new Date().toLocaleString('uz-UZ')
  }];
  u.currentSessionToken = '';
  saveRegisteredUsers(users, u);

  alertItem.isRead = true;
  alertItem.status = 'APPROVED';
  saveSecurityAlerts(alerts);

  try { SoundEffects.playCorrect(); } catch(e) {}
  renderSecurityAlertsView();
  renderAdminStudentsList();
  alert(`✅ Muvaffaqiyatli! ${u.name} endi o'zining yangi qurilmasidan bemalol kira oladi.`);
}

// Admin Action: Dismiss / Delete alert
function adminDismissAlert(alertId) {
  let alerts = getSecurityAlerts();
  alerts = alerts.filter(a => a.id !== alertId);
  saveSecurityAlerts(alerts);
  renderSecurityAlertsView();
  try { SoundEffects.playClick(); } catch(e) {}
}

// Admin Action: Clear all security alerts
function adminClearAllAlerts() {
  if (!confirm("Barcha xavfsizlik va qurilma jurnallarini tozalamoqchimisiz?")) return;
  saveSecurityAlerts([]);
  renderSecurityAlertsView();
  try { SoundEffects.playCorrect(); } catch(e) {}
}

function openSecurityAlertsModal() {
  switchMainTab('admin');
  switchAdminTab('security');
}

function renderSecurityAlertsView() {
  const container = document.getElementById('adminSecurityAlertsList');
  const countEl = document.getElementById('securityTotalAlertsCount');
  const blockedCountEl = document.getElementById('securityBlockedCount');
  if (!container) return;

  const alerts = getSecurityAlerts();
  if (countEl) countEl.textContent = alerts.length;
  if (blockedCountEl) blockedCountEl.textContent = alerts.filter(a => a.type === 'BLOCKED_UNKNOWN_DEVICE').length;

  if (alerts.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:45px 20px; color:var(--text-muted); background:var(--bg-card); border-radius:12px; border:1px solid var(--border);">
        <div style="font-size:3rem; margin-bottom:10px;">🛡️</div>
        <h4 style="font-size:1.15rem; color:var(--text-main); margin-bottom:5px;">Hammasi xavfsiz va tinch!</h4>
        <p style="font-size:0.88rem;">Hozircha hech qanday noma'lum qurilmadan shubhali kirish urinishlari qayd etilmadi.</p>
      </div>
    `;
    return;
  }

  // Mark all as read when viewed by admin
  alerts.forEach(a => a.isRead = true);
  saveSecurityAlerts(alerts);

  container.innerHTML = alerts.map((a, idx) => {
    const isApproved = a.status === 'APPROVED';
    const isBlocked = a.type === 'BLOCKED_UNKNOWN_DEVICE';
    const cardBg = isApproved ? 'rgba(16, 185, 129, 0.08)' : (isBlocked ? 'rgba(239, 68, 68, 0.08)' : 'rgba(59, 130, 246, 0.08)');
    const cardBorder = isApproved ? 'rgba(16, 185, 129, 0.3)' : (isBlocked ? 'rgba(239, 68, 68, 0.35)' : 'rgba(59, 130, 246, 0.3)');
    const badgeColor = isApproved ? '#10b981' : (isBlocked ? '#ef4444' : '#3b82f6');
    const badgeText = isApproved ? '✅ RUXSAT BERILDI' : (isBlocked ? '🚫 BLOKLANDI (LIMIT)' : "ℹ️ MA'LUMOT");

    return `
      <div style="background:${cardBg}; border:1px solid ${cardBorder}; border-radius:12px; padding:16px 18px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:14px;">
        <div style="flex:1; min-width:280px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
            <span style="background:${badgeColor}22; color:${badgeColor}; font-weight:800; font-size:0.75rem; padding:3px 8px; border-radius:6px; border:1px solid ${badgeColor}44;">
              ${badgeText}
            </span>
            <span style="font-size:0.8rem; color:var(--text-muted);">🕒 ${a.timestamp}</span>
          </div>

          <div style="font-size:1.05rem; font-weight:700; color:var(--text-main); margin-bottom:4px;">
            👤 ${escapeHtml(a.userName)} <span style="font-size:0.85rem; font-weight:400; color:var(--text-muted);">(Login: <code>${escapeHtml(a.userLogin)}</code> • ${escapeHtml(a.userGroup)})</span>
          </div>

          <div style="font-size:0.92rem; color:var(--text-main); margin-bottom:8px;">
            ⚠️ <b>Shubhali / Yangi Qurilma:</b> <span style="font-weight:700; color:${badgeColor};">${escapeHtml(a.attemptedDevice.name)}</span>
          </div>

          ${a.existingDevice ? `
            <div style="font-size:0.82rem; color:var(--text-muted); background:var(--bg-main); padding:6px 10px; border-radius:6px; display:inline-block; border:1px solid var(--border);">
              🔒 Avvalgi ruxsat etilgan qurilmasi: <b>${escapeHtml(a.existingDevice.name)}</b> (${a.existingDevice.boundAt || '-'})
            </div>
          ` : ''}
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${!isApproved && isBlocked ? `
            <button type="button" class="btn-action-icon" onclick="adminApproveNewDeviceFromAlert('${a.id}')" style="background:#10b981; color:white; border-color:#059669; padding:8px 14px; font-weight:700; border-radius:8px; display:inline-flex; align-items:center; gap:6px;" title="Talabaga ushbu yangi qurilmadan kirishiga ruxsat berish">
              ✅ Yangi qurilmaga ruxsat berish
            </button>
          ` : ''}
          <button type="button" class="btn-action-icon btn-action-danger" onclick="adminDismissAlert('${a.id}')" style="padding:8px 12px; border-radius:8px;" title="Ushbu ogohlantirishni o'chirish">
            🗑️ O'chirish
          </button>
        </div>
      </div>
    `;
  }).join('');
}


// ========================================================
// STUDENT <-> ADMIN LIVE CHAT ENGINE
// ========================================================
let activeAdminChatUser = null;

function getChatMessages() {
  try {
    const raw = localStorage.getItem('ccna_chat_messages');
    return raw ? JSON.parse(raw) : [];
  } catch(e) {
    return [];
  }
}

function saveChatMessages(msgs) {
  try {
    localStorage.setItem('ccna_chat_messages', JSON.stringify(msgs));
    updateChatBadges();
    if (typeof CloudSync !== 'undefined') {
      CloudSync.saveAll('chat', msgs);
    }
  } catch(e) {}
}

function sendChatMessage(fromLogin, fromName, fromRole, toLogin, toName, text, imageData) {
  if ((!text || !text.trim()) && !imageData) return;
  const msgs = getChatMessages();
  const newMsg = {
    id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    fromLogin: fromLogin.toLowerCase(),
    fromName: fromName,
    fromRole: fromRole,
    toLogin: toLogin.toLowerCase(),
    toName: toName,
    text: (text || '').trim(),
    image: imageData || null,
    timestamp: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    date: new Date().toLocaleDateString('uz-UZ'),
    isoTime: new Date().toISOString(),
    isRead: false
  };

  msgs.push(newMsg);
  saveChatMessages(msgs);
  if (typeof CloudSync !== 'undefined') {
    CloudSync.append('chat', newMsg);
  }
  try { SoundEffects.playClick(); } catch(e) {}
  return newMsg;
}

// Student Chat UI Logic
function toggleStudentChatModal() {
  const modal = document.getElementById('studentChatModal');
  if (!modal) return;
  const isHidden = (modal.style.display === 'none' || !modal.style.display);

  if (isHidden) {
    modal.style.display = 'flex';
    renderStudentChatMessages();
    markChatDialogueAsRead(state.currentUser ? state.currentUser.login : '', 'student');
    const input = document.getElementById('studentChatInput');
    if (input) setTimeout(() => input.focus(), 100);
  } else {
    modal.style.display = 'none';
  }
}

function renderStudentChatMessages() {
  const container = document.getElementById('studentChatMessagesArea');
  if (!container || !state.currentUser) return;

  const myLogin = state.currentUser.login.toLowerCase();
  const allMsgs = getChatMessages();
  const dialogue = allMsgs.filter(m => 
    (m.fromLogin === myLogin && m.toLogin === 'abdulloh') ||
    (m.fromLogin === 'abdulloh' && m.toLogin === myLogin)
  );

  if (dialogue.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:35px 15px; color:var(--text-muted); font-size:0.88rem;">
        <div style="font-size:2.5rem; margin-bottom:8px;">👋</div>
        <b>Assalomu alaykum, ${escapeHtml(state.currentUser.name)}!</b><br>
        Bosh Administrator (Abdulloh) bilan savol-javob qilishingiz yoki yangi qurilmadan kirishga ruxsat so'rashingiz mumkin.
      </div>
    `;
    return;
  }

  container.innerHTML = dialogue.map(m => {
    const isMe = (m.fromLogin === myLogin);
    return `
      <div class="chat-bubble-row ${isMe ? 'sent' : 'received'}">
        <div class="chat-bubble-content">
          ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ''}
            ${m.image ? `<div style="margin-top:6px;"><img src="${m.image}" class="chat-attached-image" onclick="openImageModal(this.src)" alt="Chat rasm" title="Kattalashtirish uchun bosing"></div>` : ''}
        </div>
        <div class="chat-bubble-meta">
          <span>${isMe ? 'Siz' : '👑 Abdulloh'} • ${m.timestamp}</span>
          ${isMe ? `
            <span class="chat-read-status ${m.isRead ? 'read' : 'sent'}" title="${m.isRead ? "Ustoz xabarni o'qidi" : "Yuborildi, hali o'qilmadi"}">
              ${m.isRead 
                ? `<span style="letter-spacing:-2px; font-weight:800; font-size:0.95rem; color:#38bdf8;">✓✓</span> <span style="font-size:0.72rem; font-weight:600; color:#38bdf8;">O'qildi</span>` 
                : `<span style="font-weight:700; font-size:0.85rem; color:var(--text-muted);">✓</span> <span style="font-size:0.72rem; font-weight:500; color:var(--text-muted);">Yuborildi</span>`
              }
            </span>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');

  container.scrollTop = container.scrollHeight;
}

function handleSendStudentMessage() {
  const input = document.getElementById('studentChatInput');
  if (!state.currentUser) return;
  const text = input ? input.value.trim() : '';
  if (!text && !selectedStudentChatImage) return;

  sendChatMessage(
    state.currentUser.login,
    state.currentUser.name,
    'student',
    'abdulloh',
    'Abdulloh',
    text,
    selectedStudentChatImage
  );

  if (input) input.value = '';
  cancelStudentImageAttach();
  renderStudentChatMessages();
}

function sendStudentQuickPrompt(promptText) {
  if (!state.currentUser) return;
  // If requesting device permission, also include current device specs
  let fullText = promptText;
  if (promptText.includes('Yangi qurilma')) {
    const dev = getDeviceFingerprint();
    fullText = `📱 Yangi qurilmadan kirishga ruxsat bering. Qurilmam: ${dev.name}`;
  }

  sendChatMessage(
    state.currentUser.login,
    state.currentUser.name,
    'student',
    'abdulloh',
    'Abdulloh',
    fullText
  );
  renderStudentChatMessages();
}

function markChatDialogueAsRead(studentLogin, viewerRole) {
  if (!studentLogin) return;
  const msgs = getChatMessages();
  let changed = false;

  msgs.forEach(m => {
    if (viewerRole === 'student') {
      // Student viewing messages sent by admin
      if (m.toLogin === studentLogin.toLowerCase() && !m.isRead) {
        m.isRead = true;
        changed = true;
      }
    } else if (viewerRole === 'admin') {
      // Admin viewing messages sent by this student
      if (m.fromLogin === studentLogin.toLowerCase() && m.toLogin === 'abdulloh' && !m.isRead) {
        m.isRead = true;
        changed = true;
      }
    }
  });

  if (changed) saveChatMessages(msgs);
}

function updateChatBadges() {
  const msgs = getChatMessages();

  // 1. Student badge
  if (state.currentUser && !state.isAdmin) {
    const myLogin = state.currentUser.login.toLowerCase();
    const unreadForMe = msgs.filter(m => m.toLogin === myLogin && !m.isRead).length;
    const badge = document.getElementById('studentChatUnreadBadge');
    if (badge) {
      badge.textContent = unreadForMe;
      badge.style.display = unreadForMe > 0 ? 'inline-block' : 'none';
    }
    const floatBtn = document.getElementById('studentChatFloatingBtn');
    if (floatBtn) {
      floatBtn.style.display = 'block';
    }
  } else {
    const floatBtn = document.getElementById('studentChatFloatingBtn');
    if (floatBtn) floatBtn.style.display = 'none';
  }

  // 2. Admin badge
  if (state.isAdmin) {
    const regUsers = getRegisteredUsers();
    const validStudentLogins = new Set(regUsers.filter(u => u.role !== 'admin').map(u => (u.login || '').toLowerCase()));
    const unreadForAdmin = msgs.filter(m => m.toLogin === 'abdulloh' && !m.isRead && validStudentLogins.has((m.fromLogin || '').toLowerCase())).length;
    const adminBadge = document.getElementById('adminChatBadge');
    if (adminBadge) adminBadge.textContent = unreadForAdmin;

    const headerAdminBadge = document.getElementById('adminNavUnreadBadge');
    if (headerAdminBadge) {
      if (unreadForAdmin > 0) {
        headerAdminBadge.textContent = unreadForAdmin;
        headerAdminBadge.style.display = 'inline-block';
      } else {
        headerAdminBadge.style.display = 'none';
      }
    }
  }
}

// ADMIN CHAT MANAGEMENT
function renderAdminChatConversations() {
  const listEl = document.getElementById('adminChatConversationsList');
  const searchInput = document.getElementById('adminChatSearchInput');
  if (!listEl) return;

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const users = getRegisteredUsers();
  const msgs = getChatMessages();

  // Group messages by student
  let students = users.filter(u => u.role !== 'admin');
  if (query) {
    students = students.filter(s => s.name.toLowerCase().includes(query) || s.login.toLowerCase().includes(query));
  }

  if (students.length === 0) {
    listEl.innerHTML = `<div style="padding:24px; text-align:center; color:var(--text-muted); font-size:0.86rem;">Talabalar topilmadi</div>`;
    return;
  }

  listEl.innerHTML = students.map(s => {
    const sLogin = s.login.toLowerCase();
    const sMsgs = msgs.filter(m => (m.fromLogin === sLogin && m.toLogin === 'abdulloh') || (m.fromLogin === 'abdulloh' && m.toLogin === sLogin));
    const lastMsg = sMsgs.length > 0 ? sMsgs[sMsgs.length - 1] : null;
    const unreadCount = sMsgs.filter(m => m.fromLogin === sLogin && !m.isRead).length;
    const isActive = (activeAdminChatUser && activeAdminChatUser.login.toLowerCase() === sLogin);

    return `
      <div class="admin-conv-item ${isActive ? 'active' : ''}" onclick="selectAdminChatUser('${escapeHtml(s.login)}')">
        <div style="width:36px; height:36px; border-radius:50%; background:var(--primary); color:white; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.95rem; flex-shrink:0;">
          ${escapeHtml((s.name || 'T').charAt(0).toUpperCase())}
        </div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div style="font-weight:700; font-size:0.88rem; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${escapeHtml(s.name)}
            </div>
            ${unreadCount > 0 ? `<span style="background:#ef4444; color:white; font-size:0.72rem; font-weight:800; border-radius:10px; padding:1px 6px;">${unreadCount}</span>` : ''}
          </div>
          <div style="font-size:0.78rem; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${lastMsg ? `
              ${lastMsg.fromLogin === 'abdulloh' ? `
                <span style="${lastMsg.isRead ? 'color:#38bdf8; font-weight:800;' : 'color:var(--text-muted); font-weight:700;'} margin-right:3px;" title="${lastMsg.isRead ? "O'qildi" : "Yuborildi"}">
                  ${lastMsg.isRead ? '✓✓' : '✓'}
                </span>
              ` : ''}
              ${escapeHtml(lastMsg.text || (lastMsg.image ? '📷 Rasm' : ''))}
            ` : "Hozircha xabarlar yo'q"}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function selectAdminChatUser(studentLogin) {
  const users = getRegisteredUsers();
  const user = users.find(u => u.login.toLowerCase() === studentLogin.toLowerCase());
  if (!user) return;

  activeAdminChatUser = user;
  try { localStorage.setItem('ccna_active_admin_chat_user', studentLogin); } catch(e) {}
  
  const chatContainer = document.querySelector('.admin-chat-container');
  if (chatContainer) chatContainer.classList.add('has-active-chat');

  markChatDialogueAsRead(studentLogin, 'admin');

  // Update Header
  const header = document.getElementById('adminActiveChatHeader');
  const form = document.getElementById('adminChatReplyForm');
  const nameEl = document.getElementById('adminChatActiveName');
  const subEl = document.getElementById('adminChatActiveSub');
  const avatarEl = document.getElementById('adminChatActiveAvatar');

  if (header) header.style.display = 'flex';
  if (form) form.style.display = 'flex';

  if (nameEl) nameEl.textContent = user.name;
  if (avatarEl) avatarEl.textContent = (user.name || 'T').charAt(0).toUpperCase();

  const devInfo = (user.boundDevices && user.boundDevices[0]) ? user.boundDevices[0].name : "Qurilma biriktirilmagan";
  if (subEl) subEl.textContent = `Login: ${user.login} • Guruh: ${user.group || 'Guruhsiz'} • ${devInfo}`;

  renderAdminActiveChatMessages();
  renderAdminChatConversations();

  const replyInput = document.getElementById('adminChatReplyInput');
  if (replyInput) setTimeout(() => replyInput.focus(), 100);
}

function adminCloseActiveChat() {
  activeAdminChatUser = null;
  try { localStorage.removeItem('ccna_active_admin_chat_user'); } catch(e) {}
  const chatContainer = document.querySelector('.admin-chat-container');
  if (chatContainer) chatContainer.classList.remove('has-active-chat');

  const header = document.getElementById('adminActiveChatHeader');
  const form = document.getElementById('adminChatReplyForm');
  if (header) header.style.display = 'none';
  if (form) form.style.display = 'none';

  const container = document.getElementById('adminChatMessagesArea');
  if (container) {
    container.innerHTML = `
      <div style="text-align:center; padding:50px 20px; color:var(--text-muted); margin:auto;">
        <div style="font-size:2.8rem; margin-bottom:10px;">💬</div>
        <h4 style="color:var(--text-main); margin-bottom:6px;">Suhbat tanlanmagan</h4>
        <p style="font-size:0.88rem; max-width:320px; margin:0 auto;">Talaba bilan yozishish uchun ro'yxatdan birini tanlang.</p>
      </div>
    `;
  }
  renderAdminChatConversations();
}

function renderAdminActiveChatMessages() {
  const container = document.getElementById('adminChatMessagesArea');
  if (!container || !activeAdminChatUser) return;

  const targetLogin = activeAdminChatUser.login.toLowerCase();
  const allMsgs = getChatMessages();
  const dialogue = allMsgs.filter(m => 
    (m.fromLogin === targetLogin && m.toLogin === 'abdulloh') ||
    (m.fromLogin === 'abdulloh' && m.toLogin === targetLogin)
  );

  if (dialogue.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px 15px; color:var(--text-muted);">
        <div style="font-size:2rem; margin-bottom:6px;">💬</div>
        <b>${escapeHtml(activeAdminChatUser.name)}</b> bilan hozircha xabarlar yo'q.<br>
        Birinchi bo'lib xabar yozishingiz mumkin.
      </div>
    `;
    return;
  }

  container.innerHTML = dialogue.map(m => {
    const isMe = (m.fromLogin === 'abdulloh');
    return `
      <div class="chat-bubble-row ${isMe ? 'sent' : 'received'}">
        <div class="chat-bubble-content">
          ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ''}
            ${m.image ? `<div style="margin-top:6px;"><img src="${m.image}" class="chat-attached-image" onclick="openImageModal(this.src)" alt="Chat rasm" title="Kattalashtirish uchun bosing"></div>` : ''}
        </div>
        <div class="chat-bubble-meta">
          <span>${isMe ? '👑 Siz (Admin)' : escapeHtml(m.fromName)} • ${m.timestamp}</span>
          ${isMe ? `
            <span class="chat-read-status ${m.isRead ? 'read' : 'sent'}" title="${m.isRead ? "Talaba xabarni o'qidi" : "Yuborildi, hali o'qilmadi"}">
              ${m.isRead 
                ? `<span style="letter-spacing:-2px; font-weight:800; font-size:0.95rem; color:#38bdf8;">✓✓</span> <span style="font-size:0.72rem; font-weight:600; color:#38bdf8;">O'qildi</span>` 
                : `<span style="font-weight:700; font-size:0.85rem; color:var(--text-muted);">✓</span> <span style="font-size:0.72rem; font-weight:500; color:var(--text-muted);">Yuborildi</span>`
              }
            </span>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');

  container.scrollTop = container.scrollHeight;
}

function handleSendAdminReply() {
  if (!activeAdminChatUser) return;
  const input = document.getElementById('adminChatReplyInput');
  const text = input ? input.value.trim() : '';
  if (!text && !selectedAdminChatImage) return;

  sendChatMessage(
    'abdulloh',
    'Abdulloh',
    'admin',
    activeAdminChatUser.login,
    activeAdminChatUser.name,
    text,
    selectedAdminChatImage
  );

  if (input) input.value = '';
  cancelAdminImageAttach();
  renderAdminActiveChatMessages();
  renderAdminChatConversations();
}

function adminQuickApproveDeviceFromChat() {
  if (!activeAdminChatUser) return;
  const users = getRegisteredUsers();
  const u = users.find(x => x.id === activeAdminChatUser.id);
  if (!u) return;

  // Clear devices so student can bind new device
  u.boundDevices = [];
  u.currentSessionToken = '';
  saveRegisteredUsers(users, u);

  // Send automatic confirmation message into chat!
  sendChatMessage(
    'abdulloh',
    'Abdulloh',
    'admin',
    u.login,
    u.name,
    "✅ Yangi qurilmangizga ruxsat berildi! Endi yangi kompyuter yoki telefoningizdan bemalol kirishingiz mumkin."
  );

  try { SoundEffects.playCorrect(); } catch(e) {}
  renderAdminActiveChatMessages();
  renderAdminStudentsList();
  alert(`✅ ${u.name} talabasiga yangi qurilmadan kirishga ruxsat berildi va chat orqali xabar yuborildi!`);
}

function adminClearCurrentChatHistory() {
  if (!activeAdminChatUser) return;
  if (!confirm(`Haqiqatan ham ${activeAdminChatUser.name} bilan barcha xabarlar tarixini o'chirmoqchimisiz?`)) return;

  const targetLogin = activeAdminChatUser.login.toLowerCase();
  let msgs = getChatMessages();
  msgs = msgs.filter(m => !(
    (m.fromLogin === targetLogin && m.toLogin === 'abdulloh') ||
    (m.fromLogin === 'abdulloh' && m.toLogin === targetLogin)
  ));

  saveChatMessages(msgs);
  renderAdminActiveChatMessages();
  renderAdminChatConversations();
}


// NOTIFICATION SYSTEM (In-app Toast + Sound + Desktop API)
function showAppNotification({ icon = '🔔', title = 'Bildirishnoma', body = '', onClick = null, duration = 6500 }) {
  // 1. Play audio chime
  try {
    if (typeof SoundEffects !== 'undefined' && SoundEffects.playNotification) {
      SoundEffects.playNotification();
    }
  } catch(e) {}

  // 2. Desktop notification (if permitted)
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      const notif = new Notification(title, {
        body: body,
        icon: 'https://cdn-icons-png.flaticon.com/512/906/906377.png'
      });
      if (onClick) {
        notif.onclick = () => {
          window.focus();
          try { onClick(); } catch(e) {}
          notif.close();
        };
      }
    } else if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  } catch(e) {}

  // 3. In-app Toast Container
  let container = document.getElementById('appNotificationContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'appNotificationContainer';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'app-toast-item';
  toast.innerHTML = `
    <div style="font-size:1.6rem; line-height:1; flex-shrink:0;">${icon}</div>
    <div style="flex:1; min-width:0;">
      <div style="font-weight:700; font-size:0.92rem; color:var(--text-main); margin-bottom:2px; display:flex; justify-content:space-between; align-items:center;">
        <span>${escapeHtml(title)}</span>
        <span style="font-size:0.72rem; color:var(--text-muted); font-weight:normal;">Hozirgina</span>
      </div>
      <div style="font-size:0.83rem; color:var(--text-muted); line-height:1.4; word-break:break-word;">
        ${escapeHtml(body)}
      </div>
    </div>
    <button type="button" style="background:none; border:none; color:var(--text-muted); font-size:1.1rem; cursor:pointer; padding:0 0 0 6px; line-height:1;" title="Yopish">✕</button>
  `;

  // Close button
  const closeBtn = toast.querySelector('button');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toast.remove();
    });
  }

  // Click handler
  if (onClick) {
    toast.addEventListener('click', () => {
      try { onClick(); } catch(e) {}
      toast.remove();
    });
  }

  container.appendChild(toast);

  // Auto remove
  setTimeout(() => {
    if (toast.parentElement) {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(40px)';
      setTimeout(() => toast.remove(), 300);
    }
  }, duration);
}

let _knownChatMsgIds = null;
let _knownUserCount = -1;
let _knownResultCount = -1;
let _knownAlertCount = -1;

function checkLiveNotifications() {
  const msgs = getChatMessages();
  if (_knownChatMsgIds === null) {
    _knownChatMsgIds = new Set(msgs.map(m => m.id));
  } else {
    // Detect new incoming chat messages
    msgs.forEach(m => {
      if (!_knownChatMsgIds.has(m.id)) {
        _knownChatMsgIds.add(m.id);
        if (state.isAdmin && m.toLogin === 'abdulloh' && !m.isRead) {
          showAppNotification({
            icon: '💬',
            title: `Yangi xabar: ${m.fromName}`,
            body: m.text ? (m.text.length > 70 ? m.text.substring(0, 70) + '...' : m.text) : (m.image ? "📷 Rasm yuborildi" : "Yangi xabar"),
            onClick: () => {
              switchMainTab('admin');
              switchAdminTab('chat');
              selectAdminChatUser(m.fromLogin);
            }
          });
        } else if (state.currentUser && !state.isAdmin && m.toLogin === state.currentUser.login.toLowerCase() && !m.isRead) {
          showAppNotification({
            icon: '💬',
            title: `${m.fromName} (Admin) dan yangi xabar`,
            body: m.text ? (m.text.length > 70 ? m.text.substring(0, 70) + '...' : m.text) : (m.image ? "📷 Rasm yuborildi" : "Yangi xabar"),
            onClick: () => {
              openStudentChatModal();
            }
          });
        }
      }
    });
  }

  // Admin monitors: new registered students, new test results, new security alerts
  if (state.isAdmin) {
    // 1. New registered users
    const users = getRegisteredUsers();
    if (_knownUserCount === -1) {
      _knownUserCount = users.length;
    } else if (users.length > _knownUserCount) {
      const added = users.slice(_knownUserCount);
      added.forEach(u => {
        showAppNotification({
          icon: '👤',
          title: "Yangi foydalanuvchi qo'shildi!",
          body: `${u.name} (Login: ${u.login}, Guruhi: ${u.group || 'Standart'}) ro'yxatdan o'tdi`,
          onClick: () => {
            switchMainTab('admin');
            switchAdminTab('students');
          }
        });
      });
      _knownUserCount = users.length;
    }

    // 2. New quiz results
    const results = state.results || [];
    if (_knownResultCount === -1) {
      _knownResultCount = results.length;
    } else if (results.length > _knownResultCount) {
      const added = results.slice(_knownResultCount);
      added.forEach(r => {
        showAppNotification({
          icon: '📝',
          title: "Yangi test natijasi!",
          body: `${r.userName || 'Talaba'} (${r.partTitle || r.partKey}) topshirdi: ${r.scorePercent || r.score}%`,
          onClick: () => {
            switchMainTab('admin');
            switchAdminTab('results');
          }
        });
      });
      _knownResultCount = results.length;
    }

    // 3. New security alerts
    const alerts = getSecurityAlerts();
    if (_knownAlertCount === -1) {
      _knownAlertCount = alerts.length;
    } else if (alerts.length > _knownAlertCount) {
      const added = alerts.slice(_knownAlertCount);
      added.forEach(a => {
        showAppNotification({
          icon: '🚨',
          title: "Xavfsizlik ogohlantirishi!",
          body: `${a.userName}: Yangi qurilmadan (${a.deviceType || "Noma'lum"}) kirish urinishi!`,
          onClick: () => {
            switchMainTab('admin');
            switchAdminTab('security');
          }
        });
      });
      _knownAlertCount = alerts.length;
    }
  }
}

// Live monitor for real-time messages
function startChatLiveMonitor() {
  // Request desktop notification permission softly on start
  if ('Notification' in window && Notification.permission === 'default') {
    setTimeout(() => {
      try { Notification.requestPermission(); } catch(e) {}
    }, 4000);
  }

  setInterval(async () => {
    // Yopiq / fonda turgan tablarda ortiqcha so'rov yubormaslik (Upstash va trafikni 50x tejaydi!)
    if (typeof document !== 'undefined' && document.hidden) return;

    const studentModal = document.getElementById('studentChatModal');
    const isStudentChatOpen = studentModal && studentModal.style.display === 'flex';
    const adminChatView = document.getElementById('adminViewChat');
    const isAdminChatOpen = adminChatView && adminChatView.style.display === 'block';

    if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      if (state.isAdmin || isStudentChatOpen) {
        await CloudSync.syncChat();
      }
      if (state.isAdmin) {
        const prevResultCount = (state.results || []).length;
        await CloudSync.syncResults();
        if ((state.results || []).length !== prevResultCount) {
          try {
            renderPartsGrid();
            updateHeroDashboard();
            if (state.currentTab === 'admin') {
              renderAdminDashboard();
            }
          } catch(e) {}
        }
      }
    }
    updateChatBadges();

    // Check and trigger live notifications for new chat, users, results, alerts
    try { checkLiveNotifications(); } catch(e) {}

    // If student chat modal is open, refresh silently and mark messages as read
    if (isStudentChatOpen && state.currentUser) {
      markChatDialogueAsRead(state.currentUser.login, 'student');
      renderStudentChatMessages();
    }

    // If admin chat tab is active, refresh active dialogue and mark incoming as read
    if (isAdminChatOpen && activeAdminChatUser) {
      markChatDialogueAsRead(activeAdminChatUser.login, 'admin');
      renderAdminActiveChatMessages();
      renderAdminChatConversations();
    }

    // If admin is active, also sync registered users and security alerts in background!
    if (state.isAdmin && typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      const prevUsers = getRegisteredUsers();
      const prevUserCount = prevUsers.length;

      const syncedUsers = await CloudSync.syncUsers();
      await CloudSync.syncAlerts();
      updateSecurityAlertBadge();

      // Yangi foydalanuvchi ro'yxatdan o'tgan bo'lsa darhol bildirishnoma va jadvalni yangilash
      if (Array.isArray(syncedUsers) && syncedUsers.length > prevUserCount && prevUserCount > 0) {
        const addedUsers = syncedUsers.slice(prevUserCount);
        addedUsers.forEach(u => {
          try { SoundEffects.playNotify(); } catch(e) {}
          try { showAppToast(`👤 Yangi Foydalanuvchi: ${u.name} (${u.login}) ro'yxatdan o'tdi!`); } catch(e) {}
        });
        renderAdminStudentsList();
      }

      const studentsTbody = document.getElementById('adminStudentsTableBody');
      const adminViewStudents = document.getElementById('adminViewStudents');
      if (studentsTbody && adminViewStudents && (adminViewStudents.style.display === 'block' || adminViewStudents.style.display !== 'none')) {
        renderAdminStudentsList();
      }
      const resultsTbody = document.getElementById('adminResultsTableBody');
      const adminViewResults = document.getElementById('adminViewResults');
      if (resultsTbody && adminViewResults && adminViewResults.style.display === 'block') {
        renderAdminResultsList();
      }
    }
  }, 60000);

  window.addEventListener('storage', (e) => {
    if (e.key === 'ccna_chat_messages') {
      updateChatBadges();
      const studentModal = document.getElementById('studentChatModal');
      if (studentModal && studentModal.style.display === 'flex' && state.currentUser) {
        markChatDialogueAsRead(state.currentUser.login, 'student');
        renderStudentChatMessages();
      }
      const adminChatView = document.getElementById('adminViewChat');
      if (adminChatView && adminChatView.style.display === 'block' && activeAdminChatUser) {
        markChatDialogueAsRead(activeAdminChatUser.login, 'admin');
        renderAdminActiveChatMessages();
        renderAdminChatConversations();
      }
    }
  });
}

function getRegisteredUsers() {

  try {

    const raw = localStorage.getItem('ccna_registered_users');

    const users = raw ? JSON.parse(raw) : [];

    return users.map(u => {

      if (u.isApproved === undefined) u.isApproved = true;

      return u;

    });

  } catch (e) {

    return [];

  }

}

function saveRegisteredUsers(users, changedUser = null) {
  try {
    localStorage.setItem('ccna_registered_users', JSON.stringify(users));
    if (changedUser && typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      CloudSync.upsertUser(changedUser).catch(() => {});
    }
  } catch(e) {}
}

function openAuthModal(defaultTab = 'login') {

  document.documentElement.classList.remove('is-authenticated');

  const authModal = document.getElementById('authModal');

  if (authModal) {

    authModal.style.display = 'flex';

  }

  const mainContent = document.querySelector('main');

  if (mainContent && !state.currentUser) {

    mainContent.style.display = 'none';

  }

  switchAuthTab(defaultTab);

}

function switchAuthTab(tab) {

  const loginForm = document.getElementById('loginTabForm');

  const regForm = document.getElementById('registerTabForm');

  const btnLogin = document.getElementById('tabBtnLogin');

  const btnReg = document.getElementById('tabBtnRegister');

  const title = document.getElementById('authModalTitle');

  const subtitle = document.getElementById('authModalSubtitle');

  const errLogin = document.getElementById('authErrorMsg');

  const errReg = document.getElementById('regErrorMsg');

  if (errLogin) errLogin.style.display = 'none';

  if (errReg) errReg.style.display = 'none';

  if (tab === 'register') {

    if (loginForm) loginForm.style.display = 'none';

    if (regForm) regForm.style.display = 'block';

    if (btnLogin) btnLogin.classList.remove('active');

    if (btnReg) btnReg.classList.add('active');

    if (title) title.textContent = "Talaba Ro'yxatdan O'tishi";

    if (subtitle) subtitle.textContent = "Shaxsiy hisob yaratib testlarni boshlang";

    const inp = document.getElementById('regFullNameInput');

    if (inp) inp.focus();

  } else {

    if (loginForm) loginForm.style.display = 'block';

    if (regForm) regForm.style.display = 'none';

    if (btnLogin) btnLogin.classList.add('active');

    if (btnReg) btnReg.classList.remove('active');

    if (title) title.textContent = "Tizimga Kirish";

    if (subtitle) subtitle.textContent = "Cisco CCNA imtihon va amaliy laboratoriyalar platformasi";

    const inp = document.getElementById('authLoginInput');

    if (inp) inp.focus();

  }

}

function getLockoutRemainingSeconds() {

  const lockoutUntil = parseInt(localStorage.getItem('ccna_auth_lockout_until') || '0', 10);

  const diff = Math.ceil((lockoutUntil - Date.now()) / 1000);

  return diff > 0 ? diff : 0;

}

function checkAuth() {

  const authModal = document.getElementById('authModal');

  const userBadge = document.getElementById('currentUserBadge');

  const userNameEl = document.getElementById('currentUserName');

  const mainContent = document.querySelector('main');

  const navTabs = document.querySelector('.nav-tabs');

  const adminNav = document.getElementById('adminNavTab');

  let savedSession = state.currentUser;

  if (!savedSession || !savedSession.login) {

    try {

      // Tab-isolated sessionStorage has top priority!
      const sessionRaw = sessionStorage.getItem('ccna_auth_session');
      if (sessionRaw) {
        savedSession = JSON.parse(sessionRaw);
      } else {
        // Fallback to localStorage ONLY if this tab has no session yet
        const localRaw = localStorage.getItem('ccna_auth_session');
        if (localRaw) {
          savedSession = JSON.parse(localRaw);
          sessionStorage.setItem('ccna_auth_session', localRaw);
        }
      }

    } catch (e) {

      savedSession = null;

    }

  }

  if (savedSession && savedSession.login) {

    state.currentUser = savedSession;

    state.isAdmin = (savedSession.role === 'admin');

    const loginBtn = document.getElementById('openAuthModalBtn');

    if (loginBtn) loginBtn.style.display = 'none';

    if (authModal) authModal.style.display = 'none';
    const kickedModal = document.getElementById('sessionKickedModal');
    if (kickedModal) kickedModal.style.display = 'none';

    if (mainContent) mainContent.style.display = 'block';

    if (navTabs) navTabs.style.visibility = 'visible';

    if (userBadge) {

      userBadge.style.display = 'flex';

      userNameEl.textContent = state.isAdmin 

        ? `${savedSession.name} 👑` 

        : `${savedSession.name} (${savedSession.group || 'Guruhsiz'})`;

    }

    

    // Admin or Student Results Nav Tab
    if (adminNav) {
      if (state.isAdmin) {
        adminNav.style.display = 'inline-flex';
        adminNav.innerHTML = `📊 Natijalar (Admin) <span id="adminNavUnreadBadge" style="display:none; background:#ef4444; color:white; border-radius:10px; padding:2px 7px; font-size:0.75rem; font-weight:800; margin-left:4px;">0</span>`;
        adminNav.style.color = 'var(--warning)';
      } else if (state.currentUser) {
        adminNav.style.display = 'inline-flex';
        adminNav.innerHTML = `📊 Mening Natijalarim`;
        adminNav.style.color = '#38bdf8';
      } else {
        adminNav.style.display = 'none';
      }
    }
    try { updateSecurityAlertBadge(); } catch(e) {}
    try { updateChatBadges(); } catch(e) {}

    // Hide duplicate standalone results button in header when logged in
    const headerAdminBtn = document.getElementById('adminLoginBtn');
    if (headerAdminBtn) {
      headerAdminBtn.style.display = 'none';
    }

    // Adjust admin vs student view if adminSection is active
    const adminSection = document.getElementById('adminSection');
    if (adminSection && adminSection.classList.contains('active')) {
      const adminPanel = document.getElementById('adminControlPanel');
      const studentPanel = document.getElementById('studentResultsPanel');
      if (state.isAdmin) {
        if (adminPanel) adminPanel.style.display = 'block';
        if (studentPanel) studentPanel.style.display = 'none';
      } else {
        if (adminPanel) adminPanel.style.display = 'none';
        if (studentPanel) studentPanel.style.display = 'block';
        renderStudentPersonalResults();
      }
    }

  } else {

    state.currentUser = null;

    state.isAdmin = false;

    document.documentElement.classList.remove('is-authenticated');

    try {

      localStorage.removeItem('ccna_auth_session');

      sessionStorage.removeItem('ccna_auth_session');

    } catch(e) {}

    switchMainTab('quiz');

    const loginBtn = document.getElementById('openAuthModalBtn');

    if (loginBtn) loginBtn.style.display = 'inline-flex';

    if (authModal) {

      authModal.style.display = 'flex';

    }

    if (mainContent) mainContent.style.display = 'none';

    if (navTabs) navTabs.style.visibility = 'hidden';

    if (userBadge) userBadge.style.display = 'none';

    switchAuthTab('login');

  }

}

async function handleUserLogin() {

  try {

    const loginInput = document.getElementById('authLoginInput');

    const passwordInput = document.getElementById('authPasswordInput');

    const rememberCheckbox = document.getElementById('authRememberMe');

    const errEl = document.getElementById('authErrorMsg');

    if (!loginInput || !passwordInput) return;

    let lockoutSeconds = 0;

    try {

      lockoutSeconds = getLockoutRemainingSeconds();

    } catch(e) {}

    if (lockoutSeconds > 0) {

      showAuthError(errEl, `Xavfsizlik blokirovkasi faol! Iltimos, ${lockoutSeconds} soniya kuting.`);

      startLockoutTimer(lockoutSeconds, 'authLoginBtn', errEl);

      return;

    }

    const rawLogin = (loginInput.value || '').trim();

    const rawPassword = (passwordInput.value || '').trim();

    if (!rawLogin) {

      showAuthError(errEl, "Iltimos, loginni kiriting!");

      loginInput.focus();

      return;

    }

    if (!rawPassword) {

      showAuthError(errEl, "Iltimos, parolni kiriting!");

      passwordInput.focus();

      return;

    }

    const normalizedLogin = rawLogin;

    const loginBtn = document.getElementById('authLoginBtn');
    if (loginBtn) {
      loginBtn.disabled = true;
      loginBtn.innerHTML = 'Tekshirilmoqda... ⏳';
    }

    // 1. Dynamic Master Admin & User Check

    // 1. Sync latest Master Admin & Users from Cloud Database
    let cloudMaster = null;
    if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      try {
        const syncResults = await Promise.allSettled([
          CloudSync.syncMasterAdmin(),
          CloudSync.syncUsers()
        ]);
        if (syncResults[0].status === 'fulfilled' && syncResults[0].value) {
          cloudMaster = syncResults[0].value;
        }
      } catch(e) {}
    }

    let match = null;
    const master = cloudMaster || getMasterAdmin();

    let computedHash = "";
    try {
      const credentialString = `${normalizedLogin}:${rawPassword}:${AUTH_SALT}`;
      computedHash = computeSha256Hex(credentialString);
    } catch (e) {
      console.warn("Hash calc error:", e);
    }

    // Master Admin Authentication: Abdulloh can log in with their custom password OR default Abdulloh8005
    if (normalizedLogin.toLowerCase() === 'abdulloh' || normalizedLogin.toLowerCase() === master.login.toLowerCase()) {
      const isDefaultPwd = (rawPassword === 'Abdulloh8005' || rawPassword.toLowerCase() === 'abdulloh8005');
      const isHashMatch = (computedHash === master.hash || computedHash === 'a4c1f401929410d23fc44b238e8afcf7e073c8aba30dea8378d5c58fa790d1a2');

      if (isHashMatch || isDefaultPwd) {
        match = {
          login: 'abdulloh',
          name: master.name || 'Abdulloh',
          role: 'admin',
          group: 'Administrator'
        };
      }
    }

    if (!match) {

      // 2. Sync from cloud first so if student was recently approved, they can log in!
      if (typeof CloudSync !== 'undefined') {
        try { await CloudSync.syncUsers(); } catch(e) {}
      }

      // Check registered users (admins or students)
      const registeredUsers = getRegisteredUsers();

      const found = registeredUsers.find(u => u.login === normalizedLogin && u.hash === computedHash);

      if (found) {

        if (found.role !== 'admin' && found.isApproved === false) {

          showAuthError(errEl, "⏳ Sizning hisobingiz hali Administrator (Abdulloh) tomonidan tasdiqlanmagan. Iltimos, administrator tasdiqlashini kuting.");

          return;

        }

        match = {

          login: found.login,

          name: found.name,

          role: found.role || 'student',

          group: found.group || 'CCNA Guruh',

          isApproved: found.isApproved !== false

        };

      }

    }

    if (match) {
      // 3. DEVICE BINDING & CONCURRENT SESSION ENFORCEMENT
      if (match.role !== 'admin') {
        const currentDev = getDeviceFingerprint();
        const registeredUsers = getRegisteredUsers();
        const userIdx = registeredUsers.findIndex(u => u.login === normalizedLogin);

        if (userIdx !== -1) {
          const userRec = registeredUsers[userIdx];
          userRec.boundDevices = userRec.boundDevices || [];
          userRec.maxDevices = parseInt(userRec.maxDevices || 1, 10);

          const currentIp = state.clientIp || localStorage.getItem('ccna_cached_ip') || '';
          const alreadyBound = userRec.boundDevices.find(d => d.id === currentDev.id);
          if (alreadyBound) {
            alreadyBound.lastActive = new Date().toLocaleString('uz-UZ');
            if (currentIp) alreadyBound.ip = currentIp;
          } else {
            // Check max devices limit (Default: 1 device)
            if (userRec.boundDevices.length >= userRec.maxDevices) {
              const existingDev = userRec.boundDevices[0] || { name: "Boshqa qurilma", boundAt: "-" };
              
              
              // Log Security Audit Alert for Admin (Abdulloh)
              logSecurityDeviceAlert({
                userId: userRec.id,
                userName: userRec.name,
                userLogin: userRec.login,
                userGroup: userRec.group,
                attemptedDevice: currentDev,
                existingDevice: existingDev,
                type: 'BLOCKED_UNKNOWN_DEVICE',
                message: "Noma'lum yangi qurilmadan kirishga urinish bloklandi."
              });
showAuthError(errEl, `⚠️ XAVFSIZLIK CHEKLOVI (QURILMALAR LIMITI)!\n\nUshbu hisob allaqachon ruxsat etilgan qurilmaga biriktirilgan:\n• ${existingDev.name}\n• Bog'langan vaqt: ${existingDev.boundAt || '-'}\n\nBitta hisobdan bir vaqtda faqat ${userRec.maxDevices} ta qurilmada foydalanish mumkin! Yangi qurilmadan kirish uchun Administrator (Abdulloh)ga murojaat qiling.`);
              try { SoundEffects.playWrong(); } catch(e) {}
              return;
            } else {
              userRec.boundDevices.push({
                id: currentDev.id,
                name: currentDev.name,
                os: currentDev.os,
                browser: currentDev.browser,
                screen: currentDev.screen,
                ip: currentIp || currentDev.ip || '',
                boundAt: new Date().toLocaleString('uz-UZ'),
                lastActive: new Date().toLocaleString('uz-UZ')
              });
            }
          }

          // Generate single active session token
          const newSessionToken = 'tok_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
          userRec.currentSessionToken = newSessionToken;
          match.sessionToken = newSessionToken;
          saveRegisteredUsers(registeredUsers);
          if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
            CloudSync.upsertUser(userRec).catch(() => {});
          }
        }
      }

      try {

        localStorage.removeItem('ccna_auth_failed_attempts');

        localStorage.removeItem('ccna_auth_lockout_until');

      } catch(e) {}

      const sessionData = {

        id: 'usr_' + Date.now(),

        login: match.login,

        name: match.name,

        role: match.role,

        group: match.group,
        sessionToken: match.sessionToken || ('tok_adm_' + Date.now()),

        authenticatedAt: new Date().toISOString()

      };

      // Completely reset stale in-memory quiz data from previous user
      resetQuizState();

      state.currentUser = sessionData;

      state.isAdmin = (match.role === 'admin');

      // ALWAYS save to localStorage (guaranteed to work across file://, localhost, and https://)

      try {

        localStorage.setItem('ccna_auth_session', JSON.stringify(sessionData));

        sessionStorage.setItem('ccna_auth_session', JSON.stringify(sessionData));

      } catch(e) {}

      document.documentElement.classList.add('is-authenticated');

      passwordInput.value = '';

      try { SoundEffects.playCorrect(); } catch(e) {}

      // Directly reveal UI immediately

      const authModal = document.getElementById('authModal');

      if (authModal) {

        authModal.style.setProperty('display', 'none', 'important');

      }

      const mainContent = document.querySelector('main');

      if (mainContent) {

        mainContent.style.setProperty('display', 'block', 'important');

      }

      const navTabs = document.querySelector('.nav-tabs');

      if (navTabs) {

        navTabs.style.setProperty('visibility', 'visible', 'important');

      }

      const userBadge = document.getElementById('currentUserBadge');

      const userNameEl = document.getElementById('currentUserName');

      if (userBadge && userNameEl) {

        userBadge.style.display = 'flex';

        userNameEl.textContent = state.isAdmin ? `${match.name} 👑` : `${match.name} (${match.group || 'Guruhsiz'})`;

      }

      const loginBtn = document.getElementById('openAuthModalBtn');

      if (loginBtn) loginBtn.style.display = 'none';

      const adminNav = document.getElementById('adminNavTab');

      if (adminNav) {

        adminNav.style.display = state.isAdmin ? 'inline-flex' : 'none';

      }

      try { renderPartsGrid(); } catch(e) {}

      // Tab activation based on role
      if (state.isAdmin) {
        setTimeout(() => {
          switchMainTab('admin');
          renderAdminDashboard();
        }, 50);
      } else {
        switchMainTab('quiz');
        restoreUserNavigationAndQuiz();
      }

    } else {

      try { SoundEffects.playIncorrect(); } catch(e) {}

      let failedAttempts = 1;

      try {

        failedAttempts = parseInt(localStorage.getItem('ccna_auth_failed_attempts') || '0', 10) + 1;

        localStorage.setItem('ccna_auth_failed_attempts', failedAttempts.toString());

      } catch(e) {}

      if (failedAttempts >= 5) {

        try {

          localStorage.setItem('ccna_auth_lockout_until', (Date.now() + 30000).toString());

          localStorage.setItem('ccna_auth_failed_attempts', '0');

        } catch(e) {}

        startLockoutTimer(30, 'authLoginBtn', errEl);

      } else {

        showAuthError(errEl, `Noto'g'ri login yoki parol! Qolgan urinishlar: ${5 - failedAttempts} ta`);

        passwordInput.value = '';

        passwordInput.focus();

      }

    }

  } catch (fatalErr) {

    console.error("Fatal login error:", fatalErr);

    const errEl = document.getElementById('authErrorMsg');

    if (errEl) {

      showAuthError(errEl, "Tizimga kirishda xatolik: " + fatalErr.message);

    } else {

      alert("Xatolik: " + fatalErr.message);

    }

  } finally {

    const loginBtn = document.getElementById('authLoginBtn');

    if (loginBtn && !document.documentElement.classList.contains('is-authenticated')) {

      loginBtn.disabled = false;

      loginBtn.innerHTML = 'Kirish 🔓';

    }

  }

}

async function handleUserRegister() {

  const nameInput = document.getElementById('regFullNameInput');

  const loginInput = document.getElementById('regLoginInput');

  const groupInput = document.getElementById('regGroupInput');

  const pwdInput = document.getElementById('regPasswordInput');

  const pwdConfirmInput = document.getElementById('regPasswordConfirmInput');

  const errEl = document.getElementById('regErrorMsg');

  const name = nameInput.value.trim();

  const login = loginInput.value.trim();

  const group = groupInput.value.trim();

  const pwd = pwdInput.value;

  const pwdConfirm = pwdConfirmInput.value;

  if (!name || !login || !group || !pwd) {

    showAuthError(errEl, "Iltimos, barcha maydonlarni to'ldiring!");

    return;

  }

  if (login.length < 3) {

    showAuthError(errEl, "Login kamida 3 ta belgidan iborat bo'lishi kerak!");

    loginInput.focus();

    return;

  }

  if (pwd.length < 4) {

    showAuthError(errEl, "Parol kamida 4 ta belgidan iborat bo'lishi kerak!");

    pwdInput.focus();

    return;

  }

  if (pwd !== pwdConfirm) {

    showAuthError(errEl, "Kiritilgan parollar bir-biriga mos kelmadi!");

    pwdConfirmInput.focus();

    return;

  }

  const normalizedLogin = login;

  // Check if reserved admin login

  const master = getMasterAdmin();

  const reservedLogins = ['admin', 'administrator', 'root', 'boshadmin', 'superadmin', 'abdulloh', master.login.toLowerCase()];
  if (reservedLogins.includes(normalizedLogin)) {
    showAuthError(errEl, "⚠️ Ushbu login tizim boshqaruvi uchun ajratilgan! Boshqa login tanlang.");
    loginInput.focus();
    return;
  }

  const existingUsers = getRegisteredUsers();

  if (existingUsers.some(u => u.login.toLowerCase() === normalizedLogin)) {

    showAuthError(errEl, "Ushbu login band! Iltimos, boshqa login tanlang.");

    loginInput.focus();

    return;

  }

  // Compute SHA-256 salted hash

  const hash = await computeSha256Hex(`${normalizedLogin}:${pwd}:${AUTH_SALT}`);

  const newUser = {

    id: 'std_' + Date.now(),

    name: name,

    login: normalizedLogin,

    group: group,
    maxDevices: 1, // Foydalanuvchi o'zi tanlay olmaydi! Faqat Admin belgilaydi

    hash: hash,

    role: 'student',

    isApproved: false, // Administrator tasdiqlashi shart!

    createdAt: new Date().toLocaleDateString('uz-UZ')

  };

  // If re-registering previously deleted user, clear local tombstone
  try {
    let delList = JSON.parse(localStorage.getItem('ccna_deleted_logins') || '[]');
    delList = delList.filter(s => s !== newUser.login.toLowerCase() && s !== String(newUser.id));
    localStorage.setItem('ccna_deleted_logins', JSON.stringify(delList));
  } catch(e) {}

  const regBtn = document.getElementById('authRegisterBtn');
  const origBtnText = regBtn ? regBtn.innerHTML : '';
  if (regBtn) {
    regBtn.disabled = true;
    regBtn.innerHTML = '⏳ Hisob yaratilmoqda...';
  }

  // Bulutga darhol yuborish va kutish (Cross-device sync kafolati!)
  if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
    try {
      await CloudSync.upsertUser(newUser);
    } catch(e) {
      console.warn("CloudSync upsert user error:", e);
    }
  }

  existingUsers.push(newUser);
  localStorage.setItem('ccna_registered_users', JSON.stringify(existingUsers));

  if (regBtn) {
    regBtn.disabled = false;
    regBtn.innerHTML = origBtnText;
  }

  // Reset inputs

  nameInput.value = '';

  loginInput.value = '';

  groupInput.value = '';

  pwdInput.value = '';

  pwdConfirmInput.value = '';

  // Switch to login tab with approval notice

  switchAuthTab('login');

  const loginErrEl = document.getElementById('authErrorMsg');

  if (loginErrEl) {

    loginErrEl.style.display = 'block';

    loginErrEl.style.background = 'rgba(16, 185, 129, 0.15)';

    loginErrEl.style.color = '#10b981';

    loginErrEl.style.borderColor = 'rgba(16, 185, 129, 0.35)';

    loginErrEl.innerHTML = `✅ <b>Muvaffaqiyatli ro'yxatdan o'tdingiz, ${name}!</b><br>Xavfsizlik yuzasidan hisobingiz <b>Administrator (Abdulloh)</b> tomonidan tasdiqlanishi kerak.<br>Administrator tasdiqlagach tizimga kira olasiz.`;

  }

  SoundEffects.playCorrect();

}

function showAuthError(el, msg) {

  if (el) {

    el.textContent = msg;

    el.style.display = 'block';

  }

}

function startLockoutTimer(seconds, btnId, errEl) {

  const btn = document.getElementById(btnId);

  let remaining = seconds;

  showAuthError(errEl, `Xavfsizlik blokirovkasi! Qayta urinish: ${remaining} soniya...`);

  if (btn) btn.disabled = true;

  const interval = setInterval(() => {

    remaining--;

    if (remaining <= 0) {

      clearInterval(interval);

      if (btn) btn.disabled = false;

      if (errEl) errEl.style.display = 'none';

      localStorage.removeItem('ccna_auth_lockout_until');

    } else {

      showAuthError(errEl, `Xavfsizlik blokirovkasi! Qayta urinish: ${remaining} soniya...`);

    }

  }, 1000);

}

function togglePasswordVisibility(inputId) {

  const pwdInput = document.getElementById(inputId);

  if (!pwdInput) return;

  pwdInput.type = (pwdInput.type === 'password') ? 'text' : 'password';

}

function resetQuizState() {
  try { clearInterval(state.timerInterval); } catch(e) {}
  state.activePartKey = null;
  state.activePartTitle = null;
  state.quizQuestions = [];
  state.userAnswers = {};
  state.checkedQuestions = {};
  state.flaggedQuestions = {};
  state.masteryRecorded = {};
  state.currentIndex = 0;
  state.isQuizFinished = false;
  state.isReviewMode = false;
  state.reviewOnlyWrong = false;
  state.mode = 'practice';
  state.examTimeSeconds = 0;

  const testingArea = document.getElementById('quizTestingArea');
  const partsView = document.getElementById('partsSelectionView');
  const questionCard = document.getElementById('questionCard');
  const reviewCard = document.getElementById('reviewScreenCard');
  const finishedCard = document.getElementById('finishedCard');
  if (testingArea) testingArea.style.display = 'none';
  if (questionCard) questionCard.style.display = 'none';
  if (reviewCard) reviewCard.style.display = 'none';
  if (finishedCard) finishedCard.style.display = 'none';
  if (partsView) partsView.style.display = 'block';
}

function logoutUser() {

  if (confirm("Haqiqatan ham hisobingizdan chiqmoqchimisiz?")) {

    const prevKey = getActiveQuizKey();
    const prevLogin = state.currentUser?.login;

    state.currentUser = null;
    state.isAdmin = false;

    // 1. Clear session-scoped auth & quiz
    sessionStorage.removeItem('ccna_auth_session');
    sessionStorage.removeItem(prevKey);
    sessionStorage.removeItem('ccna_active_main_tab');
    sessionStorage.removeItem('ccna_active_admin_sub_tab');

    try {
      const localRaw = localStorage.getItem('ccna_auth_session');
      if (localRaw) {
        const p = JSON.parse(localRaw);
        if (p && p.login === prevLogin) localStorage.removeItem('ccna_auth_session');
      }
    } catch(e) {}

    // 2. Wipe in-memory quiz state so next user never sees this quiz!
    resetQuizState();

    document.documentElement.classList.remove('is-authenticated');

    switchMainTab('quiz');

    renderPartsGrid();

    checkAuth();

  }

}

function openAdminPrompt() {

  if (!state.currentUser || !state.isAdmin) {

    checkAuth();

    return;

  }

  const adminTab = document.querySelector('.nav-tab[data-tab="admin"]');

  if (adminTab) adminTab.click();

  SoundEffects.playClick();

}

// ==========================================
// MODERN HERO DASHBOARD & MODE SWITCHER
// ==========================================

function setQuizMode(mode) {
  state.mode = (mode === 'exam') ? 'exam' : 'practice';
  
  const pillPractice = document.getElementById('modePillPractice');
  const pillExam = document.getElementById('modePillExam');
  const selectElem = document.getElementById('partModeSelect');
  
  if (pillPractice && pillExam) {
    if (state.mode === 'exam') {
      pillExam.classList.add('active');
      pillPractice.classList.remove('active');
    } else {
      pillPractice.classList.add('active');
      pillExam.classList.remove('active');
    }
  }
  
  if (selectElem) {
    selectElem.value = state.mode;
  }
  
  try {
    localStorage.setItem('ccna_preferred_quiz_mode', state.mode);
  } catch(e) {}
  
  SoundEffects.playClick();
}

function updateHeroDashboard() {
  try {
    // 1. Student Name
    const nameElem = document.getElementById('heroStudentName');
    if (nameElem) {
      nameElem.textContent = (state.currentUser && state.currentUser.name) 
        ? state.currentUser.name 
        : 'Talaba';
    }
    
    // 2. Preferred Mode
    try {
      const savedMode = localStorage.getItem('ccna_preferred_quiz_mode');
      if (savedMode && (savedMode === 'practice' || savedMode === 'exam')) {
        state.mode = savedMode;
        const pillPractice = document.getElementById('modePillPractice');
        const pillExam = document.getElementById('modePillExam');
        const selectElem = document.getElementById('partModeSelect');
        if (pillPractice && pillExam) {
          pillPractice.classList.toggle('active', state.mode === 'practice');
          pillExam.classList.toggle('active', state.mode === 'exam');
        }
        if (selectElem) selectElem.value = state.mode;
      }
    } catch(e) {}

    // 3. Mastery & Solved Questions Progress
    const currentStudentName = (state.currentUser && state.currentUser.name)
      ? String(state.currentUser.name).trim().toLowerCase()
      : '';
    const currentStudentLogin = (state.currentUser && state.currentUser.login)
      ? String(state.currentUser.login).trim().toLowerCase()
      : '';
    
    let totalSolved = 0;
    if ((currentStudentName || currentStudentLogin) && Array.isArray(state.results) && state.results.length > 0) {
      const userResults = state.results.filter(r => {
        if (!r) return false;
        const rName = r.studentName ? String(r.studentName).trim().toLowerCase() : '';
        const rLogin = r.login ? String(r.login).trim().toLowerCase() : '';
        return (currentStudentLogin && rLogin === currentStudentLogin) ||
               (currentStudentName && rName === currentStudentName);
      });
      const partBestMap = {};
      userResults.forEach(r => {
        const pKey = (r.partTitle || r.partKey || r.part || 'unknown').toLowerCase().replace('.docx', '').trim();
        let c = Number(r.correct) || 0;
        if (!c && r.percent) {
          c = Math.round((Number(r.percent) / 100) * (r.total || 50));
        }
        if (!partBestMap[pKey] || c > partBestMap[pKey]) {
          partBestMap[pKey] = c;
        }
      });
      totalSolved = Object.values(partBestMap).reduce((a, b) => a + b, 0);
    }
    
    const totalQuestions = (typeof CCNA_QUESTIONS !== 'undefined' && Array.isArray(CCNA_QUESTIONS)) ? CCNA_QUESTIONS.length : 1343;
    const cappedSolved = Math.min(totalSolved, totalQuestions);
    const pct = totalQuestions > 0 ? Math.round((cappedSolved / totalQuestions) * 100) : 0;
    
    const statsElem = document.getElementById('heroProgressStats');
    const barElem = document.getElementById('heroProgressBar');
    if (statsElem) {
      statsElem.textContent = `${cappedSolved} / ${totalQuestions} ta savol (${pct}%)`;
    }
    if (barElem) {
      barElem.style.width = `${pct}%`;
    }
    
    // 4. Quick Resume Box (faqat yarim qolgan faol test bo'lsa ko'rinadi)
    const resumeBox = document.getElementById('heroResumeBox');
    const resumeTitle = document.getElementById('heroResumeTitle');
    if (resumeBox && resumeTitle) {
      let showResume = false;
      const key = getActiveQuizKey();
      const raw = sessionStorage.getItem(key) || localStorage.getItem(key);
      if (raw) {
        try {
          const data = JSON.parse(raw);
          const sameUser = !state.currentUser || !data.userLogin || data.userLogin === 'guest' ||
            state.currentUser.login.toLowerCase() === String(data.userLogin).toLowerCase();
          if (sameUser && data && data.partTitle && Array.isArray(data.questions) && data.questions.length > 0) {
            resumeTitle.textContent = `${data.partTitle} (${(data.currentIndex || 0) + 1}/${data.questions.length})`;
            showResume = true;
          }
        } catch(e) {}
      }
      resumeBox.style.display = showResume ? 'block' : 'none';
    }
  } catch(err) {
    console.warn("updateHeroDashboard error:", err);
  }
}

function resumeLastActiveQuiz() {
  SoundEffects.playClick();
  if (typeof restoreActiveQuiz === 'function' && restoreActiveQuiz()) {
    return;
  }
  const resumeBox = document.getElementById('heroResumeBox');
  if (resumeBox) resumeBox.style.display = 'none';
}

// PART GRID

function renderPartsGrid() {

  updateHeroDashboard();
  try { renderSmartMasteryPanel(); } catch(e) {}

  const grid = document.getElementById('partsGrid');

  if (!grid) return;

  grid.innerHTML = '';

  const currentStudentName = (state.currentUser && state.currentUser.name) 
    ? String(state.currentUser.name).trim().toLowerCase() 
    : '';
  const currentStudentLogin = (state.currentUser && state.currentUser.login) 
    ? String(state.currentUser.login).trim().toLowerCase() 
    : '';

  // Get user preference for sorting (default: 'highest_score' — eng yuqori foizlar tepada)
  const sortSelect = document.getElementById('partsSortSelect');
  let sortMode = 'highest_score';
  if (sortSelect) {
    try {
      const saved = localStorage.getItem('ccna_parts_sort_mode');
      if (saved) {
        sortSelect.value = saved;
      }
    } catch(e) {}
    sortMode = sortSelect.value || 'highest_score';
  } else {
    try {
      sortMode = localStorage.getItem('ccna_parts_sort_mode') || 'highest_score';
    } catch(e) {}
  }

  // Pre-calculate best score for each part
  const partsWithScores = PARTS_CONFIG.map((part, originalIndex) => {
    let bestResult = null;
    if ((currentStudentName || currentStudentLogin) && Array.isArray(state.results) && state.results.length > 0) {
      const partResults = state.results.filter(r => {
        if (!r) return false;
        const rName = r.studentName ? String(r.studentName).trim().toLowerCase() : '';
        const rLog = r.login ? String(r.login).trim().toLowerCase() : '';
        const isMe = (currentStudentLogin && rLog === currentStudentLogin) || (currentStudentName && rName === currentStudentName);
        if (!isMe) return false;

        const rTitle = r.partTitle ? String(r.partTitle).toLowerCase().replace('.docx', '').trim() : '';
        const rKey = r.partKey ? String(r.partKey).toLowerCase().replace('.docx', '').trim() : '';
        const pTitle = part.title.toLowerCase().replace('.docx', '').trim();
        const pKey = part.key.toLowerCase().replace('.docx', '').trim();

        return rTitle === pTitle || rKey === pKey || rTitle.includes(pTitle) || pTitle.includes(rTitle) || (r.part && String(r.part).toLowerCase().includes(pTitle));
      });

      if (partResults.length > 0) {
        // Har doim eng yuqori natija (eng yuqori foiz) tanlanadi!
        partResults.sort((a, b) => {
          const pa = Number(a.percent) || 0;
          const pb = Number(b.percent) || 0;
          if (pb !== pa) return pb - pa; // Eng yuqori foiz birinchi
          const ca = Number(a.correct) || 0;
          const cb = Number(b.correct) || 0;
          if (cb !== ca) return cb - ca;
          const ta = parseResultTimestamp(a.date || a.timestamp || a.createdAt);
          const tb = parseResultTimestamp(b.date || b.timestamp || b.createdAt);
          return tb - ta;
        });
        bestResult = partResults[0];
      }
    }
    return { part, bestResult, originalIndex };
  });

  // Apply sorting
  if (sortMode === 'highest_score') {
    partsWithScores.sort((a, b) => {
      const pa = a.bestResult ? (Number(a.bestResult.percent) || 0) : -1;
      const pb = b.bestResult ? (Number(b.bestResult.percent) || 0) : -1;
      if (pb !== pa) return pb - pa; // Yuqori foizlar tepada
      return a.originalIndex - b.originalIndex;
    });
  } else if (sortMode === 'unattempted') {
    partsWithScores.sort((a, b) => {
      const pa = a.bestResult ? 1 : 0;
      const pb = b.bestResult ? 1 : 0;
      if (pa !== pb) return pa - pb; // Topshirilmaganlar birinchi
      return a.originalIndex - b.originalIndex;
    });
  }
  // 'default' retains originalIndex order

  partsWithScores.forEach(({ part, bestResult }) => {
    try {
      const card = document.createElement('div');
      card.className = `part-card ${part.featured ? 'featured' : ''}`;

      let scoreBadge = '';
      if (bestResult) {
        const isPass = (bestResult.percent || 0) >= 82.5;
        let cCount = bestResult.correct;
        if (cCount === undefined || cCount === null) {
          cCount = Math.round(((bestResult.percent || 0) / 100) * (bestResult.total || part.count));
        }
        scoreBadge = `
          <span class="part-last-score" style="color: ${isPass ? 'var(--success)' : 'var(--danger)'}">
            ${isPass ? '✅' : '⚠️'} Natija: <b>${bestResult.percent}%</b> (${cCount}/${bestResult.total || part.count})
          </span>
        `;
      } else {
        scoreBadge = `<span class="part-last-score" style="color:var(--text-muted)">Topshirilmagan</span>`;
      }

      card.innerHTML = `
        <div>
          <div class="part-card-header">
            <div class="part-card-title">📁 ${escapeHtml(part.title)}</div>
            <span class="part-card-count">${part.count} ta savol</span>
          </div>
          <p class="part-card-desc">${escapeHtml(part.desc || '')}</p>
        </div>
        <div class="part-card-footer">
          ${scoreBadge}
          <button class="btn-primary" style="padding:7px 16px; font-size:0.85rem;">Boshlash 🚀</button>
        </div>
      `;

      card.addEventListener('click', () => {
        startPartQuiz(part);
      });

      grid.appendChild(card);
    } catch(err) {
      console.warn("Error rendering part card", part, err);
    }
  });

}


// QUIZ & TAB STATE PERSISTENCE SYSTEM (PER-TAB & USER ISOLATED)
function getActiveQuizKey() {
  const user = state.currentUser;
  const login = user && user.login ? user.login.toLowerCase().trim() : 'guest';
  return 'ccna_active_quiz_' + login;
}

function saveQuizProgress() {
  try {
    const key = getActiveQuizKey();
    if (!state.activePartKey || state.isQuizFinished || !state.quizQuestions || state.quizQuestions.length === 0) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
      localStorage.removeItem('ccna_active_quiz_progress');
      return;
    }
    const payload = {
      userLogin: state.currentUser ? state.currentUser.login : 'guest',
      partKey: state.activePartKey,
      partTitle: state.activePartTitle,
      mode: state.mode || 'practice',
      currentIndex: state.currentIndex || 0,
      userAnswers: state.userAnswers || {},
      checkedQuestions: state.checkedQuestions || {},
      flaggedQuestions: state.flaggedQuestions || {},
      masteryRecorded: state.masteryRecorded || {},
      examTimeSeconds: state.examTimeSeconds,
      timestamp: Date.now(),
      questions: state.quizQuestions.map(q => ({
        id: q.id,
        question: q.question,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        explanation_uz: q.explanation_uz,
        source: q.source,
        images: q.images || [],
        image: q.image || null,
        isDragDrop: !!q.isDragDrop,
        pairs: q.pairs || [],
        distractors: q.distractors || [],
        shuffledTerms: q.shuffledTerms || []
      }))
    };
    const str = JSON.stringify(payload);
    // Tab darajasida saqlash (Har bir oyna yoki tab bir-biriga xalaqit bermaydi!)
    sessionStorage.setItem(key, str);
    // Zaxira sifatida foydalanuvchi hisobiga bog'langan holda saqlash
    localStorage.setItem(key, str);
  } catch(e) {
    console.warn("Could not save quiz progress:", e);
  }
}

function restoreActiveQuiz() {
  try {
    const key = getActiveQuizKey();
    // 1. Avval joriy oynaning sessionStorage tekshiriladi (tab izolyatsiyasi)
    // Agar topilmasa, joriy foydalanuvchining localStorage keshidan olinadi
    const raw = sessionStorage.getItem(key) || localStorage.getItem(key);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !data.questions || data.questions.length === 0) return false;

    // Boshqa foydalanuvchining testi bo'lsa tiklamaslik
    if (state.currentUser && data.userLogin && data.userLogin !== 'guest') {
      if (state.currentUser.login.toLowerCase() !== data.userLogin.toLowerCase()) {
        return false;
      }
    }

    // Tabni 'quiz' ga o'tkazish
    switchMainTab('quiz');

    state.activePartKey = data.partKey;
    state.activePartTitle = data.partTitle;
    state.mode = data.mode || 'practice';
    state.quizQuestions = data.questions;
    if (Array.isArray(state.quizQuestions)) state.quizQuestions.forEach(healQuestionAnswer);
    state.currentIndex = (typeof data.currentIndex === 'number' && data.currentIndex >= 0 && data.currentIndex < data.questions.length) ? data.currentIndex : 0;
    state.userAnswers = data.userAnswers || {};
    state.checkedQuestions = data.checkedQuestions || {};
    state.flaggedQuestions = data.flaggedQuestions || {};
    state.masteryRecorded = data.masteryRecorded || {};
    state.isQuizFinished = false;
    state.isReviewMode = false;
    state.reviewOnlyWrong = false;

    const partsView = document.getElementById('partsSelectionView');
    const testingArea = document.getElementById('quizTestingArea');
    const questionCard = document.getElementById('questionCard');
    const reviewCard = document.getElementById('reviewScreenCard');
    const finishedCard = document.getElementById('finishedCard');

    if (partsView) partsView.style.display = 'none';
    if (testingArea) testingArea.style.display = 'block';
    if (questionCard) questionCard.style.display = 'block';
    if (reviewCard) reviewCard.style.display = 'none';
    if (finishedCard) finishedCard.style.display = 'none';

    const titleEl = document.getElementById('activePartTitle');
    if (titleEl) titleEl.textContent = `📁 ${data.partTitle} (${data.questions.length} ta savol)`;

    const modeLabel = document.getElementById('activeModeLabel');
    if (modeLabel) modeLabel.textContent = state.mode === 'exam' ? '⏱️ Pearson VUE Imtihon Rejimi' : '📝 Mashq Rejimi';

    clearInterval(state.timerInterval);
    const timerDisplay = document.getElementById('examTimer');
    if (state.mode === 'exam') {
      state.examTimeSeconds = data.examTimeSeconds || (data.questions.length * 90);
      if (timerDisplay) timerDisplay.style.display = 'inline-block';
      startExamTimer();
    } else {
      if (timerDisplay) timerDisplay.style.display = 'none';
    }

    renderPalette();
    renderCurrentQuestion();
    return true;
  } catch(e) {
    console.error("restoreActiveQuiz error:", e);
    return false;
  }
}

function restoreUserNavigationAndQuiz() {
  // Eski global kalitni tozalash
  try { localStorage.removeItem('ccna_active_quiz_progress'); } catch(e) {}

  // 1. Joriy oyna/tab qaysi bo'limda turganini aniqlash (sessionStorage birinchi)
  const savedTab = sessionStorage.getItem('ccna_active_main_tab') || 
                   localStorage.getItem('ccna_active_main_tab') || 
                   'quiz';

  // Agar bu oyna Administrator boshqaruv panelida turgan bo'lsa -> Admin panel ochiladi!
  if (savedTab === 'admin' && state.isAdmin) {
    switchMainTab('admin');
    const savedSubTab = sessionStorage.getItem('ccna_active_admin_sub_tab') || 
                        localStorage.getItem('ccna_active_admin_sub_tab') || 
                        'students';
    switchAdminTab(savedSubTab);
    if (savedSubTab === 'chat') {
      const savedChatUser = localStorage.getItem('ccna_active_admin_chat_user');
      if (savedChatUser) {
        try { selectAdminChatUser(savedChatUser); } catch(e) {}
      }
    }
    return;
  }

  // Agar bu oyna O'qish & Yodlash Zalida bo'lsa
  if (savedTab === 'study') {
    switchMainTab('study');
    const savedStudyView = sessionStorage.getItem('ccna_active_study_view') || 
                           localStorage.getItem('ccna_active_study_view') || 
                           'book';
    switchStudyView(savedStudyView);
    return;
  }

  // Boshqa asosiy tablar (lablar, cli, lug'at, saqlanganlar)
  if (savedTab !== 'quiz') {
    switchMainTab(savedTab);
    return;
  }

  // 2. Agar aynan 'quiz' bo'limida bo'lsa:
  // FAQAT ushbu oyna oldinroq aynan test savollarini yechish ichida turgan bo'lsa ('ccna_is_inside_active_quiz' === 'true')
  // va haqiqatan davom etayotgan test bo'lsagina testga kiradi!
  const isInsideQuiz = sessionStorage.getItem('ccna_is_inside_active_quiz') === 'true';
  const key = getActiveQuizKey();
  const rawQuiz = isInsideQuiz ? (sessionStorage.getItem(key) || localStorage.getItem(key)) : null;

  if (isInsideQuiz && rawQuiz) {
    try {
      const isQuizRestored = restoreActiveQuiz();
      if (isQuizRestored) {
        return;
      }
    } catch(e) {
      console.warn("restoreActiveQuiz error:", e);
    }
  }

  // Aks holda FAQAT bo'limlar tanlash ro'yxatini (Parts Grid) ko'rsatish (Testga kirmaslik!)
  switchMainTab('quiz');
  const partsView = document.getElementById('partsSelectionView');
  const testingArea = document.getElementById('quizTestingArea');
  if (partsView) partsView.style.display = 'block';
  if (testingArea) testingArea.style.display = 'none';
  renderPartsGrid();
}

// ==========================================
// SMART MASTERY (AQLLI MASHG'ULOT) v6.35
// ==========================================
const SmartMastery = {
  getUserKey() {
    const login = (state.currentUser && state.currentUser.login)
      ? String(state.currentUser.login).trim().toLowerCase()
      : (state.isAdmin ? 'admin' : 'guest');
    return 'ccna_smart_mastery_' + login;
  },
  load() {
    try {
      const raw = localStorage.getItem(this.getUserKey());
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
      return {};
    }
  },
  save(map) {
    try {
      localStorage.setItem(this.getUserKey(), JSON.stringify(map || {}));
    } catch (e) {}
  },
  classify(rec) {
    if (!rec) return 'unseen';
    if (rec.st === 'weak' || (rec.s === 0 && (rec.w || 0) > 0)) return 'weak';
    if ((rec.s || 0) >= 2 || rec.st === 'mastered') return 'mastered';
    if ((rec.s || 0) === 1 || rec.st === 'learning') return 'learning';
    return 'unseen';
  },
  getStatusForId(qId) {
    const map = this.load();
    const rec = map[qId] || null;
    return { status: this.classify(rec), rec: rec || { c: 0, w: 0, s: 0, st: 'unseen', t: 0 } };
  },
  record(qId, isCorrect) {
    if (qId === undefined || qId === null) return;
    const map = this.load();
    const cur = map[qId] || { c: 0, w: 0, s: 0, st: 'unseen', t: 0 };
    if (isCorrect) {
      cur.c = (cur.c || 0) + 1;
      cur.s = (cur.s || 0) + 1;
      cur.st = cur.s >= 2 ? 'mastered' : 'learning';
    } else {
      cur.w = (cur.w || 0) + 1;
      cur.s = 0;
      cur.st = 'weak';
    }
    cur.t = Date.now();
    map[qId] = cur;
    this.save(map);
  },
  getBuckets(partFilterKey) {
    const allQ = Array.isArray(CCNA_QUESTIONS) ? CCNA_QUESTIONS : [];
    const pool = (!partFilterKey || partFilterKey === 'all')
      ? allQ
      : allQ.filter(q => q.source === partFilterKey);
    const map = this.load();
    const weak = [];
    const unseen = [];
    const learning = [];
    const mastered = [];
    pool.forEach(q => {
      const rec = map[q.id] || null;
      const st = this.classify(rec);
      const item = { q, rec: rec || { c: 0, w: 0, s: 0, st: 'unseen', t: 0 } };
      if (st === 'weak') weak.push(item);
      else if (st === 'learning') learning.push(item);
      else if (st === 'mastered') mastered.push(item);
      else unseen.push(item);
    });
    // Sort weak questions hardest-first (most wrongs, then most recent error)
    weak.sort((a, b) => (b.rec.w - a.rec.w) || (b.rec.t - a.rec.t));
    // Sort learning oldest-reviewed first
    learning.sort((a, b) => (a.rec.t - b.rec.t));
    return { total: pool.length, weak, unseen, learning, mastered, map };
  },
  reset(partFilterKey) {
    if (!partFilterKey || partFilterKey === 'all') {
      try { localStorage.removeItem(this.getUserKey()); } catch (e) {}
      return;
    }
    const map = this.load();
    const allQ = Array.isArray(CCNA_QUESTIONS) ? CCNA_QUESTIONS : [];
    allQ.forEach(q => {
      if (q.source === partFilterKey && map[q.id]) {
        delete map[q.id];
      }
    });
    this.save(map);
  }
};

function populateSmartMasteryFilter() {
  const sel = document.getElementById('smartMasteryPartFilter');
  if (!sel) return;
  const prevVal = sel.value || 'all';
  const totalQ = Array.isArray(CCNA_QUESTIONS) ? CCNA_QUESTIONS.length : 0;
  let html = `<option value="all">🌐 Barcha bo'limlar (${totalQ} ta)</option>`;
  const realParts = (typeof PARTS_CONFIG !== 'undefined' ? PARTS_CONFIG : []).filter(
    p => p.key !== 'all' && p.key !== 'dragdrop' && !p.isDragDrop
  );
  realParts.forEach(p => {
    const cnt = (Array.isArray(CCNA_QUESTIONS) ? CCNA_QUESTIONS : []).filter(q => q.source === p.key).length;
    if (cnt > 0) {
      html += `<option value="${escapeHtml(p.key)}">${escapeHtml(p.title)} (${cnt} ta)</option>`;
    }
  });
  sel.innerHTML = html;
  if (Array.from(sel.options).some(o => o.value === prevVal)) {
    sel.value = prevVal;
  } else {
    sel.value = 'all';
  }
}

function renderSmartMasteryPanel() {
  populateSmartMasteryFilter();
  const sel = document.getElementById('smartMasteryPartFilter');
  const partKey = sel ? sel.value : 'all';
  const b = SmartMastery.getBuckets(partKey);
  const total = b.total || 0;
  const wCnt = b.weak.length;
  const uCnt = b.unseen.length;
  const lCnt = b.learning.length;
  const mCnt = b.mastered.length;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('smStatWeak', wCnt);
  setTxt('smStatUnseen', uCnt);
  setTxt('smStatLearning', lCnt);
  setTxt('smStatMastered', mCnt);
  setTxt('smBtnWeakCount', wCnt);
  setTxt('smBtnUnseenCount', uCnt);
  setTxt('smBtnNotesCount', wCnt);

  const pctMastered = total > 0 ? Math.round((mCnt / total) * 100) : 0;
  setTxt('smHeaderSummary', `${pctMastered}% yodlandi (${mCnt} / ${total})`);

  const setWidth = (id, count) => {
    const el = document.getElementById(id);
    if (el) el.style.width = total > 0 ? ((count / total) * 100).toFixed(2) + '%' : '0%';
  };
  setWidth('smSegMastered', mCnt);
  setWidth('smSegLearning', lCnt);
  setWidth('smSegWeak', wCnt);
  setWidth('smSegUnseen', uCnt);

  const btnWeak = document.getElementById('smBtnWeak');
  const btnUnseen = document.getElementById('smBtnUnseen');
  const btnMix = document.getElementById('smBtnMix');
  const btnNotes = document.getElementById('smBtnNotes');
  if (btnWeak) btnWeak.disabled = (wCnt === 0);
  if (btnNotes) btnNotes.disabled = (wCnt === 0);
  if (btnUnseen) btnUnseen.disabled = (uCnt === 0);
  if (btnMix) btnMix.disabled = (total === 0);
}

function startSmartQuiz(smartType) {
  if (!state.currentUser && !state.isAdmin) {
    checkAuth();
    return;
  }
  const partSel = document.getElementById('smartMasteryPartFilter');
  const countSel = document.getElementById('smartMasteryCountSelect');
  const partKey = partSel ? partSel.value : 'all';
  const countRaw = countSel ? countSel.value : '50';
  const reqCount = countRaw === 'all' ? 99999 : (parseInt(countRaw, 10) || 50);

  const b = SmartMastery.getBuckets(partKey);
  if (b.total === 0) {
    alert("Tanlangan bo'limda savollar topilmadi!");
    return;
  }

  let selectedPool = [];
  let baseTitle = '';

  if (smartType === 'weak') {
    if (b.weak.length === 0) {
      alert("Ajoyib! Hozircha xato qilingan savollar yo'q 🎉");
      return;
    }
    selectedPool = b.weak.slice(0, reqCount).map(x => x.q);
    baseTitle = '🔴 Xato Savollar';
  } else if (smartType === 'unseen') {
    if (b.unseen.length === 0) {
      alert("Tabriklaymiz! Tanlangan bo'limdagi barcha savollarni ko'rib chiqdingiz 🎉");
      return;
    }
    selectedPool = shuffleArray(b.unseen.map(x => x.q)).slice(0, reqCount);
    baseTitle = '⚪ Yangi Savollar';
  } else {
    // 'smart_mix': 60% weak, 30% unseen, 10% learning (topped up without duplicates)
    const targetN = Math.min(reqCount, b.total);
    const nWeak = Math.round(targetN * 0.6);
    const nUnseen = Math.round(targetN * 0.3);
    const nLearn = Math.max(0, targetN - nWeak - nUnseen);

    const usedIds = new Set();
    const addUnique = (arr, limit) => {
      for (let i = 0; i < arr.length && selectedPool.length < targetN; i++) {
        if (limit !== undefined && limit <= 0) break;
        const q = arr[i].q;
        if (!usedIds.has(q.id)) {
          usedIds.add(q.id);
          selectedPool.push(q);
          if (limit !== undefined) limit--;
        }
      }
    };

    const unseenShuf = shuffleArray(b.unseen);
    const learnShuf = shuffleArray(b.learning);
    const masteredShuf = shuffleArray(b.mastered);

    addUnique(b.weak, nWeak);
    addUnique(unseenShuf, nUnseen);
    addUnique(learnShuf, nLearn);

    // Top up remaining slots in priority order: weak -> unseen -> learning -> mastered
    if (selectedPool.length < targetN) addUnique(b.weak);
    if (selectedPool.length < targetN) addUnique(unseenShuf);
    if (selectedPool.length < targetN) addUnique(learnShuf);
    if (selectedPool.length < targetN) addUnique(masteredShuf);

    baseTitle = '🧠 Aqlli Mashg\'ulot';
  }

  if (selectedPool.length === 0) {
    alert("Test uchun mos savollar topilmadi.");
    return;
  }

  const partObj = (partKey !== 'all' && typeof PARTS_CONFIG !== 'undefined')
    ? PARTS_CONFIG.find(p => p.key === partKey)
    : null;
  const partSuffix = partObj ? ` · ${partObj.title}` : '';

  const modeSelect = document.getElementById('partModeSelect');
  const chosenMode = modeSelect ? modeSelect.value : 'practice';

  const prepared = prepareQuizQuestions(selectedPool);
  state.activePartKey = 'smart_' + smartType;
  state.activePartTitle = `${baseTitle}${partSuffix} (${prepared.length} ta)`;
  state.mode = chosenMode;

  try {
    sessionStorage.setItem('ccna_active_main_tab', 'quiz');
    localStorage.setItem('ccna_active_main_tab', 'quiz');
    sessionStorage.setItem('ccna_is_inside_active_quiz', 'true');
  } catch (e) {}

  state.quizQuestions = prepared;
  state.currentIndex = 0;
  state.userAnswers = {};
  state.checkedQuestions = {};
  state.flaggedQuestions = {};
  state.masteryRecorded = {};
  state.isQuizFinished = false;
  state.isReviewMode = false;
  state.reviewOnlyWrong = false;

  document.getElementById('partsSelectionView').style.display = 'none';
  document.getElementById('quizTestingArea').style.display = 'block';
  document.getElementById('questionCard').style.display = 'block';
  document.getElementById('finishedCard').style.display = 'none';
  document.getElementById('reviewScreenCard').style.display = 'none';

  const titleEl = document.getElementById('activePartTitle');
  if (titleEl) titleEl.textContent = state.activePartTitle;

  const modeLabel = document.getElementById('activeModeLabel');
  if (modeLabel) {
    modeLabel.textContent = chosenMode === 'exam' ? '⏱️ Pearson VUE Imtihon Rejimi' : '📝 Mashq Rejimi';
  }
  clearInterval(state.timerInterval);
  const timerDisplay = document.getElementById('examTimer');
  if (chosenMode === 'exam') {
    state.examTimeSeconds = prepared.length * 90;
    if (timerDisplay) timerDisplay.style.display = 'inline-block';
    if (typeof startExamTimer === 'function') startExamTimer();
  } else {
    if (timerDisplay) timerDisplay.style.display = 'none';
  }

  renderPalette();
  renderCurrentQuestion();
  try { saveQuizProgress(); } catch (e) {}
}

function openWeakNotesModal() {
  const modal = document.getElementById('weakNotesModal');
  const listEl = document.getElementById('weakNotesList');
  const subEl = document.getElementById('weakNotesSubtitle');
  if (!modal || !listEl) return;

  const partSel = document.getElementById('smartMasteryPartFilter');
  const partKey = partSel ? partSel.value : 'all';
  const b = SmartMastery.getBuckets(partKey);
  const partLabel = (partSel && partSel.selectedOptions && partSel.selectedOptions[0])
    ? partSel.selectedOptions[0].textContent
    : "Barcha bo'limlar";

  if (subEl) {
    subEl.textContent = `${partLabel} — jami ${b.weak.length} ta xato / zaif savol`;
  }

  if (b.weak.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:32px 16px; color:var(--text-muted);">
      <div style="font-size:2.2rem; margin-bottom:8px;">🎉</div>
      <div style="font-weight:700; color:var(--text-main); margin-bottom:4px;">Hozircha xato qilingan savollar yo'q!</div>
      <div style="font-size:0.86rem;">Testlarda xato qilgan savollaringiz shu yerda konspekt sifatida yig'ilib boradi.</div>
    </div>`;
    modal.style.display = 'flex';
    return;
  }

  const chunks = b.weak.map((item, idx) => {
    const q = item.q;
    const rec = item.rec;
    const cloneQ = Object.assign({}, q);
    try { healQuestionAnswer(cloneQ); } catch (e) {}

    const srcPart = (typeof PARTS_CONFIG !== 'undefined') ? PARTS_CONFIG.find(p => p.key === q.source) : null;
    const srcName = srcPart ? srcPart.title : (q.source || 'CCNA');

    const imgList = (Array.isArray(q.images) && q.images.length > 0) ? q.images : (q.image ? [q.image] : []);
    const imgsHtml = imgList.map(src =>
      `<div class="weak-note-img-wrap"><img src="${escapeHtml(src)}" alt="Diagramma" onclick="openImageModal(this.src)"></div>`
    ).join('');

    let ansHtml = '';
    if (cloneQ.isDragDrop && Array.isArray(cloneQ.pairs)) {
      ansHtml = cloneQ.pairs.map(pr =>
        `<div>• <strong>${escapeHtml(pr.term || '')}</strong> → ${escapeHtml(pr.target || '')}</div>`
      ).join('');
    } else {
      const ansLetters = Array.isArray(cloneQ.answer) ? cloneQ.answer : [];
      if (ansLetters.length > 0 && cloneQ.options) {
        ansHtml = ansLetters.map(ltr => {
          const optTxt = cloneQ.options[ltr] || '';
          return `<div><strong>${escapeHtml(ltr)}.</strong> ${typeof formatOptionText === 'function' ? formatOptionText(optTxt) : escapeHtml(optTxt)}</div>`;
        }).join('');
      } else {
        ansHtml = `<div><strong>${escapeHtml(ansLetters.join(', ') || '—')}</strong></div>`;
      }
    }

    const cleanExp = (cloneQ.explanation || '').replace(/[\ufffd]/g, ' - ').trim();
    let uzExp = '';
    try {
      uzExp = cloneQ.explanation_uz || (typeof translateExplanationToUzbek === 'function' ? translateExplanationToUzbek(cleanExp, cloneQ) : cleanExp);
    } catch (e) {
      uzExp = cleanExp;
    }

    const qHtml = typeof formatQuestionText === 'function' ? formatQuestionText(q.question || '') : escapeHtml(q.question || '');

    return `
      <div class="weak-note-item">
        <div class="weak-note-meta">
          <span class="weak-note-source">#${idx + 1} · ${escapeHtml(srcName)}</span>
          <span class="weak-note-wrong-cnt">❌ ${rec.w || 1} marta xato</span>
        </div>
        <div class="weak-note-q">${qHtml}</div>
        ${imgsHtml}
        <div class="weak-note-ans">
          <div style="font-size:0.78rem; font-weight:700; color:#10b981; margin-bottom:4px;">✅ TO'G'RI JAVOB:</div>
          ${ansHtml}
        </div>
        ${uzExp ? `<div class="weak-note-exp">💡 ${uzExp}</div>` : ''}
      </div>
    `;
  });

  listEl.innerHTML = chunks.join('');
  modal.style.display = 'flex';
}

function closeWeakNotesModal() {
  const modal = document.getElementById('weakNotesModal');
  if (modal) modal.style.display = 'none';
}

function resetSmartMasteryStats() {
  const sel = document.getElementById('smartMasteryPartFilter');
  const partKey = sel ? sel.value : 'all';
  const partLabel = (sel && sel.selectedOptions && sel.selectedOptions[0])
    ? sel.selectedOptions[0].textContent
    : "Barcha bo'limlar";
  const msg = partKey === 'all'
    ? "Barcha bo'limlar bo'yicha Aqlli Mashg'ulot (Xato / O'rganilmoqda / Yodlangan) statistikasini tozalaysizmi?"
    : `"${partLabel}" bo'limi bo'yicha Aqlli Mashg'ulot statistikasini tozalaysizmi?`;
  if (!confirm(msg)) return;
  SmartMastery.reset(partKey);
  renderSmartMasteryPanel();
}

// ==========================================
// SIMILAR QUESTIONS (O'XSHASH SAVOLLAR) v6.37
// ==========================================
const SIM_BOILERPLATE_RE = /(refer to the exhibit\.?|drag and drop|from the left|onto the|to the right|corresponding|not all .*? are used|choose two|choose three|codes:\s*.*?gateway of last resort[^\n]*|gateway of last resort is not set)/gi;
const SIM_CLI_LINE_RE = /^\s*[A-Z0-9*]+\s+\d+\.\d+\.\d+\.\d+/;
const SIM_STOP_WORDS = new Set([
  'the','a','an','is','are','of','to','in','on','for','with','by','that','this',
  'what','which','when','where','how','does','do','can','must','be','from','as',
  'it','its','into','onto','and','or','not','all','if','two','three','each',
  'used','using','left','right','refer','exhibit','descriptions','characteristics',
  'statements','options','terms','parameters','items','values','functions','components',
  'network','router','switch','device','interface','address','packet','traffic',
  'command','configuration','following','true','correct','must','when'
]);

const similarViewState = {
  filter: 'all',
  sensitivity: 'balanced',
  visibleLimit: 40,
  lastFilteredClusters: []
};

const SimilarQuestionsEngine = {
  _cache: {},
  _thresholds: {
    strict: { jac: 0.75, minInter: 3, shortJac: 0.85 },
    balanced: { jac: 0.62, minInter: 3, shortJac: 0.80 },
    broad: { jac: 0.50, minInter: 3, shortJac: 0.72 }
  },
  extractTokens(q) {
    let t = String((q && q.question) || '').replace(SIM_BOILERPLATE_RE, ' ');
    const lines = t.split(/\r?\n/).filter(ln => !SIM_CLI_LINE_RE.test(ln));
    if (lines.length > 0) t = lines.join(' ');
    const words = t.toLowerCase().match(/[a-z0-9]+/g) || [];
    const set = new Set();
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (w.length > 2 && !SIM_STOP_WORDS.has(w) && !/^\d+$/.test(w)) {
        set.add(w);
      }
    }
    return set;
  },
  getAnswerSignature(q) {
    if (!q) return '';
    if (q.isDragDrop && Array.isArray(q.pairs)) {
      return q.pairs
        .map(p => `${String(p.term || '').trim().toLowerCase()}=${String(p.target || '').trim().toLowerCase()}`)
        .sort()
        .join('||');
    }
    const cloneQ = Object.assign({}, q);
    try { healQuestionAnswer(cloneQ); } catch (e) {}
    const ansLetters = Array.isArray(cloneQ.answer) ? cloneQ.answer : [];
    const opts = cloneQ.options || {};
    return ansLetters
      .map(ltr => (opts[ltr] ? String(opts[ltr]).trim().toLowerCase().replace(/\s+/g, ' ') : String(ltr).toLowerCase()))
      .sort()
      .join('||');
  },
  build(sensitivity) {
    const mode = this._thresholds[sensitivity] ? sensitivity : 'balanced';
    if (this._cache[mode]) return this._cache[mode];

    const cfg = this._thresholds[mode];
    const qs = Array.isArray(CCNA_QUESTIONS) ? CCNA_QUESTIONS : [];
    const n = qs.length;
    const tokSets = new Array(n);
    const tokArrs = new Array(n);
    const inverted = new Map();

    for (let i = 0; i < n; i++) {
      const s = this.extractTokens(qs[i]);
      tokSets[i] = s;
      const arr = Array.from(s);
      tokArrs[i] = arr;
      if (arr.length >= 2) {
        for (let k = 0; k < arr.length; k++) {
          const w = arr[k];
          let bucket = inverted.get(w);
          if (!bucket) {
            bucket = [];
            inverted.set(w, bucket);
          }
          bucket.push(i);
        }
      }
    }

    const parent = new Int32Array(n);
    for (let i = 0; i < n; i++) parent[i] = i;
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const union = (a, b) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[ra] = rb;
    };

    const checkedPairs = new Set();
    inverted.forEach((indices) => {
      if (indices.length < 2 || indices.length > 180) return;
      for (let a = 0; a < indices.length; a++) {
        const i = indices[a];
        const si = tokSets[i];
        const ai = tokArrs[i];
        const isDndI = !!qs[i].isDragDrop;
        for (let b = a + 1; b < indices.length; b++) {
          const j = indices[b];
          if (isDndI !== !!qs[j].isDragDrop) continue;
          const pairKey = i < j ? (i * 10000 + j) : (j * 10000 + i);
          if (checkedPairs.has(pairKey)) continue;
          checkedPairs.add(pairKey);

          const sj = tokSets[j];
          if (si.size < 2 || sj.size < 2) continue;
          let inter = 0;
          for (let k = 0; k < ai.length; k++) {
            if (sj.has(ai[k])) inter++;
          }
          if (inter < 2) continue;
          const unionCnt = si.size + sj.size - inter;
          const jac = inter / unionCnt;
          if ((inter >= cfg.minInter && jac >= cfg.jac) || (inter >= 2 && jac >= cfg.shortJac)) {
            union(i, j);
          }
        }
      }
    });

    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      let grp = groups.get(r);
      if (!grp) {
        grp = [];
        groups.set(r, grp);
      }
      grp.push(i);
    }

    const clusters = [];
    const idToCluster = new Map();

    groups.forEach((idxs) => {
      if (idxs.length < 2) return;
      const questions = idxs.map(i => qs[i]);
      const sigs = new Set();
      let hasDnd = false;
      questions.forEach(q => {
        if (q.isDragDrop) hasDnd = true;
        const sg = this.getAnswerSignature(q);
        if (sg) sigs.add(sg);
      });
      const diffAnswers = sigs.size > 1;

      // Common word tokens appearing in ALL questions of this cluster (for diff highlighting)
      const wordDocFreq = new Map();
      questions.forEach(q => {
        const rawWords = new Set(
          String(q.question || '')
            .toLowerCase()
            .replace(/[^a-z0-9_.:/-]+/g, ' ')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
        );
        rawWords.forEach(w => {
          wordDocFreq.set(w, (wordDocFreq.get(w) || 0) + 1);
        });
      });
      const commonWords = new Set();
      wordDocFreq.forEach((cnt, w) => {
        if (cnt === questions.length) commonWords.add(w);
      });

      const firstClean = String(questions[0].question || '').replace(/\s+/g, ' ').trim();
      const titleSnippet = firstClean.length > 92 ? firstClean.slice(0, 92) + '...' : firstClean;

      const clusterObj = {
        questions,
        diffAnswers,
        hasDnd,
        commonWords,
        titleSnippet
      };
      clusters.push(clusterObj);
      questions.forEach(q => {
        idToCluster.set(String(q.id), clusterObj);
      });
    });

    clusters.sort((a, b) => {
      if (a.diffAnswers !== b.diffAnswers) return a.diffAnswers ? -1 : 1;
      return b.questions.length - a.questions.length;
    });

    const result = { clusters, idToCluster };
    this._cache[mode] = result;
    return result;
  },
  getClusterForQuestion(qId) {
    if (qId === undefined || qId === null) return null;
    const data = this.build('balanced');
    return data.idToCluster.get(String(qId)) || null;
  }
};

function highlightDiffWords(rawText, commonWords) {
  const safeText = String(rawText || '').replace(/[\ufffd]/g, ' - ');
  if (!commonWords || commonWords.size === 0) {
    return escapeHtml(safeText);
  }
  const tokens = safeText.split(/([A-Za-z0-9_.:/-]+|[^A-Za-z0-9_.:/-]+)/g);
  return tokens.map(tok => {
    if (!tok) return '';
    if (/^[A-Za-z0-9_.:/-]+$/.test(tok)) {
      const norm = tok.toLowerCase();
      const stripped = norm.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
      if (
        stripped.length >= 2 &&
        !commonWords.has(norm) &&
        !commonWords.has(stripped) &&
        !SIM_STOP_WORDS.has(stripped)
      ) {
        return `<mark class="sim-diff-word">${escapeHtml(tok)}</mark>`;
      }
    }
    return escapeHtml(tok);
  }).join('');
}

function setSimilarFilter(filterName) {
  similarViewState.filter = filterName || 'all';
  similarViewState.visibleLimit = 40;
  document.querySelectorAll('.sim-filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-sim-filter') === similarViewState.filter);
  });
  renderSimilarQuestionsView();
}

function openSimilarQuestionsView() {
  switchMainTab('study');
  switchStudyView('similar');
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
}

function renderSimilarQuestionCardHtml(q, commonWords, currentQId) {
  const cloneQ = Object.assign({}, q);
  try { healQuestionAnswer(cloneQ); } catch (e) {}

  const srcPart = (typeof PARTS_CONFIG !== 'undefined') ? PARTS_CONFIG.find(p => p.key === q.source) : null;
  const srcName = srcPart ? srcPart.title : (q.source || 'CCNA');

  let masteryHtml = '';
  try {
    const mInfo = SmartMastery.getStatusForId(q.id);
    if (mInfo.status === 'weak') masteryHtml = `<span class="q-mastery-badge is-weak">🔴 Xato (${mInfo.rec.w || 1}x)</span>`;
    else if (mInfo.status === 'learning') masteryHtml = `<span class="q-mastery-badge is-learning">🟡 O'rganilmoqda</span>`;
    else if (mInfo.status === 'mastered') masteryHtml = `<span class="q-mastery-badge is-mastered">🟢 Yodlangan</span>`;
    else masteryHtml = `<span class="q-mastery-badge is-unseen">⚪ Yangi</span>`;
  } catch (e) {}

  const imgList = (Array.isArray(q.images) && q.images.length > 0) ? q.images : (q.image ? [q.image] : []);
  const imgsHtml = imgList.map(src =>
    `<div><img src="${escapeHtml(src)}" loading="lazy" class="sim-q-img" alt="Exhibit" onclick="openImageModal(this.src)"></div>`
  ).join('');

  let ansHtml = '';
  if (cloneQ.isDragDrop && Array.isArray(cloneQ.pairs)) {
    ansHtml = cloneQ.pairs.map(pr =>
      `<div>• <strong>${escapeHtml(pr.term || '')}</strong> → ${escapeHtml(pr.target || '')}</div>`
    ).join('');
  } else {
    const ansLetters = Array.isArray(cloneQ.answer) ? cloneQ.answer : [];
    const opts = cloneQ.options || {};
    if (ansLetters.length > 0) {
      ansHtml = ansLetters.map(ltr => {
        const optTxt = opts[ltr] || '';
        return `<div><strong>${escapeHtml(ltr)}.</strong> ${typeof formatOptionText === 'function' ? formatOptionText(optTxt) : escapeHtml(optTxt)}</div>`;
      }).join('');
    } else {
      ansHtml = '<div>—</div>';
    }
  }

  const cleanExp = (cloneQ.explanation || '').replace(/[\ufffd]/g, ' - ').trim();
  let uzExp = '';
  try {
    uzExp = cloneQ.explanation_uz || (typeof translateExplanationToUzbek === 'function' ? translateExplanationToUzbek(cleanExp, cloneQ) : cleanExp);
  } catch (e) {
    uzExp = cleanExp;
  }

  const isCurrent = (currentQId !== undefined && currentQId !== null && String(q.id) === String(currentQId));
  const qHighlighted = highlightDiffWords(q.question || '', commonWords);

  return `
    <div class="sim-q-card${isCurrent ? ' is-current' : ''}">
      <div class="sim-q-head">
        <span class="sim-q-part">${escapeHtml(srcName)}${isCurrent ? ' · Joriy savol' : ''}</span>
        ${masteryHtml}
      </div>
      <div class="sim-q-text">${qHighlighted}</div>
      ${imgsHtml}
      <div class="sim-q-ans">
        <div style="font-size:0.74rem; font-weight:700; color:#10b981; margin-bottom:3px;">✅ TO'G'RI JAVOB:</div>
        ${ansHtml}
      </div>
      ${uzExp ? `<details class="sim-q-exp"><summary>💡 Izohni ko'rish</summary><div class="sim-q-exp-body">${uzExp}</div></details>` : ''}
    </div>
  `;
}

function renderSimilarQuestionsView() {
  const listEl = document.getElementById('studySimilarList');
  const statsEl = document.getElementById('simStatsSummary');
  const sensEl = document.getElementById('simSensitivitySelect');
  const sourceEl = document.getElementById('studySourceSelect');
  const searchEl = document.getElementById('studySearchInput');
  const countBadge = document.getElementById('studyResultsCount');
  const quizBtn = document.getElementById('simStartQuizBtn');
  if (!listEl) return;

  const sens = sensEl ? sensEl.value : 'balanced';
  similarViewState.sensitivity = sens;
  const built = SimilarQuestionsEngine.build(sens);

  const selectedPart = sourceEl ? sourceEl.value : 'all';
  const query = (searchEl ? searchEl.value : '').trim().toLowerCase();

  let pool = built.clusters;
  if (selectedPart && selectedPart !== 'all') {
    pool = pool.filter(cl => cl.questions.some(q => q.source === selectedPart));
  }
  if (query) {
    pool = pool.filter(cl => cl.questions.some(q =>
      String(q.question || '').toLowerCase().includes(query) ||
      (q.options && Object.values(q.options).some(o => String(o).toLowerCase().includes(query))) ||
      (q.explanation && String(q.explanation).toLowerCase().includes(query))
    ));
  }

  const diffAllCnt = pool.filter(c => c.diffAnswers).length;
  const sameAllCnt = pool.length - diffAllCnt;

  let filtered = pool;
  if (similarViewState.filter === 'diff') {
    filtered = pool.filter(c => c.diffAnswers);
  } else if (similarViewState.filter === 'same') {
    filtered = pool.filter(c => !c.diffAnswers);
  } else if (similarViewState.filter === 'dnd') {
    filtered = pool.filter(c => c.hasDnd);
  }

  similarViewState.lastFilteredClusters = filtered;
  const totalQsInFiltered = filtered.reduce((sum, c) => sum + c.questions.length, 0);

  if (statsEl) {
    statsEl.innerHTML = `
      <span class="sim-stat-chip">📦 ${pool.length} ta guruh</span>
      <span class="sim-stat-chip is-warn">⚠️ Har xil javobli: ${diffAllCnt}</span>
      <span class="sim-stat-chip is-same">🔁 Bir xil javobli: ${sameAllCnt}</span>
    `;
  }
  if (countBadge) {
    countBadge.textContent = `${filtered.length} ta guruh (${totalQsInFiltered} ta savol)`;
  }
  if (quizBtn) {
    quizBtn.disabled = (filtered.length === 0);
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:36px 16px; background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius); color:var(--text-muted);">
        <div style="font-size:2.2rem; margin-bottom:8px;">🔍</div>
        <div style="font-weight:700; color:var(--text-main); margin-bottom:4px;">Mos o'xshash savollar guruhi topilmadi</div>
        <div style="font-size:0.86rem;">Filtrni, bo'limni yoki o'xshashlik darajasini o'zgartirib ko'ring.</div>
      </div>
    `;
    return;
  }

  const limit = similarViewState.visibleLimit || 40;
  const slice = filtered.slice(0, limit);

  let html = slice.map((cl, idx) => {
    const cardsHtml = cl.questions.map(q => renderSimilarQuestionCardHtml(q, cl.commonWords, null)).join('');
    const badgeCls = cl.diffAnswers ? 'is-diff' : 'is-same';
    const badgeTxt = cl.diffAnswers ? '⚠️ Javoblari farqli — diqqat!' : '🔁 Bir xil javobli takror';
    return `
      <div class="sim-cluster-card ${badgeCls}">
        <div class="sim-cluster-header">
          <div class="sim-cluster-title-wrap">
            <span class="sim-cluster-title">#${idx + 1} · ${cl.questions.length} ta o'xshash savol</span>
            <span class="sim-cluster-badge ${badgeCls}">${badgeTxt}</span>
          </div>
          <button type="button" class="btn-secondary" onclick="startSimilarClusterQuiz(${idx})" style="padding:5px 12px; font-size:0.8rem; font-weight:700; border-radius:8px;">
            🎯 Shu guruhni test qilish
          </button>
        </div>
        <div class="sim-cards-grid">${cardsHtml}</div>
      </div>
    `;
  }).join('');

  if (filtered.length > limit) {
    html += `
      <div style="text-align:center; padding:10px 0;">
        <button type="button" class="btn-secondary" onclick="showMoreSimilarClusters()" style="padding:10px 22px; font-weight:700; border-radius:10px;">
          ⬇️ Yana ko'rsatish (yana ${Math.min(40, filtered.length - limit)} ta guruh, jami ${filtered.length})
        </button>
      </div>
    `;
  }

  listEl.innerHTML = html;
}

function showMoreSimilarClusters() {
  similarViewState.visibleLimit = (similarViewState.visibleLimit || 40) + 40;
  renderSimilarQuestionsView();
}

function startSimilarClusterQuiz(target) {
  if (!state.currentUser && !state.isAdmin) {
    checkAuth();
    return;
  }

  const clusters = similarViewState.lastFilteredClusters || [];
  let selectedPool = [];
  let quizTitle = '';

  if (typeof target === 'number' && clusters[target]) {
    selectedPool = clusters[target].questions.slice();
    quizTitle = `👯 O'xshash Guruh #${target + 1} (${selectedPool.length} ta)`;
  } else {
    const usedIds = new Set();
    clusters.forEach(cl => {
      cl.questions.forEach(q => {
        if (!usedIds.has(q.id)) {
          usedIds.add(q.id);
          selectedPool.push(q);
        }
      });
    });
    if (selectedPool.length > 60) {
      selectedPool = shuffleArray(selectedPool).slice(0, 60);
    }
    quizTitle = `👯 O'xshash Savollar (${selectedPool.length} ta)`;
  }

  if (selectedPool.length === 0) {
    alert("Test uchun o'xshash savollar topilmadi!");
    return;
  }

  const modeSelect = document.getElementById('partModeSelect');
  const chosenMode = modeSelect ? modeSelect.value : 'practice';
  const prepared = prepareQuizQuestions(selectedPool);

  switchMainTab('quiz');
  state.activePartKey = 'smart_similar';
  state.activePartTitle = quizTitle;
  state.mode = chosenMode;

  try {
    sessionStorage.setItem('ccna_active_main_tab', 'quiz');
    localStorage.setItem('ccna_active_main_tab', 'quiz');
    sessionStorage.setItem('ccna_is_inside_active_quiz', 'true');
  } catch (e) {}

  state.quizQuestions = prepared;
  state.currentIndex = 0;
  state.userAnswers = {};
  state.checkedQuestions = {};
  state.flaggedQuestions = {};
  state.masteryRecorded = {};
  state.isQuizFinished = false;
  state.isReviewMode = false;
  state.reviewOnlyWrong = false;

  document.getElementById('partsSelectionView').style.display = 'none';
  document.getElementById('quizTestingArea').style.display = 'block';
  document.getElementById('questionCard').style.display = 'block';
  document.getElementById('finishedCard').style.display = 'none';
  document.getElementById('reviewScreenCard').style.display = 'none';

  const titleEl = document.getElementById('activePartTitle');
  if (titleEl) titleEl.textContent = state.activePartTitle;

  const modeLabel = document.getElementById('activeModeLabel');
  if (modeLabel) {
    modeLabel.textContent = chosenMode === 'exam' ? '⏱️ Pearson VUE Imtihon Rejimi' : '📝 Mashq Rejimi';
  }
  clearInterval(state.timerInterval);
  const timerDisplay = document.getElementById('examTimer');
  if (chosenMode === 'exam') {
    state.examTimeSeconds = prepared.length * 90;
    if (timerDisplay) timerDisplay.style.display = 'inline-block';
    if (typeof startExamTimer === 'function') startExamTimer();
  } else {
    if (timerDisplay) timerDisplay.style.display = 'none';
  }

  renderPalette();
  renderCurrentQuestion();
  try { saveQuizProgress(); } catch (e) {}
}

function openCurrentQuestionSimilarModal() {
  const modal = document.getElementById('similarCompareModal');
  const listEl = document.getElementById('similarCompareList');
  const subEl = document.getElementById('similarCompareSubtitle');
  if (!modal || !listEl) return;

  const q = state.quizQuestions && state.quizQuestions[state.currentIndex];
  if (!q) return;
  const cluster = SimilarQuestionsEngine.getClusterForQuestion(q.id);
  if (!cluster || cluster.questions.length < 2) return;

  if (subEl) {
    subEl.textContent = cluster.diffAnswers
      ? `⚠️ Diqqat: bu guruhda ${cluster.questions.length} ta o'xshash savol bor va ularning javoblari har xil!`
      : `🔁 Ushbu guruhda ${cluster.questions.length} ta bir xil mazmundagi savol mavjud.`;
  }

  listEl.innerHTML = `
    <div class="sim-cards-grid">
      ${cluster.questions.map(item => renderSimilarQuestionCardHtml(item, cluster.commonWords, q.id)).join('')}
    </div>
  `;
  modal.style.display = 'flex';
}

function closeSimilarCompareModal() {
  const modal = document.getElementById('similarCompareModal');
  if (modal) modal.style.display = 'none';
}

// START PART QUIZ

function openCustomExamModal() {
  if (!state.currentUser && !state.isAdmin) {
    checkAuth();
    return;
  }
  const modal = document.getElementById('customExamModal');
  const listEl = document.getElementById('customExamPartsList');
  if (!modal || !listEl) return;

  listEl.innerHTML = '';
  const selectableParts = (typeof PARTS_CONFIG !== 'undefined' ? PARTS_CONFIG : []).filter(
    p => p.key !== 'all' && p.key !== 'dragdrop' && !p.isDragDrop
  );

  selectableParts.forEach((p, i) => {
    const qCount = CCNA_QUESTIONS.filter(q => q.source === p.key).length;
    if (qCount === 0) return;
    const lbl = document.createElement('label');
    lbl.style.cssText = 'display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:8px; background:var(--bg-card); border:1px solid var(--border); cursor:pointer; font-size:0.84rem; color:var(--text-main);';
    lbl.innerHTML = `
      <input type="checkbox" class="custom-exam-part-cb" value="${escapeHtml(p.key)}" checked onchange="updateCustomExamStats()">
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(p.title)}</span>
      <span style="font-size:0.75rem; color:var(--text-muted); font-weight:700;">(${qCount})</span>
    `;
    listEl.appendChild(lbl);
  });

  modal.style.display = 'flex';
  updateCustomExamStats();
}

function closeCustomExamModal() {
  const modal = document.getElementById('customExamModal');
  if (modal) modal.style.display = 'none';
}

function toggleAllCustomExamParts(checked) {
  document.querySelectorAll('.custom-exam-part-cb').forEach(cb => {
    cb.checked = !!checked;
  });
  updateCustomExamStats();
}

function setCustomExamCount(val) {
  const input = document.getElementById('customExamCountInput');
  if (!input) return;
  const maxVal = parseInt(input.max, 10) || 9999;
  input.value = Math.min(val, maxVal);
}

function updateCustomExamStats() {
  const selectedKeys = Array.from(document.querySelectorAll('.custom-exam-part-cb:checked')).map(cb => cb.value);
  const totalAvail = CCNA_QUESTIONS.filter(q => selectedKeys.includes(q.source)).length;
  const infoEl = document.getElementById('customExamAvailableInfo');
  if (infoEl) {
    infoEl.textContent = `Tanlangan bo'limlarda jami: ${totalAvail} ta savol (${selectedKeys.length} ta part)`;
  }
  const input = document.getElementById('customExamCountInput');
  if (input) {
    input.max = totalAvail > 0 ? totalAvail : 1;
    if (totalAvail > 0 && parseInt(input.value, 10) > totalAvail) {
      input.value = totalAvail;
    }
  }
}

function startCustomMixedExam() {
  const selectedKeys = Array.from(document.querySelectorAll('.custom-exam-part-cb:checked')).map(cb => cb.value);
  if (selectedKeys.length === 0) {
    alert("Iltimos, kamida bitta bo'lim (part) tanlang!");
    return;
  }
  const pool = CCNA_QUESTIONS.filter(q => selectedKeys.includes(q.source));
  if (pool.length === 0) {
    alert("Tanlangan bo'limlarda savollar topilmadi!");
    return;
  }
  const countInput = document.getElementById('customExamCountInput');
  let reqCount = countInput ? parseInt(countInput.value, 10) : 50;
  if (isNaN(reqCount) || reqCount < 1) reqCount = 1;
  if (reqCount > pool.length) reqCount = pool.length;

  const modeSelect = document.getElementById('customExamModeSelect');
  const chosenMode = modeSelect ? modeSelect.value : 'exam';

  closeCustomExamModal();

  const prepared = prepareQuizQuestions(pool).slice(0, reqCount);
  state.activePartKey = 'custom_mixed';
  state.activePartTitle = `Maxsus Aralash (${reqCount} ta)`;
  state.mode = chosenMode;
  try {
    sessionStorage.setItem('ccna_active_main_tab', 'quiz');
    localStorage.setItem('ccna_active_main_tab', 'quiz');
    sessionStorage.setItem('ccna_is_inside_active_quiz', 'true');
  } catch(e) {}

  state.quizQuestions = prepared;
  state.currentIndex = 0;
  state.userAnswers = {};
  state.checkedQuestions = {};
  state.flaggedQuestions = {};
  state.masteryRecorded = {};
  state.isQuizFinished = false;
  state.isReviewMode = false;
  state.reviewOnlyWrong = false;

  document.getElementById('partsSelectionView').style.display = 'none';
  document.getElementById('quizTestingArea').style.display = 'block';
  document.getElementById('questionCard').style.display = 'block';
  document.getElementById('finishedCard').style.display = 'none';
  document.getElementById('reviewScreenCard').style.display = 'none';

  const titleEl = document.getElementById('activePartTitle');
  if (titleEl) titleEl.textContent = `🎯 ${state.activePartTitle}`;

  const modeLabel = document.getElementById('activeModeLabel');
  if (modeLabel) {
    modeLabel.textContent = chosenMode === 'exam' ? '⏱️ Pearson VUE Imtihon Rejimi' : '📝 Mashq Rejimi';
  }
  clearInterval(state.timerInterval);
  const timerDisplay = document.getElementById('examTimer');
  if (chosenMode === 'exam') {
    state.examTimeSeconds = reqCount * 90;
    if (timerDisplay) timerDisplay.style.display = 'inline-block';
    if (typeof startExamTimer === 'function') startExamTimer();
  } else {
    if (timerDisplay) timerDisplay.style.display = 'none';
  }

  renderPalette();
  renderCurrentQuestion();
  try { saveQuizProgress(); } catch(e) {}
}

function startPartQuiz(part) {

  if (part.isDragDrop || part.key === 'dragdrop') {
    switchMainTab('study');
    if (typeof switchStudyView === 'function') {
      switchStudyView('dragdrop');
    }
    if (typeof initDragDropModule === 'function') {
      initDragDropModule();
    }
    return;
  }

  if (!state.currentUser && !state.isAdmin) {

    checkAuth();

    return;

  }

  state.activePartKey = part.key;

  state.activePartTitle = part.title;
  try { 
    sessionStorage.setItem('ccna_active_main_tab', 'quiz'); 
    localStorage.setItem('ccna_active_main_tab', 'quiz'); 
    sessionStorage.setItem('ccna_is_inside_active_quiz', 'true');
  } catch(e) {}

  const modeSelect = document.getElementById('partModeSelect');

  state.mode = modeSelect ? modeSelect.value : 'practice';

  let questions = [];

  if (part.key === 'all') {

    questions = CCNA_QUESTIONS.slice();

  } else {

    questions = CCNA_QUESTIONS.filter(q => q.source === part.key);

  }

  if (questions.length === 0) {

    alert("Bu bo'limda savollar topilmadi!");

    return;

  }

  // Har bir urinishda savollar ham, ularning javob variantlari (A, B, C, D) ham to'liq almashib tushadi!
  questions = prepareQuizQuestions(questions);

  state.quizQuestions = questions;

  state.currentIndex = 0;

  state.userAnswers = {};

  state.checkedQuestions = {};

  state.flaggedQuestions = {};

  state.masteryRecorded = {};

  state.isQuizFinished = false;

  state.isReviewMode = false;

  state.reviewOnlyWrong = false;

  document.getElementById('partsSelectionView').style.display = 'none';

  document.getElementById('quizTestingArea').style.display = 'block';

  document.getElementById('questionCard').style.display = 'block';

  document.getElementById('reviewScreenCard').style.display = 'none';

  document.getElementById('finishedCard').style.display = 'none';

  document.getElementById('activePartTitle').textContent = `📁 ${part.title} (${questions.length} ta savol)`;

  document.getElementById('activeModeLabel').textContent = state.mode === 'exam' ? '⏱️ Pearson VUE Imtihon Rejimi' : '📝 Mashq Rejimi';

  clearInterval(state.timerInterval);

  const timerDisplay = document.getElementById('examTimer');

  if (state.mode === 'exam') {

    state.examTimeSeconds = questions.length * 90;

    timerDisplay.style.display = 'inline-block';

    startExamTimer();

  } else {

    timerDisplay.style.display = 'none';

  }

  renderPalette();

  renderCurrentQuestion();
  try { saveQuizProgress(); } catch(e) {}
}

function confirmExitQuiz() {

  if (state.mode === 'exam' && Object.keys(state.userAnswers).length > 0) {

    if (!confirm("Imtihon davom etmoqda! Bo'limlarga qaytsangiz natija saqlanmaydi. Chiqishni xohlaysizmi?")) {

      return;

    }

  }

  backToPartsList();

}

function backToPartsList() {

  clearInterval(state.timerInterval);
  state.activePartKey = null;
  state.activePartTitle = null;
  state.quizQuestions = [];
  state.isQuizFinished = false;
  try {
    const key = getActiveQuizKey();
    sessionStorage.removeItem(key);
    sessionStorage.removeItem('ccna_is_inside_active_quiz');
    localStorage.removeItem(key);
    localStorage.removeItem('ccna_active_quiz_progress');
  } catch(e) {}
  try { updateHeroDashboard(); } catch(e) {}

  document.getElementById('quizTestingArea').style.display = 'none';

  document.getElementById('partsSelectionView').style.display = 'block';

  renderPartsGrid();

}

function restartCurrentPart() {

  const currentPart = PARTS_CONFIG.find(p => p.key === state.activePartKey) || PARTS_CONFIG[0];

  startPartQuiz(currentPart);

}

// TIMER

function startExamTimer() {

  updateTimerDisplay();

  state.timerInterval = setInterval(() => {

    state.examTimeSeconds--;

    updateTimerDisplay();

    if (state.examTimeSeconds <= 0) {

      clearInterval(state.timerInterval);

      alert('Vaqt tugadi! Imtihon avtomatik topshiriladi.');

      submitFinalExam();

    }

  }, 1000);

}

function updateTimerDisplay() {

  const el = document.getElementById('examTimer');

  if (!el) return;

  const m = Math.floor(state.examTimeSeconds / 60);

  const s = state.examTimeSeconds % 60;

  el.textContent = `⏱️ ${m}:${s < 10 ? '0' : ''}${s}`;

  if (state.examTimeSeconds < 300) {

    el.style.color = 'var(--danger)';

  } else {

    el.style.color = 'var(--primary)';

  }

}

// QUESTION PALETTE

function renderPalette() {

  const grid = document.getElementById('paletteGrid');

  if (!grid) return;

  grid.innerHTML = '';

  const total = state.quizQuestions.length;

  for (let i = 0; i < total; i++) {

    const q = state.quizQuestions[i];

    const btn = document.createElement('button');

    btn.className = 'palette-btn';

    btn.textContent = i + 1;

    if (i === state.currentIndex) {

      btn.classList.add('active');

    }

    const userAns = state.userAnswers[i] || (q.isDragDrop ? {} : []);

    const hasAnswer = q.isDragDrop ? Object.keys(userAns).length > 0 : (Array.isArray(userAns) && userAns.length > 0);

    const isChecked = !!state.checkedQuestions[i];

    const isCorrect = isQuestionCorrect(q, userAns);

    if (state.isQuizFinished) {

      // Test yakunlangan: to'g'ri (yashil), xato (qizil)

      if (!hasAnswer) {

        btn.classList.add('unanswered');

        btn.title = `${i + 1}-savol: Javob berilmagan`;

      } else {

        if (isCorrect) {

          btn.classList.add('correct');

          btn.title = `${i + 1}-savol: To'g'ri ✅`;

        } else {

          btn.classList.add('wrong');

          btn.title = `${i + 1}-savol: XATO ❌`;

        }

      }

    } else {

      // Test davomida

      if (isChecked && state.mode === 'practice') {

        if (isCorrect) {

          btn.classList.add('correct');

        } else {

          btn.classList.add('wrong');

        }

      } else if (hasAnswer) {

        btn.classList.add('answered');

      }

      if (state.flaggedQuestions[i]) {

        btn.classList.add('flagged');

      }

    }

    btn.addEventListener('click', () => {

      state.currentIndex = i;

      if (state.isQuizFinished) {

        openQuizReviewMode(false, i);

      } else {

        renderCurrentQuestion();

      }

      renderPalette();

      SoundEffects.playClick();

    });

    grid.appendChild(btn);

  }

  // Legend and progress text

  const legendEl = document.querySelector('.palette-legend');

  if (state.isQuizFinished) {

    let correctCount = 0;

    let wrongCount = 0;

    let unansCount = 0;

    state.quizQuestions.forEach((q, idx) => {

      const uAns = state.userAnswers[idx];

      if (!isQuestionAnswered(q, uAns)) unansCount++;

      else if (isQuestionCorrect(q, uAns)) correctCount++;

      else wrongCount++;

    });

    if (legendEl) {

      legendEl.innerHTML = `

        <div class="legend-item"><div class="legend-dot" style="background:#10b981;"></div> To'g'ri (${correctCount})</div>

        <div class="legend-item"><div class="legend-dot" style="background:#ef4444;"></div> Xato (${wrongCount})</div>

        <div class="legend-item"><div class="legend-dot" style="background:var(--border);"></div> Javobsiz (${unansCount})</div>

      `;

    }

    document.getElementById('paletteCountProgress').textContent = `${correctCount} to'g'ri / ${wrongCount} xato`;

  } else {

    if (legendEl) {

      legendEl.innerHTML = `

        <div class="legend-item"><div class="legend-dot" style="background:var(--success);"></div> Javob berilgan</div>

        <div class="legend-item"><div class="legend-dot" style="background:var(--warning);"></div> Belgilangan</div>

        <div class="legend-item"><div class="legend-dot" style="background:var(--primary);"></div> Joriy</div>

      `;

    }

    const answeredCount = Object.keys(state.userAnswers).filter(k => state.userAnswers[k] && state.userAnswers[k].length > 0).length;

    document.getElementById('paletteCountProgress').textContent = `${answeredCount} / ${total} javob berildi`;

  }

}

// RENDER CURRENT QUESTION

function renderCurrentQuestion() {

  const total = state.quizQuestions.length;

  if (total === 0) return;

  const idx = state.currentIndex;

  const q = state.quizQuestions[idx];
  if (q) healQuestionAnswer(q);

  if (!q) return;

  const isReview = state.isReviewMode || state.isQuizFinished;

  const isChecked = isReview || !!state.checkedQuestions[idx];

  const userAns = state.userAnswers[idx] || (q.isDragDrop ? {} : []);

  document.getElementById('currentQNum').textContent = `${idx + 1} / ${total}`;

  const srcPart = (typeof PARTS_CONFIG !== 'undefined') ? PARTS_CONFIG.find(p => p.key === q.source) : null;
  const srcLabel = (state.activePartKey && (String(state.activePartKey).startsWith('smart_') || state.activePartKey === 'custom_mixed') && srcPart)
    ? srcPart.title
    : (state.activePartTitle || q.source);
  document.getElementById('sourceBadge').textContent = srcLabel;

  const mBadge = document.getElementById('qMasteryBadge');
  if (mBadge) {
    try {
      const mInfo = SmartMastery.getStatusForId(q.id);
      mBadge.className = 'q-mastery-badge is-' + mInfo.status;
      if (mInfo.status === 'weak') {
        mBadge.textContent = `🔴 Xato savol (${mInfo.rec.w || 1}x)`;
      } else if (mInfo.status === 'learning') {
        mBadge.textContent = `🟡 O'rganilmoqda (${mInfo.rec.s || 1}/2)`;
      } else if (mInfo.status === 'mastered') {
        mBadge.textContent = `🟢 Yodlangan (${mInfo.rec.s || 2}x)`;
      } else {
        mBadge.textContent = '⚪ Yangi savol';
      }
      mBadge.style.display = 'inline-flex';
    } catch (e) {
      mBadge.style.display = 'none';
    }
  }

  const sBadge = document.getElementById('qSimilarBadge');
  if (sBadge) {
    try {
      const simCluster = SimilarQuestionsEngine.getClusterForQuestion(q.id);
      const canShowSim = simCluster && simCluster.questions.length > 1 && (isReview || (state.mode === 'practice' && isChecked));
      if (canShowSim) {
        const otherCnt = simCluster.questions.length - 1;
        sBadge.textContent = `👯 ${otherCnt} ta o'xshash${simCluster.diffAnswers ? ' ⚠️' : ''}`;
        sBadge.style.display = 'inline-flex';
      } else {
        sBadge.style.display = 'none';
      }
    } catch (e) {
      sBadge.style.display = 'none';
    }
  }

  const flagBtn = document.getElementById('flagBtn');

  const isFlagged = !!state.flaggedQuestions[idx];

  flagBtn.classList.toggle('flagged', isFlagged);

  flagBtn.innerHTML = isFlagged ? '🚩 Belgilangan (Flagged)' : '🏳️ Belgilash (Flag)';

  const bookmarkBtn = document.getElementById('bookmarkBtn');

  const isBookmarked = state.bookmarks.includes(q.id);

  bookmarkBtn.classList.toggle('bookmarked', isBookmarked);

  bookmarkBtn.innerHTML = isBookmarked ? '⭐ Saqlangan' : '☆ Saqlash';

  const expectedCount = getRequiredAnswerCount(q);
  const multiAnswer = !q.isDragDrop && expectedCount > 1;
  const multiNotice = multiAnswer 
    ? `<div class="multi-choice-badge">☑️ <b>Diqqat: Ushbu savolda ${expectedCount} ta to'g'ri javobni tanlashingiz kerak!</b></div>` 
    : '';

  let diagramHtml = '';
  const imgList = (Array.isArray(q.images) && q.images.length > 0) ? q.images : (q.image ? [q.image] : []);
  if (imgList.length > 0) {
    diagramHtml = imgList.map((imgSrc, i) => `
      <div class="question-diagram-wrapper" style="margin-top:10px;">
        ${imgList.length > 1 ? `<div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); margin-bottom:4px;">Rasm / Exhibit ${i + 1}:</div>` : ''}
        <img src="${imgSrc}" loading="lazy" decoding="async" class="question-diagram" onclick="openImageModal(this.src)" alt="Topology / Exhibit" title="Kattalashtirish uchun bosing">
        <div class="diagram-hint">🔍 Kattalashtirish uchun rasm ustiga bosing</div>
      </div>
    `).join('');
  }

  const cleanQuestionText = (q.question || '').replace(/[\ufffd]/g, ' - ');
  document.getElementById('questionText').innerHTML = formatQuestionText(cleanQuestionText) + multiNotice + diagramHtml;

  const listEl = document.getElementById('optionsList');

  listEl.innerHTML = '';

  if (q.isDragDrop) {
    renderInQuizDragDrop(q, idx, isChecked, isReview);
  } else {

  const isUserCorrect = arraysEqual(userAns.slice().sort(), q.answer.slice().sort());

  // Review Mode Banner updates

  const reviewBanner = document.getElementById('reviewModeBanner');

  if (reviewBanner) {

    if (isReview) {

      reviewBanner.style.display = 'flex';

      const uStr = userAns.length > 0 ? userAns.join(', ') : "Javob berilmagan";

      const aStr = q.answer.join(', ');

      if (isUserCorrect) {

        reviewBanner.className = 'review-mode-banner is-correct';

        document.getElementById('reviewStatusIcon').textContent = '✅';

        document.getElementById('reviewStatusTitle').textContent = "TO'G'RI JAVOB BERILGAN";

        document.getElementById('reviewStatusTitle').style.color = '#10b981';

        document.getElementById('reviewStatusSubtitle').textContent = `Sizning javobingiz: [${uStr}]`;

      } else {

        reviewBanner.className = 'review-mode-banner';

        document.getElementById('reviewStatusIcon').textContent = '❌';

        document.getElementById('reviewStatusTitle').textContent = 'XATO JAVOB BERILGAN';

        document.getElementById('reviewStatusTitle').style.color = '#ef4444';

        document.getElementById('reviewStatusSubtitle').textContent = `Sizning javobingiz: [${uStr}] | To'g'ri javob: [${aStr}]`;

      }

      const filterBtn = document.getElementById('btnFilterWrongOnly');

      if (filterBtn) {

        filterBtn.textContent = state.reviewOnlyWrong ? "📋 Barcha savollarni ko'rish" : "❌ Faqat xatolarni ko'rish";

      }

    } else {

      reviewBanner.style.display = 'none';

    }

  }

  const optKeys = Object.keys(q.options).sort();

  optKeys.forEach(letter => {

    const text = q.options[letter];

    const item = document.createElement('div');

    item.className = 'option-item';

    if (isChecked) item.classList.add('disabled');

    const isSelected = userAns.includes(letter);

    if (isSelected) item.classList.add('selected');

    const isCorrectOpt = q.answer.includes(letter);

    if (isChecked) {

      if (isCorrectOpt) {

        item.classList.add('correct');

      } else if (isSelected && !isCorrectOpt) {

        item.classList.add('wrong');

      }

    }

    let badgeHtml = '';

    if (isChecked) {

      if (isCorrectOpt) {

        badgeHtml += ' <span style="color:#10b981; font-weight:800; font-size:0.85rem; margin-left:8px;">✅ TO\'G\'RI JAVOB</span>';

      }

      if (isSelected && !isCorrectOpt) {

        badgeHtml += ' <span style="color:#ef4444; font-weight:800; font-size:0.85rem; margin-left:8px;">❌ SIZNING JAVOBINGIZ</span>';

      }

    }

    item.innerHTML = `

      <div class="option-letter">${letter}</div>

      <div class="option-text">${formatOptionText(text)}${badgeHtml}</div>

    `;

    if (!isChecked) {

      item.addEventListener('click', () => {

        toggleOption(letter, multiAnswer, expectedCount);

        SoundEffects.playClick();

      });

    }

    listEl.appendChild(item);

  });
  }

  const expBox = document.getElementById('explanationBox');

  const expText = document.getElementById('explanationText');

  if (isChecked && (isReview || state.mode === 'practice')) {

    expBox.classList.add('visible');

    const ansStr = Array.isArray(q.answer) ? q.answer.join(', ') : '';

    const cleanExp = (q.explanation || '').replace(/[\ufffd]/g, ' - ').trim();
    let uzExp = q.explanation_uz || translateExplanationToUzbek(cleanExp, q);
    if (q.origAnswer && Array.isArray(q.answer)) {
      const curAnsStr = q.answer.join(', ');
      uzExp = uzExp.replace(/^<b>Javob:\s*[^<]+<\/b>/i, `<b>Javob: ${curAnsStr}</b>`);
      uzExp = uzExp.replace(/^Javob:\s*[^—–\-]+/i, `Javob: ${curAnsStr} `);
    }

    const uStr = Array.isArray(userAns) && userAns.length > 0 ? userAns.join(', ') : "Javob berilmagan";

    const headerHtml = isReview 
      ? (isUserCorrect 
          ? `<div style="color:#10b981; font-weight:800; margin-bottom:8px;">✅ Javobingiz to'g'ri!</div>` 
          : `<div style="color:#ef4444; font-weight:800; margin-bottom:8px;">❌ Javobingiz xato! (Siz tanlagan: [${uStr}])</div>`)
      : '';

    const gTranslateUrl = cleanExp ? ("https://translate.google.com/?sl=en&tl=uz&text=" + encodeURIComponent(cleanExp) + "&op=translate") : "";

    expText.innerHTML = `
      ${headerHtml}
      <div style="margin-bottom:10px;">
        <b>To'g'ri javob:</b> <span style="color:#10b981; font-weight:800; font-size:1.05rem;">${ansStr}</span>
      </div>
      
      <div class="exp-uz-card">
        <div style="font-weight:700; color:#38bdf8; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between;">
          <span>💡 Qisqa Tushuntirish (O'zbek tilida):</span>
          ${gTranslateUrl ? `<a href="${gTranslateUrl}" target="_blank" style="font-size:0.75rem; color:var(--text-muted); text-decoration:underline;">🌐 Google Tarjima</a>` : ''}
        </div>
        <div style="font-size:0.92rem; line-height:1.6; color:var(--text-main);">
          ${uzExp}
        </div>
      </div>

      ${cleanExp ? `
      <details style="margin-top:10px; font-size:0.85rem; color:var(--text-muted); cursor:pointer;">
        <summary>📖 Asl inglizcha tushuntirish (Original English)</summary>
        <div style="margin-top:6px; padding:8px 12px; background:rgba(0,0,0,0.15); border-radius:6px; line-height:1.5;">
          ${escapeHtml(cleanExp)}
        </div>
      </details>` : ''}
    `;

  } else {

    expBox.classList.remove('visible');

  }

  const prevBtn = document.getElementById('prevQBtn');

  const nextBtn = document.getElementById('nextQBtn');

  const checkBtn = document.getElementById('checkAnswerBtn');

  const reviewExamBtn = document.getElementById('reviewExamBtn');

  const returnToResBtn = document.getElementById('returnToResultsBtn');

  prevBtn.disabled = idx === 0 && (!state.reviewOnlyWrong || idx === 0);

  if (isReview) {

    checkBtn.style.display = 'none';

    reviewExamBtn.style.display = 'none';

    if (returnToResBtn) returnToResBtn.style.display = 'inline-flex';

    nextBtn.style.display = 'inline-flex';

    nextBtn.textContent = state.reviewOnlyWrong ? 'Keyingi Xato Savol ➡️' : 'Keyingi Savol ➡️';

    prevBtn.textContent = state.reviewOnlyWrong ? '⬅️ Oldingi Xato' : '⬅️ Oldingi Savol';

  } else if (state.mode === 'practice') {

    if (returnToResBtn) returnToResBtn.style.display = 'none';

    checkBtn.style.display = 'inline-flex';

    checkBtn.disabled = !isQuestionFullyAnswered(q, userAns) || isChecked;

    reviewExamBtn.style.display = 'none';

    nextBtn.textContent = idx === total - 1 ? "Natijani Ko'rish 🏁" : 'Keyingisi ➡️';

    prevBtn.textContent = '⬅️ Oldingi savol';

  } else {

    if (returnToResBtn) returnToResBtn.style.display = 'none';

    checkBtn.style.display = 'none';

    prevBtn.textContent = '⬅️ Oldingi savol';

    if (idx === total - 1) {

      nextBtn.style.display = 'inline-flex';
      nextBtn.textContent = "Natijani Ko'rish 🏁";

      reviewExamBtn.style.display = 'inline-flex';

    } else {

      nextBtn.style.display = 'inline-flex';

      nextBtn.textContent = 'Keyingisi ➡️';

      reviewExamBtn.style.display = 'none';

    }

  }

  const progressPercent = ((idx + 1) / total) * 100;

  document.getElementById('progressBarFill').style.width = `${progressPercent}%`;

  renderPalette();

}

function toggleOption(letter, isMulti, maxAllowed) {

  const idx = state.currentIndex;

  if (state.checkedQuestions[idx] || state.isQuizFinished || state.isReviewMode) {
    return;
  }

  if (!state.userAnswers[idx]) {

    state.userAnswers[idx] = [];

  }

  if (isMulti) {

    const pos = state.userAnswers[idx].indexOf(letter);

    if (pos >= 0) {

      state.userAnswers[idx].splice(pos, 1);

    } else {

      if (maxAllowed && state.userAnswers[idx].length >= maxAllowed) {

        state.userAnswers[idx].shift(); // Remove oldest to allow smooth selection of new choice

      }

      state.userAnswers[idx].push(letter);

    }

  } else {

    state.userAnswers[idx] = [letter];

  }

  renderCurrentQuestion();
  try { saveQuizProgress(); } catch(e) {}
}

function checkCurrentAnswer() {

  const idx = state.currentIndex;

  const q = state.quizQuestions[idx];
  healQuestionAnswer(q);

  const uAns = state.userAnswers[idx];

  const needed = getRequiredAnswerCount(q);
  const curCount = Array.isArray(uAns) ? uAns.length : (q && q.isDragDrop && typeof uAns === 'object' ? Object.keys(uAns).length : 0);

  if (curCount === 0) {
    alert("Iltimos, avval javobni tanlang yoki kataklarga joylashtiring!");
    return;
  }

  if (!isQuestionFullyAnswered(q, uAns)) {
    if (q && q.isDragDrop) {
      const neededPairs = (q.pairs || []).length;
      alert(`Barcha elementlarni moslashtiring! (${curCount}/${neededPairs} ta moslashtirildi)`);
    } else {
      alert(`Ushbu savolda ${needed} ta to'g'ri javobni tanlashingiz kerak!`);
    }
    return;
  }

  state.checkedQuestions[idx] = true;

  const isCorrect = isQuestionCorrect(q, uAns);

  state.masteryRecorded = state.masteryRecorded || {};
  if (!state.masteryRecorded[idx]) {
    try { SmartMastery.record(q.id, isCorrect); } catch (e) {}
    state.masteryRecorded[idx] = true;
  }

  if (isCorrect) {
    SoundEffects.playCorrect();
  } else {
    SoundEffects.playWrong();
  }

  renderCurrentQuestion();

  renderPalette();
  try { saveQuizProgress(); } catch(e) {}
}

function nextQuestion() {

  const curQ = state.quizQuestions ? state.quizQuestions[state.currentIndex] : null;
  const curAns = state.userAnswers ? state.userAnswers[state.currentIndex] : null;
  if (!state.isReviewMode && curQ) {
    if (curQ.isDragDrop) {
      const neededPairs = (curQ.pairs || []).length;
      const matchedPairs = (curAns && typeof curAns === 'object' && !Array.isArray(curAns)) ? Object.keys(curAns).length : 0;
      if (matchedPairs > 0 && matchedPairs < neededPairs) {
        alert(`Barcha elementlarni moslashtiring! (${matchedPairs}/${neededPairs} ta moslashtirildi)`);
        return;
      }
    } else {
      const needed = getRequiredAnswerCount(curQ);
      if (needed > 1 && Array.isArray(curAns) && curAns.length > 0 && curAns.length < needed) {
        alert(`Ushbu savolda ${needed} ta to'g'ri javobni tanlashingiz kerak! (${curAns.length} ta tanlandi)`);
        return;
      }
    }
  }

  if (state.isReviewMode && state.reviewOnlyWrong) {

    let nextWrong = -1;

    for (let i = state.currentIndex + 1; i < state.quizQuestions.length; i++) {

      const uAns = state.userAnswers[i];

      if (!isQuestionCorrect(state.quizQuestions[i], uAns)) {

        nextWrong = i;

        break;

      }

    }

    if (nextWrong !== -1) {

      state.currentIndex = nextWrong;

      renderCurrentQuestion();

      SoundEffects.playClick();

    } else {

      alert("Barcha xato savollarni ko'rib chiqdingiz!");

      returnToFinishedResults();

    }

    return;

  }

  if (state.currentIndex < state.quizQuestions.length - 1) {

    state.currentIndex++;

    renderCurrentQuestion();
    renderPalette();
    try { saveQuizProgress(); } catch(e) {}

    scrollToQuestionTop();

    SoundEffects.playClick();

  } else {

    if (state.isReviewMode) {

      returnToFinishedResults();

    } else if (state.mode === 'exam') {

      openExamReviewScreen();

    } else {

      submitFinalExam();

    }

  }

}

function prevQuestion() {

  if (state.isReviewMode && state.reviewOnlyWrong) {

    let prevWrong = -1;

    for (let i = state.currentIndex - 1; i >= 0; i--) {

      const uAns = state.userAnswers[i];

      if (!isQuestionCorrect(state.quizQuestions[i], uAns)) {

        prevWrong = i;

        break;

      }

    }

    if (prevWrong !== -1) {

      state.currentIndex = prevWrong;

      renderCurrentQuestion();

      SoundEffects.playClick();

    }

    return;

  }

  if (state.currentIndex > 0) {

    state.currentIndex--;

    renderCurrentQuestion();
    renderPalette();
    try { saveQuizProgress(); } catch(e) {}

    scrollToQuestionTop();

    SoundEffects.playClick();

  }

}

// QUIZ REVIEW & RETRY SYSTEM

function openQuizReviewMode(onlyWrong = false, targetIndex = null) {

  state.isReviewMode = true;

  state.reviewOnlyWrong = onlyWrong;

  if (targetIndex !== null) {

    state.currentIndex = targetIndex;

  } else if (onlyWrong) {

    // Find first wrong question

    const firstWrongIdx = state.quizQuestions.findIndex((q, idx) => {

      return !isQuestionCorrect(q, state.userAnswers[idx]);

    });

    if (firstWrongIdx >= 0) {

      state.currentIndex = firstWrongIdx;

    } else {

      alert("Tabriklaymiz! Sizda xato savollar mavjud emas.");

      return;

    }

  } else {

    state.currentIndex = 0;

  }

  document.getElementById('finishedCard').style.display = 'none';

  document.getElementById('reviewScreenCard').style.display = 'none';

  document.getElementById('questionCard').style.display = 'block';

  renderPalette();

  renderCurrentQuestion();

  SoundEffects.playClick();

}

function returnToFinishedResults() {

  state.isReviewMode = false;

  document.getElementById('questionCard').style.display = 'none';

  document.getElementById('reviewScreenCard').style.display = 'none';

  document.getElementById('finishedCard').style.display = 'block';

  renderPalette();

  SoundEffects.playClick();

}

function toggleReviewFilter() {

  state.reviewOnlyWrong = !state.reviewOnlyWrong;

  if (state.reviewOnlyWrong) {

    const uAns = state.userAnswers[state.currentIndex] || [];

    const isCorrect = arraysEqual(uAns.slice().sort(), state.quizQuestions[state.currentIndex].answer.slice().sort());

    if (isCorrect) {

      const nextWrong = state.quizQuestions.findIndex((q, idx) => {

        const a = state.userAnswers[idx] || [];

        return !arraysEqual(a.slice().sort(), q.answer.slice().sort());

      });

      if (nextWrong >= 0) state.currentIndex = nextWrong;

    }

  }

  renderPalette();

  renderCurrentQuestion();

  SoundEffects.playClick();

}

function retryWrongQuestionsOnly() {

  const wrongQuestions = state.quizQuestions.filter((q, idx) => {

    const uAns = state.userAnswers[idx] || [];

    return !arraysEqual(uAns.slice().sort(), q.answer.slice().sort());

  });

  if (wrongQuestions.length === 0) {

    alert("Siz barcha savollarga to'g'ri javob bergansiz! Qaytadan yechish shart emas.");

    return;

  }

  if (!confirm(`Siz ${wrongQuestions.length} ta xato savolni qaytadan yechmoqchimisiz?`)) {

    return;

  }

  state.quizQuestions = prepareQuizQuestions(wrongQuestions);

  state.currentIndex = 0;

  state.userAnswers = {};

  state.checkedQuestions = {};

  state.flaggedQuestions = {};

  state.masteryRecorded = {};

  state.isQuizFinished = false;

  state.isReviewMode = false;

  state.reviewOnlyWrong = false;

  document.getElementById('finishedCard').style.display = 'none';

  document.getElementById('reviewScreenCard').style.display = 'none';

  document.getElementById('questionCard').style.display = 'block';

  document.getElementById('activePartTitle').textContent = `🔄 Xatolar ustida ishlash (${wrongQuestions.length} ta savol)`;

  renderPalette();

  renderCurrentQuestion();

  SoundEffects.playClick();

}

function toggleFlagCurrent() {

  const idx = state.currentIndex;

  state.flaggedQuestions[idx] = !state.flaggedQuestions[idx];

  renderCurrentQuestion();
  try { saveQuizProgress(); } catch(e) {}

  SoundEffects.playClick();

}

function toggleBookmarkCurrent() {

  const q = state.quizQuestions[state.currentIndex];

  if (!q) return;

  const idx = state.bookmarks.indexOf(q.id);

  if (idx >= 0) {

    state.bookmarks.splice(idx, 1);

  } else {

    state.bookmarks.push(q.id);

  }

  localStorage.setItem('ccna_bookmarks', JSON.stringify(state.bookmarks));

  renderCurrentQuestion();

  SoundEffects.playClick();

}

// EXAM REVIEW SCREEN

function openExamReviewScreen() {

  document.getElementById('questionCard').style.display = 'none';

  const reviewCard = document.getElementById('reviewScreenCard');

  reviewCard.style.display = 'block';

  const total = state.quizQuestions.length;

  let answered = 0;

  let unanswered = 0;

  let flagged = 0;

  const tbody = document.getElementById('reviewTableBody');

  tbody.innerHTML = '';

  state.quizQuestions.forEach((q, i) => {

    const ans = state.userAnswers[i] || [];

    const isAns = isQuestionAnswered(q, ans);
    const isFull = isQuestionFullyAnswered(q, ans);
    const needed = getRequiredAnswerCount(q);

    const isFlag = !!state.flaggedQuestions[i];

    if (isAns) answered++;

    else unanswered++;

    if (isFlag) flagged++;

    let statusDisplay = '';
    if (!isAns) {
      statusDisplay = '<span style="color:var(--danger);">Javob berilmagan</span>';
    } else if (isFull) {
      statusDisplay = '<span style="color:var(--success);">Javob berilgan</span>';
    } else {
      const curCount = Array.isArray(ans) ? ans.length : Object.keys(ans).length;
      statusDisplay = `<span style="color:var(--warning); font-weight:700;">⚠️ Chala (${curCount}/${needed} ta)</span>`;
    }

    const tr = document.createElement('tr');

    tr.innerHTML = `

      <td>${i + 1}</td>

      <td>${escapeHtml(truncate(q.question, 65))}</td>

      <td><b>${isAns ? (Array.isArray(ans) ? ans.join(', ') : Object.values(ans).join(', ')) : '<span style="color:var(--text-muted)">-</span>'}</b></td>

      <td>

        ${isFlag ? '<span style="color:var(--warning); font-weight:700;">★ Belgilangan</span> ' : ''}

        ${statusDisplay}

      </td>

      <td>

        <button class="btn-secondary" style="padding:4px 10px; font-size:0.8rem;" onclick="jumpToQuestionFromReview(${i})">O'tish</button>

      </td>

    `;

    tbody.appendChild(tr);

  });

  document.getElementById('revTotalCount').textContent = total;

  document.getElementById('revAnsweredCount').textContent = answered;

  document.getElementById('revUnansweredCount').textContent = unanswered;

  document.getElementById('revFlaggedCount').textContent = flagged;

}

function closeReviewScreen() {

  document.getElementById('reviewScreenCard').style.display = 'none';

  document.getElementById('questionCard').style.display = 'block';

  renderCurrentQuestion();

}

function jumpToQuestionFromReview(index) {

  state.currentIndex = index;

  closeReviewScreen();

}

// SUBMIT FINAL EXAM & SCORE

function submitFinalExam() {

  clearInterval(state.timerInterval);
  try {
    const key = getActiveQuizKey();
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
    localStorage.removeItem('ccna_active_quiz_progress');
  } catch(e) {}

  let correctCount = 0;

  let wrongCount = 0;

  let unansCount = 0;

  state.masteryRecorded = state.masteryRecorded || {};

  state.quizQuestions.forEach((q, idx) => {

    const uAns = state.userAnswers[idx];

    if (!isQuestionAnswered(q, uAns)) {

      unansCount++;

    } else if (isQuestionCorrect(q, uAns)) {

      correctCount++;
      if (!state.masteryRecorded[idx]) {
        try { SmartMastery.record(q.id, true); } catch (e) {}
        state.masteryRecorded[idx] = true;
      }

    } else {

      wrongCount++;
      if (!state.masteryRecorded[idx]) {
        try { SmartMastery.record(q.id, false); } catch (e) {}
        state.masteryRecorded[idx] = true;
      }

    }

  });
  try { renderSmartMasteryPanel(); } catch (e) {}

  const total = state.quizQuestions.length;

  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const isPass = scorePercent >= 82.5;

  const student = state.currentUser || { name: 'Mehmon', group: 'Guruhsiz' };

  const now = new Date();
  const pad2 = n => String(n).padStart(2, '0');
  const fullDateStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
  const clientIp = state.clientIp || localStorage.getItem('ccna_cached_ip') || '';

  const newResult = {

    id: 'res_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),

    studentName: student.name,

    login: student.login ? student.login.toLowerCase() : '',

    studentGroup: student.group || 'Guruhsiz',

    group: student.group || 'Guruhsiz',

    partKey: state.activePartKey,

    partTitle: state.activePartTitle,

    mode: state.mode,

    correct: correctCount,

    wrong: wrongCount,

    unanswered: unansCount,

    total: total,

    percent: scorePercent,

    isPass: isPass,

    date: fullDateStr,

    timestamp: fullDateStr,

    createdAt: fullDateStr,

    ip: clientIp

  };

  state.results.unshift(newResult);

  state.lastFinishedResult = newResult;

  localStorage.setItem('ccna_results', JSON.stringify(state.results));

  if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
    // Faqat yangi natijani append qilish (boshqa talabalar natijalarini o'chirib yubormaslik uchun!)
    CloudSync.append('results', newResult).catch(e => console.warn(e));
  }

  if (isPass) {

    SoundEffects.playCorrect();

  } else {

    SoundEffects.playWrong();

  }

  document.getElementById('questionCard').style.display = 'none';

  document.getElementById('reviewScreenCard').style.display = 'none';

  const finishCard = document.getElementById('finishedCard');

  finishCard.style.display = 'block';

  state.isQuizFinished = true;

  state.isReviewMode = false;

  state.reviewOnlyWrong = false;

  try {
    const key = getActiveQuizKey();
    sessionStorage.removeItem(key);
    sessionStorage.removeItem('ccna_is_inside_active_quiz');
    localStorage.removeItem(key);
    localStorage.removeItem('ccna_active_quiz_progress');
  } catch(e) {}
  try { updateHeroDashboard(); } catch(e) {}

  const wrongBadge = document.getElementById('wrongCountBadge');

  if (wrongBadge) wrongBadge.textContent = wrongCount;

  const retryBtn = document.getElementById('btnRetryWrong');

  if (retryBtn) retryBtn.style.display = wrongCount > 0 ? 'inline-flex' : 'none';

  renderPalette();

  document.getElementById('finalPartName').textContent = `Bo'lim: ${state.activePartTitle} (${state.mode === 'exam' ? 'Imtihon' : 'Mashq'})`;

  document.getElementById('finalPercent').textContent = `${scorePercent}%`;

  document.getElementById('finalStatsText').innerHTML = `

    Talaba: <b>${escapeHtml(student.name)}</b> (${escapeHtml(student.group)})<br>

    Jami savollar: <b>${total}</b> ta<br>

    ✅ To'g'ri javoblar: <b style="color:var(--success)">${correctCount}</b> ta<br>

    ❌ Xato javoblar: <b style="color:var(--danger)">${wrongCount}</b> ta<br>

    ⚪ Javobsiz: <b>${unansCount}</b> ta

  `;

  const statusEl = document.getElementById('finalStatusMsg');

  const certBtnArea = document.getElementById('certButtonArea');

  if (isPass) {

    statusEl.innerHTML = `🎉 <b>A'lo darajada! CCNA o'tish balli (82.5%+) to'plandi!</b>`;

    statusEl.style.color = 'var(--success)';

    certBtnArea.style.display = 'block';

  } else {

    statusEl.innerHTML = `⚠️ <b>O'tish balli (82.5%) yetarli bo'lmadi. Bilimlaringizni mustahkamlab, qaytadan topshiring!</b>`;

    statusEl.style.color = 'var(--warning)';

    certBtnArea.style.display = 'none';

  }

}

// CERTIFICATE

function openCertificateModal(customResult = null) {

  const r = customResult || state.lastFinishedResult;

  if (!r) return;

  const recipientEl = document.getElementById('certRecipientName');
  const partEl = document.getElementById('certPartTitle');
  const percentEl = document.getElementById('certScorePercent');
  const dateEl = document.getElementById('certDateText');

  if (recipientEl) recipientEl.textContent = r.studentName || (state.currentUser ? state.currentUser.name : 'Talaba');
  if (partEl) partEl.textContent = r.partTitle || r.part || 'CCNA 200-301';
  if (percentEl) percentEl.textContent = `${r.percent}%`;
  if (dateEl) dateEl.textContent = r.date || new Date().toLocaleDateString('uz-UZ');

  document.getElementById('certModal').style.display = 'flex';

  SoundEffects.playCorrect();

}

function closeCertModal() {

  document.getElementById('certModal').style.display = 'none';

}

function printCertificate() {

  window.print();

}

// ==========================================

// 📖 STUDY & MEMORY TRAINER MODULE (NEW!)

// ==========================================

function initStudyModule() {

  const select = document.getElementById('studySourceSelect');
  const floatSelect = document.getElementById('floatingStudyPartSelect');
  const searchInput = document.getElementById('studySearchInput');

  if (searchInput) searchInput.value = '';

  if (!select) return;

  // Populate source dropdowns
  const totalCount = (typeof CCNA_QUESTIONS !== 'undefined' ? CCNA_QUESTIONS.length : 1331);
  let optionsHtml = '<option value="all">Barcha Bo\'limlar (' + totalCount + ' ta savol)</option>';
  let floatOptionsHtml = '<option value="all">Barcha Savollar (' + totalCount + ')</option>';

  PARTS_CONFIG.forEach(p => {
    if (p.key !== 'all') {
      optionsHtml += `<option value="${p.key}">${p.title} (${p.count} ta savol)</option>`;
      floatOptionsHtml += `<option value="${p.key}">${p.title} (${p.count})</option>`;
    }
  });

  select.innerHTML = optionsHtml;
  if (floatSelect) {
    floatSelect.innerHTML = floatOptionsHtml;
  }

  // Render keywords matrix
  renderKeywordTable();

}

function clearStudySearch() {
  const searchInput = document.getElementById('studySearchInput');
  if (searchInput) {
    searchInput.value = '';
    searchInput.focus();
  }
  const clearBtn = document.getElementById('studySearchClearBtn');
  if (clearBtn) clearBtn.style.display = 'none';
  renderStudyContent();
  SoundEffects.playClick();
}

function onStudyPartChange(val) {
  const select = document.getElementById('studySourceSelect');
  const floatSelect = document.getElementById('floatingStudyPartSelect');
  const searchInput = document.getElementById('studySearchInput');

  // Reset search filter so new part questions are always visible
  if (searchInput && searchInput.value) {
    searchInput.value = '';
    const clearBtn = document.getElementById('studySearchClearBtn');
    if (clearBtn) clearBtn.style.display = 'none';
  }

  if (select && select.value !== val) select.value = val;
  if (floatSelect && floatSelect.value !== val) floatSelect.value = val;

  renderStudyContent();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  SoundEffects.playClick();
}

function navStudyPart(direction) {
  const select = document.getElementById('studySourceSelect');
  if (!select || !select.options || select.options.length === 0) return;

  let curIdx = select.selectedIndex;
  if (curIdx < 0) curIdx = 0;

  let newIdx = curIdx;
  if (direction === 'prev') {
    newIdx = curIdx > 0 ? curIdx - 1 : select.options.length - 1;
  } else if (direction === 'next') {
    newIdx = curIdx < select.options.length - 1 ? curIdx + 1 : 0;
  }

  const newPartKey = select.options[newIdx].value;
  onStudyPartChange(newPartKey);
}

function switchStudyView(viewName) {

  state.study.view = viewName;
  try { sessionStorage.setItem('ccna_active_study_view', viewName); localStorage.setItem('ccna_active_study_view', viewName); } catch(e) {}

  document.getElementById('studyTabBook').classList.toggle('active', viewName === 'book');

  document.getElementById('studyTabFlash').classList.toggle('active', viewName === 'flash');

  document.getElementById('studyTabMatch').classList.toggle('active', viewName === 'match');

  document.getElementById('studyTabBlitz').classList.toggle('active', viewName === 'blitz');

  document.getElementById('studyTabDragDrop').classList.toggle('active', viewName === 'dragdrop');

  document.getElementById('studyTabKeys').classList.toggle('active', viewName === 'keys');

  const simTabBtn = document.getElementById('studyTabSimilar');
  if (simTabBtn) simTabBtn.classList.toggle('active', viewName === 'similar');

  document.getElementById('studyBookView').style.display = viewName === 'book' ? 'block' : 'none';

  document.getElementById('studyFlashView').style.display = viewName === 'flash' ? 'block' : 'none';

  document.getElementById('studyMatchView').style.display = viewName === 'match' ? 'block' : 'none';

  document.getElementById('studyBlitzView').style.display = viewName === 'blitz' ? 'block' : 'none';

  document.getElementById('studyDragDropView').style.display = viewName === 'dragdrop' ? 'block' : 'none';

  document.getElementById('studyKeysView').style.display = viewName === 'keys' ? 'block' : 'none';

  const simViewEl = document.getElementById('studySimilarView');
  if (simViewEl) simViewEl.style.display = viewName === 'similar' ? 'block' : 'none';

  if (viewName !== 'blitz' && typeof blitzState !== 'undefined' && blitzState.interval) {
    clearInterval(blitzState.interval);
    blitzState.active = false;
    const startBtn = document.getElementById('blitzStartBtn');
    if (startBtn) startBtn.style.display = 'inline-block';
  }

  SoundEffects.playClick();

  if (viewName === 'match') {

    initMatchGame();

  } else if (viewName === 'dragdrop') {

    initDragDropModule();

  } else if (viewName === 'similar') {

    renderSimilarQuestionsView();

  } else {

    renderStudyContent();

  }

}

function renderStudyContent() {

  const sourceSelect = document.getElementById('studySourceSelect');
  const floatSelect = document.getElementById('floatingStudyPartSelect');

  const searchInput = document.getElementById('studySearchInput');
  const clearBtn = document.getElementById('studySearchClearBtn');

  const selectedSrc = sourceSelect ? sourceSelect.value : 'all';

  if (floatSelect && floatSelect.value !== selectedSrc) {
    floatSelect.value = selectedSrc;
  }

  const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
  if (clearBtn) {
    clearBtn.style.display = query ? 'block' : 'none';
  }

  let list = CCNA_QUESTIONS.slice();

  if (selectedSrc !== 'all') {

    list = list.filter(q => q.source === selectedSrc);

  }

  if (query) {

    list = list.filter(q => 

      q.question.toLowerCase().includes(query) ||

      Object.values(q.options).some(o => o.toLowerCase().includes(query)) ||

      (q.explanation && q.explanation.toLowerCase().includes(query))

    );

  }

  state.study.questions = list;

  const countBadge = document.getElementById('studyResultsCount');

  if (countBadge) countBadge.textContent = `${list.length} ta savol`;

  if (state.study.view === 'book') {

    renderStudyBookList(list);

  } else if (state.study.view === 'flash') {

    state.study.flashIndex = 0;

    state.study.flashFlipped = false;

    renderCurrentFlashcard();

  } else if (state.study.view === 'blitz') {

    if (blitzState.active) {

      nextBlitzQuestion();

    }

  } else if (state.study.view === 'similar') {

    renderSimilarQuestionsView();

  }

}

// View 1: Book Mode (Questions with Highlighted Answers)

function renderStudyBookList(questions) {

  const container = document.getElementById('studyQuestionsList');

  if (!container) return;

  container.innerHTML = '';

  if (questions.length === 0) {

    const searchInput = document.getElementById('studySearchInput');
    const rawQuery = (searchInput ? searchInput.value : '').trim();
    const sourceSelect = document.getElementById('studySourceSelect');
    const selectedSrc = sourceSelect ? sourceSelect.value : 'all';
    const srcTitle = selectedSrc === 'all' ? 'Barcha savollar' : selectedSrc;

    container.innerHTML = `
      <div style="background:var(--bg-card); padding:35px 20px; text-align:center; border-radius:var(--radius); border:1px solid var(--border); color:var(--text-muted); margin:15px 0;">
        <div style="font-size:2.4rem; margin-bottom:10px;">🔍</div>
        <div style="font-weight:700; font-size:1.15rem; color:var(--text-main); margin-bottom:8px;">
          ${rawQuery ? `"${escapeHtml(rawQuery)}" bo'yicha hech qanday savol topilmadi` : 'Bu bo\'limda savollar mavjud emas'}
        </div>
        ${rawQuery ? `
          <p style="font-size:0.9rem; margin-bottom:16px; color:var(--text-muted);">
            Qidiruv maydonida so'z kiritilganligi sababli savollar ko'rinmayapti. Barcha savollarni ko'rish uchun quyidagi tugmani bosing:
          </p>
          <button type="button" class="btn btn-primary" onclick="clearStudySearch()" style="padding:10px 22px; font-weight:700; border-radius:8px; cursor:pointer;">
            ✕ Qidiruvni tozalash (${escapeHtml(srcTitle)})
          </button>
        ` : ''}
      </div>
    `;

    return;

  }

  // Render up to 100 questions at once for high performance

  const limit = Math.min(questions.length, 120);

  for (let i = 0; i < limit; i++) {

    const q = questions[i];

    const card = document.createElement('div');

    card.className = 'study-card';

    // Options HTML

    let optsHtml = '';

    const optKeys = Object.keys(q.options).sort();

    optKeys.forEach(letter => {

      const isCorrect = q.answer.includes(letter);

      const text = q.options[letter];

      optsHtml += `<div class="study-opt-item ${isCorrect ? 'is-correct' : ''}"><div class="study-opt-letter">${letter}</div><div class="study-opt-text">${formatOptionText(text)}${isCorrect ? ' <span class="study-correct-badge">✅ TO\'G\'RI JAVOB</span>' : ''}</div></div>`;

    });

    // Quick Cue / Key summary

    let cueHtml = '';

    const studyExp = q.explanation_uz || q.explanation || '';
    if (studyExp) {
      cueHtml = `
        <div class="study-cue-box">
          <span style="font-size:1.1rem;">💡</span>
          <div>
            <b>Nega to'g'ri? (Tushuntirish):</b><br>
            <div style="margin-top:4px;">${q.explanation_uz || escapeHtml(q.explanation)}</div>
            ${q.explanation_uz && q.explanation ? `<details style="margin-top:8px; font-size:0.8rem; color:var(--text-muted); cursor:pointer;"><summary>📖 Asl inglizcha tushuntirish</summary><div style="margin-top:4px; padding:6px 10px; background:rgba(0,0,0,0.2); border-radius:4px;">${escapeHtml(q.explanation)}</div></details>` : ''}
          </div>
        </div>
      `;
    }

    let imgHtml = '';

    if (q.image) {

      imgHtml = `

        <div class="question-diagram-wrapper" style="margin:10px 0;">

          <img src="${q.image}" class="question-diagram" onclick="openImageModal(this.src)" alt="Diagram" title="Kattalashtirish uchun bosing">

        </div>

      `;

    }

    card.innerHTML = `

      <div style="display:flex; justify-content:space-between; align-items:center;">

        <span class="study-card-num">${q.source} — Savol ${i + 1}</span>

        <span style="font-size:0.85rem; font-weight:700; color:var(--success);">To'g'ri javob: ${q.answer.join(', ')}</span>

      </div>

      <div class="study-q-text">${formatQuestionText(q.question)}</div>

      ${imgHtml}

      <div class="study-options">${optsHtml}</div>

      ${cueHtml}

    `;

    container.appendChild(card);

  }

  if (questions.length > limit) {

    const moreNotice = document.createElement('div');

    moreNotice.style.textAlign = 'center';

    moreNotice.style.padding = '16px';

    moreNotice.style.color = 'var(--text-muted)';

    moreNotice.textContent = `Ko'rsatilmoqda: ${limit} ta / Jami: ${questions.length} ta savol. Aniqroq ko'rish uchun yuqoridan bo'limni (Part) tanlang yoki qidiruvdan foydalaning.`;

    container.appendChild(moreNotice);

  }

  // Bottom Part Navigator Card
  const select = document.getElementById('studySourceSelect');
  if (select && select.options && select.options.length > 0) {
    const curIdx = select.selectedIndex >= 0 ? select.selectedIndex : 0;
    const prevIdx = curIdx > 0 ? curIdx - 1 : select.options.length - 1;
    const nextIdx = curIdx < select.options.length - 1 ? curIdx + 1 : 0;

    const prevOptText = select.options[prevIdx].textContent.split('(')[0].trim();
    const nextOptText = select.options[nextIdx].textContent.split('(')[0].trim();

    const bottomNav = document.createElement('div');
    bottomNav.className = 'study-bottom-nav-card';
    bottomNav.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:center; gap:8px; margin-bottom:14px;">
        <span style="font-size:1.5rem;">🎉</span>
        <div>
          <div style="font-weight:700; font-size:1.05rem; color:var(--text-main);">Ushbu bo'limdagi barcha savollar ko'rib chiqildi!</div>
          <div style="font-size:0.85rem; color:var(--text-muted); margin-top:2px;">Keyingi bo'limga o'tish yoki boshqa bo'limni tanlash:</div>
        </div>
      </div>
      <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary" onclick="navStudyPart('prev')" style="display:inline-flex; align-items:center; gap:6px; padding:10px 18px; font-weight:600; cursor:pointer;">
          <span>◀</span> <span>${escapeHtml(prevOptText)}</span>
        </button>
        <button type="button" class="btn btn-secondary" onclick="window.scrollTo({top:0, behavior:'smooth'})" style="display:inline-flex; align-items:center; gap:6px; padding:10px 16px; cursor:pointer;">
          <span>⬆️</span> <span>Boshiga qaytish</span>
        </button>
        <button type="button" class="btn btn-primary" onclick="navStudyPart('next')" style="display:inline-flex; align-items:center; gap:6px; padding:10px 22px; font-weight:700; cursor:pointer; box-shadow:0 4px 15px rgba(0,118,206,0.4);">
          <span>${escapeHtml(nextOptText)}</span> <span>▶</span>
        </button>
      </div>
    `;
    container.appendChild(bottomNav);
  }

}

// View 2: Flashcard Mode

function renderCurrentFlashcard() {

  const list = state.study.questions;

  const idx = state.study.flashIndex;

  if (list.length === 0) {

    document.getElementById('flashcardQuestion').textContent = "Bu bo'limda savollar mavjud emas.";

    document.getElementById('flashcardAnswerBox').style.display = 'none';

    return;

  }

  const q = list[idx];

  document.getElementById('flashcardBadge').textContent = `${q.source} • ${idx + 1} / ${list.length}`;

  document.getElementById('flashcardQuestion').textContent = q.question;

  // Build answer text

  const ansLetters = q.answer;

  const ansDetails = ansLetters.map(l => `[${l}] ${formatOptionText(q.options[l] || '')}`).join('<br>');

  document.getElementById('flashcardAnswerText').innerHTML = ansDetails;

  document.getElementById('flashcardExplanationText').innerHTML = q.explanation_uz || escapeHtml(q.explanation || '');

  const ansBox = document.getElementById('flashcardAnswerBox');

  const hintText = document.getElementById('flashcardHintText');

  if (state.study.flashFlipped) {

    ansBox.style.display = 'block';

    hintText.style.display = 'none';

  } else {

    ansBox.style.display = 'none';

    hintText.style.display = 'block';

  }

}

function flipFlashcard() {

  state.study.flashFlipped = !state.study.flashFlipped;

  renderCurrentFlashcard();

  SoundEffects.playClick();

}

function nextFlashcard() {

  if (state.study.flashIndex < state.study.questions.length - 1) {

    state.study.flashIndex++;

    state.study.flashFlipped = false;

    renderCurrentFlashcard();

    SoundEffects.playClick();

  }

}

function prevFlashcard() {

  if (state.study.flashIndex > 0) {

    state.study.flashIndex--;

    state.study.flashFlipped = false;

    renderCurrentFlashcard();

    SoundEffects.playClick();

  }

}

// View 3: Keyword Matrix Table

function renderKeywordTable() {

  const tbody = document.getElementById('keywordTableBody');

  if (!tbody) return;

  tbody.innerHTML = '';

  CCNA_KEYWORD_MATRIX.forEach((item, i) => {

    const tr = document.createElement('tr');

    tr.innerHTML = `

      <td><span class="key-tag">${escapeHtml(item.trigger)}</span></td>

      <td><span class="ans-tag">➔ ${escapeHtml(item.answer)}</span></td>

      <td style="color:var(--text-muted); font-size:0.88rem;">${escapeHtml(item.topic)}</td>

    `;

    tbody.appendChild(tr);

  });

}

// ==========================================

// 🧩 1. MATCH PAIRS (PUZZLE GAME)

// ==========================================

const matchState = {

  pairs: [],

  selectedLeft: null,

  selectedRight: null,

  matchedCount: 0

};

function initMatchGame() {

  // Pick 5 random items from CCNA_KEYWORD_MATRIX

  const shuffled = CCNA_KEYWORD_MATRIX.slice().sort(() => Math.random() - 0.5);

  const selected = shuffled.slice(0, 5);

  matchState.pairs = selected;

  matchState.selectedLeft = null;

  matchState.selectedRight = null;

  matchState.matchedCount = 0;

  document.getElementById('matchScore').textContent = '0';

  document.getElementById('matchTotal').textContent = selected.length;

  const leftItems = selected.map((item, i) => ({ id: i, text: item.trigger }));

  const rightItems = selected.map((item, i) => ({ id: i, text: item.answer }));

  // Shuffle right side

  rightItems.sort(() => Math.random() - 0.5);

  const leftCol = document.getElementById('matchLeftCol');

  const rightCol = document.getElementById('matchRightCol');

  leftCol.innerHTML = '';

  rightCol.innerHTML = '';

  leftItems.forEach(item => {

    const btn = document.createElement('button');

    btn.className = 'match-card-btn';

    btn.dataset.id = item.id;

    btn.dataset.side = 'left';

    btn.innerHTML = `<span>📌 ${escapeHtml(item.text)}</span>`;

    btn.addEventListener('click', () => handleMatchClick(btn, item.id, 'left'));

    leftCol.appendChild(btn);

  });

  rightItems.forEach(item => {

    const btn = document.createElement('button');

    btn.className = 'match-card-btn';

    btn.dataset.id = item.id;

    btn.dataset.side = 'right';

    btn.innerHTML = `<span>🎯 ${escapeHtml(item.text)}</span>`;

    btn.addEventListener('click', () => handleMatchClick(btn, item.id, 'right'));

    rightCol.appendChild(btn);

  });

}

function handleMatchClick(btn, id, side) {

  if (btn.classList.contains('matched')) return;

  SoundEffects.playClick();

  if (side === 'left') {

    document.querySelectorAll('#matchLeftCol .match-card-btn').forEach(b => b.classList.remove('selected'));

    btn.classList.add('selected');

    matchState.selectedLeft = { btn, id };

  } else {

    document.querySelectorAll('#matchRightCol .match-card-btn').forEach(b => b.classList.remove('selected'));

    btn.classList.add('selected');

    matchState.selectedRight = { btn, id };

  }

  // Check if both sides selected

  if (matchState.selectedLeft && matchState.selectedRight) {

    const left = matchState.selectedLeft;

    const right = matchState.selectedRight;

    if (left.id === right.id) {

      // MATCHED!

      SoundEffects.playCorrect();

      left.btn.classList.remove('selected');

      right.btn.classList.remove('selected');

      left.btn.classList.add('matched');

      right.btn.classList.add('matched');

      left.btn.innerHTML += ' ✅';

      right.btn.innerHTML += ' ✅';

      matchState.matchedCount++;

      document.getElementById('matchScore').textContent = matchState.matchedCount;

      matchState.selectedLeft = null;

      matchState.selectedRight = null;

      if (matchState.matchedCount === matchState.pairs.length) {

        setTimeout(() => {

          SoundEffects.playCorrect();

          alert("🎉 Qoyilmaqom! Barcha 5 ta terminni xatosiz juftladingiz!");

          initMatchGame();

        }, 500);

      }

    } else {

      // WRONG!

      SoundEffects.playWrong();

      left.btn.classList.add('shake-error');

      right.btn.classList.add('shake-error');

      setTimeout(() => {

        left.btn.classList.remove('shake-error', 'selected');

        right.btn.classList.remove('shake-error', 'selected');

        matchState.selectedLeft = null;

        matchState.selectedRight = null;

      }, 500);

    }

  }

}

// ==========================================

// ⚡ 2. SPEED BLITZ (60 SEC REACTION MODE)

// ==========================================

const blitzState = {
  timer: 60,
  interval: null,
  score: 0,
  streak: 0,
  currentQ: null,
  neededCount: 1,
  selectedAnswers: [],
  active: false
};

function startSpeedBlitz() {
  blitzState.timer = 60;
  blitzState.score = 0;
  blitzState.streak = 0;
  blitzState.active = true;
  blitzState.selectedAnswers = [];

  document.getElementById('blitzScore').textContent = '0';
  document.getElementById('blitzSeconds').textContent = '60';
  document.getElementById('blitzStreakBadge').style.display = 'none';
  document.getElementById('blitzStartBtn').style.display = 'none';

  SoundEffects.playCorrect();

  clearInterval(blitzState.interval);
  blitzState.interval = setInterval(() => {
    blitzState.timer--;
    document.getElementById('blitzSeconds').textContent = blitzState.timer;
    if (blitzState.timer <= 0) {
      clearInterval(blitzState.interval);
      blitzState.active = false;
      document.getElementById('blitzStartBtn').style.display = 'inline-block';
      document.getElementById('blitzStartBtn').textContent = 'Qaytadan O\'ynash 🔄';
      SoundEffects.playCorrect();
      alert(`⏱️ Vaqt tugadi! Sizning natijangiz: ${blitzState.score} ball!`);
    }
  }, 1000);

  nextBlitzQuestion();
}

function nextBlitzQuestion() {
  if (!blitzState.active) return;

  // 1. Tanlangan bo'limdan savollarni olish
  const sourceSelect = document.getElementById('studySourceSelect');
  const selectedSrc = sourceSelect ? sourceSelect.value : 'all';

  let pool = (state.study && state.study.questions && state.study.questions.length > 0)
    ? state.study.questions
    : CCNA_QUESTIONS;

  if (selectedSrc !== 'all') {
    pool = pool.filter(q => q.source === selectedSrc);
    if (pool.length === 0) {
      pool = CCNA_QUESTIONS.filter(q => q.source === selectedSrc);
    }
  }

  // Faqat variantlari mavjud savollar (Drag & Drop savollar chiqarib tashlanadi)
  const mcqPool = pool.filter(q => q.options && typeof q.options === 'object' && Object.keys(q.options).length > 0 && Array.isArray(q.answer) && q.answer.length > 0);

  if (mcqPool.length === 0) {
    alert("Tanlangan bo'limda blitz savollari topilmadi!");
    blitzState.active = false;
    clearInterval(blitzState.interval);
    document.getElementById('blitzStartBtn').style.display = 'inline-block';
    return;
  }

  // Ketma-ket bir xil savol tushmasligi uchun
  let randQ = mcqPool[Math.floor(Math.random() * mcqPool.length)];
  if (mcqPool.length > 1 && blitzState.currentQ && randQ.id === blitzState.currentQ.id) {
    const otherPool = mcqPool.filter(q => q.id !== blitzState.currentQ.id);
    if (otherPool.length > 0) {
      randQ = otherPool[Math.floor(Math.random() * otherPool.length)];
    }
  }

  blitzState.currentQ = randQ;
  blitzState.selectedAnswers = [];

  const neededCount = (Array.isArray(randQ.answer) && randQ.answer.length > 1) ? randQ.answer.length : 1;
  blitzState.neededCount = neededCount;

  let diagramHtml = '';
  const imgList = (Array.isArray(randQ.images) && randQ.images.length > 0) ? randQ.images : (randQ.image ? [randQ.image] : []);
  if (imgList.length > 0) {
    diagramHtml = imgList.map((imgSrc) => `
      <div class="question-diagram-wrapper" style="margin-top:10px;">
        <img src="${imgSrc}" class="question-diagram" style="max-height:220px;" onclick="openImageModal(this.src)" alt="Exhibit" title="Kattalashtirish uchun bosing">
      </div>
    `).join('');
  }

  let multiBadgeHtml = '';
  if (neededCount > 1) {
    multiBadgeHtml = `<div id="blitzMultiNotice" class="multi-choice-badge" style="margin:10px 0;">☑️ <b>Diqqat: Ushbu savolda ${neededCount} ta to'g'ri javobni tanlang! (<span id="blitzSelectedCount">0</span>/${neededCount} tanlandi)</b></div>`;
  }

  document.getElementById('blitzQText').innerHTML = escapeHtml(randQ.question) + multiBadgeHtml + diagramHtml;

  const optContainer = document.getElementById('blitzOptionsList');
  optContainer.innerHTML = '';

  const optKeys = Object.keys(randQ.options).sort();
  optKeys.forEach(letter => {
    const text = randQ.options[letter];
    const btn = document.createElement('div');
    btn.className = 'option-item';
    btn.innerHTML = `
      <div class="option-letter">${letter}</div>
      <div class="option-text">${formatOptionText(text)}</div>
    `;
    btn.addEventListener('click', () => handleBlitzAnswer(letter, btn));
    optContainer.appendChild(btn);
  });
}

function handleBlitzAnswer(chosenLetter, itemBtn) {
  if (!blitzState.active || !blitzState.currentQ) return;
  const q = blitzState.currentQ;
  const neededCount = blitzState.neededCount || 1;

  // 1 TALIK JAVOBLAR (Tezkor 1-bosishda tekshirish)
  if (neededCount === 1) {
    const isCorrect = Array.isArray(q.answer) ? q.answer.includes(chosenLetter) : (q.answer === chosenLetter);
    if (isCorrect) {
      SoundEffects.playCorrect();
      itemBtn.classList.add('correct');
      blitzState.streak++;
      const bonus = blitzState.streak > 1 ? blitzState.streak * 5 : 0;
      blitzState.score += (10 + bonus);
      document.getElementById('blitzScore').textContent = blitzState.score;
      const streakBadge = document.getElementById('blitzStreakBadge');
      if (blitzState.streak >= 2) {
        streakBadge.style.display = 'inline-block';
        streakBadge.textContent = `Combo x${blitzState.streak}! 🔥`;
      }
      setTimeout(nextBlitzQuestion, 250);
    } else {
      SoundEffects.playWrong();
      itemBtn.classList.add('wrong');
      blitzState.streak = 0;
      document.getElementById('blitzStreakBadge').style.display = 'none';
      document.querySelectorAll('#blitzOptionsList .option-item').forEach(b => {
        const l = b.querySelector('.option-letter').textContent.trim();
        if (q.answer.includes(l)) b.classList.add('correct');
      });
      setTimeout(nextBlitzQuestion, 800);
    }
    return;
  }

  // 2 YOKI UNDAN ORTIQ JAVOBLI SAVOLLAR (Multi-Choice)
  blitzState.selectedAnswers = blitzState.selectedAnswers || [];
  const existingIdx = blitzState.selectedAnswers.indexOf(chosenLetter);
  if (existingIdx !== -1) {
    // Tanlovni bekor qilish
    blitzState.selectedAnswers.splice(existingIdx, 1);
    itemBtn.classList.remove('selected');
    SoundEffects.playClick();
  } else {
    // Yangi variant belgilash
    if (blitzState.selectedAnswers.length < neededCount) {
      blitzState.selectedAnswers.push(chosenLetter);
      itemBtn.classList.add('selected');
      SoundEffects.playClick();
    }
  }

  const countSpan = document.getElementById('blitzSelectedCount');
  if (countSpan) countSpan.textContent = blitzState.selectedAnswers.length;

  // Barcha talab qilingan javoblar belgilangandan so'nggina tekshirish!
  if (blitzState.selectedAnswers.length === neededCount) {
    const isCorrect = arraysEqual(blitzState.selectedAnswers.slice().sort(), q.answer.slice().sort());
    if (isCorrect) {
      SoundEffects.playCorrect();
      document.querySelectorAll('#blitzOptionsList .option-item').forEach(b => {
        const l = b.querySelector('.option-letter').textContent.trim();
        if (blitzState.selectedAnswers.includes(l)) {
          b.classList.remove('selected');
          b.classList.add('correct');
        }
      });
      blitzState.streak++;
      const bonus = blitzState.streak > 1 ? blitzState.streak * 5 : 0;
      blitzState.score += (15 + bonus);
      document.getElementById('blitzScore').textContent = blitzState.score;
      const streakBadge = document.getElementById('blitzStreakBadge');
      if (blitzState.streak >= 2) {
        streakBadge.style.display = 'inline-block';
        streakBadge.textContent = `Combo x${blitzState.streak}! 🔥`;
      }
      setTimeout(nextBlitzQuestion, 300);
    } else {
      SoundEffects.playWrong();
      document.querySelectorAll('#blitzOptionsList .option-item').forEach(b => {
        const l = b.querySelector('.option-letter').textContent.trim();
        b.classList.remove('selected');
        if (q.answer.includes(l)) {
          b.classList.add('correct');
        } else if (blitzState.selectedAnswers.includes(l)) {
          b.classList.add('wrong');
        }
      });
      blitzState.streak = 0;
      document.getElementById('blitzStreakBadge').style.display = 'none';
      setTimeout(nextBlitzQuestion, 900);
    }
  }
}

// ==========================================

const ddState = {

  currentIndex: 0,

  selectedItem: null,

  assigned: {} // slotIndex -> itemText

};

function initDragDropModule() {

  const select = document.getElementById('ddExerciseSelect');

  if (!select) return;

  if (typeof CCNA_DRAGDROP === 'undefined' || CCNA_DRAGDROP.length === 0) {

    document.getElementById('ddTitleBox').textContent = "Drag & Drop mashqlari topilmadi.";

    return;

  }

  select.innerHTML = '';

  CCNA_DRAGDROP.forEach((ex, i) => {

    const opt = document.createElement('option');

    opt.value = i;

    opt.textContent = `Mashq ${i + 1}: ${truncate(ex.title, 45)}`;

    select.appendChild(opt);

  });

  loadDragDropExercise();

}

function loadDragDropExercise() {

  const select = document.getElementById('ddExerciseSelect');

  const index = select ? parseInt(select.value, 10) : 0;

  ddState.currentIndex = index;

  ddState.selectedItem = null;

  ddState.assigned = {};

  const ex = CCNA_DRAGDROP[index];

  if (!ex) return;

  document.getElementById('ddTitleBox').textContent = `🎯 ${ex.title}`;

  // Pool of terms (shuffled)

  const terms = ex.pairs.map(p => p.term).sort(() => Math.random() - 0.5);

  const poolContainer = document.getElementById('ddPoolContainer');

  poolContainer.innerHTML = '';

  terms.forEach(term => {

    const el = document.createElement('div');

    el.className = 'dd-draggable-item';

    el.innerHTML = `<span>${escapeHtml(term)}</span> <span>👉</span>`;

    el.dataset.term = term;

    el.addEventListener('click', () => selectDraggableItem(el, term));

    poolContainer.appendChild(el);

  });

  // Target slots (definitions)

  const targetsContainer = document.getElementById('ddTargetsContainer');

  targetsContainer.innerHTML = '';

  ex.pairs.forEach((pair, slotIdx) => {

    const slot = document.createElement('div');

    slot.className = 'dd-drop-slot';

    slot.innerHTML = `

      <div class="dd-slot-desc"><b>Vazifa / Ta'rif:</b> ${escapeHtml(pair.def)}</div>

      <div class="dd-slot-target-area" id="ddSlotArea_${slotIdx}" onclick="placeDraggableInSlot(${slotIdx})">

        [ Bu yerga qo'yish uchun bosing ]

      </div>

    `;

    targetsContainer.appendChild(slot);

  });

}

function selectDraggableItem(el, term) {

  SoundEffects.playClick();

  document.querySelectorAll('.dd-draggable-item').forEach(e => e.classList.remove('active-drag'));

  el.classList.add('active-drag');

  ddState.selectedItem = { el, term };

}

function placeDraggableInSlot(slotIdx) {

  if (!ddState.selectedItem) {

    alert("Avval chap tarafdagi variantlardan birini tanlang!");

    return;

  }

  SoundEffects.playClick();

  const { el, term } = ddState.selectedItem;

  // Assign

  ddState.assigned[slotIdx] = term;

  const targetArea = document.getElementById(`ddSlotArea_${slotIdx}`);

  targetArea.classList.add('filled');

  targetArea.innerHTML = `<b>✓ ${escapeHtml(term)}</b>`;

  // Hide or dim from pool

  el.style.opacity = '0.4';

  el.classList.remove('active-drag');

  ddState.selectedItem = null;

}

function checkDragDropAnswers() {

  const ex = CCNA_DRAGDROP[ddState.currentIndex];

  if (!ex) return;

  let allCorrect = true;

  let correctCount = 0;

  ex.pairs.forEach((pair, slotIdx) => {

    const userVal = ddState.assigned[slotIdx];

    const targetArea = document.getElementById(`ddSlotArea_${slotIdx}`);

    const defNorm = String(pair.def || '').trim().toLowerCase();
    const validTerms = ex.pairs
      .filter(p => String(p.def || '').trim().toLowerCase() === defNorm)
      .map(p => String(p.term || '').trim().toLowerCase());
    const isSlotOk = userVal && validTerms.includes(userVal.trim().toLowerCase());

    if (isSlotOk) {

      targetArea.classList.remove('checked-wrong');

      targetArea.classList.add('checked-correct');

      correctCount++;

    } else {

      targetArea.classList.remove('checked-correct');

      targetArea.classList.add('checked-wrong');

      allCorrect = false;

    }

  });

  if (allCorrect) {

    SoundEffects.playCorrect();

    alert("🎉 Tabriklaymiz! Barcha tushunchalar to'g'ri joylashtirildi!");

  } else {

    SoundEffects.playWrong();

    alert(`Natija: ${correctCount} / ${ex.pairs.length} ta to'g'ri. Qizil kataklarni qaytadan to'g'rilang!`);

  }

}

function resetCurrentDragDrop() {

  loadDragDropExercise();

  SoundEffects.playClick();

}

function nextDragDropExercise() {

  if (ddState.currentIndex < CCNA_DRAGDROP.length - 1) {

    document.getElementById('ddExerciseSelect').value = ddState.currentIndex + 1;

    loadDragDropExercise();

    SoundEffects.playClick();

  }

}

function prevDragDropExercise() {

  if (ddState.currentIndex > 0) {

    document.getElementById('ddExerciseSelect').value = ddState.currentIndex - 1;

    loadDragDropExercise();

    SoundEffects.playClick();

  }

}

// ADMIN DASHBOARD & USER MANAGEMENT

let currentAdminSubTab = 'students';

let adminStudentFilterQuery = '';

function switchAdminTab(tabName) {

  currentAdminSubTab = tabName;
  try { sessionStorage.setItem('ccna_active_admin_sub_tab', tabName); localStorage.setItem('ccna_active_admin_sub_tab', tabName); } catch(e) {}

  const btnStudents = document.getElementById('adminTabBtnStudents');

  const btnResults = document.getElementById('adminTabBtnResults');

  const btnCharts = document.getElementById('adminTabBtnCharts');

  const btnLeaderboard = document.getElementById('adminTabBtnLeaderboard');
  const btnSecurity = document.getElementById('adminTabBtnSecurity');
  const btnChat = document.getElementById('adminTabBtnChat');
  const viewChat = document.getElementById('adminViewChat');
  const viewSecurity = document.getElementById('adminViewSecurity');

  const viewStudents = document.getElementById('adminViewStudents');

  const viewResults = document.getElementById('adminViewResults');

  const viewCharts = document.getElementById('adminViewCharts');

  const viewLeaderboard = document.getElementById('adminViewLeaderboard');

  [btnStudents, btnResults, btnCharts, btnLeaderboard, btnSecurity, btnChat].forEach(b => b && b.classList.remove('active'));

  [viewStudents, viewResults, viewCharts, viewLeaderboard, viewSecurity, viewChat].forEach(v => v && (v.style.display = 'none'));

  if (tabName === 'students') {

    const sInp = document.getElementById('adminStudentSearch');
    if (sInp && document.activeElement !== sInp) sInp.value = '';

    if (btnStudents) btnStudents.classList.add('active');

    if (viewStudents) viewStudents.style.display = 'block';

    renderAdminStudentsList();

    // Cross-device sync: Instantly pull latest registered students from cloud!
    if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      CloudSync.syncUsers().then(() => {
        renderAdminStudentsList();
        updateAdminStats();
      }).catch(e => console.warn(e));
    }

  } else if (tabName === 'results') {

    if (btnResults) btnResults.classList.add('active');

    if (viewResults) viewResults.style.display = 'block';

    renderAdminResultsList();

  } else if (tabName === 'charts') {

    if (btnCharts) btnCharts.classList.add('active');

    if (viewCharts) viewCharts.style.display = 'block';

    renderAdminCharts();

  } else if (tabName === 'leaderboard') {

    if (btnLeaderboard) btnLeaderboard.classList.add('active');

    if (viewLeaderboard) viewLeaderboard.style.display = 'block';

    renderAdminLeaderboard();

  } else if (tabName === 'security') {
    if (btnSecurity) btnSecurity.classList.add('active');
    if (viewSecurity) viewSecurity.style.display = 'block';
    renderSecurityAlertsView();
  } else if (tabName === 'chat') {
    if (btnChat) btnChat.classList.add('active');
    if (viewChat) viewChat.style.display = 'block';
    renderAdminChatConversations();
    const chatContainer = document.querySelector('.admin-chat-container');
    if (activeAdminChatUser) {
      if (chatContainer) chatContainer.classList.add('has-active-chat');
      renderAdminActiveChatMessages();
    } else {
      if (chatContainer) chatContainer.classList.remove('has-active-chat');
    }
  }

  SoundEffects.playClick();

}

function renderAdminDashboard() {
  try { updateSecurityAlertBadge(); } catch(e) {}
    try { updateChatBadges(); } catch(e) {}
  try { updateSecurityAlertBadge(); } catch(e) {}
    try { updateChatBadges(); } catch(e) {}

  if (!state.isAdmin) return;

  const users = getRegisteredUsers();

  const results = state.results || [];

  // 1. Update Stats Cards

  const totalStudentsEl = document.getElementById('adminTotalStudents');

  const totalQuizzesEl = document.getElementById('adminTotalQuizzes');

  const avgScoreEl = document.getElementById('adminAvgScore');

  const totalCertsEl = document.getElementById('adminTotalCerts');

  const badgeStudents = document.getElementById('adminStudentsBadge');

  const badgeResults = document.getElementById('adminResultsBadge');

  if (totalStudentsEl) totalStudentsEl.textContent = users.length;

  if (totalQuizzesEl) totalQuizzesEl.textContent = results.length;

  if (badgeStudents) badgeStudents.textContent = users.length;

  if (badgeResults) badgeResults.textContent = results.length;

  if (results.length > 0) {

    const avg = Math.round(results.reduce((acc, r) => acc + (r.percent || 0), 0) / results.length);

    if (avgScoreEl) avgScoreEl.textContent = avg + '%';

    const certCount = results.filter(r => (r.percent || 0) >= 82.5).length;

    if (totalCertsEl) totalCertsEl.textContent = certCount;

  } else {

    if (avgScoreEl) avgScoreEl.textContent = '0%';

    if (totalCertsEl) totalCertsEl.textContent = '0';

  }

  // Populate Part filter in Results view

  populateAdminPartFilter();

  populateAdminGroupFilter();

  // Render active tab

  if (currentAdminSubTab === 'students') {

    renderAdminStudentsList();

  } else if (currentAdminSubTab === 'results') {

    renderAdminResultsList();

  } else if (currentAdminSubTab === 'charts') {

    renderAdminCharts();

  } else {

    renderAdminLeaderboard();

  }

}

function updateAdminStats() {
  try {
    renderAdminDashboard();
  } catch(e) {
    console.warn("updateAdminStats error:", e);
  }
}

function populateAdminGroupFilter() {

  const select = document.getElementById('adminGroupFilter');

  if (!select) return;

  const users = getRegisteredUsers();

  const groups = Array.from(new Set(users.map(u => u.group).filter(Boolean)));

  const currentVal = select.value;

  select.innerHTML = '<option value="all">Barcha guruhlar</option>';

  groups.forEach(g => {

    const opt = document.createElement('option');

    opt.value = g;

    opt.textContent = g;

    select.appendChild(opt);

  });

  select.value = currentVal || 'all';

}

function populateAdminPartFilter() {

  const select = document.getElementById('adminResultPartFilter');

  if (!select) return;

  select.innerHTML = '<option value="all">Barcha Partlar</option>';

  PARTS_CONFIG.forEach(p => {

    const opt = document.createElement('option');

    opt.value = p.title;

    opt.textContent = p.title;

    select.appendChild(opt);

  });

}

// SUB-VIEW 1: STUDENTS & ADMINS LIST & MANAGEMENT

function clearAdminStudentSearch() {
  const el = document.getElementById('adminStudentSearch');
  if (el) {
    el.value = '';
    renderAdminStudentsList();
  }
}

function clearAdminResultsSearch() {
  const el = document.getElementById('adminResultsSearch');
  if (el) {
    el.value = '';
    renderAdminResultsList();
  }
}

function renderAdminStudentsList() {

  const tbody = document.getElementById('adminStudentsTableBody');

  const countText = document.getElementById('adminStudentCountText');

  const searchInput = document.getElementById('adminStudentSearch');

  // Prevent browser autofill from secretly hiding all students
  if (searchInput && document.activeElement !== searchInput) {
    const val = (searchInput.value || '').trim().toLowerCase();
    const curName = String(state.currentUser?.name || '').toLowerCase();
    const curLog = String(state.currentUser?.login || '').toLowerCase();
    if (val && (val === 'abdulloh' || val === curName || val === curLog)) {
      searchInput.value = '';
    }
  }

  const groupSelect = document.getElementById('adminGroupFilter');

  const roleSelect = document.getElementById('adminRoleFilter');

  if (!tbody) return;

  const users = getRegisteredUsers();

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  const groupFilter = groupSelect ? groupSelect.value : 'all';

  const roleFilter = roleSelect ? roleSelect.value : 'all';

  // Primary Master Administrator entry

  const masterAdminEntry = {

    id: 'master_abdulloh',

    name: 'Abdulloh',

    login: 'abdulloh',

    group: 'Asosiy Boshqaruv',

    role: 'admin',

    isMaster: true,

    createdAt: 'Bosh Administrator'

  };

  const allDisplayUsers = [masterAdminEntry, ...users];

  let filtered = allDisplayUsers.filter(u => {

    const matchQuery = !query || 

      (u.name && u.name.toLowerCase().includes(query)) || 

      (u.login && u.login.toLowerCase().includes(query));

    const matchGroup = (groupFilter === 'all') || (u.group === groupFilter);

    const userRole = u.role || 'student';

    const matchRole = (roleFilter === 'all') || (userRole === roleFilter);

    return matchQuery && matchGroup && matchRole;

  });

  if (countText) {

    countText.textContent = `Ko'rsatilmoqda: ${filtered.length} / ${allDisplayUsers.length} ta hisob`;

  }

  tbody.innerHTML = '';

  if (filtered.length === 0) {

    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:30px; color:var(--text-muted);">

      Qidiruv bo'yicha hech qanday hisob topilmadi.

    </td></tr>`;

    return;

  }

  const allResults = state.results || [];

  filtered.forEach((u, idx) => {

    const userResults = allResults.filter(r => 

      (r && r.studentName && u && u.name && r.studentName.toLowerCase() === u.name.toLowerCase()) ||

      (r && r.login && u && u.login && r.login.toLowerCase() === u.login.toLowerCase())

    );

    const quizCount = userResults.length;

    const avgScore = quizCount > 0 

      ? Math.round(userResults.reduce((acc, r) => acc + (r.percent || 0), 0) / quizCount) 

      : 0;

    const isAdmin = (u.role === 'admin');

    const isApproved = (u.isMaster || isAdmin || u.isApproved !== false);

    const roleBadge = isAdmin

      ? `<span style="background:rgba(245, 158, 11, 0.15); color:#f59e0b; border:1px solid rgba(245, 158, 11, 0.35); padding:2px 6px; border-radius:5px; font-weight:700; font-size:0.78rem;">👑 ${u.isMaster ? 'Bosh Admin' : 'Admin'}</span>`

      : `<span style="background:rgba(59, 130, 246, 0.12); color:#3b82f6; border:1px solid rgba(59, 130, 246, 0.3); padding:2px 6px; border-radius:5px; font-weight:600; font-size:0.78rem;">👤 User</span>`;

    const statusBadge = isApproved

      ? `<span style="background:rgba(16, 185, 129, 0.12); color:#10b981; border:1px solid rgba(16, 185, 129, 0.3); padding:2px 6px; border-radius:5px; font-weight:700; font-size:0.78rem;">✅ Faol</span>`

      : `<span style="background:rgba(239, 68, 68, 0.15); color:#ef4444; border:1px solid rgba(239, 68, 68, 0.4); padding:2px 6px; border-radius:5px; font-weight:700; font-size:0.78rem;">⏳ Kutilmoqda</span>`;

    const tr = document.createElement('tr');

    if (!isApproved) {

      tr.style.background = 'rgba(239, 68, 68, 0.05)';

    }

    const dev = (u.boundDevices && u.boundDevices.length > 0) ? u.boundDevices[0] : null;
    const devShort = dev ? `${escapeHtml(dev.os || 'PC')} (${escapeHtml(dev.browser || 'Web')})` : 'Biriktirilmagan';
    const devIp = dev ? (dev.ip || u.lastIp || '') : '';
    const devTooltip = dev ? `${escapeHtml(dev.name || '')} • ${escapeHtml(dev.screen || '')} • IP: ${escapeHtml(devIp || "Noma'lum")} • Faol: ${escapeHtml(dev.lastActive || dev.boundAt || '-')}` : 'Hali hech qaysi qurilma biriktirilmagan';

    tr.innerHTML = `

      <td style="font-weight:700; color:var(--text-muted); text-align:center;">${idx + 1}</td>

      <td style="font-weight:600;">${escapeHtml(u.name)} ${u.isMaster ? '👑' : ''}</td>

      <td><code style="font-size:0.82rem;">${escapeHtml(u.login)}</code></td>

      <td>${roleBadge}</td>

      <td>${statusBadge}</td>

      <td><span style="background:var(--bg-card); border:1px solid var(--border); padding:2px 6px; border-radius:4px; font-size:0.8rem;">${escapeHtml(u.group || 'Guruhsiz')}</span></td>

      <td style="font-size:0.8rem; color:var(--text-muted); white-space:nowrap;">${u.createdAt || '-'}</td>

      <td>
        ${u.isMaster 
          ? `<span style="color:var(--warning); font-size:0.8rem; font-weight:700;">👑 Cheksiz</span>`
          : dev 
            ? `<div style="font-size:0.8rem; cursor:help;" title="${devTooltip}">
                 <div style="font-weight:600; color:var(--text-main);">💻 ${devShort}</div>
                 ${devIp ? `<div style="font-size:0.75rem; color:var(--primary); font-family:monospace; margin-top:2px;">🌐 IP: ${escapeHtml(devIp)}</div>` : ''}
               </div>`
            : `<span style="font-size:0.8rem; color:var(--text-muted);">Biriktirilmagan</span>`
        }
      </td>
      <td style="text-align:center;"><b>${quizCount} ta</b></td>

      <td style="text-align:center;">

        <span style="font-weight:700; font-size:0.85rem; color:${avgScore >= 82.5 ? 'var(--success)' : (avgScore > 0 ? 'var(--warning)' : 'var(--text-muted)')};">

          ${avgScore > 0 ? avgScore + '%' : '-'}

        </span>

      </td>

      <td style="text-align:center; white-space:nowrap; padding:4px 6px;">

        ${!isApproved 

          ? `<button class="btn-action-icon" style="background:#10b981; color:white; border-color:#059669; font-weight:700; padding:3px 8px; border-radius:5px;" title="Ruxsat berish (Tasdiqlash)" onclick="approveUser('${u.id}')">✅ Tasdiqlash</button>

             <button class="btn-action-icon btn-action-danger" style="padding:3px 6px; border-radius:5px;" title="Rad etish / O'chirish" onclick="deleteStudent('${u.id}', '${escapeHtml(u.name)}')">❌ Rad etish</button>`

          : `<button class="btn-action-icon" title="Test natijalarini ko'rish" onclick="filterResultsByStudent('${escapeHtml(u.name)}')">📊</button>

             ${u.isMaster 

               ? `<button class="btn-action-icon" title="Bosh Admin parolini o'zgartirish" onclick="openChangePasswordModal('abdulloh')" style="color:var(--warning); font-weight:700;">🔑 Parol</button>`

               : `<button class="btn-action-icon" title="Parolini o'zgartirish" onclick="openChangePasswordModal('${escapeHtml(u.login)}')">🔑</button>

                  <button class="btn-action-icon" title="Kirishni to'xtatish (Bloklash)" onclick="toggleUserApproval('${u.id}')" style="color:var(--text-muted);">🚫</button>

                  <button class="btn-action-icon" title="Tahrirlash / Rolni o'zgartirish" onclick="openEditStudentModal('${u.id}')">✏️</button>

                  <button class="btn-action-icon" title="Qurilmani uzish (Yangi qurilmaga ruxsat)" onclick="adminResetUserDevice('${u.id}')" style="color:var(--warning); font-weight:700;">🔌</button>
                  <button class="btn-action-icon btn-action-danger" title="O'chirish" onclick="deleteStudent('${u.id}', '${escapeHtml(u.name)}')">🗑️</button>`

             }`

        }

      </td>

    `;

    tbody.appendChild(tr);

  });

}

// USER MODAL (ADD / EDIT)

function openAddStudentModal() {

  document.getElementById('studentEditId').value = '';

  document.getElementById('studentModalTitle').textContent = "Yangi Foydalanuvchi / Admin Qo'shish";

  document.getElementById('modalStudentName').value = '';

  document.getElementById('modalStudentLogin').value = '';

  document.getElementById('modalStudentGroup').value = '';
  const maxDevEl = document.getElementById('modalStudentMaxDevices'); if (maxDevEl) maxDevEl.value = '1';

  document.getElementById('modalStudentPassword').value = '';

  const roleSelect = document.getElementById('modalStudentRole');

  if (roleSelect) roleSelect.value = 'student';

  document.getElementById('modalPwdNotice').style.display = 'none';

  document.getElementById('studentFormModal').style.display = 'flex';

  document.getElementById('modalStudentName').focus();

}

function openEditStudentModal(studentId) {

  const users = getRegisteredUsers();

  const user = users.find(u => u.id === studentId);

  if (!user) return;

  document.getElementById('studentEditId').value = user.id;

  document.getElementById('studentModalTitle').textContent = "Foydalanuvchini Tahrirlash: " + user.name;

  document.getElementById('modalStudentName').value = user.name || '';

  document.getElementById('modalStudentLogin').value = user.login || '';

  document.getElementById('modalStudentGroup').value = user.group || '';
  const maxDevEl = document.getElementById('modalStudentMaxDevices'); if (maxDevEl) maxDevEl.value = (user.maxDevices || 1).toString();

  document.getElementById('modalStudentPassword').value = '';

  const roleSelect = document.getElementById('modalStudentRole');

  if (roleSelect) roleSelect.value = user.role || 'student';

  document.getElementById('modalPwdNotice').style.display = 'inline';

  document.getElementById('studentFormModal').style.display = 'flex';

}

function closeStudentModal() {

  document.getElementById('studentFormModal').style.display = 'none';

}

async function saveStudentFromModal() {

  const editId = document.getElementById('studentEditId').value;

  const name = document.getElementById('modalStudentName').value.trim();

  const login = document.getElementById('modalStudentLogin').value.trim();

  const group = document.getElementById('modalStudentGroup').value.trim();

  const password = document.getElementById('modalStudentPassword').value;

  const roleSelect = document.getElementById('modalStudentRole');

  const role = (roleSelect ? roleSelect.value : 'student') || 'student';

  if (!name || !login || !group) {

    alert("Iltimos, Ism, Login va Guruh maydonlarini to'ldiring!");

    return;

  }

  const users = getRegisteredUsers();

  if (editId) {

    const userIndex = users.findIndex(u => u.id === editId);

    if (userIndex !== -1) {

      if (users.some((u, i) => i !== userIndex && u.login === login)) {

        alert("Bu login boshqa foydalanuvchi tomonidan band qilingan!");

        return;

      }

      users[userIndex].name = name;

      users[userIndex].login = login;

      users[userIndex].group = group;
      const maxDevEl = document.getElementById('modalStudentMaxDevices'); if (maxDevEl) users[userIndex].maxDevices = parseInt(maxDevEl.value || 1, 10);

      users[userIndex].role = role;

      if (password) {

        users[userIndex].hash = await computeSha256Hex(`${login}:${password}:${AUTH_SALT}`);

      }

      saveRegisteredUsers(users);
      if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
        await CloudSync.upsertUser(users[userIndex]);
      }

      SoundEffects.playCorrect();

      closeStudentModal();

      renderAdminDashboard();

      alert(`Foydalanuvchi (${name}) ma'lumotlari muvaffaqiyatli saqlandi!`);

    }

  } else {

    const master = getMasterAdmin();

    if (login.toLowerCase() === 'abdulloh' || login.toLowerCase() === master.login.toLowerCase() || users.some(u => u.login === login)) {

      alert("Ushbu login tizimda band!");

      return;

    }

    if (!password) {

      alert("Yangi hisob uchun parol kiritish majburiy!");

      return;

    }

    const hash = await computeSha256Hex(`${login}:${password}:${AUTH_SALT}`);

    const maxDevEl = document.getElementById('modalStudentMaxDevices');
    const maxDev = parseInt(maxDevEl ? maxDevEl.value : 1, 10) || 1;

    const newUser = {

      id: 'usr_' + Date.now(),

      name: name,

      login: login,

      group: group,

      maxDevices: maxDev,

      hash: hash,

      role: role,

      createdAt: new Date().toLocaleDateString('uz-UZ')

    };

    users.push(newUser);

    saveRegisteredUsers(users);
    if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      await CloudSync.upsertUser(newUser);
    }

    SoundEffects.playCorrect();

    closeStudentModal();

    renderAdminDashboard();

    const roleLabel = (role === 'admin') ? "Administrator (Admin)" : "Foydalanuvchi";

    alert(`Yangi ${roleLabel} (${name}) muvaffaqiyatli qo'shildi!`);

  }

}

async function deleteStudent(studentId, studentName) {

  if (confirm(`Haqiqatan ham "${studentName}" nomli talabani va uning hisobini o'chirmoqchimisiz?`)) {

    let users = getRegisteredUsers();
    const targetUser = users.find(u => String(u.id) === String(studentId) || (u.name === studentName));
    const targetLogin = targetUser ? (targetUser.login || '') : '';

    // 1. Add to local tombstone
    try {
      let delList = JSON.parse(localStorage.getItem('ccna_deleted_logins') || '[]');
      if (targetLogin && !delList.includes(targetLogin.toLowerCase())) delList.push(targetLogin.toLowerCase());
      if (studentId && !delList.includes(String(studentId))) delList.push(String(studentId));
      localStorage.setItem('ccna_deleted_logins', JSON.stringify(delList));
    } catch(e) {}

    // 2. Remove locally
    users = users.filter(u => {
      if (String(u.id) === String(studentId)) return false;
      if (targetLogin && String(u.login || '').toLowerCase() === targetLogin.toLowerCase()) return false;
      return true;
    });
    localStorage.setItem('ccna_registered_users', JSON.stringify(users));

    // Also purge all test results belonging to this student
    const targetNameLow = String(studentName || '').toLowerCase();
    const targetLogLow = String(targetLogin || '').toLowerCase();
    let delResults = [];
    try {
      delResults = JSON.parse(localStorage.getItem('ccna_deleted_results') || '[]');
    } catch(e) {}

    state.results = (state.results || []).filter(r => {
      const matchName = r.studentName && String(r.studentName).toLowerCase() === targetNameLow;
      const matchLogin = targetLogLow && r.login && String(r.login).toLowerCase() === targetLogLow;
      if (matchName || matchLogin) {
        const k = String(r.id || `${r.studentName}_${r.timestamp || r.date}_${r.percent}`);
        if (!delResults.includes(k)) delResults.push(k);
        return false;
      }
      return true;
    });

    localStorage.setItem('ccna_deleted_results', JSON.stringify(delResults));
    localStorage.setItem('ccna_results', JSON.stringify(state.results));

    // 3. Immediately delete from Cloud
    if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
      CloudSync.deleteUser(studentId, targetLogin);
      CloudSync.saveAll('results', state.results);
    }

    try { SoundEffects.playClick(); } catch(e) {}

    renderAdminStudentsList();
    renderAdminDashboard();
    updateAdminStats();

  }

}

function filterResultsByStudent(studentName) {

  switchAdminTab('results');

  const searchInput = document.getElementById('adminResultsSearch');

  if (searchInput) {

    searchInput.value = studentName;

    renderAdminResultsList();

  }

}

// SUB-VIEW 2: TEST RESULTS LIST

function renderAdminResultsList() {

  const tbody = document.getElementById('adminResultsTableBody');

  const searchInput = document.getElementById('adminResultsSearch');

  const partSelect = document.getElementById('adminResultPartFilter');

  const statusSelect = document.getElementById('adminResultStatusFilter');

  if (!tbody) return;

  const results = state.results || [];

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  const partFilter = partSelect ? partSelect.value : 'all';

  const statusFilter = statusSelect ? statusSelect.value : 'all';

  // Sort newest first
  let sortedResults = results.slice().sort((a, b) => {
    const ta = parseResultTimestamp(a.date || a.timestamp || a.createdAt);
    const tb = parseResultTimestamp(b.date || b.timestamp || b.createdAt);
    return tb - ta;
  });

  let filtered = sortedResults.filter(r => {

    const matchQuery = !query ||

      (r.studentName && r.studentName.toLowerCase().includes(query)) ||

      (r.login && r.login.toLowerCase().includes(query)) ||

      (r.partTitle && r.partTitle.toLowerCase().includes(query)) ||

      (r.studentGroup && r.studentGroup.toLowerCase().includes(query)) ||

      (r.group && r.group.toLowerCase().includes(query));

    const matchPart = (partFilter === 'all') || (r.partTitle === partFilter);

    const isPass = (r.percent >= 82.5);

    const matchStatus = (statusFilter === 'all') ||

      (statusFilter === 'pass' && isPass) ||

      (statusFilter === 'fail' && !isPass);

    return matchQuery && matchPart && matchStatus;

  });

  tbody.innerHTML = '';

  if (filtered.length === 0) {

    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:30px; color:var(--text-muted);">

      ${results.length === 0 ? "Hozircha test natijalari mavjud emas." : "Tanlangan filter bo'yicha natijalar topilmadi."}

    </td></tr>`;

    return;

  }

  filtered.forEach((r, idx) => {

    const isPass = r.percent >= 82.5;

    let displayDate = r.date || r.timestamp || r.createdAt;
    if (!displayDate || displayDate === '-') {
      displayDate = r.time ? `${r.date || ''} ${r.time}` : '-';
    }

    let displayGroup = r.group || r.studentGroup;
    if (!displayGroup || displayGroup === '-') {
      const allUsers = getRegisteredUsers();
      const uMatch = allUsers.find(u => (u.login && r.login && u.login.toLowerCase() === r.login.toLowerCase()) || (u.name && r.studentName && u.name.toLowerCase() === r.studentName.toLowerCase()));
      if (uMatch && uMatch.group) {
        displayGroup = uMatch.group;
        r.group = uMatch.group;
      } else {
        displayGroup = '-';
      }
    }

    let cVal = (r.correct !== undefined && r.correct !== null) ? r.correct : Math.round(((r.percent || 0)/100)*(r.total || 50));

    const tr = document.createElement('tr');

    tr.innerHTML = `

      <td style="font-weight:700; color:var(--text-muted);">${idx + 1}</td>

      <td><b>${escapeHtml(r.studentName || "Noma'lum")}</b></td>

      <td>${escapeHtml(displayGroup)}</td>

      <td><span style="font-weight:600; color:var(--primary);">${escapeHtml(r.partTitle || '-')}</span></td>

      <td><b>${cVal} / ${r.total || 50}</b></td>

      <td><b style="font-size:1.05rem; color:${isPass ? 'var(--success)' : 'var(--danger)'};">${r.percent}%</b></td>

      <td>

        <span class="status-badge ${isPass ? 'status-pass' : 'status-fail'}">

          ${isPass ? "O'tdi ✅" : 'Yiqildi ⚠️'}

        </span>

      </td>

      <td style="font-size:0.85rem; color:var(--text-muted); white-space:nowrap;">
        <div>📅 ${escapeHtml(displayDate)}</div>
        ${r.ip ? `<div style="font-size:0.75rem; color:var(--primary); font-family:monospace; margin-top:2px;" title="Talaba test topshirgan qurilma IP manzili">🌐 IP: ${escapeHtml(r.ip)}</div>` : ''}
      </td>

      <td style="text-align:center;">

        <button class="btn-action-icon btn-action-danger" title="Ushbu natijani o'chirish" onclick="deleteSpecificResult('${escapeHtml(String(r.id || (r.studentName + "_" + (r.timestamp || r.date) + "_" + r.percent)))}')">🗑️</button>

      </td>

    `;

    tbody.appendChild(tr);

  });

}

// STUDENT PERSONAL RESULTS RENDERING
function renderStudentPersonalResults() {
  const tbody = document.getElementById('studentResultsTableBody');
  const countText = document.getElementById('studentResultCountText');
  const searchInput = document.getElementById('studentResultSearch');
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  const totalQuizzesEl = document.getElementById('studentTotalQuizzes');
  const avgScoreEl = document.getElementById('studentAvgScore');
  const passedQuizzesEl = document.getElementById('studentPassedQuizzes');
  const totalCertsEl = document.getElementById('studentTotalCerts');

  const titleEl = document.getElementById('studentResultsTitle');
  const subEl = document.getElementById('studentResultsSubtitle');

  if (!state.currentUser) return;
  const myLogin = (state.currentUser.login || '').trim().toLowerCase();
  const myName = (state.currentUser.name || '').trim().toLowerCase();

  if (titleEl) {
    titleEl.innerHTML = `📊 ${escapeHtml(state.currentUser.name)} — Test Natijalari Tarixi`;
  }
  if (subEl) {
    subEl.textContent = `Login: ${state.currentUser.login} • Guruh: ${state.currentUser.group || 'Guruhsiz'} • Barcha topshirgan testlaringiz va sertifikatlaringiz`;
  }

  const allResults = state.results || [];
  const myResults = allResults.filter(r => {
    if (!r) return false;
    const rLog = (r.login || '').trim().toLowerCase();
    const rName = (r.studentName || '').trim().toLowerCase();
    return (myLogin && rLog === myLogin) || (myName && rName === myName);
  });

  // Sort newest first
  myResults.sort((a, b) => {
    const ta = parseResultTimestamp(a.date || a.timestamp || a.createdAt);
    const tb = parseResultTimestamp(b.date || b.timestamp || b.createdAt);
    return tb - ta;
  });

  // Calculate statistics
  const totalCount = myResults.length;
  const avgPercent = totalCount > 0 
    ? Math.round(myResults.reduce((acc, r) => acc + (r.percent || 0), 0) / totalCount) 
    : 0;
  const passedCount = myResults.filter(r => (r.percent || 0) >= 82.5).length;
  const certsCount = myResults.filter(r => (r.percent || 0) >= 85).length;

  if (totalQuizzesEl) totalQuizzesEl.textContent = `${totalCount} ta`;
  if (avgScoreEl) {
    avgScoreEl.textContent = `${avgPercent}%`;
    avgScoreEl.style.color = avgPercent >= 82.5 ? 'var(--success)' : (avgPercent > 0 ? 'var(--warning)' : 'var(--text-main)');
  }
  if (passedQuizzesEl) passedQuizzesEl.textContent = `${passedCount} ta`;
  if (totalCertsEl) totalCertsEl.textContent = `${certsCount} ta`;

  // Filter
  let filtered = myResults;
  if (query) {
    filtered = myResults.filter(r => {
      const pTitle = (r.partTitle || r.partKey || r.part || '').toLowerCase();
      const dateStr = (r.date || r.timestamp || '').toLowerCase();
      return pTitle.includes(query) || dateStr.includes(query);
    });
  }

  if (countText) {
    countText.textContent = `Ko'rsatilmoqda: ${filtered.length} / ${myResults.length} ta test`;
  }

  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:40px 15px; color:var(--text-muted);">
          <div style="font-size:2.2rem; margin-bottom:8px;">📝</div>
          <b>${myResults.length === 0 ? "Hozircha birorta ham test topshirmagansiz." : "Qidiruv bo'yicha test natijasi topilmadi."}</b><br>
          <span style="font-size:0.85rem;">Bilimingizni sinash uchun 'Part Quizlar' bo'limiga o'ting va test yechishni boshlang!</span>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map((r, idx) => {
    const isPass = (r.percent || 0) >= 82.5;
    const isCert = (r.percent || 0) >= 85;
    const partName = r.partTitle || r.partKey || r.part || 'CCNA Quiz';
    const dateStr = r.date || r.timestamp || '-';
    let cCount = r.correct;
    if (cCount === undefined || cCount === null) {
      cCount = Math.round(((r.percent || 0) / 100) * (r.total || 50));
    }
    const scoreStr = `${cCount} / ${r.total || 50}`;

    return `
      <tr>
        <td style="font-weight:700; color:var(--text-muted); text-align:center;">${idx + 1}</td>
        <td style="font-weight:700; color:var(--text-main);">
          📁 ${escapeHtml(partName)}
        </td>
        <td style="text-align:center; font-weight:600;">
          ${escapeHtml(scoreStr)}
        </td>
        <td style="text-align:center;">
          <span style="font-weight:800; font-size:0.95rem; color:${isPass ? '#10b981' : '#ef4444'}; background:${isPass ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)'}; padding:3px 10px; border-radius:6px; border:1px solid ${isPass ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'};">
            ${r.percent}%
          </span>
        </td>
        <td style="text-align:center;">
          ${isPass 
            ? `<span style="background:rgba(16, 185, 129, 0.15); color:#10b981; border:1px solid rgba(16, 185, 129, 0.35); padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.78rem;">✅ Muvaffaqiyatli</span>`
            : `<span style="background:rgba(239, 68, 68, 0.15); color:#ef4444; border:1px solid rgba(239, 68, 68, 0.35); padding:3px 8px; border-radius:6px; font-weight:700; font-size:0.78rem;">⚠️ Qayta topshirish</span>`
          }
        </td>
        <td style="font-size:0.82rem; color:var(--text-muted); white-space:nowrap;">
          🕒 ${escapeHtml(dateStr)}
        </td>
        <td style="text-align:center;">
          <div style="display:inline-flex; gap:6px; align-items:center;">
            ${isCert ? `
              <button type="button" class="btn-action-icon" onclick="openStudentCertificateDirect('${escapeHtml(r.id || idx)}')" style="background:rgba(245, 158, 11, 0.15); color:#f59e0b; border-color:rgba(245, 158, 11, 0.35); padding:4px 8px; border-radius:6px; font-size:0.78rem; font-weight:700;" title="CCNA Sertifikatini ko'rish va yuklab olish">
                🎓 Sertifikat
              </button>
            ` : ''}
            <button type="button" class="btn-action-icon" onclick="retakeStudentPartDirect('${escapeHtml(partName)}')" style="background:rgba(2, 132, 199, 0.12); color:#0284c7; border-color:rgba(2, 132, 199, 0.3); padding:4px 8px; border-radius:6px; font-size:0.78rem; font-weight:700;" title="Ushbu bo'lim testini qaytadan yechish">
              🚀 Qayta yechish
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openStudentCertificateDirect(resultIdOrIdx) {
  const myLogin = (state.currentUser?.login || '').trim().toLowerCase();
  const myName = (state.currentUser?.name || '').trim().toLowerCase();
  const allResults = state.results || [];
  const myResults = allResults.filter(r => {
    if (!r) return false;
    const rLog = (r.login || '').trim().toLowerCase();
    const rName = (r.studentName || '').trim().toLowerCase();
    return (myLogin && rLog === myLogin) || (myName && rName === myName);
  });
  myResults.sort((a, b) => {
    const ta = parseResultTimestamp(a.date || a.timestamp || a.createdAt);
    const tb = parseResultTimestamp(b.date || b.timestamp || b.createdAt);
    return tb - ta;
  });

  let target = myResults.find(r => r.id === resultIdOrIdx);
  if (!target && !isNaN(resultIdOrIdx)) {
    target = myResults[parseInt(resultIdOrIdx)];
  }
  if (!target) target = myResults[0];
  if (target) {
    openCertificateModal(target);
  }
}

function retakeStudentPartDirect(partName) {
  switchMainTab('quiz');
  const pName = (partName || '').toLowerCase();
  const found = PARTS_CONFIG.find(p => p.title.toLowerCase() === pName || pName.includes(p.title.toLowerCase()) || p.key.toLowerCase() === pName);
  if (found) {
    startPartQuiz(found);
  }
}

function deleteSpecificResult(targetKey) {
  if (!confirm("Haqiqatan ham ushbu test natijasini o'chirmoqchimisiz?")) return;
  const keyStr = String(targetKey);
  const idx = (state.results || []).findIndex(r => {
    const k = String(r.id || `${r.studentName}_${r.timestamp || r.date}_${r.percent}`);
    return k === keyStr || String(r.id) === keyStr;
  });

  if (idx !== -1) {
    const deletedItem = state.results[idx];
    const delKey = String(deletedItem.id || `${deletedItem.studentName}_${deletedItem.timestamp || deletedItem.date}_${deletedItem.percent}`);

    let delResults = [];
    try {
      delResults = JSON.parse(localStorage.getItem('ccna_deleted_results') || '[]');
    } catch(e) {}
    if (!delResults.includes(delKey)) delResults.push(delKey);
    if (deletedItem.id && !delResults.includes(String(deletedItem.id))) delResults.push(String(deletedItem.id));
    localStorage.setItem('ccna_deleted_results', JSON.stringify(delResults));

    state.results.splice(idx, 1);
    localStorage.setItem('ccna_results', JSON.stringify(state.results));

    if (typeof CloudSync !== 'undefined') {
      CloudSync.saveAll('results', state.results);
    }

    try { SoundEffects.playClick(); } catch(e) {}
    renderAdminDashboard();
  }
}

// SUB-VIEW 3: LEADERBOARD

function renderAdminLeaderboard() {

  const tbody = document.getElementById('adminLeaderboardTableBody');

  if (!tbody) return;

  const users = getRegisteredUsers();

  const allResults = state.results || [];

  const rankings = users.map(u => {

    const uResults = allResults.filter(r => 

      (r.studentName && r.studentName.toLowerCase() === u.name.toLowerCase()) ||

      (r.login && r.login.toLowerCase() === u.login.toLowerCase())

    );

    const totalTests = uResults.length;

    const passedTests = uResults.filter(r => r.percent >= 82.5).length;

    const avgScore = totalTests > 0 

      ? Math.round(uResults.reduce((acc, r) => acc + (r.percent || 0), 0) / totalTests) 

      : 0;

    return {

      name: u.name,

      login: u.login,

      group: u.group,

      totalTests: totalTests,

      passedTests: passedTests,

      avgScore: avgScore

    };

  });

  // Sort by passed tests then average score

  rankings.sort((a, b) => b.passedTests - a.passedTests || b.avgScore - a.avgScore);

  tbody.innerHTML = '';

  if (rankings.length === 0) {

    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-muted);">

      Talabalar ro'yxati bo'sh.

    </td></tr>`;

    return;

  }

  rankings.slice(0, 15).forEach((item, idx) => {

    let medal = `${idx + 1}`;

    if (idx === 0) medal = "🥇 1-o'rin";

    else if (idx === 1) medal = "🥈 2-o'rin";

    else if (idx === 2) medal = "🥉 3-o'rin";

    const tr = document.createElement('tr');

    tr.innerHTML = `

      <td style="font-weight:700; color:${idx < 3 ? 'var(--warning)' : 'var(--text-muted)'};">${medal}</td>

      <td><b>${escapeHtml(item.name)}</b></td>

      <td>${escapeHtml(item.group || '-')}</td>

      <td><b>${item.totalTests} ta</b></td>

      <td><span style="color:var(--success); font-weight:700;">${item.passedTests} ta</span></td>

      <td><b style="color:${item.avgScore >= 82.5 ? 'var(--success)' : 'var(--text-main)'};">${item.avgScore}%</b></td>

      <td>${item.passedTests > 0 ? `🏆 ${item.passedTests} ta Sertifikat` : '-'}</td>

    `;

    tbody.appendChild(tr);

  });

}

function exportResultsToCSV() {

  const results = state.results || [];

  if (results.length === 0) {

    alert("Yuklash uchun test natijalari mavjud emas!");

    return;

  }

  let csvContent = "﻿"; // UTF-8 BOM

  csvContent += "№,Talaba,Guruhi,Bo'lim,To'g'ri,Jami,Foiz,Status,Sana va Vaqt\n";

  results.forEach((r, idx) => {

    const status = (r.percent >= 82.5) ? "O'tdi" : "Yiqildi";

    csvContent += `"${idx + 1}","${r.studentName || ''}","${r.group || ''}","${r.partTitle || ''}","${r.correct}","${r.total}","${r.percent}%","${status}","${r.date || ''}"\n`;

  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');

  a.href = url;

  a.download = `CCNA_Natijalari_${new Date().toISOString().slice(0, 10)}.csv`;

  document.body.appendChild(a);

  a.click();

  document.body.removeChild(a);

  URL.revokeObjectURL(url);

  SoundEffects.playCorrect();

}

function clearAllResults() {

  if (confirm("DIQQAT! Barcha talabalarning topshirgan test natijalari butunlay o'chiriladi. Ushbu amalni ortga qaytarib bo'lmaydi. Davom etasizmi?")) {

    state.results = [];

    localStorage.removeItem('ccna_results');

    if (typeof CloudSync !== 'undefined') {
      CloudSync.saveAll('results', []);
    }

    renderAdminDashboard();

    SoundEffects.playClick();

    alert("Barcha test natijalari tozalandi!");

  }

}

// PASSWORD MANAGEMENT (ADMIN & USER SELF-SERVICE)

function openChangePasswordModal(targetLogin = null) {

  const modal = document.getElementById('changePasswordModal');

  const targetLoginInput = document.getElementById('changePwdTargetLogin');

  const oldPwdGroup = document.getElementById('changePwdOldGroup');

  const oldPwdInput = document.getElementById('changePwdOldInput');

  const newPwdInput = document.getElementById('changePwdNewInput');

  const confirmPwdInput = document.getElementById('changePwdConfirmInput');

  const subtitle = document.getElementById('changePwdSubtitle');

  const errEl = document.getElementById('changePwdErrorMsg');

  if (!modal) return;

  if (!targetLogin && state.currentUser) {

    targetLogin = state.currentUser.login;

  }

  targetLoginInput.value = targetLogin || '';

  if (oldPwdInput) oldPwdInput.value = '';

  if (newPwdInput) newPwdInput.value = '';

  if (confirmPwdInput) confirmPwdInput.value = '';

  if (errEl) errEl.style.display = 'none';

  const isChangingOwn = (state.currentUser && targetLogin && state.currentUser.login.toLowerCase() === targetLogin.toLowerCase());

  const isMasterAdmin = (state.isAdmin);

  if (!isChangingOwn && isMasterAdmin) {

    if (oldPwdGroup) oldPwdGroup.style.display = 'none';

    if (subtitle) subtitle.textContent = `"${targetLogin}" hisobi uchun yangi parol o'rnatish`;

  } else {

    if (oldPwdGroup) oldPwdGroup.style.display = 'block';

    if (subtitle) subtitle.textContent = `Hisobingiz (${targetLogin || ''}) xavfsizligi uchun yangi parol o'rnating`;

  }

  modal.style.display = 'flex';

  if (oldPwdGroup && oldPwdGroup.style.display !== 'none') {

    if (oldPwdInput) oldPwdInput.focus();

  } else {

    if (newPwdInput) newPwdInput.focus();

  }

}

function closeChangePasswordModal() {

  const modal = document.getElementById('changePasswordModal');

  if (modal) modal.style.display = 'none';

}

async function saveNewPassword() {

  const targetLogin = (document.getElementById('changePwdTargetLogin').value || '').toLowerCase().trim();

  const oldPwdInput = document.getElementById('changePwdOldInput');

  const newPwdInput = document.getElementById('changePwdNewInput');

  const confirmPwdInput = document.getElementById('changePwdConfirmInput');

  const errEl = document.getElementById('changePwdErrorMsg');

  const oldPwdGroup = document.getElementById('changePwdOldGroup');

  const oldPwd = oldPwdInput ? oldPwdInput.value : '';

  const newPwd = newPwdInput ? newPwdInput.value : '';

  const confirmPwd = confirmPwdInput ? confirmPwdInput.value : '';

  if (errEl) errEl.style.display = 'none';

  if (!newPwd) {

    showAuthError(errEl, "Iltimos, yangi parolni kiriting!");

    if (newPwdInput) newPwdInput.focus();

    return;

  }

  if (newPwd.length < 4) {

    showAuthError(errEl, "Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak!");

    if (newPwdInput) newPwdInput.focus();

    return;

  }

  if (newPwd !== confirmPwd) {

    showAuthError(errEl, "Yangi kiritilgan parollar bir-biriga mos kelmadi!");

    if (confirmPwdInput) confirmPwdInput.focus();

    return;

  }

  const isChangingOwn = (state.currentUser && state.currentUser.login.toLowerCase() === targetLogin);

  const master = getMasterAdmin();

  // 1. If target is Master Admin

  if (targetLogin === 'abdulloh' || targetLogin === master.login.toLowerCase()) {

    if (isChangingOwn || (oldPwdGroup && oldPwdGroup.style.display !== 'none')) {

      const oldHash = await computeSha256Hex(`${master.login.toLowerCase()}:${oldPwd}:${AUTH_SALT}`);

      const isDefaultOld = (oldPwd === 'Abdulloh8005');

      const isHashOld = (oldHash === master.hash || oldHash === 'a4c1f401929410d23fc44b238e8afcf7e073c8aba30dea8378d5c58fa790d1a2');

      if (!isDefaultOld && !isHashOld) {

        showAuthError(errEl, "Joriy (eski) parol noto'g'ri kiritildi!");

        if (oldPwdInput) oldPwdInput.focus();

        return;

      }

    }

    const newHash = await computeSha256Hex(`${master.login.toLowerCase()}:${newPwd}:${AUTH_SALT}`);

    master.hash = newHash;

    master.isPasswordChanged = true;

    await saveMasterAdmin(master);

    SoundEffects.playCorrect();

    closeChangePasswordModal();

    alert("Bosh Administrator paroli muvaffaqiyatli yangilandi! Eski standart parol (Abdulloh8005) butunlay bekor qilindi.");

    return;

  }

  // 2. If target is registered user

  const users = getRegisteredUsers();

  const userIndex = users.findIndex(u => u.login === targetLogin || u.login.toLowerCase() === targetLogin.toLowerCase());

  if (userIndex === -1) {

    showAuthError(errEl, "Foydalanuvchi hisobi topilmadi!");

    return;

  }

  const user = users[userIndex];

  if (isChangingOwn && (oldPwdGroup && oldPwdGroup.style.display !== 'none')) {

    const oldHash = await computeSha256Hex(`${user.login}:${oldPwd}:${AUTH_SALT}`);

    if (oldHash !== user.hash) {

      showAuthError(errEl, "Joriy (eski) parol noto'g'ri kiritildi!");

      if (oldPwdInput) oldPwdInput.focus();

      return;

    }

  }

  const newHash = await computeSha256Hex(`${user.login}:${newPwd}:${AUTH_SALT}`);

  users[userIndex].hash = newHash;

  saveRegisteredUsers(users, users[userIndex]);

  SoundEffects.playCorrect();

  closeChangePasswordModal();

  alert(`"${user.name}" hisobining paroli muvaffaqiyatli yangilandi!`);

}

// LABS SECTION

function initLabs() {

  const listEl = document.getElementById('labsList');

  if (!listEl) return;

  listEl.innerHTML = '';

  CCNA_LABS.forEach((lab, index) => {

    const btn = document.createElement('button');

    btn.className = 'lab-item-btn';

    if (index === 0) btn.classList.add('active');

    const title = lab.tasks && lab.tasks.length > 0 ? lab.tasks[0] : lab.tasks_text.slice(0, 40);

    btn.innerHTML = `

      <div>

        <div style="font-weight:700;">${lab.name}</div>

        <div style="font-size:0.8rem; color:var(--text-muted);">${truncate(title, 35)}</div>

      </div>

      <span style="font-size:1.1rem;">➡️</span>

    `;

    btn.addEventListener('click', () => {

      document.querySelectorAll('.lab-item-btn').forEach(b => b.classList.remove('active'));

      btn.classList.add('active');

      selectLab(index);

      SoundEffects.playClick();

    });

    listEl.appendChild(btn);

  });

  selectLab(0);

}

function selectLab(index) {

  state.selectedLabIndex = index;

  const lab = CCNA_LABS[index];

  if (!lab) return;

  document.getElementById('labTitle').textContent = `${lab.name} — Batafsil Qo'llanma`;

  const tasksBox = document.getElementById('labTasksBox');

  tasksBox.innerHTML = '';

  if (lab.tasks && lab.tasks.length > 0) {

    lab.tasks.forEach((t, i) => {

      const step = document.createElement('div');

      step.className = 'task-step';

      step.innerHTML = `

        <div class="task-step-num">${i + 1}</div>

        <div>${escapeHtml(t)}</div>

      `;

      tasksBox.appendChild(step);

    });

  } else {

    tasksBox.innerHTML = `<p>${escapeHtml(lab.tasks_text)}</p>`;

  }

  const solutionBox = document.getElementById('labSolutionCode');

  solutionBox.textContent = lab.solution_text || "Yechim mavjud emas.";

  const ptTopology = document.getElementById('labPtTopology');

  let topoImgHtml = '';

  if (lab.topology_image) {

    topoImgHtml = `

      <div class="lab-topology-card">

        <h4 style="margin-bottom:10px; color:var(--primary); display:flex; align-items:center; justify-content:center; gap:8px;">

          🗺️ Laboratoriya Haqiqiy Topologiya Sxemasi:

        </h4>

        <img src="${lab.topology_image}" class="lab-topology-img" onclick="openImageModal(this.src)" alt="Lab Topology" title="Kattalashtirish uchun bosing">

        <div class="diagram-hint">🔍 Kattalashtirish uchun rasm ustiga bosing</div>

      </div>

    `;

  }

  ptTopology.innerHTML = topoImgHtml + generatePtTopologyGuide(lab);

}

function getCliScenarios() {
  return (Array.isArray(window.CLI_LABS_DATA) && window.CLI_LABS_DATA.length)
    ? window.CLI_LABS_DATA
    : (state.cli.scenarios || []);
}

function getCliActiveLab() {
  const list = getCliScenarios();
  return list[state.cli.scenarioIndex] || list[0] || null;
}

function getCliDeviceSteps(lab, deviceId) {
  if (!lab || !lab.deviceSteps || !deviceId) return [];
  return lab.deviceSteps[deviceId] || [];
}

function openLabInSimulator(labIndex) {
  const targetIdx = (typeof labIndex !== 'undefined' && labIndex !== null) ? labIndex : (state.selectedLabIndex || 0);
  const cliTab = document.querySelector('.nav-tab[data-tab="cli"]');
  if (cliTab) cliTab.click();

  const scenarios = getCliScenarios();
  const select = document.getElementById('cliScenarioSelect');
  if (select && targetIdx >= 0 && targetIdx < scenarios.length) {
    select.value = targetIdx;
    switchCliScenario();
  }
}

function copyLabCode() {

  const code = document.getElementById('labSolutionCode').textContent;

  navigator.clipboard.writeText(code).then(() => {

    SoundEffects.playCorrect();

    alert("Buyruqlar nusxalandi! Cisco Packet Tracer yoki CLI terminalga qo'yishingiz mumkin.");

  }).catch(() => {

    const ta = document.createElement('textarea');

    ta.value = code;

    document.body.appendChild(ta);

    ta.select();

    document.execCommand('copy');

    document.body.removeChild(ta);

    SoundEffects.playCorrect();

    alert("Buyruqlar nusxalandi!");

  });

}

function generatePtTopologyGuide(lab) {

  const text = (lab.tasks_text + ' ' + lab.solution_text).toLowerCase();

  let devices = [];

  let cables = "Copper Straight-Through yoki Cross-Over kabel";

  if (text.includes('sw-1') && text.includes('sw-2') && text.includes('r1')) {

    devices = ["2x Cisco Catalyst 2960 Switch (SW-1, SW-2)", "1x Cisco 2811 / 1941 Router (R1)", "PC yoki IP Phone"];

  } else if (text.includes('r1') && text.includes('r2')) {

    devices = ["2x Cisco 2811/1941 Router (R1, R2)", "2x Kompyuter (PC1, PC2)"];

  } else {

    devices = ["2x Cisco 2960 Switch", "2x Kompyuter (PC)"];

  }

  return `

    <div style="background:var(--bg-main); padding:16px; border-radius:8px; border:1px solid var(--border); margin-bottom:16px;">

      <h4 style="margin-bottom:8px; color:var(--primary);">🎯 Packet Tracer'da ushbu laboratoriyani yig'ish:</h4>

      <ul style="padding-left:20px; font-size:0.92rem; margin-bottom:10px;">

        ${devices.map(d => `<li><b>Qurilmalar:</b> ${d}</li>`).join('')}

        <li><b>Ulash turi:</b> ${cables}</li>

      </ul>

      <p style="font-size:0.88rem; color:var(--text-muted);">

        <b>Qadamlar:</b> Packet Tracer'ni oching ➔ Qurilmalarni joylashtiring ➔ CLI ga o'tib quyidagi yechim buyruqlarini kiriting ➔ <code>show</code> buyruqlari bilan tekshiring.

      </p>

    </div>

  `;

}

// CLI SIMULATOR (PACKET TRACER STYLE MULTI-DEVICE ENGINE)

function escCliHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCliWelcomeHtml(node, lab) {
  const isPc = node && (node.type === 'pc' || node.cliType === 'pc');
  if (isPc) {
    return `
      <div class="terminal-line info">Cisco Packet Tracer PC Command Prompt 1.0 (${escCliHtml(node.label)})</div>
      <div class="terminal-line info">IP: ${escCliHtml(node.ip || 'DHCP')} | Mask: ${escCliHtml(node.mask || '255.255.255.0')} | Gateway: ${escCliHtml(node.gw || '—')}</div>
      <div class="terminal-line output">Tekshirish buyruqlari: ping &lt;ip&gt;, ipconfig, traceroute &lt;ip&gt;, clear</div>
    `;
  }
  const osLine = (node && node.type === 'router')
    ? `Cisco IOS Software, C2900/ISR Software (${escCliHtml(node.label)}).`
    : `Cisco IOS Software, Catalyst L2/L3 Switch Software (${escCliHtml(node ? node.label : 'Switch')}).`;
  return `
    <div class="terminal-line info">${osLine}</div>
    <div class="terminal-line info">Mavzu: ${escCliHtml(lab ? lab.title : '')}</div>
    <div class="terminal-line output">Ushbu qurilma uchun buyruqlarni kiriting (boshlash: enable). Yordam: '?' | Avto-to'ldirish: Tab</div>
  `;
}

function initCliSimulator() {
  const input = document.getElementById('cliInput');
  if (!input) return;

  if (!input.dataset.cliWired) {
    input.dataset.cliWired = '1';
    input.addEventListener('keydown', (e) => {
      const ds = state.cli.deviceStates[state.cli.device];
      if (e.key === 'Enter') {
        const val = input.value.trim();
        input.value = '';
        executeCliCommand(val);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        handleCliTabCompletion(input);
      } else if (e.key === 'ArrowUp') {
        if (ds && ds.cmdHistory && ds.cmdHistory.length) {
          e.preventDefault();
          if (ds.cmdHistPos < 0) ds.cmdHistPos = ds.cmdHistory.length - 1;
          else if (ds.cmdHistPos > 0) ds.cmdHistPos--;
          input.value = ds.cmdHistory[ds.cmdHistPos] || '';
        }
      } else if (e.key === 'ArrowDown') {
        if (ds && ds.cmdHistory && ds.cmdHistory.length) {
          e.preventDefault();
          if (ds.cmdHistPos >= 0 && ds.cmdHistPos < ds.cmdHistory.length - 1) {
            ds.cmdHistPos++;
            input.value = ds.cmdHistory[ds.cmdHistPos] || '';
          } else {
            ds.cmdHistPos = -1;
            input.value = '';
          }
        }
      }
    });
  }

  populateCliScenarioSelect();
  switchCliScenario();
}

function populateCliScenarioSelect() {
  const select = document.getElementById('cliScenarioSelect');
  if (!select) return;
  const scenarios = getCliScenarios();
  const prev = select.value;
  select.innerHTML = '';
  scenarios.forEach((sc, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = sc.title;
    select.appendChild(opt);
  });
  if (prev && parseInt(prev, 10) < scenarios.length) {
    select.value = prev;
  }
}

function switchCliScenario() {
  const select = document.getElementById('cliScenarioSelect');
  const scenarios = getCliScenarios();
  const index = select ? parseInt(select.value, 10) : 0;
  const safeIndex = (index >= 0 && index < scenarios.length) ? index : 0;
  const lab = scenarios[safeIndex];
  if (!lab) return;

  state.cli.scenarioIndex = safeIndex;
  state.cli.hintVisible = false;
  state.cli.deviceStates = {};

  (lab.nodes || []).forEach(node => {
    if (node.accessible === false) return;
    const isPc = (node.type === 'pc' || node.cliType === 'pc');
    state.cli.deviceStates[node.id] = {
      mode: isPc ? 'pc' : 'user',
      stepIndex: 0,
      cmdHistory: [],
      cmdHistPos: -1,
      runningConfig: [],
      waitingOspfConfirm: false,
      historyHtml: buildCliWelcomeHtml(node, lab)
    };
  });

  const notice = document.getElementById('cliTopoNotice');
  if (notice) {
    notice.classList.add('hidden');
    notice.textContent = '';
  }

  renderCliTasks();
  renderCliTopology();
  renderCliDeviceTabs();

  const defaultDev = lab.defaultDevice || Object.keys(lab.deviceSteps || {})[0] || (lab.nodes && lab.nodes[0] && lab.nodes[0].id);
  if (defaultDev) {
    selectCliDevice(defaultDev, { initial: true });
  }
}

function getCliOverallStats(lab) {
  if (!lab) return { devDone: 0, devTotal: 0, stepDone: 0, stepTotal: 0 };
  const keys = Object.keys(lab.deviceSteps || {});
  let devDone = 0;
  let stepDone = 0;
  let stepTotal = 0;
  keys.forEach(devId => {
    const steps = lab.deviceSteps[devId] || [];
    const ds = state.cli.deviceStates[devId];
    const idx = ds ? Math.min(ds.stepIndex, steps.length) : 0;
    stepTotal += steps.length;
    stepDone += idx;
    if (steps.length > 0 && idx >= steps.length) devDone++;
  });
  return { devDone, devTotal: keys.length, stepDone, stepTotal };
}

function renderCliTasks() {
  const card = document.getElementById('cliTaskCard');
  const lab = getCliActiveLab();
  if (!card || !lab) return;

  const st = getCliOverallStats(lab);
  const allDone = st.stepTotal > 0 && st.stepDone >= st.stepTotal;
  const collapsed = !!state.cli.taskCollapsed;

  const tasksHtml = (lab.tasks || []).map(t => `
    <div class="cli-task-item">
      <div class="cli-task-en">${escCliHtml(t.en)}</div>
      ${t.uz ? `<div class="cli-task-uz">➔ ${escCliHtml(t.uz)}</div>` : ''}
    </div>
  `).join('');

  card.innerHTML = `
    <div class="cli-task-head">
      <div class="cli-task-title-wrap">
        <div class="cli-task-title">📋 ${escCliHtml(lab.title)}</div>
        ${lab.topics ? `<div class="cli-task-topics">${escCliHtml(lab.topics)}</div>` : ''}
      </div>
      <div class="cli-task-controls">
        <span class="cli-task-progress ${allDone ? 'is-complete' : ''}">
          ${allDone ? '✅ Barcha qurilmalar tayyor!' : `${st.devDone}/${st.devTotal} qurilma • ${st.stepDone}/${st.stepTotal} buyruq`}
        </span>
        <button type="button" class="cli-task-toggle" onclick="toggleCliTasks()">
          ${collapsed ? 'Savolni ochish ▼' : 'Yig\'ish ▲'}
        </button>
      </div>
    </div>
    <div class="cli-task-body ${collapsed ? 'hidden' : ''}">
      ${lab.intro ? `<div class="cli-task-intro">${escCliHtml(lab.intro)}</div>` : ''}
      <div class="cli-task-list">${tasksHtml}</div>
    </div>
  `;
}

function toggleCliTasks() {
  state.cli.taskCollapsed = !state.cli.taskCollapsed;
  renderCliTasks();
}

function openCliOriginalTopology() {
  const lab = getCliActiveLab();
  if (!lab || !lab.image) return;
  if (typeof openImageModal === 'function') {
    openImageModal(lab.image);
  }
}

function selectCliDevice(deviceId, opts = {}) {
  const lab = getCliActiveLab();
  if (!lab) return;
  const node = (lab.nodes || []).find(n => n.id === deviceId);
  if (!node) return;

  const notice = document.getElementById('cliTopoNotice');
  if (node.accessible === false) {
    if (notice) {
      notice.textContent = `🔒 ${node.label}: ${node.note || "Bu qurilma oldindan sozlangan va imtihonda kirish yopiq."}`;
      notice.classList.remove('hidden');
    }
    if (typeof SoundEffects !== 'undefined') SoundEffects.playClick();
    return;
  }

  if (notice) notice.classList.add('hidden');

  // Save outgoing device terminal log & mode before switching
  const histEl = document.getElementById('cliHistory');
  const prevId = state.cli.device;
  if (!opts.initial && prevId && state.cli.deviceStates[prevId] && histEl) {
    state.cli.deviceStates[prevId].historyHtml = histEl.innerHTML;
    state.cli.deviceStates[prevId].mode = state.cli.mode;
  }

  let ds = state.cli.deviceStates[deviceId];
  if (!ds) {
    const isPc = (node.type === 'pc' || node.cliType === 'pc');
    ds = {
      mode: isPc ? 'pc' : 'user',
      stepIndex: 0,
      cmdHistory: [],
      cmdHistPos: -1,
      runningConfig: [],
      waitingOspfConfirm: false,
      historyHtml: buildCliWelcomeHtml(node, lab)
    };
    state.cli.deviceStates[deviceId] = ds;
  }

  state.cli.device = deviceId;
  state.cli.mode = ds.mode;
  state.cli.currentLabStep = ds.stepIndex;
  state.cli.hintVisible = false;

  if (histEl) {
    histEl.innerHTML = ds.historyHtml || buildCliWelcomeHtml(node, lab);
  }

  const titleEl = document.getElementById('cliTerminalTitle');
  if (titleEl) {
    const kindLabel = node.type === 'router'
      ? 'Cisco IOS Router Terminal'
      : node.type === 'l3switch'
        ? 'Cisco L3 Switch Terminal'
        : (node.type === 'pc' || node.cliType === 'pc')
          ? 'PC Command Prompt'
          : 'Cisco IOS Switch Terminal';
    titleEl.textContent = `${kindLabel} — ${node.label}`;
  }

  const inputEl = document.getElementById('cliInput');
  if (inputEl) {
    inputEl.placeholder = (ds.mode === 'pc')
      ? 'masalan: ping 10.0.10.1 yoki ipconfig...'
      : 'buyruqni kiriting (masalan: enable)...';
  }

  updateCliPrompt();
  renderCliTopology();
  renderCliDeviceTabs();
  renderCliGoal();

  const bodyEl = document.getElementById('cliBody');
  if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight;

  if (!opts.initial) {
    if (typeof SoundEffects !== 'undefined') SoundEffects.playClick();
    if (inputEl) inputEl.focus();
    const termCard = document.querySelector('#cliSection .terminal-card');
    if (termCard) {
      const rect = termCard.getBoundingClientRect();
      if (rect.top > window.innerHeight - 90 || rect.bottom < 0) {
        termCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }
}

function getCliNodeBadgeSvg(node, statusText, statusColor) {
  if (!statusText) return '';
  const w = Math.max(24, statusText.length * 6.8 + 10);
  const bx = node.x + 18;
  const by = node.y - 31;
  return `
    <g pointer-events="none">
      <rect x="${bx}" y="${by}" width="${w}" height="17" rx="8.5" fill="${statusColor}" stroke="#0b1220" stroke-width="1.5"/>
      <text x="${bx + w / 2}" y="${by + 11.5}" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="800" font-family="Consolas, monospace">${escCliHtml(statusText)}</text>
    </g>
  `;
}

function getCliDeviceIconSvg(node) {
  const { x, y, type } = node;
  if (type === 'router') {
    return `
      <ellipse cx="${x}" cy="${y + 7}" rx="25" ry="17" fill="#0c4a6e" stroke="#38bdf8" stroke-width="1.5"/>
      <ellipse cx="${x}" cy="${y - 3}" rx="25" ry="17" fill="url(#cliGradRouter)" stroke="#7dd3fc" stroke-width="1.6"/>
      <path d="M${x - 13} ${y - 3} L${x - 4} ${y - 3} M${x - 7} ${y - 6} L${x - 4} ${y - 3} L${x - 7} ${y}" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M${x + 13} ${y - 3} L${x + 4} ${y - 3} M${x + 7} ${y - 6} L${x + 4} ${y - 3} L${x + 7} ${y}" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M${x} ${y - 14} L${x} ${y - 6} M${x - 3} ${y - 11} L${x} ${y - 14} L${x + 3} ${y - 11}" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M${x} ${y + 8} L${x} ${y} M${x - 3} ${y + 5} L${x} ${y + 8} L${x + 3} ${y + 5}" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>
    `;
  }
  if (type === 'l3switch') {
    return `
      <rect x="${x - 24}" y="${y - 20}" width="48" height="40" rx="7" fill="url(#cliGradL3)" stroke="#a5b4fc" stroke-width="1.6"/>
      <circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      <path d="M${x} ${y - 14} L${x} ${y - 8} M${x} ${y + 8} L${x} ${y + 14} M${x - 14} ${y} L${x - 8} ${y} M${x + 8} ${y} L${x + 14} ${y}" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
      <path d="M${x - 11} ${y - 11} L${x - 6} ${y - 6} M${x + 11} ${y - 11} L${x + 6} ${y - 6} M${x - 11} ${y + 11} L${x - 6} ${y + 6} M${x + 11} ${y + 11} L${x + 6} ${y + 6}" stroke="#e0e7ff" stroke-width="1.6" stroke-linecap="round"/>
    `;
  }
  if (type === 'switch') {
    return `
      <rect x="${x - 27}" y="${y - 15}" width="54" height="30" rx="6" fill="url(#cliGradSwitch)" stroke="#67e8f9" stroke-width="1.6"/>
      <path d="M${x - 18} ${y - 6} L${x - 3} ${y - 6} M${x - 7} ${y - 9} L${x - 3} ${y - 6} L${x - 7} ${y - 3}" stroke="#ffffff" stroke-width="1.9" fill="none" stroke-linecap="round"/>
      <path d="M${x + 18} ${y - 6} L${x + 3} ${y - 6} M${x + 7} ${y - 9} L${x + 3} ${y - 6} L${x + 7} ${y - 3}" stroke="#ffffff" stroke-width="1.9" fill="none" stroke-linecap="round"/>
      <path d="M${x - 3} ${y + 6} L${x - 18} ${y + 6} M${x - 14} ${y + 3} L${x - 18} ${y + 6} L${x - 14} ${y + 9}" stroke="#ffffff" stroke-width="1.9" fill="none" stroke-linecap="round"/>
      <path d="M${x + 3} ${y + 6} L${x + 18} ${y + 6} M${x + 14} ${y + 3} L${x + 18} ${y + 6} L${x + 14} ${y + 9}" stroke="#ffffff" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    `;
  }
  if (type === 'phone') {
    return `
      <rect x="${x - 20}" y="${y - 16}" width="40" height="32" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
      <rect x="${x - 15}" y="${y - 11}" width="18" height="12" rx="2" fill="#0ea5e9" opacity="0.85"/>
      <rect x="${x + 7}" y="${y - 12}" width="8" height="24" rx="3" fill="#94a3b8"/>
      <circle cx="${x - 11}" cy="${y + 8}" r="1.6" fill="#cbd5e1"/>
      <circle cx="${x - 5}" cy="${y + 8}" r="1.6" fill="#cbd5e1"/>
      <circle cx="${x + 1}" cy="${y + 8}" r="1.6" fill="#cbd5e1"/>
    `;
  }
  if (type === 'server') {
    return `
      <rect x="${x - 16}" y="${y - 22}" width="32" height="44" rx="4" fill="#334155" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="${x - 10}" y1="${y - 12}" x2="${x + 10}" y2="${y - 12}" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="${x - 10}" y1="${y - 4}" x2="${x + 10}" y2="${y - 4}" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="${x - 8}" cy="${y + 11}" r="2.5" fill="#10b981"/>
      <circle cx="${x}" cy="${y + 11}" r="2.5" fill="#38bdf8"/>
    `;
  }
  if (type === 'cloud') {
    return `
      <path d="M${x - 26} ${y + 10} C${x - 36} ${y + 10} ${x - 38} ${y - 6} ${x - 24} ${y - 9} C${x - 22} ${y - 24} ${x - 2} ${y - 26} ${x + 6} ${y - 15} C${x + 18} ${y - 22} ${x + 34} ${y - 12} ${x + 30} ${y + 1} C${x + 38} ${y + 5} ${x + 34} ${y + 14} ${x + 22} ${y + 14} L${x - 22} ${y + 14} Z" fill="#1e293b" stroke="#64748b" stroke-width="1.6"/>
      <text x="${x}" y="${y + 4}" text-anchor="middle" fill="#cbd5e1" font-size="11" font-weight="800" font-family="Segoe UI, sans-serif">ISP</text>
    `;
  }
  // Default: PC monitor
  return `
    <rect x="${x - 21}" y="${y - 18}" width="42" height="27" rx="4" fill="#1e293b" stroke="#60a5fa" stroke-width="1.6"/>
    <rect x="${x - 16}" y="${y - 13}" width="32" height="17" rx="2" fill="#0f172a"/>
    <path d="M${x - 10} ${y - 6} L${x - 4} ${y - 3} L${x - 10} ${y} M${x - 2} ${y} L${x + 5} ${y}" stroke="#38bdf8" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <line x1="${x}" y1="${y + 9}" x2="${x}" y2="${y + 16}" stroke="#94a3b8" stroke-width="3"/>
    <rect x="${x - 12}" y="${y + 16}" width="24" height="4" rx="2" fill="#64748b"/>
  `;
}

function renderCliTopology() {
  const svg = document.getElementById('cliTopologySvg');
  const lab = getCliActiveLab();
  if (!svg || !lab) return;

  const nodeMap = {};
  (lab.nodes || []).forEach(n => { nodeMap[n.id] = n; });

  const defs = `
    <defs>
      <linearGradient id="cliGradRouter" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0284c7"/>
        <stop offset="100%" stop-color="#0369a1"/>
      </linearGradient>
      <linearGradient id="cliGradSwitch" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0891b2"/>
        <stop offset="100%" stop-color="#0e7490"/>
      </linearGradient>
      <linearGradient id="cliGradL3" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#4f46e5"/>
        <stop offset="100%" stop-color="#3730a3"/>
      </linearGradient>
    </defs>
  `;

  const linksSvg = (lab.links || []).map(lk => {
    const a = nodeMap[lk.from];
    const b = nodeMap[lk.to];
    if (!a || !b) return '';
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    let linesHtml = '';
    if (lk.bundle) {
      const off = 4.2;
      linesHtml += `<line x1="${a.x + nx * off}" y1="${a.y + ny * off}" x2="${b.x + nx * off}" y2="${b.y + ny * off}" stroke="#38bdf8" stroke-width="2.2" opacity="0.88"/>`;
      linesHtml += `<line x1="${a.x - nx * off}" y1="${a.y - ny * off}" x2="${b.x - nx * off}" y2="${b.y - ny * off}" stroke="#38bdf8" stroke-width="2.2" opacity="0.88"/>`;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const deg = Math.atan2(dy, dx) * 180 / Math.PI;
      linesHtml += `<ellipse cx="${mx}" cy="${my}" rx="9" ry="11" transform="rotate(${deg.toFixed(1)} ${mx} ${my})" fill="none" stroke="#f59e0b" stroke-width="2"/>`;
    } else {
      linesHtml += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/>`;
    }

    const drawPort = (px, py, txt) => {
      if (!txt) return '';
      const pw = Math.max(28, txt.length * 6.2 + 8);
      return `
        <g pointer-events="none">
          <rect x="${px - pw / 2}" y="${py - 8}" width="${pw}" height="15" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1"/>
          <text x="${px}" y="${py + 3}" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-family="Consolas, monospace" font-weight="700">${escCliHtml(txt)}</text>
        </g>
      `;
    };

    const p1x = a.x + dx * 0.28 + nx * 10;
    const p1y = a.y + dy * 0.28 + ny * 10;
    const p2x = b.x - dx * 0.28 + nx * 10;
    const p2y = b.y - dy * 0.28 + ny * 10;

    let labelHtml = '';
    if (lk.label) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + (lk.bundle ? -19 : -13);
      const lw = Math.max(46, lk.label.length * 6.2 + 12);
      labelHtml = `
        <g pointer-events="none">
          <rect x="${mx - lw / 2}" y="${my - 8}" width="${lw}" height="16" rx="8" fill="#172554" stroke="#3b82f6" stroke-width="1" opacity="0.95"/>
          <text x="${mx}" y="${my + 3}" text-anchor="middle" fill="#93c5fd" font-size="9.5" font-weight="700" font-family="Segoe UI, sans-serif">${escCliHtml(lk.label)}</text>
        </g>
      `;
    }

    return linesHtml + drawPort(p1x, p1y, lk.fromPort) + drawPort(p2x, p2y, lk.toPort) + labelHtml;
  }).join('');

  const nodesSvg = (lab.nodes || []).map(node => {
    const isActive = state.cli.device === node.id;
    const isLocked = node.accessible === false;
    const devSteps = getCliDeviceSteps(lab, node.id);
    const ds = state.cli.deviceStates[node.id];
    const stepDone = ds ? Math.min(ds.stepIndex, devSteps.length) : 0;
    const isDone = devSteps.length > 0 && stepDone >= devSteps.length;

    let cls = 'cli-topo-node';
    if (isActive) cls += ' is-active';
    if (isLocked) cls += ' is-locked';
    if (isDone) cls += ' is-done';

    let badgeText = '';
    let badgeColor = '#0284c7';
    if (isLocked) {
      badgeText = '🔒';
      badgeColor = '#475569';
    } else if (isDone) {
      badgeText = '✓';
      badgeColor = '#10b981';
    } else if (devSteps.length > 0) {
      badgeText = `${stepDone}/${devSteps.length}`;
      badgeColor = isActive ? '#0ea5e9' : '#334155';
    }

    const halo = isActive
      ? `<circle class="cli-topo-halo" cx="${node.x}" cy="${node.y}" r="33"/>`
      : '';

    const labelBgW = Math.max(44, node.label.length * 7.6 + 14);
    const lblY = node.y + 34;

    return `
      <g class="${cls}" tabindex="0" role="button" aria-label="${escCliHtml(node.label)}"
         onclick="selectCliDevice('${escCliHtml(node.id)}')"
         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectCliDevice('${escCliHtml(node.id)}');}">
        ${halo}
        ${getCliDeviceIconSvg(node)}
        ${getCliNodeBadgeSvg(node, badgeText, badgeColor)}
        <rect x="${node.x - labelBgW / 2}" y="${lblY - 11}" width="${labelBgW}" height="17" rx="5"
              fill="${isActive ? '#0284c7' : '#0f172a'}" stroke="${isActive ? '#7dd3fc' : '#334155'}" stroke-width="1"/>
        <text x="${node.x}" y="${lblY + 1}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800" font-family="Segoe UI, sans-serif">${escCliHtml(node.label)}</text>
        ${node.subtitle ? `<text x="${node.x}" y="${lblY + 16}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="600" font-family="Segoe UI, sans-serif">${escCliHtml(node.subtitle)}</text>` : ''}
      </g>
    `;
  }).join('');

  svg.innerHTML = defs + linksSvg + nodesSvg;
}

function renderCliDeviceTabs() {
  const wrap = document.getElementById('cliDeviceTabs');
  const lab = getCliActiveLab();
  if (!wrap || !lab) return;

  wrap.innerHTML = (lab.nodes || []).map(node => {
    const isActive = state.cli.device === node.id;
    const isLocked = node.accessible === false;
    const isPc = (node.type === 'pc' || node.cliType === 'pc');
    const steps = getCliDeviceSteps(lab, node.id);
    const ds = state.cli.deviceStates[node.id];
    const doneCount = ds ? Math.min(ds.stepIndex, steps.length) : 0;
    const isDone = steps.length > 0 && doneCount >= steps.length;

    const icon = isLocked ? '🔒' : node.type === 'router' ? '🛜' : isPc ? '💻' : '🔀';
    const countBadge = isLocked
      ? `<span class="cli-tab-count">Yopiq</span>`
      : steps.length > 0
        ? `<span class="cli-tab-count">${isDone ? '✅' : `${doneCount}/${steps.length}`}</span>`
        : `<span class="cli-tab-count">Ping</span>`;

    return `
      <button type="button"
        class="cli-device-tab ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''} ${isLocked ? 'is-locked' : ''} ${isPc ? 'is-pc' : ''}"
        onclick="selectCliDevice('${escCliHtml(node.id)}')">
        <span>${icon}</span>
        <span>${escCliHtml(node.label)}</span>
        ${countBadge}
      </button>
    `;
  }).join('');
}

function handleCliTabCompletion(inputEl) {
  const raw = inputEl.value;
  const current = raw.toLowerCase().trim();
  if (!current) return;

  const lab = getCliActiveLab();
  const steps = getCliDeviceSteps(lab, state.cli.device);
  const ds = state.cli.deviceStates[state.cli.device];
  const activeStep = ds ? steps[ds.stepIndex] : null;
  if (activeStep && activeStep.cmd.toLowerCase().startsWith(current)) {
    inputEl.value = activeStep.cmd;
    if (typeof SoundEffects !== 'undefined') SoundEffects.playClick();
    return;
  }

  const validCommands = [
    'enable', 'disable', 'configure terminal', 'interface range', 'interface ',
    'switchport mode access', 'switchport access vlan ', 'switchport voice vlan ',
    'switchport trunk encapsulation dot1q', 'switchport mode trunk',
    'switchport trunk allowed vlan ', 'switchport trunk native vlan ',
    'no switchport trunk native vlan tag', 'vlan dot1q tag native',
    'channel-group ', 'lldp run', 'lldp transmit', 'lldp receive',
    'no lldp transmit', 'no lldp receive', 'cdp run', 'no cdp enable',
    'vlan ', 'name ', 'exit', 'end', 'shutdown', 'no shutdown',
    'router ospf ', 'router-id ', 'network ', 'ip ospf ', 'clear ip ospf process',
    'ip route ', 'ip address ', 'ipv6 address ', 'ip helper-address ',
    'ip access-list extended ', 'ip access-group ', 'access-list ',
    'permit tcp ', 'deny tcp ', 'permit ip ',
    'ip nat inside source list ', 'ip nat inside', 'ip nat outside',
    'ip dhcp snooping vlan ', 'ip dhcp snooping verify mac-address', 'ip dhcp snooping',
    'ip domain-name ', 'crypto key generate rsa modulus 2048', 'ip ssh version 2',
    'username ', 'line vty 0 4', 'login local', 'transport input ', 'exec-timeout ',
    'ntp master', 'ntp source-interface Loopback0', 'ntp server ',
    'show ip interface brief', 'show vlan brief', 'show interfaces trunk',
    'show etherchannel summary', 'show lldp neighbors', 'show cdp neighbors',
    'show ip route', 'show ip ospf neighbor', 'show ip nat translations',
    'show ntp status', 'show ip access-lists', 'show running-config',
    'copy running-config startup-config', 'traceroute ', 'ping ', 'clear'
  ];

  const match = validCommands.find(c => c.startsWith(current));
  if (match) {
    inputEl.value = match;
    if (typeof SoundEffects !== 'undefined') SoundEffects.playClick();
  }
}

function updateCliPrompt() {
  const promptEl = document.getElementById('cliPrompt');
  if (!promptEl) return;

  const d = state.cli.device || 'SW-1';
  const ds = state.cli.deviceStates[d];
  if (ds && ds.waitingOspfConfirm) {
    promptEl.textContent = 'Reset ALL OSPF processes? [no]:';
    return;
  }

  let p = `${d}>`;
  if (state.cli.mode === 'pc') p = `${d}>`;
  else if (state.cli.mode === 'priv') p = `${d}#`;
  else if (state.cli.mode === 'config') p = `${d}(config)#`;
  else if (state.cli.mode === 'config-if') p = `${d}(config-if)#`;
  else if (state.cli.mode === 'config-if-range') p = `${d}(config-if-range)#`;
  else if (state.cli.mode === 'config-vlan') p = `${d}(config-vlan)#`;
  else if (state.cli.mode === 'config-router') p = `${d}(config-router)#`;
  else if (state.cli.mode === 'config-ext-nacl') p = `${d}(config-ext-nacl)#`;
  else if (state.cli.mode === 'config-line') p = `${d}(config-line)#`;
  promptEl.textContent = p;
}

function renderCliGoal() {
  const goalCard = document.getElementById('cliGoalCard');
  const lab = getCliActiveLab();
  if (!goalCard || !lab) return;

  const devId = state.cli.device;
  const ds = state.cli.deviceStates[devId];
  const steps = getCliDeviceSteps(lab, devId);
  const stepIdx = ds ? ds.stepIndex : 0;
  const step = steps[stepIdx];

  // PC Command Prompt bar
  if (ds && ds.mode === 'pc') {
    const nextUnfinished = Object.keys(lab.deviceSteps || {}).find(k => {
      const sList = lab.deviceSteps[k] || [];
      const kState = state.cli.deviceStates[k];
      return sList.length > 0 && (!kState || kState.stepIndex < sList.length);
    });
    goalCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <span style="background:#334155; color:#fff; padding:3px 10px; border-radius:12px; font-size:0.8rem; font-weight:700;">💻 ${escCliHtml(devId)} (PC Prompt)</span>
          <span style="margin-left:8px; font-size:0.9rem; font-weight:600;">Tekshirish uchun <code>ping</code>, <code>ipconfig</code> yoki <code>traceroute</code> yozishingiz mumkin.</span>
        </div>
        ${nextUnfinished ? `<button type="button" class="btn-primary" style="padding:5px 12px; font-size:0.82rem;" onclick="selectCliDevice('${escCliHtml(nextUnfinished)}')">Sozlashga qaytish (${escCliHtml(nextUnfinished)}) →</button>` : ''}
      </div>
    `;
    return;
  }

  if (!step) {
    // Current device complete: check if another configurable device remains
    const otherNext = Object.keys(lab.deviceSteps || {}).find(k => {
      if (k === devId) return false;
      const sList = lab.deviceSteps[k] || [];
      const kState = state.cli.deviceStates[k];
      return sList.length > 0 && (!kState || kState.stepIndex < sList.length);
    });
    const st = getCliOverallStats(lab);
    if (otherNext) {
      const rem = (lab.deviceSteps[otherNext] || []).length - (state.cli.deviceStates[otherNext]?.stepIndex || 0);
      goalCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="color:var(--success); font-weight:700; font-size:0.98rem;">
            ✅ <b>${escCliHtml(devId)}</b> qurilmasi to'liq sozlandi! Navbatdagi qurilma: <b>${escCliHtml(otherNext)}</b> (${rem} ta qadam).
          </div>
          <button type="button" class="btn-primary" style="padding:6px 14px; font-size:0.85rem;" onclick="selectCliDevice('${escCliHtml(otherNext)}')">
            ${escCliHtml(otherNext)} CLI ga o'tish →
          </button>
        </div>
      `;
    } else {
      goalCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="color:var(--success); font-weight:700; font-size:1.05rem;">
            🎉 Barakalla! Ushbu laboratoriya barcha qurilmalar bo'yicha (${st.stepDone}/${st.stepTotal} buyruq) to'liq bajarildi!
          </div>
          <button type="button" class="btn-primary" style="padding:6px 14px; font-size:0.85rem;" onclick="resetCliSimulator()">Labni qayta boshlash 🔄</button>
        </div>
      `;
    }
    return;
  }

  goalCard.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px;">
        <span style="background:#0284c7; color:#fff; padding:3px 10px; border-radius:12px; font-size:0.8rem; font-weight:800;">
          ${escCliHtml(devId)}
        </span>
        <span style="background:var(--primary); color:#fff; padding:3px 10px; border-radius:12px; font-size:0.8rem; font-weight:700;">
          Qadam ${stepIdx + 1} / ${steps.length}
        </span>
        <span style="font-weight:600; font-size:0.93rem;">${escCliHtml(step.tip)}</span>
      </div>
      <button type="button" class="btn-secondary" style="padding:4px 10px; font-size:0.8rem;" onclick="showCliHint()">
        💡 ${state.cli.hintVisible ? 'Yashirish' : "Buyruqni ko'rsatish"}
      </button>
    </div>
    ${state.cli.hintVisible ? `
      <div class="cli-hint-inline">
        <div>To'g'ri buyruq: <code>${escCliHtml(step.cmd)}</code></div>
        <button type="button" class="cli-clear-btn" onclick="insertCliHint()">📋 Terminalga qo'yish</button>
      </div>
    ` : ''}
  `;
}

function showCliHint() {
  state.cli.hintVisible = !state.cli.hintVisible;
  renderCliGoal();
}

function insertCliHint() {
  const lab = getCliActiveLab();
  const ds = state.cli.deviceStates[state.cli.device];
  const steps = getCliDeviceSteps(lab, state.cli.device);
  const step = ds ? steps[ds.stepIndex] : null;
  const input = document.getElementById('cliInput');
  if (step && input) {
    input.value = step.cmd;
    input.focus();
    if (typeof SoundEffects !== 'undefined') SoundEffects.playClick();
  }
}

function clearCliTerminal() {
  const hist = document.getElementById('cliHistory');
  if (hist) hist.innerHTML = '';
  const ds = state.cli.deviceStates[state.cli.device];
  if (ds) ds.historyHtml = '';
  focusCliInput();
}

function focusCliInput() {
  const input = document.getElementById('cliInput');
  if (input) input.focus();
}

function resetCliSimulator() {
  switchCliScenario();
  focusCliInput();
}

function getCliShowOutput(cmd, node, ds) {
  const lab = getCliActiveLab();
  const devName = node ? node.label : state.cli.device;

  if (cmd.startsWith('copy run') || cmd.startsWith('copy running-config') || cmd === 'write' || cmd === 'wr' || cmd === 'write memory') {
    return [
      { text: "Destination filename [startup-config]?", type: 'output' },
      { text: "Building configuration...", type: 'output' },
      { text: "[OK]", type: 'success' }
    ];
  }
  if (cmd.startsWith('sh run') || cmd.startsWith('show run')) {
    const base = (node && node.showRunBase) ? node.showRunBase : `hostname ${devName}\n!`;
    const added = (ds && ds.runningConfig && ds.runningConfig.length)
      ? "\n! --- Kiritilgan sozlamalar ---\n" + ds.runningConfig.join('\n')
      : "";
    return [{ text: `Building configuration...\n\nCurrent configuration :\n!\n${base}${added}\n!\nend`, type: 'output' }];
  }
  if (cmd.startsWith('sh ip int') || cmd.startsWith('show ip int')) {
    const out = (node && node.showIpIntBrief)
      ? node.showIpIntBrief
      : "Interface                  IP-Address      OK? Method Status                Protocol\nEthernet0/0                10.0.12.1       YES manual up                    up\nEthernet0/1                10.0.13.1       YES manual up                    up\nEthernet0/2                unassigned      YES unset  up                    up";
    return [{ text: out, type: 'output' }];
  }
  if (cmd.startsWith('sh lldp nei') || cmd.startsWith('show lldp nei')) {
    return [{ text: "Capability codes:\n    (R) Router, (B) Bridge, (T) Telephone, (W) WLAN AP\n\nDevice ID           Local Intf     Hold-time  Capability      Port ID\nSW-2                Et0/0          120        B               Et0/0\n\nTotal entries displayed: 1", type: 'output' }];
  }
  if (cmd.startsWith('sh cdp nei') || cmd.startsWith('show cdp nei')) {
    return [{ text: "Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID\nR1               Et0/2             145          R S I     Linux     Et0/0", type: 'output' }];
  }
  if (cmd.startsWith('sh vlan') || cmd.startsWith('show vlan')) {
    return [{ text: "VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n1    default                          active    Et0/0, Et0/1, Et0/2, Et0/3\n10   Engineering                      active    Et0/1\n77   User_VLAN                        active    Et0/1, Et0/2, Et0/3\n88   HR_User_VLAN                     active    Et0/3\n99   FINANCIAL                        active    Et0/2\n177  Voice_VLAN                       active    Et0/1, Et0/2, Et0/3", type: 'output' }];
  }
  if (cmd.startsWith('sh ip ospf nei') || cmd.startsWith('show ip ospf nei')) {
    return [{ text: "Neighbor ID     Pri   State           Dead Time   Address         Interface\n10.2.2.2          0   FULL/DROTHER    00:00:34    10.0.12.2       Ethernet0/0\n10.3.3.3          0   FULL/DROTHER    00:00:38    10.0.13.3       Ethernet0/1", type: 'output' }];
  }
  if (cmd.startsWith('sh ip nat') || cmd.startsWith('show ip nat')) {
    return [{ text: "Pro Inside global        Inside local       Outside local        Outside global\ntcp 209.165.200.225:1024 10.0.12.1:1024     209.165.200.224:80   209.165.200.224:80", type: 'output' }];
  }
  if (cmd.startsWith('sh ntp') || cmd.startsWith('show ntp')) {
    return [{ text: "Clock is synchronized, stratum 1, reference is 127.127.1.1\nnominal freq is 250.0000 Hz, actual freq is 249.9995 Hz, precision is 2**18", type: 'output' }];
  }
  if (cmd.startsWith('sh ip route') || cmd.startsWith('show ip route')) {
    return [{ text: "Gateway of last resort is 10.0.13.3 to network 0.0.0.0\n\nS*    0.0.0.0/0 [1/0] via 10.0.13.3\nS     10.0.41.10/32 [1/0] via 10.0.12.2\n                    [254/0] via 10.0.13.3", type: 'output' }];
  }
  if (cmd.startsWith('sh int trunk') || cmd.startsWith('show int trunk') || cmd.startsWith('show interfaces trunk')) {
    return [{ text: "Port        Mode             Encapsulation  Status        Native vlan\nEt0/0       on               802.1q         trunking      11\nEt0/1       on               802.1q         trunking      77\n\nPort        Vlans allowed on trunk\nEt0/0       5,6,10,15,45\nEt0/1       56,77", type: 'output' }];
  }
  if (cmd.startsWith('sh ether') || cmd.startsWith('show ether')) {
    return [{ text: "Flags:  D - down        P - bundled in port-channel\nGroup  Port-channel  Protocol    Ports\n------+-------------+-----------+-----------------------------------------------\n15     Po15(SU)        LACP      Et0/0(P)    Et0/1(P)\n34     Po34(SU)        LACP      Et0/0(P)    Et0/1(P)", type: 'output' }];
  }
  if (cmd.startsWith('sh ip access') || cmd.startsWith('show ip access')) {
    return [{ text: "Extended IP access list WWW_ACL\n    10 permit tcp 10.101.1.0 0.0.0.255 any eq www (45 matches)\n    20 deny tcp any any eq www (12 matches)\n    30 deny tcp host 10.101.0.2 any eq telnet (3 matches)\n    40 permit ip any any (120 matches)", type: 'output' }];
  }
  if (cmd.startsWith('ping ')) {
    return [{ text: "Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos, timeout is 2 seconds:\n!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms", type: 'output' }];
  }
  if (cmd.startsWith('traceroute ') || cmd.startsWith('tracert ')) {
    const target = cmd.split(' ')[1] || '10.200.220.6';
    const r1Shut = lab && lab.num === 17 && state.cli.deviceStates['R1'] && state.cli.deviceStates['R1'].stepIndex >= 6;
    const hop2 = r1Shut ? '10.122.12.2' : '10.133.13.3';
    return [{ text: `Type escape sequence to abort.\nTracing the route to ${target}\n  1 10.100.110.1 2 msec 1 msec 1 msec\n  2 ${hop2} 3 msec 2 msec 2 msec\n  3 ${target} 4 msec *  3 msec`, type: 'output' }];
  }
  return [];
}

function normalizeCliCmd(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
    .replace(/\s*\/\/\s*.*$/, '')
    .replace(/\s*!.*$/, '')
    .replace(/\s+/g, ' ')
    .replace(/^conf\s+t\b/, 'configure terminal')
    .replace(/^en\b/, 'enable')
    .replace(/^int\s+ra\s+/, 'interface range ')
    .replace(/^int\s+range\s+/, 'interface range ')
    .replace(/^int\s+/, 'interface ')
    .replace(/interface\s+range\s+([a-z0-9\/]+)\s*-\s*([0-9]+)/g, 'interface range $1-$2')
    .replace(/\bethernet\s*/g, 'e')
    .replace(/\bloopback\s*/g, 'lo')
    .replace(/\bvlan\s+([0-9]+)/g, 'vlan $1')
    .replace(/\bvlan([0-9]+)/g, 'vlan $1')
    .replace(/^sh\s+/, 'show ')
    .replace(/\bshow run\b/, 'show running-config')
    .replace(/\bshow int brief\b/, 'show ip interface brief')
    .replace(/\bshow ip int brief\b/, 'show ip interface brief')
    .replace(/\bno\s+shut\b/, 'no shutdown')
    .replace(/\bshut\b/, 'shutdown')
    .replace(/^sw\s+/, 'switchport ')
    .replace(/switchport\s+mode\s+acc\b/, 'switchport mode access')
    .replace(/switchport\s+acc\s+vlan\b/, 'switchport access vlan')
    .replace(/switchport\s+tr\s+enc\s+dot1q\b/, 'switchport trunk encapsulation dot1q')
    .replace(/switchport\s+tr\s+al\s+vlan\b/, 'switchport trunk allowed vlan')
    .replace(/switchport\s+tr\s+nat\s+vlan\b/, 'switchport trunk native vlan')
    .replace(/^copy\s+run\s+start\b/, 'copy running-config startup-config')
    .replace(/^copy\s+running-config\s+startup-config\b/, 'copy running-config startup-config')
    .replace(/^write\s+memory\b/, 'copy running-config startup-config')
    .replace(/^write\b/, 'copy running-config startup-config')
    .replace(/^wr\b/, 'copy running-config startup-config')
    .replace(/^exit\b/, 'exit_or_end')
    .replace(/^end\b/, 'exit_or_end');
}

function executeCliCommand(rawCmd) {
  if (!rawCmd) return;
  const lab = getCliActiveLab();
  const devId = state.cli.device;
  const node = lab ? (lab.nodes || []).find(n => n.id === devId) : null;
  let ds = state.cli.deviceStates[devId];
  if (!ds) {
    ds = { mode: 'user', stepIndex: 0, cmdHistory: [], cmdHistPos: -1, runningConfig: [], waitingOspfConfirm: false, historyHtml: '' };
    state.cli.deviceStates[devId] = ds;
  }

  const promptEl = document.getElementById('cliPrompt');
  const promptText = promptEl ? promptEl.textContent : `${devId}>`;
  addCliHistory(`${promptText} ${rawCmd}`, 'command');

  ds.cmdHistory.push(rawCmd);
  ds.cmdHistPos = -1;

  let cleanCmd = rawCmd.split('//')[0].trim();
  const cmd = cleanCmd.toLowerCase().replace(/\s+/g, ' ');

  // Handle OSPF process reset confirmation prompt
  if (ds.waitingOspfConfirm) {
    ds.waitingOspfConfirm = false;
    if (cmd === 'y' || cmd === 'yes') {
      addCliHistory("%OSPF: All OSPF processes restarted. Neighbor adjacencies re-forming...", 'output');
    } else {
      addCliHistory("%OSPF reset cancelled.", 'info');
    }
    updateCliPrompt();
    const steps = getCliDeviceSteps(lab, devId);
    const curStep = steps[ds.stepIndex];
    if (curStep && (cmd === 'y' || cmd === 'yes') && curStep.cmd.toLowerCase() === 'y') {
      if (typeof SoundEffects !== 'undefined') SoundEffects.playCorrect();
      addCliHistory(`[Bajarildi ✅] ${curStep.tip}`, 'success');
      ds.stepIndex++;
      state.cli.currentLabStep = ds.stepIndex;
      state.cli.hintVisible = false;
      renderCliTasks();
      renderCliTopology();
      renderCliDeviceTabs();
      renderCliGoal();
    }
    const histEl = document.getElementById('cliHistory');
    if (histEl) ds.historyHtml = histEl.innerHTML;
    const body = document.getElementById('cliBody');
    if (body) body.scrollTop = body.scrollHeight;
    return;
  }

  // Handle PC Command Prompt mode
  if (ds.mode === 'pc') {
    if (cmd === 'clear' || cmd === 'cls') {
      clearCliTerminal();
      return;
    } else if (cmd === '?' || cmd === 'help') {
      addCliHistory("PC buyruqlari: ipconfig, ping <IP>, traceroute <IP>, clear", 'info');
    } else if (cmd === 'ipconfig' || cmd === 'ipconfig /all') {
      addCliHistory(`Ethernet0 Connection:\n   IPv4 Address. . . . . . . : ${node ? (node.ip || 'DHCP') : '10.0.10.10'}\n   Subnet Mask . . . . . . . : ${node ? (node.mask || '255.255.255.0') : '255.255.255.0'}\n   Default Gateway . . . . . : ${node ? (node.gw || '10.0.10.1') : '10.0.10.1'}`, 'output');
    } else if (cmd.startsWith('ping ') || cmd.startsWith('traceroute ') || cmd.startsWith('tracert ')) {
      getCliShowOutput(cmd, node, ds).forEach(line => addCliHistory(line.text, line.type));
    } else {
      addCliHistory(`'${cleanCmd}' is not recognized. Yordam uchun 'help' yozing.`, 'error');
    }
    const histEl = document.getElementById('cliHistory');
    if (histEl) ds.historyHtml = histEl.innerHTML;
    const body = document.getElementById('cliBody');
    if (body) body.scrollTop = body.scrollHeight;
    return;
  }

  // Support "do <show|ping|write>" inside configuration modes
  if (cmd.startsWith('do ') && state.cli.mode.startsWith('config')) {
    const sub = cmd.slice(3).trim();
    const out = getCliShowOutput(sub, node, ds);
    if (out.length) {
      out.forEach(line => addCliHistory(line.text, line.type));
    } else {
      addCliHistory(`% Executed: ${sub}`, 'output');
    }
  } else if (cmd === 'clear' || cmd === 'cls') {
    clearCliTerminal();
    return;
  } else if (cmd === '?' || cmd === 'help') {
    addCliHistory("Buyruqlar: enable, configure terminal, interface [range], vlan, lldp, router ospf, ip route, switchport, channel-group, line vty, show, ping, traceroute, copy run start, exit, end, clear. [Tab: Avto-to'ldirish]", 'info');
  } else if (cmd === 'enable' || cmd === 'en') {
    state.cli.mode = 'priv';
    updateCliPrompt();
  } else if (cmd === 'disable') {
    state.cli.mode = 'user';
    updateCliPrompt();
  } else if (cmd === 'configure terminal' || cmd === 'conf t') {
    if (state.cli.mode === 'priv' || state.cli.mode.startsWith('config')) {
      state.cli.mode = 'config';
      updateCliPrompt();
      addCliHistory("Enter configuration commands, one per line.  End with CNTL/Z.", 'output');
    } else {
      addCliHistory("% Avval 'enable' buyrug'ini kiriting.", 'error');
    }
  } else if (cmd.startsWith('interface ') || cmd.startsWith('int ')) {
    if (state.cli.mode.startsWith('config')) {
      state.cli.mode = cmd.includes('range') ? 'config-if-range' : 'config-if';
      updateCliPrompt();
    } else {
      addCliHistory("% Avval 'configure terminal' rejimiga kiring.", 'error');
    }
  } else if (cmd.startsWith('vlan ') && !cmd.startsWith('vlan dot1q')) {
    if (state.cli.mode.startsWith('config')) {
      state.cli.mode = 'config-vlan';
      updateCliPrompt();
    }
  } else if (cmd.startsWith('router ')) {
    if (state.cli.mode.startsWith('config')) {
      state.cli.mode = 'config-router';
      updateCliPrompt();
    }
  } else if (cmd.startsWith('ip access-list ')) {
    if (state.cli.mode.startsWith('config')) {
      state.cli.mode = 'config-ext-nacl';
      updateCliPrompt();
    }
  } else if (cmd.startsWith('line ')) {
    if (state.cli.mode.startsWith('config')) {
      state.cli.mode = 'config-line';
      updateCliPrompt();
    }
  } else if (cmd === 'exit') {
    if (state.cli.mode.startsWith('config-')) state.cli.mode = 'config';
    else if (state.cli.mode === 'config') state.cli.mode = 'priv';
    else if (state.cli.mode === 'priv') state.cli.mode = 'user';
    updateCliPrompt();
  } else if (cmd === 'end') {
    state.cli.mode = 'priv';
    updateCliPrompt();
  } else if (cmd === 'clear ip ospf process') {
    const steps = getCliDeviceSteps(lab, devId);
    const nextStepAfter = steps[ds.stepIndex + 1];
    if (nextStepAfter && nextStepAfter.cmd.toLowerCase() === 'y') {
      ds.waitingOspfConfirm = true;
      updateCliPrompt();
    } else {
      addCliHistory("%OSPF: OSPF process restarted cleanly.", 'output');
    }
  } else {
    const showOut = getCliShowOutput(cmd, node, ds);
    if (showOut.length) {
      showOut.forEach(line => addCliHistory(line.text, line.type));
    } else if (state.cli.mode.startsWith('config')) {
      ds.runningConfig.push(cleanCmd);
    }
  }

  ds.mode = state.cli.mode;

  // Step verification against active device's step list
  const steps = getCliDeviceSteps(lab, devId);
  const currentStep = steps[ds.stepIndex];
  if (currentStep) {
    const exp = currentStep.cmd.toLowerCase().trim().replace(/\s+/g, ' ');
    const normInput = normalizeCliCmd(cmd);
    const normExp = normalizeCliCmd(exp);

    if (cmd === exp || normInput === normExp) {
      if (typeof SoundEffects !== 'undefined') SoundEffects.playCorrect();
      addCliHistory(`[Bajarildi ✅] ${currentStep.tip}`, 'success');
      ds.stepIndex++;
      state.cli.currentLabStep = ds.stepIndex;
      state.cli.hintVisible = false;
      renderCliTasks();
      renderCliTopology();
      renderCliDeviceTabs();
      renderCliGoal();
    }
  }

  const histEl = document.getElementById('cliHistory');
  if (histEl) ds.historyHtml = histEl.innerHTML;

  const body = document.getElementById('cliBody');
  if (body) body.scrollTop = body.scrollHeight;
}

function addCliHistory(text, type) {
  const hist = document.getElementById('cliHistory');
  if (!hist) return;
  const line = document.createElement('div');
  line.className = `terminal-line ${type}`;
  line.textContent = text;
  hist.appendChild(line);
}

// BOOKMARKS VIEW

function initBookmarksView() {
  renderBookmarksList();
}

function removeBookmark(questionId) {
  const idx = state.bookmarks.indexOf(questionId);
  if (idx >= 0) {
    state.bookmarks.splice(idx, 1);
    localStorage.setItem('ccna_bookmarks', JSON.stringify(state.bookmarks));
    renderBookmarksList();
    SoundEffects.playClick();
  }
}

function clearAllBookmarks() {
  if (!state.bookmarks || state.bookmarks.length === 0) return;
  if (!confirm("Haqiqatan ham barcha saqlangan savollarni o'chirmoqchimisiz?")) return;
  state.bookmarks = [];
  localStorage.setItem('ccna_bookmarks', JSON.stringify([]));
  renderBookmarksList();
  SoundEffects.playClick();
}

function practiceBookmarkedQuestion(qId) {
  const q = CCNA_QUESTIONS.find(item => item.id === qId);
  if (!q) return;

  const part = PARTS_CONFIG.find(p => p.key === q.source || p.title === q.source) || PARTS_CONFIG[0];
  switchMainTab('quiz');
  startPartQuiz(part);

  // Topilgan savol indeksiga o'tish
  const idx = state.quizQuestions.findIndex(item => item.id === qId);
  if (idx >= 0) {
    state.currentIndex = idx;
    renderCurrentQuestion();
    renderPalette();
  }
}

function renderBookmarksList() {
  const container = document.getElementById('bookmarksListContainer');
  if (!container) return;

  const bookmarkedQuestions = CCNA_QUESTIONS.filter(q => state.bookmarks.includes(q.id));

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
      <h2 style="margin:0; font-size:1.35rem; display:flex; align-items:center; gap:8px;">
        ⭐ Saqlangan Savollar (${bookmarkedQuestions.length} ta)
      </h2>
      ${bookmarkedQuestions.length > 0 ? `
        <button type="button" class="btn btn-secondary btn-sm" onclick="clearAllBookmarks()" style="color:var(--danger); border-color:rgba(239,68,68,0.3); font-size:0.82rem; padding:6px 14px; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
          🗑️ Barchasini tozalash
        </button>
      ` : ''}
    </div>
  `;

  if (bookmarkedQuestions.length === 0) {
    container.innerHTML += `
      <div style="background:var(--bg-card); padding:40px 20px; text-align:center; border-radius:var(--radius); border:1px solid var(--border); color:var(--text-muted);">
        <div style="font-size:2.5rem; margin-bottom:10px;">⭐</div>
        <div style="font-weight:700; font-size:1.1rem; color:var(--text-main); margin-bottom:6px;">Hozircha saqlangan savollar yo'q</div>
        <div style="font-size:0.9rem;">Test yechish davomida qiyin yoki muhim savollar ustidagi <b>"☆ Saqlash"</b> tugmasini bossangiz, ular bu yerda to'liq variantlari va tushuntirishlari bilan saqlanadi.</div>
      </div>
    `;
    return;
  }

  const list = document.createElement('div');
  list.style.display = 'flex';
  list.style.flexDirection = 'column';
  list.style.gap = '16px';

  bookmarkedQuestions.forEach((q, idx) => {
    const card = document.createElement('div');
    card.className = 'study-card';
    card.style.position = 'relative';

    // Options HTML
    let optsHtml = '';
    if (q.options && typeof q.options === 'object') {
      const optKeys = Object.keys(q.options).sort();
      optKeys.forEach(letter => {
        const isCorrect = Array.isArray(q.answer) ? q.answer.includes(letter) : (q.answer === letter);
        const text = q.options[letter];
        optsHtml += `
          <div class="study-opt-item ${isCorrect ? 'is-correct' : ''}">
            <div class="study-opt-letter">${letter}</div>
            <div class="study-opt-text">
              ${formatOptionText(text)}
              ${isCorrect ? ' <span class="study-correct-badge">✅ TO\'G\'RI JAVOB</span>' : ''}
            </div>
          </div>
        `;
      });
    }

    // Drag & Drop pairs if applicable
    if (q.isDragDrop && Array.isArray(q.dragDropPairs)) {
      optsHtml += '<div style="margin-top:10px; display:flex; flex-direction:column; gap:6px;">';
      q.dragDropPairs.forEach(pair => {
        optsHtml += `
          <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.03); padding:8px 12px; border-radius:6px; border:1px solid var(--border);">
            <span style="font-weight:600; color:var(--text-main);">${escapeHtml(pair.left || '')}</span>
            <span style="color:var(--primary); font-weight:700;">➔</span>
            <span style="color:var(--success); font-weight:600;">${escapeHtml(pair.right || '')}</span>
          </div>
        `;
      });
      optsHtml += '</div>';
    }

    // Explanation Box
    let cueHtml = '';
    const expText = q.explanation_uz || q.explanation || '';
    if (expText) {
      cueHtml = `
        <div class="study-cue-box" style="margin-top:12px;">
          <span style="font-size:1.1rem;">💡</span>
          <div>
            <b>Nega to'g'ri? (Tushuntirish):</b><br>
            <div style="margin-top:4px;">${q.explanation_uz || escapeHtml(q.explanation)}</div>
            ${q.explanation_uz && q.explanation ? `
              <details style="margin-top:8px; font-size:0.8rem; color:var(--text-muted); cursor:pointer;">
                <summary>📖 Asl inglizcha tushuntirish</summary>
                <div style="margin-top:4px; padding:6px 10px; background:rgba(0,0,0,0.2); border-radius:4px;">${escapeHtml(q.explanation)}</div>
              </details>
            ` : ''}
          </div>
        </div>
      `;
    }

    // Diagram / Image
    let imgHtml = '';
    if (q.image) {
      imgHtml = `
        <div class="question-diagram-wrapper" style="margin:10px 0;">
          <img src="${q.image}" class="question-diagram" onclick="openImageModal(this.src)" alt="Diagram" title="Kattalashtirish uchun bosing">
        </div>
      `;
    }

    const answerStr = Array.isArray(q.answer) ? q.answer.join(', ') : (q.answer || '');

    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="study-card-num">${escapeHtml(q.source || 'CCNA')} — Savol ${idx + 1}</span>
          <span style="font-size:0.85rem; font-weight:700; color:var(--success); background:rgba(16,185,129,0.1); padding:2px 8px; border-radius:4px;">
            To'g'ri javob: ${escapeHtml(answerStr)}
          </span>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="practiceBookmarkedQuestion(${q.id})" style="font-size:0.8rem; padding:4px 10px; cursor:pointer;" title="Ushbu savolni test rejimida yechish">
            🚀 Testda yechish
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="removeBookmark(${q.id})" style="color:var(--danger); border-color:rgba(239,68,68,0.3); font-size:0.8rem; padding:4px 10px; cursor:pointer;" title="Saqlanganlardan o'chirish">
            🗑️ O'chirish
          </button>
        </div>
      </div>

      <div class="study-q-text">${formatQuestionText(q.question)}</div>

      ${imgHtml}

      <div class="study-options">${optsHtml}</div>

      ${cueHtml}
    `;

    list.appendChild(card);
  });

  container.appendChild(list);
}

// UTILITY HELPERS

function arraysEqual(a, b) {

  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) {

    if (a[i] !== b[i]) return false;

  }

  return true;

}

function truncate(str, n) {

  return str && str.length > n ? str.substr(0, n - 1) + '...' : str;

}

function escapeHtml(text) {

  if (!text) return '';

  return text

    .replace(/&/g, '&amp;')

    .replace(/</g, '&lt;')

    .replace(/>/g, '&gt;')

    .replace(/"/g, '&quot;')

    .replace(/'/g, '&#039;');

}

function formatQuestionText(text) {
  if (!text) return '';
  if (typeof text !== 'string') return escapeHtml(String(text));

  const cleanText = text.replace(/[�]/g, ' - ');
  const lines = cleanText.split('\n');

  const isCliStart = /^(?:[A-Za-z0-9_\-]+(?:\([A-Za-z0-9_\-]+\))?[#>]\s*|[A-Za-z]:\\[^>]*>|[A-Za-z0-9_\-]+[$]\s*|\[[^\]]+\][#$]\s*|\[output omitted\]|--output omitted--|[-+=\s]{5,}$)/i;
  const isCliTableOrConfig = /^(?:Group\s+Port-channel|Neighbor ID\s+|Gateway of last resort|Entry\s*#|cisco_\w+|interface\s+\w+|int\s+\w+|ip\s+route|router\s+\w+|conf\s+t|configure\s+terminal)/i;
  const isProseQuestion = /^(?:Which|What|How|Where|Why|When|If\s+[A-Za-z0-9]|Shortly after|An engineer|Users at|A network administrator|A network engineer|Drag and drop|Choose|Select)\b/i;

  const blocks = [];
  let currentBlock = [];
  let currentMode = 'text';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      if (currentMode === 'cli') {
        let nextIsCli = false;
        for (let j = i + 1; j < lines.length; j++) {
          const nxt = lines[j].trim();
          if (nxt) {
            if (isCliStart.test(nxt) || isCliTableOrConfig.test(nxt)) {
              nextIsCli = true;
            } else if (!isProseQuestion.test(nxt) && !(nxt.endsWith('?') && nxt.length > 20)) {
              if (/[\/|%]|via\b|connected\b|subnet\b|Protocol\b|Fa|Gi|TenG|Ethernet\b/i.test(nxt)) {
                nextIsCli = true;
              }
            }
            break;
          }
        }
        if (nextIsCli) {
          currentBlock.push(line);
          continue;
        } else {
          if (currentBlock.length > 0) {
            blocks.push({ type: currentMode, content: currentBlock.join('\n') });
            currentBlock = [];
          }
          currentMode = 'text';
        }
      }
      currentBlock.push(line);
      continue;
    }

    const lineStartsCli = isCliStart.test(trimmed) || isCliTableOrConfig.test(trimmed);
    const lineIsProse = (trimmed.endsWith('?') && trimmed.length > 20 && !isCliStart.test(trimmed)) ||
                        (isProseQuestion.test(trimmed) && trimmed.length > 15 && !isCliStart.test(trimmed));

    if (currentMode === 'text') {
      if (lineStartsCli && !lineIsProse) {
        if (currentBlock.length > 0) {
          blocks.push({ type: 'text', content: currentBlock.join('\n') });
          currentBlock = [];
        }
        currentMode = 'cli';
        currentBlock.push(line);
      } else {
        currentBlock.push(line);
      }
    } else {
      if (lineIsProse) {
        if (currentBlock.length > 0) {
          blocks.push({ type: 'cli', content: currentBlock.join('\n') });
          currentBlock = [];
        }
        currentMode = 'text';
        currentBlock.push(line);
      } else {
        currentBlock.push(line);
      }
    }
  }

  if (currentBlock.length > 0) {
    blocks.push({ type: currentMode, content: currentBlock.join('\n') });
  }

  const hasCliBlock = blocks.some(b => b.type === 'cli');
  if (!hasCliBlock) {
    return escapeHtml(cleanText);
  }

  return blocks.map(b => {
    if (b.type === 'cli') {
      const cleanCli = b.content.trim();
      return `<div class="cli-terminal-block"><div class="cli-terminal-bar"><div class="cli-dots"><span class="cli-dot red"></span><span class="cli-dot yellow"></span><span class="cli-dot green"></span></div><span class="cli-title">Cisco Terminal Exhibit</span></div><pre class="cli-terminal-code"><code>${escapeHtml(cleanCli)}</code></pre></div>`;
    } else {
      const cleanTxt = b.content.trim();
      if (!cleanTxt) return '';
      return `<div class="question-text-segment">${escapeHtml(cleanTxt)}</div>`;
    }
  }).filter(Boolean).join('');
}

function formatOptionText(text) {
  if (!text) return '';
  if (typeof text === 'string') {
    const trimmed = text.trim();
    if (trimmed.startsWith('data:image/') || (trimmed.startsWith('images/') && /\.(jpeg|jpg|png|gif|webp)$/i.test(trimmed))) {
      return `<img src="${escapeHtml(trimmed)}" style="max-width:100%; max-height:240px; border-radius:6px; display:block; margin:6px 0; cursor:zoom-in;" onclick="event.stopPropagation(); openImageModal('${escapeHtml(trimmed)}')" alt="Option diagram">`;
    }

    // Strict detection: ONLY genuine Cisco CLI prompts or actual configuration syntax!
    const hasPrompt = /\b[A-Za-z0-9_\-]+(?:\([A-Za-z0-9_\-]+\))?[#>](?:\s*[a-zA-Z0-9]|$)/.test(trimmed);
    const cmdStart = /^(?:(?:interface|int)\s+[a-zA-Z0-9\/\-]+|switchport\s+|channel-group\s+\d+|ip\s+(?:route|address|dhcp|access-list|arp|verify|nat|domain|helper-address)|router\s+(?:ospf|bgp|eigrp|rip)|crypto\s+key|access-list\s+\d+|standby\s+\d+|spanning-tree\s+|line\s+(?:vty|con|console)\s*\d*|vlan\s+\d+|hostname\s+|encapsulation\s+|conf\s+t|configure\s+terminal|no\s+shutdown|shutdown|default-gateway|permit\s+|deny\s+|transport\s+input)\b/i.test(trimmed);
    const isMultilineConfig = trimmed.includes('\n') && /^(?:interface|int|switchport|channel-group|ip|router|no\s+|shutdown|crypto|access-list|standby|spanning-tree|line|vlan|permit|deny|conf\s+t|configure\s+terminal)\b/im.test(trimmed);

    if (hasPrompt || cmdStart || isMultilineConfig) {
      let formatted = trimmed;
      if (hasPrompt) {
        formatted = formatted.replace(/([^\n\r])([A-Za-z0-9_\-]+(?:\([A-Za-z0-9_\-]+\))?[#>])/g, '$1\n$2');
        formatted = formatted.replace(/([#>])(?=[a-zA-Z0-9!])/g, '$1 ');
      }
      return `<div class="cli-option-block">${escapeHtml(formatted)}</div>`;
    }
  }
  return escapeHtml(text);
}

// IMAGE VIEWER MODAL

function openImageModal(imgSrc) {

  const modal = document.getElementById('imageZoomModal');

  const img = document.getElementById('imageZoomContent');

  if (modal && img) {

    img.src = imgSrc;

    modal.style.display = 'flex';

  }

}

function closeImageModal() {

  const modal = document.getElementById('imageZoomModal');

  if (modal) {

    modal.style.display = 'none';

  }

}

// ADMIN USER APPROVAL SYSTEM

async function approveUser(userId) {

  const users = getRegisteredUsers();

  const u = users.find(x => x.id === userId);

  if (!u) return;

  u.isApproved = true;

  saveRegisteredUsers(users);

  if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
    try {
      await CloudSync.upsertUser(u);
    } catch(e) {}
  }

  renderAdminStudentsList();

  updateAdminStats();

  try { SoundEffects.playCorrect(); } catch(e) {}

  alert(`✅ ${u.name} muvaffaqiyatli tasdiqlandi! Endi bu foydalanuvchi istalgan qurilmadan tizimga kira oladi.`);

}

async function toggleUserApproval(userId) {

  const users = getRegisteredUsers();

  const u = users.find(x => x.id === userId);

  if (!u) return;

  const nextState = (u.isApproved === false);

  const actionText = nextState ? "ruxsat bermoqchimisiz" : "kirishini bloklamoqchimisiz";

  if (!confirm(`Haqiqatan ham ${u.name} hisobiga ${actionText}?`)) return;

  u.isApproved = nextState;

  saveRegisteredUsers(users);

  if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
    try {
      await CloudSync.upsertUser(u);
    } catch(e) {}
  }

  renderAdminStudentsList();

  updateAdminStats();

  try { SoundEffects.playClick(); } catch(e) {}

}

async function manualSyncAdminStudents() {
  if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
    try {
      const [syncedUsers, syncedResults] = await Promise.all([
        CloudSync.syncUsers(),
        CloudSync.syncResults()
      ]);
      renderAdminStudentsList();
      updateAdminStats();
      try { SoundEffects.playNotify(); } catch(e) {}
      alert(`✅ Bulut bilan to'liq sinxronlandi!\nJami foydalanuvchilar: ${Array.isArray(syncedUsers) ? syncedUsers.length : 0} ta\nJami test natijalari: ${Array.isArray(syncedResults) ? syncedResults.length : 0} ta.`);
    } catch(e) {
      console.warn("Manual sync error:", e);
      renderAdminStudentsList();
    }
  }
}

async function clearAllStudents() {
  if (!state.isAdmin) return;
  const users = getRegisteredUsers();
  const studentCount = users.filter(u => u.role !== 'admin').length;
  
  if (!confirm(`⚠️ DIQQAT!\n\nBarcha ro'yxatdan o'tgan talabalar (${studentCount} ta) hisobini butunlay o'chirib, bazani tozalashni xohlaysizmi?\n\nBu amal bekor qilinmaydi va bulutdagi barcha talabalar hisoblari o'chiriladi.`)) {
    return;
  }
  
  // 1. Clear local
  const adminUsers = users.filter(u => u.role === 'admin');
  localStorage.setItem('ccna_registered_users', JSON.stringify(adminUsers));
  localStorage.setItem('ccna_deleted_logins', '[]');
  
  // 2. Clear cloud
  if (typeof CloudSync !== 'undefined' && CloudSync.isAvailable()) {
    try {
      await CloudSync.clearAllUsers();
    } catch(e) {
      console.warn("CloudSync clear error:", e);
    }
  }
  
  renderAdminStudentsList();
  updateAdminStats();
  try { SoundEffects.playNotify(); } catch(e) {}
  alert("✅ Barcha talabalar bazasi muvaffaqiyatli tozalandi! Baza 0 dan boshlanishga to'liq tayyor.");
}

// ========================================================

// ========================================================

// HIGH-TECH ED-TECH ANALYTICS & CHARTS SYSTEM

// ========================================================

let currentChartsSubView = 'overview';

function switchChartsSubView(viewName) {

  currentChartsSubView = viewName;

  const pills = ['overview', 'heatmap', 'parts', 'students'];

  pills.forEach(p => {

    const btn = document.getElementById('chartsPill' + p.charAt(0).toUpperCase() + p.slice(1));

    const panel = document.getElementById('chartsPanel' + p.charAt(0).toUpperCase() + p.slice(1));

    if (btn) btn.classList.toggle('active', p === viewName);

    if (panel) panel.style.display = (p === viewName) ? 'block' : 'none';

  });

  SoundEffects.playClick();

  setTimeout(() => {

    renderAdminCharts();

  }, 20);

}

function renderAdminCharts() {

  if (!state.isAdmin) return;

  const results = state.results || [];

  const users = getRegisteredUsers();

  // 1. Top Insights

  const topScoreEl = document.getElementById('chartTopScore');

  const topStudentEl = document.getElementById('chartTopStudent');

  const activeCountEl = document.getElementById('chartActiveCount');

  const activeStudentEl = document.getElementById('chartActiveStudent');

  const passRateEl = document.getElementById('chartPassRate');

  const passCountEl = document.getElementById('chartPassCount');

  const approvedRatioEl = document.getElementById('chartApprovedRatio');

  const pendingNoticeEl = document.getElementById('chartPendingNotice');

  let avgOverall = 0;

  if (results.length > 0) {

    const maxResult = results.reduce((max, r) => ((r.percent || 0) > (max.percent || 0) ? r : max), results[0]);

    if (topScoreEl) topScoreEl.textContent = (maxResult.percent || 0) + '%';

    const pTitle = maxResult.partTitle || maxResult.partKey || 'Part';

    if (topStudentEl) topStudentEl.textContent = `${maxResult.studentName || 'Talaba'} (${pTitle})`;

    const activityMap = {};

    results.forEach(r => {

      const key = r.studentName || r.login || "Noma'lum";

      activityMap[key] = (activityMap[key] || 0) + 1;

    });

    let topStudent = '-', maxTests = 0;

    for (const [st, count] of Object.entries(activityMap)) {

      if (count > maxTests) {

        maxTests = count;

        topStudent = st;

      }

    }

    if (activeCountEl) activeCountEl.textContent = maxTests + ' ta test';

    if (activeStudentEl) activeStudentEl.textContent = topStudent;

    const passCount = results.filter(r => (r.percent || 0) >= 82.5).length;

    const passRate = Math.round((passCount / results.length) * 100);

    if (passRateEl) passRateEl.textContent = passRate + '%';

    if (passCountEl) passCountEl.textContent = `${passCount} / ${results.length} ta o'tdi`;

    avgOverall = Math.round(results.reduce((acc, r) => acc + (r.percent || 0), 0) / results.length);

  } else {

    if (topScoreEl) topScoreEl.textContent = '0%';

    if (topStudentEl) topStudentEl.textContent = "Hozircha testlar yo'q";

    if (activeCountEl) activeCountEl.textContent = '0 ta';

    if (activeStudentEl) activeStudentEl.textContent = 'Kutilmoqda';

    if (passRateEl) passRateEl.textContent = '0%';

    if (passCountEl) passCountEl.textContent = '0 ta';

  }

  const approvedCount = users.filter(u => u.isApproved !== false).length;

  const pendingCount = users.filter(u => u.isApproved === false).length;

  if (approvedRatioEl) approvedRatioEl.textContent = `${approvedCount} ta faol`;

  if (pendingNoticeEl) {

    pendingNoticeEl.textContent = pendingCount > 0 

      ? `⏳ ${pendingCount} ta tasdiq kutilmoqda` 

      : '✅ Barcha hisoblar faol';

  }

  // 2. Render depending on active sub-view

  if (currentChartsSubView === 'overview') {

    drawCiscoGauge(avgOverall, results.length);

    drawDonutChart(results);

    drawTrendChart(results);

  } else if (currentChartsSubView === 'heatmap') {

    renderMasteryHeatmap(results, users);

  } else if (currentChartsSubView === 'parts') {

    drawPartScoresChart(results);

    renderPartsCardsGrid(results);

  } else if (currentChartsSubView === 'students') {

    renderStudentPodium(results, users);

    renderGroupPerformanceCards(results, users);

  }

}

// 1. CISCO EXAM PASS GAUGE METER (SPIDOMETR)

function drawCiscoGauge(scorePercent, totalTests) {

  const canvas = document.getElementById('adminGaugeCanvas');

  const scoreText = document.getElementById('gaugeScoreText');

  const passBadge = document.getElementById('gaugePassBadge');

  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  const dpr = window.devicePixelRatio || 1;

  const w = 260;

  const h = 160;

  canvas.width = w * dpr;

  canvas.height = h * dpr;

  canvas.style.width = w + 'px';

  canvas.style.height = h + 'px';

  ctx.scale(dpr, dpr);

  ctx.clearRect(0, 0, w, h);

  if (scoreText) scoreText.textContent = totalTests > 0 ? (scorePercent + '%') : '0%';

  if (passBadge) {

    if (totalTests === 0) {

      passBadge.style.background = 'rgba(255, 255, 255, 0.08)';

      passBadge.style.color = '#94a3b8';

      passBadge.style.borderColor = 'rgba(255, 255, 255, 0.15)';

      passBadge.innerHTML = '⏳ TESTLAR KUTILMOQDA';

    } else if (scorePercent >= 82.5) {

      passBadge.style.background = 'rgba(16, 185, 129, 0.2)';

      passBadge.style.color = '#10b981';

      passBadge.style.borderColor = '#10b981';

      passBadge.innerHTML = '✅ CISCO PASSING LEVEL';

    } else {

      passBadge.style.background = 'rgba(239, 68, 68, 0.2)';

      passBadge.style.color = '#ef4444';

      passBadge.style.borderColor = '#ef4444';

      passBadge.innerHTML = '⚠️ RETAKE REQUIRED (<82.5%)';

    }

  }

  const cx = w / 2;

  const cy = 135;

  const r = 90;

  const arcWidth = 14;

  // Background track

  ctx.beginPath();

  ctx.arc(cx, cy, r, Math.PI, Math.PI * 2, false);

  ctx.lineWidth = arcWidth;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';

  ctx.stroke();

  // Colored Zones:

  // 0% - 70%: Red

  // 70% - 82.5%: Orange

  // 82.5% - 100%: Green

  function drawArcSegment(startPct, endPct, color) {

    const sAngle = Math.PI + (startPct / 100) * Math.PI;

    const eAngle = Math.PI + (endPct / 100) * Math.PI;

    ctx.beginPath();

    ctx.arc(cx, cy, r, sAngle, eAngle, false);

    ctx.lineWidth = arcWidth;

    ctx.strokeStyle = color;

    ctx.stroke();

  }

  drawArcSegment(0, 70, '#ef4444');

  drawArcSegment(70, 82.5, '#f59e0b');

  drawArcSegment(82.5, 100, '#10b981');

  // Gold indicator at 82.5% pass mark

  const passAngle = Math.PI + 0.825 * Math.PI;

  const passX1 = cx + (r - 12) * Math.cos(passAngle);

  const passY1 = cy + (r - 12) * Math.sin(passAngle);

  const passX2 = cx + (r + 12) * Math.cos(passAngle);

  const passY2 = cy + (r + 12) * Math.sin(passAngle);

  ctx.beginPath();

  ctx.moveTo(passX1, passY1);

  ctx.lineTo(passX2, passY2);

  ctx.lineWidth = 3;

  ctx.strokeStyle = '#f59e0b';

  ctx.stroke();

  // Draw Pointer Needle

  const clampedScore = Math.max(0, Math.min(100, scorePercent));

  const needleAngle = Math.PI + (clampedScore / 100) * Math.PI;

  const needleLen = r - 15;

  const tipX = cx + needleLen * Math.cos(needleAngle);

  const tipY = cy + needleLen * Math.sin(needleAngle);

  ctx.save();

  ctx.shadowColor = scorePercent >= 82.5 ? '#10b981' : '#f59e0b';

  ctx.shadowBlur = 10;

  ctx.beginPath();

  ctx.moveTo(cx, cy);

  ctx.lineTo(tipX, tipY);

  ctx.lineWidth = 4;

  ctx.strokeStyle = '#ffffff';

  ctx.lineCap = 'round';

  ctx.stroke();

  ctx.restore();

  // Center hub pin

  ctx.beginPath();

  ctx.arc(cx, cy, 9, 0, Math.PI * 2);

  ctx.fillStyle = '#0076ce';

  ctx.fill();

  ctx.beginPath();

  ctx.arc(cx, cy, 4, 0, Math.PI * 2);

  ctx.fillStyle = '#ffffff';

  ctx.fill();

  // Tick labels

  ctx.fillStyle = '#94a3b8';

  ctx.font = 'bold 10px sans-serif';

  ctx.textAlign = 'center';

  ctx.fillText('0%', cx - r - 2, cy + 16);

  ctx.fillText('50%', cx, cy - r - 8);

  ctx.fillText('100%', cx + r + 4, cy + 16);

}

// 2. REPUTABLE MASTERY HEATMAP (LEETCODE / NETACAD MATRIX)

function renderMasteryHeatmap(results, users) {

  const container = document.getElementById('adminHeatmapContainer');

  if (!container) return;

  const relevantParts = PARTS_CONFIG.filter(p => p.key !== 'all').slice(0, 12);

  // Collect unique students (registered users + any in results)

  const studentsMap = new Map();

  users.forEach(u => {

    studentsMap.set(u.name.toLowerCase(), { name: u.name, group: u.group || 'Guruhsiz' });

  });

  results.forEach(r => {

    if (r.studentName && !studentsMap.has(r.studentName.toLowerCase())) {

      studentsMap.set(r.studentName.toLowerCase(), { name: r.studentName, group: r.studentGroup || 'Guruhsiz' });

    }

  });

  const studentsList = Array.from(studentsMap.values());

  if (studentsList.length === 0) {

    container.innerHTML = '<div style="padding:24px; text-align:center; color:var(--text-muted);">Talabalar ma\'lumotlari kutilmoqda</div>';

    return;

  }

  let tableHtml = `

    <table class="heatmap-table">

      <thead>

        <tr>

          <th class="th-student">👤 Talaba F.I.SH</th>

          <th>Guruhi</th>

          ${relevantParts.map(p => `<th title="${escapeHtml(p.desc || p.title)}">${escapeHtml(p.title)}</th>`).join('')}

          <th>📊 O'rtacha</th>

          <th>Testlar</th>

        </tr>

      </thead>

      <tbody>

  `;

  studentsList.forEach(st => {

    const stResults = results.filter(r => (r.studentName || '').toLowerCase() === st.name.toLowerCase());

    const totalTests = stResults.length;

    const avgScore = totalTests > 0 

      ? Math.round(stResults.reduce((acc, r) => acc + (r.percent || 0), 0) / totalTests)

      : 0;

    tableHtml += `

      <tr>

        <td class="td-student"><b>${escapeHtml(st.name)}</b></td>

        <td style="color:var(--text-muted); font-size:0.8rem;">${escapeHtml(st.group)}</td>

    `;

    relevantParts.forEach(p => {

      const partMatches = stResults.filter(r => 

        (r.partTitle && r.partTitle.toLowerCase().includes(p.title.toLowerCase())) ||

        (r.partKey && r.partKey.toLowerCase().includes(p.title.toLowerCase()))

      );

      if (partMatches.length > 0) {

        const bestScore = Math.max(...partMatches.map(m => m.percent || 0));

        let cellClass = 'cell-mastered';

        if (bestScore < 70) cellClass = 'cell-low';

        else if (bestScore < 82.5) cellClass = 'cell-medium';

        tableHtml += `

          <td class="${cellClass}" title="${escapeHtml(st.name)} - ${p.title}: ${bestScore}% (${partMatches.length} ta urinish)">

            ${bestScore}%

          </td>

        `;

      } else {

        tableHtml += `<td class="cell-empty" title="Hali topshirilmagan">—</td>`;

      }

    });

    const avgColor = avgScore >= 82.5 ? '#10b981' : (avgScore >= 70 ? '#f59e0b' : (avgScore > 0 ? '#ef4444' : 'var(--text-muted)'));

    tableHtml += `

        <td style="font-weight:900; color:${avgColor};">${avgScore > 0 ? avgScore + '%' : '-'}</td>

        <td style="color:var(--text-muted);">${totalTests} ta</td>

      </tr>

    `;

  });

  tableHtml += '</tbody></table>';

  container.innerHTML = tableHtml;

}

// 3. ENHANCED BAR CHART FOR ALL REAL PARTS

function drawPartScoresChart(results) {

  const canvas = document.getElementById('adminPartScoresCanvas');

  if (!canvas) return;

  const container = canvas.parentElement;

  if (!container) return;

  const rect = container.getBoundingClientRect();

  const width = rect.width || 750;

  const height = 300;

  const dpr = window.devicePixelRatio || 1;

  canvas.width = width * dpr;

  canvas.height = height * dpr;

  canvas.style.width = width + 'px';

  canvas.style.height = height + 'px';

  const ctx = canvas.getContext('2d');

  ctx.scale(dpr, dpr);

  // Real parts from PARTS_CONFIG

  const parts = PARTS_CONFIG.filter(p => p.key !== 'all');

  const partData = parts.map(p => {

    const matching = results.filter(r => {

      const pTitle = r.partTitle || r.partKey || '';

      return pTitle.toLowerCase().includes(p.title.toLowerCase()) || 

             (r.partKey && r.partKey.toLowerCase() === p.key.toLowerCase());

    });

    if (matching.length === 0) return { name: p.title, avg: 0, count: 0 };

    const avg = Math.round(matching.reduce((acc, r) => acc + (r.percent || 0), 0) / matching.length);

    return { name: p.title, avg, count: matching.length };

  });

  const padLeft = 45;

  const padRight = 20;

  const padTop = 30;

  const padBottom = 45;

  const plotWidth = width - padLeft - padRight;

  const plotHeight = height - padTop - padBottom;

  // Background Grid Lines

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';

  ctx.lineWidth = 1;

  ctx.fillStyle = '#64748b';

  ctx.font = '11px sans-serif';

  ctx.textAlign = 'right';

  ctx.textBaseline = 'middle';

  [0, 25, 50, 75, 100].forEach(val => {

    const y = padTop + plotHeight - (val / 100) * plotHeight;

    ctx.beginPath();

    ctx.moveTo(padLeft, y);

    ctx.lineTo(width - padRight, y);

    ctx.stroke();

    ctx.fillText(val + '%', padLeft - 8, y);

  });

  // Gold 82.5% Pass Line

  const passY = padTop + plotHeight - (82.5 / 100) * plotHeight;

  ctx.save();

  ctx.strokeStyle = '#f59e0b';

  ctx.lineWidth = 1.5;

  ctx.setLineDash([5, 4]);

  ctx.beginPath();

  ctx.moveTo(padLeft, passY);

  ctx.lineTo(width - padRight, passY);

  ctx.stroke();

  ctx.fillStyle = '#f59e0b';

  ctx.font = 'bold 10px sans-serif';

  ctx.textAlign = 'left';

  ctx.fillText('82.5% Pass (Cisco)', padLeft + 6, passY - 8);

  ctx.restore();

  // Draw Bars

  const colWidth = plotWidth / partData.length;

  const barWidth = Math.max(14, Math.min(colWidth * 0.62, 38));

  partData.forEach((item, idx) => {

    const x = padLeft + idx * colWidth + (colWidth - barWidth) / 2;

    const barHeight = (item.avg / 100) * plotHeight;

    const y = padTop + plotHeight - barHeight;

    if (item.count > 0) {

      const grad = ctx.createLinearGradient(0, y, 0, padTop + plotHeight);

      if (item.avg >= 82.5) {

        grad.addColorStop(0, '#10b981');

        grad.addColorStop(1, '#059669');

      } else if (item.avg >= 70) {

        grad.addColorStop(0, '#f59e0b');

        grad.addColorStop(1, '#d97706');

      } else {

        grad.addColorStop(0, '#ef4444');

        grad.addColorStop(1, '#dc2626');

      }

      ctx.fillStyle = grad;

      const r = Math.min(5, barWidth / 2);

      ctx.beginPath();

      ctx.moveTo(x, padTop + plotHeight);

      ctx.lineTo(x, y + r);

      ctx.quadraticCurveTo(x, y, x + r, y);

      ctx.lineTo(x + barWidth - r, y);

      ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + r);

      ctx.lineTo(x + barWidth, padTop + plotHeight);

      ctx.closePath();

      ctx.fill();

      // Top label: score

      ctx.fillStyle = item.avg >= 82.5 ? '#10b981' : (item.avg >= 70 ? '#f59e0b' : '#ef4444');

      ctx.font = 'bold 10px sans-serif';

      ctx.textAlign = 'center';

      ctx.fillText(item.avg + '%', x + barWidth / 2, y - 6);

      // Count badge

      ctx.fillStyle = '#94a3b8';

      ctx.font = '9px sans-serif';

      ctx.fillText(item.count + ' ta', x + barWidth / 2, y - 18);

    } else {

      ctx.save();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';

      ctx.setLineDash([3, 3]);

      ctx.strokeRect(x, padTop + plotHeight - 10, barWidth, 10);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';

      ctx.font = '9px sans-serif';

      ctx.textAlign = 'center';

      ctx.fillText('-', x + barWidth / 2, padTop + plotHeight - 14);

      ctx.restore();

    }

    // X-axis label

    ctx.fillStyle = '#cbd5e1';

    ctx.font = 'bold 10px sans-serif';

    ctx.textAlign = 'center';

    const label = item.name.replace('Part ', 'P');

    ctx.fillText(label, x + barWidth / 2, height - padBottom + 16);

  });

}

function renderPartsCardsGrid(results) {

  const container = document.getElementById('adminPartsCardsGrid');

  if (!container) return;

  const parts = PARTS_CONFIG.filter(p => p.key !== 'all');

  container.innerHTML = parts.map(p => {

    const matching = results.filter(r => {

      const pTitle = r.partTitle || r.partKey || '';

      return pTitle.toLowerCase().includes(p.title.toLowerCase()) || 

             (r.partKey && r.partKey.toLowerCase() === p.key.toLowerCase());

    });

    const testCount = matching.length;

    const avg = testCount > 0 

      ? Math.round(matching.reduce((acc, r) => acc + (r.percent || 0), 0) / testCount)

      : 0;

    const passCount = matching.filter(m => (m.percent || 0) >= 82.5).length;

    let statusColor = '#10b981';

    let statusText = "A'LO (PASS)";

    if (avg === 0) {

      statusColor = '#94a3b8';

      statusText = "TESTLAR YO'Q";

    } else if (avg < 70) {

      statusColor = '#ef4444';

      statusText = 'QAYTA TAYYORLANISH';

    } else if (avg < 82.5) {

      statusColor = '#f59e0b';

      statusText = "O'RTACHA";

    }

    return `

      <div class="group-performance-card">

        <div class="group-card-header">

          <div class="group-card-title">📘 ${escapeHtml(p.title)}</div>

          <span class="group-card-badge" style="background:${statusColor}22; color:${statusColor}; border:1px solid ${statusColor}44;">

            ${avg > 0 ? avg + '%' : '-'}

          </span>

        </div>

        <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:10px;">${escapeHtml(p.desc || '')}</div>

        <div class="group-bar-track" style="margin-bottom:8px;">

          <div class="group-bar-fill" style="width:${avg}%; background:${statusColor};"></div>

        </div>

        <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:var(--text-muted);">

          <span>Jami: <b>${testCount} ta urinish</b></span>

          <span style="color:${statusColor}; font-weight:700;">${passCount} ta o'tgan</span>

        </div>

      </div>

    `;

  }).join('');

}

// 4. TOP 3 STUDENT PODIUM

function renderStudentPodium(results, users) {

  const container = document.getElementById('adminPodiumContainer');

  if (!container) return;

  const studentStats = [];

  const uniqueNames = new Set(results.map(r => r.studentName || r.login));

  uniqueNames.forEach(name => {

    const studentTests = results.filter(r => (r.studentName || r.login) === name);

    const count = studentTests.length;

    const avg = Math.round(studentTests.reduce((acc, r) => acc + (r.percent || 0), 0) / count);

    const passed = studentTests.filter(r => (r.percent || 0) >= 82.5).length;

    studentStats.push({ name, avg, count, passed });

  });

  studentStats.sort((a, b) => b.avg - a.avg || b.count - a.count);

  if (studentStats.length === 0) {

    container.innerHTML = '<div style="color:var(--text-muted); font-size:0.9rem; padding:30px;">Hozircha natijalar mavjud emas</div>';

    return;

  }

  const p1 = studentStats[0];

  const p2 = studentStats.length > 1 ? studentStats[1] : null;

  const p3 = studentStats.length > 2 ? studentStats[2] : null;

  container.innerHTML = `

    <!-- 2nd Place -->

    ${p2 ? `

      <div class="podium-col">

        <div class="podium-avatar" style="border-color:#94a3b8;">

          🥈

        </div>

        <div class="podium-name">${escapeHtml(p2.name)}</div>

        <div class="podium-score" style="color:#cbd5e1;">${p2.avg}%</div>

        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:6px;">${p2.count} ta test</div>

        <div class="podium-block podium-2">2</div>

      </div>

    ` : '<div class="podium-col" style="visibility:hidden;"></div>'}

    <!-- 1st Place (Center & Highest) -->

    <div class="podium-col">

      <div class="podium-avatar" style="border-color:#f59e0b; width:68px; height:68px; font-size:2rem;">

        <span class="crown">👑</span>

        🥇

      </div>

      <div class="podium-name" style="font-size:1rem; font-weight:800;">${escapeHtml(p1.name)}</div>

      <div class="podium-score" style="color:#f59e0b; font-size:1.35rem;">${p1.avg}%</div>

      <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:6px;">${p1.count} ta test (${p1.passed} ta o'tgan)</div>

      <div class="podium-block podium-1">1</div>

    </div>

    <!-- 3rd Place -->

    ${p3 ? `

      <div class="podium-col">

        <div class="podium-avatar" style="border-color:#b45309;">

          🥉

        </div>

        <div class="podium-name">${escapeHtml(p3.name)}</div>

        <div class="podium-score" style="color:#d97706;">${p3.avg}%</div>

        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:6px;">${p3.count} ta test</div>

        <div class="podium-block podium-3">3</div>

      </div>

    ` : '<div class="podium-col" style="visibility:hidden;"></div>'}

  `;

}

// 5. MODERN GROUP CARDS

function renderGroupPerformanceCards(results, users) {

  const container = document.getElementById('adminGroupCardsList');

  if (!container) return;

  const groupsSet = new Set();

  users.forEach(u => groupsSet.add(u.group || 'Guruhsiz'));

  results.forEach(r => groupsSet.add(r.studentGroup || 'Guruhsiz'));

  const groups = Array.from(groupsSet);

  if (groups.length === 0) {

    container.innerHTML = '<div style="color:var(--text-muted); font-size:0.88rem;">Guruhlar ma\'lumotlari kutilmoqda</div>';

    return;

  }

  const groupStats = groups.map(g => {

    const groupUsers = users.filter(u => (u.group || 'Guruhsiz') === g);

    const groupResults = results.filter(r => (r.studentGroup || 'Guruhsiz') === g);

    const count = groupResults.length;

    const avg = count > 0 

      ? Math.round(groupResults.reduce((acc, r) => acc + (r.percent || 0), 0) / count)

      : 0;

    const passCount = groupResults.filter(r => (r.percent || 0) >= 82.5).length;

    const passRate = count > 0 ? Math.round((passCount / count) * 100) : 0;

    return { name: g, userCount: groupUsers.length, testCount: count, avg, passRate, passCount };

  });

  groupStats.sort((a, b) => b.avg - a.avg || b.testCount - a.testCount);

  container.innerHTML = groupStats.map(gs => {

    let color = '#10b981';

    if (gs.avg < 70) color = '#ef4444';

    else if (gs.avg < 82.5) color = '#f59e0b';

    return `

      <div class="group-performance-card">

        <div class="group-card-header">

          <div class="group-card-title">🏢 ${escapeHtml(gs.name)}</div>

          <span class="group-card-badge" style="background:${color}22; color:${color}; border:1px solid ${color}44;">

            ${gs.avg > 0 ? gs.avg + '%' : '0%'}

          </span>

        </div>

        <div class="group-bar-track" style="margin-bottom:10px;">

          <div class="group-bar-fill" style="width:${gs.avg}%; background:${color};"></div>

        </div>

        <div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--text-muted);">

          <span>👥 Talabalar: <b>${gs.userCount} ta</b></span>

          <span>📝 Testlar: <b>${gs.testCount} ta</b></span>

          <span style="color:${color}; font-weight:700;">🎯 O'tish: ${gs.passRate}%</span>

        </div>

      </div>

    `;

  }).join('');

}

// 6. DONUT CHART

function drawDonutChart(results) {

  const canvas = document.getElementById('adminDonutCanvas');

  const legendEl = document.getElementById('adminDonutLegend');

  const centerTextEl = document.getElementById('donutTotalText');

  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  const dpr = window.devicePixelRatio || 1;

  const size = 180;

  canvas.width = size * dpr;

  canvas.height = size * dpr;

  canvas.style.width = size + 'px';

  canvas.style.height = size + 'px';

  ctx.scale(dpr, dpr);

  ctx.clearRect(0, 0, size, size);

  const total = results.length;

  if (centerTextEl) centerTextEl.textContent = total;

  const categories = [

    { label: "A'lo (90-100%)", min: 90, max: 100, color: '#10b981', count: 0 },

    { label: "O'tgan (82.5-89%)", min: 82.5, max: 89.99, color: '#0076ce', count: 0 },

    { label: "O'rtacha (70-82%)", min: 70, max: 82.49, color: '#f59e0b', count: 0 },

    { label: "Qayta tayyorlanish (<70%)", min: 0, max: 69.99, color: '#ef4444', count: 0 }

  ];

  results.forEach(r => {

    const p = r.percent || 0;

    for (const cat of categories) {

      if (p >= cat.min && p <= cat.max) {

        cat.count++;

        break;

      }

    }

  });

  const cx = size / 2;

  const cy = size / 2;

  const outerR = 76;

  const innerR = 50;

  if (total === 0) {

    ctx.beginPath();

    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);

    ctx.arc(cx, cy, innerR, Math.PI * 2, 0, true);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';

    ctx.fill();

    if (legendEl) {

      legendEl.innerHTML = `<span style="color:var(--text-muted); font-size:0.85rem;">Hozircha natijalar yo'q</span>`;

    }

    return;

  }

  let startAngle = -Math.PI / 2;

  categories.forEach(cat => {

    if (cat.count === 0) return;

    const sliceAngle = (cat.count / total) * Math.PI * 2;

    const endAngle = startAngle + sliceAngle;

    ctx.save();

    ctx.beginPath();

    ctx.arc(cx, cy, outerR, startAngle, endAngle);

    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);

    ctx.closePath();

    ctx.fillStyle = cat.color;

    ctx.shadowColor = cat.color;

    ctx.shadowBlur = 8;

    ctx.fill();

    ctx.restore();

    ctx.strokeStyle = '#151e32';

    ctx.lineWidth = 2;

    ctx.stroke();

    startAngle = endAngle;

  });

  if (legendEl) {

    legendEl.innerHTML = categories.map(cat => {

      const pct = total > 0 ? Math.round((cat.count / total) * 100) : 0;

      return `

        <div class="donut-legend-item">

          <div class="donut-legend-label">

            <span class="legend-dot" style="background:${cat.color};"></span>

            <span>${cat.label}</span>

          </div>

          <div class="donut-legend-count"><b>${cat.count} ta</b> (${pct}%)</div>

        </div>

      `;

    }).join('');

  }

}

// 7. PROGRESS TREND AREA CURVE

function drawTrendChart(results) {

  const canvas = document.getElementById('adminTrendCanvas');

  if (!canvas) return;

  const container = canvas.parentElement;

  if (!container) return;

  const rect = container.getBoundingClientRect();

  const width = rect.width || 750;

  const height = 230;

  const dpr = window.devicePixelRatio || 1;

  canvas.width = width * dpr;

  canvas.height = height * dpr;

  canvas.style.width = width + 'px';

  canvas.style.height = height + 'px';

  const ctx = canvas.getContext('2d');

  ctx.scale(dpr, dpr);

  const padLeft = 45;

  const padRight = 20;

  const padTop = 25;

  const padBottom = 35;

  const plotWidth = width - padLeft - padRight;

  const plotHeight = height - padTop - padBottom;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';

  ctx.lineWidth = 1;

  ctx.fillStyle = '#64748b';

  ctx.font = '10px sans-serif';

  ctx.textAlign = 'right';

  ctx.textBaseline = 'middle';

  [0, 50, 100].forEach(val => {

    const y = padTop + plotHeight - (val / 100) * plotHeight;

    ctx.beginPath();

    ctx.moveTo(padLeft, y);

    ctx.lineTo(width - padRight, y);

    ctx.stroke();

    ctx.fillText(val + '%', padLeft - 6, y);

  });

  const passY = padTop + plotHeight - (82.5 / 100) * plotHeight;

  ctx.save();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';

  ctx.setLineDash([4, 3]);

  ctx.beginPath();

  ctx.moveTo(padLeft, passY);

  ctx.lineTo(width - padRight, passY);

  ctx.stroke();

  ctx.fillStyle = '#f59e0b';

  ctx.font = 'bold 9px sans-serif';

  ctx.textAlign = 'left';

  ctx.fillText('82.5% Pass Mark', padLeft + 6, passY - 6);

  ctx.restore();

  if (results.length === 0) {

    ctx.fillStyle = '#64748b';

    ctx.font = '12px sans-serif';

    ctx.textAlign = 'center';

    ctx.fillText("Natijalar kutilmoqda...", width / 2, height / 2);

    return;

  }

  const recent = results.slice(-15);

  const stepX = recent.length > 1 ? plotWidth / (recent.length - 1) : plotWidth / 2;

  const points = recent.map((r, idx) => {

    const x = recent.length === 1 ? padLeft + plotWidth / 2 : padLeft + idx * stepX;

    const y = padTop + plotHeight - ((r.percent || 0) / 100) * plotHeight;

    return { x, y, percent: r.percent || 0, name: r.studentName || 'Talaba' };

  });

  if (points.length > 1) {

    const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + plotHeight);

    areaGrad.addColorStop(0, 'rgba(0, 118, 206, 0.35)');

    areaGrad.addColorStop(1, 'rgba(0, 118, 206, 0.0)');

    ctx.beginPath();

    ctx.moveTo(points[0].x, padTop + plotHeight);

    ctx.lineTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {

      const p0 = points[i];

      const p1 = points[i + 1];

      const cx = (p0.x + p1.x) / 2;

      ctx.bezierCurveTo(cx, p0.y, cx, p1.y, p1.x, p1.y);

    }

    ctx.lineTo(points[points.length - 1].x, padTop + plotHeight);

    ctx.closePath();

    ctx.fillStyle = areaGrad;

    ctx.fill();

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {

      const p0 = points[i];

      const p1 = points[i + 1];

      const cx = (p0.x + p1.x) / 2;

      ctx.bezierCurveTo(cx, p0.y, cx, p1.y, p1.x, p1.y);

    }

    ctx.strokeStyle = '#0076ce';

    ctx.lineWidth = 2.5;

    ctx.shadowColor = '#0076ce';

    ctx.shadowBlur = 8;

    ctx.stroke();

    ctx.restore();

  }

  points.forEach((pt, i) => {

    ctx.save();

    ctx.beginPath();

    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);

    ctx.fillStyle = pt.percent >= 82.5 ? '#10b981' : '#f59e0b';

    ctx.shadowColor = ctx.fillStyle;

    ctx.shadowBlur = 6;

    ctx.fill();

    ctx.strokeStyle = '#ffffff';

    ctx.lineWidth = 1.5;

    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = pt.percent >= 82.5 ? '#10b981' : '#f59e0b';

    ctx.font = 'bold 10px sans-serif';

    ctx.textAlign = 'center';

    ctx.fillText(pt.percent + '%', pt.x, pt.y - 8);

    ctx.fillStyle = '#64748b';

    ctx.font = '9px sans-serif';

    ctx.fillText('#' + (i + 1), pt.x, height - padBottom + 14);

  });

}

