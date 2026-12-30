// Conexao com o servidor de salas. Quem cria a sala simula a partida e envia fotos; os outros enviam os comandos.
export const enderecoWs = () => new URL('./', location.href).href.replace(/^http/, 'ws');
export function criarRede(ao){
  let ws = null, pede = null; const url = enderecoWs;
  function manda(o){ if (ws?.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }
  function abrir(primeira){
    if (ws?.readyState === 1){ manda(primeira); return; } pede = primeira; if (ws?.readyState === 0) return;
    try { ws = new WebSocket(url()); } catch { return ao.erro('Não consegui falar com o servidor.'); } const este = ws; let abriu = false;
    ws.onopen = () => { abriu = true; if (pede) manda(pede); pede = null; };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (este === ws && m) try { ({ sala: ao.sala, erro: x => ao.erro(x.msg, x.senha), comecar: ao.comecar, vai: ao.vai, q: ao.foto, in: ao.comando, pronto: ao.pronto, saiu: ao.saiu, voltar: ao.voltar, fechou: ao.fechou })[m.t]?.(m); } catch (x){ console.error(x); } };
    ws.onclose = () => { if (este !== ws) return; ws = null; abriu ? ao.caiu() : ao.erro('Não consegui falar com o servidor.'); };
  }
  return {
    abrir, manda,
    fechar(){ const w = ws; ws = null; w?.close(); },
    async salas(resta = 2){ const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch('salas', { signal: c.signal, cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j.online ? j.salas : null; } catch { return c.signal.aborted && resta > 0 ? this.salas(resta - 1) : null; } finally { clearTimeout(t); } }
  };
}
