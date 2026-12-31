// Ligacao direta entre os navegadores (WebRTC) para hospedagem comum: quem criou a sala se liga a cada convidado e a partida nao passa pelo site.
// Se a internet de alguem nao permitir, a partida dele segue pelo proprio site, com menos quadros por segundo.
const ACHAR = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }], RTC = globalThis.RTCPeerConnection;
const junta = (a, b) => ({ ...b, k: a.k || b.k, f: b.k ? b.f : a.k ? a.f : b.f, p: a.p || b.p, l: a.l || b.l, d: a.d || b.d, o: b.o ?? a.o });
export function criarDireto({ envia, recebe, agita }){
  const pares = new Map(); let sala = null, jogando = false, foto = null, comando = null;
  const aberto = n => pares.get(n)?.dc?.readyState === 'open', convidados = () => sala ? sala.gente.filter(g => !g.dono) : [];
  function larga(n){ const p = pares.get(n); if (!p) return; pares.delete(n); clearTimeout(p.t); p.dc?.close(); p.pc.close(); }
  function novo(n, vezes = 0){
    larga(n); const pc = new RTC({ iceServers: ACHAR }), p = { pc, dc: null, vezes, t: 0 }; pares.set(n, p);
    pc.onconnectionstatechange = () => { if (pares.get(n) !== p) return; if (pc.connectionState === 'failed'){ larga(n); agita(); if (sala?.dono && p.vezes < 2) setTimeout(() => { if (sala?.dono && !pares.has(n) && convidados().some(g => g.n === n)) oferecer(n, p.vezes + 1); }, 1500); } }; return p;
  }
  function canal(p, n, dc){ p.dc = dc; dc.onopen = agita; dc.onclose = () => { if (pares.get(n) === p) agita(); }; dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return; if (sala?.dono){ const g = sala.gente.find(x => x.n === n); if (g && (m.t === 'in' || m.t === 'pronto')) recebe({ ...m, vaga: g.vaga }); } else if (m.t === 'q' || m.t === 'vai') recebe(m); }; }
  // espera os caminhos possiveis ficarem prontos, para mandar tudo num recado so
  const completo = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2200); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete'){ clearTimeout(t); r(); } }); });
  const recado = async (p, n) => { await completo(p.pc); if (pares.get(n) === p) envia({ t: 'rtc', para: n, d: btoa(JSON.stringify(p.pc.localDescription)) }); };
  async function oferecer(n, vezes){ if (!RTC) return; try { const p = novo(n, vezes); canal(p, n, p.pc.createDataChannel('jogo')); await p.pc.setLocalDescription(await p.pc.createOffer()); await recado(p, n); } catch { larga(n); } }
  async function rtc(m){ if (!RTC || !sala) return; try { const d = JSON.parse(atob(m.d)); if (sala.dono){ if (d.type === 'answer') await pares.get(m.de)?.pc.setRemoteDescription(d); } else if (d.type === 'offer' && m.de === 0){ const p = novo(0); p.pc.ondatachannel = e => canal(p, 0, e.channel); await p.pc.setRemoteDescription(d); await p.pc.setLocalDescription(await p.pc.createAnswer()); await recado(p, 0); } } catch (e){ console.warn('ligação direta:', e.message); } }
  return {
    rtc, sala(s){ sala = s; jogando = !!s.jogando; if (!s.dono) return; const l = convidados(); for (const n of [...pares.keys()]) if (!l.some(g => g.n === n)) larga(n); for (const g of l) if (!pares.has(g.n)) oferecer(g.n, 0); },
    comecou(m){ sala = { ...sala, ...m }; jogando = true; }, parou(){ jogando = false; foto = comando = null; },
    fechar(){ for (const n of [...pares.keys()]) larga(n); sala = null; jogando = false; foto = comando = null; },
    // devolve true quando a mensagem ja foi cuidada aqui
    manda(o){
      if (!sala) return false;
      if (sala.dono && (o.t === 'q' || o.t === 'vai')){ const so = []; let txt = null; for (const g of convidados()){ if (aberto(g.n)){ const dc = pares.get(g.n).dc; if (dc.bufferedAmount < 262144) dc.send(txt ??= JSON.stringify(o)); } else so.push(g.n); } if (!so.length) return true; if (o.t === 'vai'){ envia({ ...o, so }); return true; } foto = foto ? { ...o, so, e: [...foto.e, ...o.e].slice(-150) } : { ...o, so }; return true; }
      if (!sala.dono && (o.t === 'in' || o.t === 'pronto')){ if (aberto(0)){ pares.get(0).dc.send(JSON.stringify(o)); return true; } if (o.t === 'pronto') return false; comando = comando ? junta(comando, o) : o; return true; }
      return false;
    },
    // o que esperou para ir junto no proximo pedido ao site
    leva(){ const l = [foto, comando].filter(Boolean); foto = comando = null; return l; },
    get peloSite(){ return jogando && !!sala && (sala.dono ? convidados().some(g => !aberto(g.n)) : !aberto(0)); },
    get ligando(){ return !!RTC && !!sala && [...pares.values()].some(p => p.dc?.readyState !== 'open'); }, get jogando(){ return jogando; }
  };
}
