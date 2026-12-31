// Conexao com as salas. Quem cria a sala simula a partida e envia fotos; os outros enviam os comandos.
// Com o server.js no ar, tudo passa por ele (WebSocket). Em hospedagem comum, o online.php guarda as salas e a partida corre direto entre os jogadores.
import { criarDireto } from './direto.js';
let modo = null;                                              // 'node' ou 'php', descoberto ao pedir a lista de salas
// relogio que nao dorme quando a aba fica escondida
const relogio = (() => { let w = null, n = 0; const f = new Map(); try { const u = URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])'])); w = new Worker(u); w.onmessage = e => { const g = f.get(e.data); f.delete(e.data); g?.(); }; w.onerror = () => { w = null; for (const g of f.values()) setTimeout(g, 500); f.clear(); }; } catch { w = null; } return { em(ms, g){ if (!w) return { t: setTimeout(g, ms) }; f.set(++n, g); w.postMessage([n, ms]); return { n }; }, tira(x){ if (!x) return; if (x.t) clearTimeout(x.t); else f.delete(x.n); } }; })();
const vivas = new Set(); addEventListener('pagehide', () => { for (const t of vivas) t.despede(); });
// mesma cara de um WebSocket, feita de pedidos curtos ao online.php
class Tomada {
  constructor(ritmo, leva){ this.readyState = 0; this.ritmo = ritmo; this.junto = leva; this.fila = []; this.lote = 0; this.visto = 0; this.falhas = 0; this.id = null; this.indo = false; this.ultima = -1e9; vivas.add(this); this.ir(); }
  send(t){ if (this.readyState === 1){ this.fila.push(t); this.agita(); } }
  agita(ms = 25){ if (this.readyState > 1) return; if (this.indo){ this.logo = true; return; } relogio.tira(this.t); this.t = relogio.em(ms, () => this.ir()); }
  async ir(){
    if (this.readyState > 1 || this.indo) return; this.indo = true; this.logo = false; this.ultima = performance.now(); if (!this.pend && this.id){ const m = [...this.fila.splice(0, 40), ...(this.junto?.() || []).map(o => JSON.stringify(o))]; this.pend = { c: this.id, b: ++this.lote, m }; }
    let j = null; try { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch('online.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this.id ? { ...this.pend, a: this.visto } : {}), cache: 'no-store', signal: c.signal }); j = await r.json(); } finally { clearTimeout(t); } } catch { j = null; }
    this.indo = false; if (this.readyState > 1) return; if (!j){ if (++this.falhas >= 5) return this.cai(); this.t = relogio.em(700*this.falhas, () => this.ir()); return; } this.falhas = 0; if (j.fora) return this.cai(); this.pend = null;
    if (!this.id){ this.id = j.c; this.readyState = 1; this.onopen?.(); } for (const [n, m] of j.m || []) if (n > this.visto){ this.visto = n; this.onmessage?.({ data: m }); if (this.readyState > 1) return; }
    const r = this.ritmo(); this.t = relogio.em(this.logo || this.fila.length ? 25 : Math.max(20, r - (performance.now() - this.ultima)), () => this.ir());
  }
  cai(){ if (this.readyState === 3) return; this.readyState = 3; relogio.tira(this.t); vivas.delete(this); this.onclose?.(); }
  despede(){ if (this.id && this.readyState === 1) navigator.sendBeacon?.('online.php', new Blob([JSON.stringify({ c: this.id, sair: 1 })], { type: 'application/json' })); }
  close(){ if (this.readyState > 1) return; this.despede(); this.cai(); }
}
export const conectar = (ritmo, leva) => modo === 'php' ? new Tomada(ritmo, leva) : new WebSocket(new URL('./', location.href).href.replace(/^http/, 'ws'));
export function criarRede(ao){
  let ws = null, pede = null; const direto = criarDireto({ envia: o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }, recebe: m => chega(m), agita: () => ws?.agita?.() });
  const ritmo = () => direto.peloSite ? 110 : direto.ligando ? 500 : direto.jogando ? 4000 : 1000;
  function chega(m){
    if (m.t === 'de'){ if (m.m && typeof m.m === 'object') chega({ ...m.m, vaga: m.v }); return; } if (m.t === 'rtc') return direto.rtc(m);
    if (modo === 'php'){ if (m.t === 'sala') direto.sala(m); else if (m.t === 'comecar') direto.comecou(m); else if (m.t === 'voltar') direto.parou(); else if (m.t === 'fechou') direto.fechar(); }
    ({ sala: ao.sala, erro: x => ao.erro(x.msg, x.senha), comecar: ao.comecar, vai: ao.vai, q: ao.foto, in: ao.comando, pronto: ao.pronto, saiu: ao.saiu, voltar: ao.voltar, fechou: ao.fechou })[m.t]?.(m);
  }
  function manda(o){ if (ws?.readyState !== 1) return; if (modo === 'php'){ if (direto.manda(o)) return; if (o.t === 'voltar') direto.parou(); } ws.send(JSON.stringify(o)); }
  function abrir(primeira){
    if (ws?.readyState === 1){ manda(primeira); return; } pede = primeira; if (ws?.readyState === 0) return;
    try { ws = conectar(ritmo, () => direto.leva()); } catch { return ao.erro('Não consegui falar com o servidor.'); } const este = ws; let abriu = false;
    ws.onopen = () => { abriu = true; if (pede) manda(pede); pede = null; };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (este === ws && m) try { chega(m); } catch (x){ console.error(x); } };
    ws.onclose = () => { if (este !== ws) return; ws = null; direto.fechar(); abriu ? ao.caiu() : ao.erro('Não consegui falar com o servidor.'); };
  }
  const pergunta = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(u, { signal: c.signal, cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j?.online ? j.salas : null; } catch { return c.signal.aborted ? undefined : null; } finally { clearTimeout(t); } };
  return {
    abrir, manda, get atraso(){ return modo === 'php' && direto.peloSite ? 0.42 : 0.11; }, get direta(){ return modo === 'php' ? !direto.peloSite && !direto.ligando : null; }, get modo(){ return modo; },
    fechar(){ const w = ws; ws = null; direto.fechar(); w?.close(); },
    async salas(resta = 2){ let demorou = false; for (const m of modo ? [modo] : ['node', 'php']){ const s = await pergunta(m === 'node' ? 'salas' : 'online.php?salas=1&v=' + Date.now()); if (s){ modo = m; return s; } if (s === undefined) demorou = true; } return demorou && resta > 0 ? this.salas(resta - 1) : null; }
  };
}
