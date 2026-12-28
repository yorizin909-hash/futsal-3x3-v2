import { MARCAS_BR, CLUBES_BR } from './ligabr.js';
import { MARCAS_FAVELA, CLUBES_FAVELA, SIMBOLOS_FAVELA } from './ligafavela.js';
// Identidade das ligas: fonte, logo da liga, patrocinadores e clubes. Todas as marcas e clubes sao ficticios.
export const FONTE = 'LPF';
export const fonte = n => `400 ${n}px ${FONTE}`;
export let logoLPF = null, logoGrande = null;               // logo da liga em cartaz (a que estiver ativa)
export async function carregarMarcas(){
  const f = new FontFace(FONTE, await (await fetch('assets/fonte.woff2')).arrayBuffer(), { sizeAdjust: '92%' });      // Chakra Petch, licenca livre OFL (assets/fonte-licenca.txt)
  await f.load(); document.fonts.add(f);
  const abre = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }; await Promise.all(Object.values(LIGAS).map(async L => { [L.logo, L.logoG] = await Promise.all([abre('assets/' + L.id + '.webp'), abre('assets/' + L.id + '_g.webp')]); })); trocarLiga('lpf');
}
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16)*0.299 + (n >> 8 & 255)*0.587 + (n & 255)*0.114)/255; };
export const contraste = c => lum(c) > 0.55 ? '#0b1220' : '#ffffff';
const TAU = Math.PI*2, P = (g, pts, fecha = true) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (fecha) g.closePath(); }, disco = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

// ---------- patrocinadores: icone em uma caixa de -50 a 50, com cor principal (a) e secundaria (b) ----------
const MARCAS_LPF = [
  { nome: 'ApiceBet', t: [['APICE', 0], ['BET', 1]], fundo: '#0b0f1e', cor: '#ffffff', ac: '#f5b915', icone(g, a, b){ g.fillStyle = b; P(g, [[0, -46], [46, 40], [20, 40], [0, 0], [-20, 40], [-46, 40]]); g.fill(); g.fillStyle = a; P(g, [[0, 14], [12, 40], [-12, 40]]); g.fill(); } },
  { nome: 'PlacarX', t: [['PLACAR', 0], ['X', 1]], fundo: '#e11d2e', cor: '#ffffff', ac: '#111318', icone(g, a, b){ g.lineCap = 'butt'; g.lineWidth = 20; g.strokeStyle = a; P(g, [[-38, -40], [38, 40]], false); g.stroke(); g.strokeStyle = b; P(g, [[38, -40], [12, -12.6]], false); g.stroke(); P(g, [[-12, 12.6], [-38, 40]], false); g.stroke(); } },
  { nome: 'GolazoPlay', t: [['GOLAZO', 0], ['PLAY', 1]], fundo: '#4c1d95', cor: '#ffffff', ac: '#37f3a4', icone(g, a, b){ g.fillStyle = b; disco(g, 0, 0, 45); g.fill(); g.fillStyle = '#4c1d95'; P(g, [[-14, -25], [28, 0], [-14, 25]]); g.fill(); g.strokeStyle = b; g.lineWidth = 5; for (const y of [-14, 0, 14]){ P(g, [[-62, y], [-50, y]], false); g.stroke(); } } },
  { nome: 'NexBank', t: [['NEX', 0], ['BANK', 1]], fundo: '#7c1fff', cor: '#ffffff', ac: '#d9c2ff', icone(g, a, b){ g.lineWidth = 17; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = a; P(g, [[-32, 36], [-32, -34], [32, 34], [32, -36]], false); g.stroke(); g.fillStyle = b; disco(g, 32, -36, 11); g.fill(); } },
  { nome: 'Banco Horizonte', t: [['BANCO ', 1], ['HORIZONTE', 0]], fundo: '#0a3d62', cor: '#ffffff', ac: '#ff9f43', icone(g, a, b){ g.fillStyle = b; g.beginPath(); g.arc(0, 8, 36, Math.PI, 0); g.fill(); g.fillStyle = a; for (const [y, w] of [[14, 46], [26, 34], [38, 20]]) g.fillRect(-w, y, w*2, 7); } },
  { nome: 'VittaPay', t: [['VITTA', 0], ['PAY', 1]], fundo: '#00a884', cor: '#ffffff', ac: '#052e2b', icone(g, a, b){ g.lineWidth = 17; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = a; P(g, [[-38, -28], [-6, 32], [38, -34]], false); g.stroke(); g.strokeStyle = b; g.lineWidth = 9; for (const r of [20, 34]){ g.beginPath(); g.arc(-6, -34, r, 0.35, 1.25); g.stroke(); } } },
  { nome: 'Volt Energy', t: [['VOLT', 0], [' ENERGY', 1]], fundo: '#0c0c0f', cor: '#d6ff00', ac: '#ffffff', icone(g, a){ g.fillStyle = a; P(g, [[12, -50], [-32, 8], [-4, 8], [-14, 50], [34, -12], [5, -12]]); g.fill(); } },
  { nome: 'Cerveja Brava', t: [['CERVEJA ', 1], ['BRAVA', 0]], fundo: '#f2a900', cor: '#3b1503', ac: '#8a1c12', icone(g, a, b){ g.fillStyle = b; g.beginPath(); g.moveTo(-34, -24); g.lineTo(18, -24); g.lineTo(13, 44); g.lineTo(-29, 44); g.closePath(); g.fill(); g.strokeStyle = b; g.lineWidth = 9; g.beginPath(); g.arc(19, 8, 17, -1.4, 1.5); g.stroke(); g.fillStyle = '#fff7e0'; for (const [x, y, r] of [[-28, -28, 12], [-10, -34, 15], [10, -29, 13]]){ disco(g, x, y, r); g.fill(); } g.fillStyle = '#f2a900'; P(g, [[-8, -6], [-1, 8], [14, 9], [2, 18], [6, 33], [-8, 24], [-22, 33], [-18, 18], [-30, 9], [-15, 8]]); g.fill(); } },
  { nome: 'Guaraná Raiz', t: [['GUARANÁ ', 0], ['RAIZ', 1]], fundo: '#0f6b2f', cor: '#ffffff', ac: '#ff4d3d', icone(g, a, b){ g.fillStyle = b; disco(g, 0, 8, 32); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 12, 19, 21, 0, 0, TAU); g.fill(); g.fillStyle = '#111'; disco(g, 0, 14, 12); g.fill(); g.fillStyle = '#8ee04e'; for (const s of [-1, 1]){ g.beginPath(); g.moveTo(0, -22); g.quadraticCurveTo(s*14, -52, s*42, -44); g.quadraticCurveTo(s*32, -18, 0, -22); g.fill(); } } },
  { nome: 'AeroBrasil', t: [['AERO', 0], ['BRASIL', 1]], fundo: '#0033a0', cor: '#ffffff', ac: '#ffdf00', icone(g, a, b){ g.fillStyle = a; P(g, [[-48, 26], [46, -38], [14, 40], [0, 12]]); g.fill(); g.fillStyle = '#00a94f'; P(g, [[0, 12], [46, -38], [-14, 34]]); g.fill(); g.fillStyle = b; P(g, [[-48, 26], [46, -38], [-10, 18]]); g.fill(); } },
  { nome: 'TechNova', t: [['TECH', 0], ['NOVA', 1]], fundo: '#e9edf3', cor: '#10151f', ac: '#0a84ff', icone(g, a, b){ g.fillStyle = b; g.beginPath(); for (let i = 0; i < 8; i++){ const r = i % 2 ? 15 : 48, k = i*Math.PI/4 - Math.PI/2; g.lineTo(Math.cos(k)*r, Math.sin(k)*r); } g.fill(); g.strokeStyle = a; g.lineWidth = 5; disco(g, 0, 0, 31); g.stroke(); } },
  { nome: 'FibraNet', t: [['FIBRA', 0], ['NET', 1]], fundo: '#ff5a1f', cor: '#ffffff', ac: '#2b0b52', icone(g, a, b){ g.lineCap = 'round'; g.lineWidth = 9; [[-30, a], [-10, b], [10, a], [30, b]].forEach(([y, k], i) => { g.strokeStyle = k; g.beginPath(); g.moveTo(-46, y*0.35); g.bezierCurveTo(-8, y*0.35, -4, y, 34, y); g.stroke(); g.fillStyle = k; disco(g, 38, y, 9); g.fill(); }); } }
];
// desenha o logo inteiro centrado em (x, y) cabendo em w x h; `mono` pinta tudo de uma cor so (uniformes)
export function marca(g, m, x, y, w, h, { cor, ac, icone = true } = {}){
  const a = cor || m.cor, b = ac || m.ac; g.save(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = fonte(100); const lt = m.t.map(([s]) => g.measureText(s).width), total = lt.reduce((s, v) => s + v, 0), li = icone ? 128 : 0, k = Math.min(w/(total + li), h/112);
  g.translate(x, y); g.scale(k, k); g.translate(-(total + li)/2, 0); if (icone){ g.save(); g.translate(56, 0); m.icone(g, a, b); g.restore(); g.translate(li, 0); }
  let px = 0; m.t.forEach(([s, c], i) => { g.fillStyle = c ? b : a; g.fillText(s, px, 6); px += lt[i]; }); g.restore();
}
export function liga(g, x, y, h, { cor = '#fff', texto = true } = {}){           // logo da liga + sigla
  g.save(); g.font = fonte(h*0.86); g.textBaseline = 'middle'; const w = texto ? g.measureText(LIGA.sigla).width + h*0.12 : 0; g.drawImage(logoLPF, x - (h + w)/2, y - h/2, h, h); if (texto){ g.fillStyle = cor; g.textAlign = 'left'; g.fillText(LIGA.sigla, x - (h + w)/2 + h*1.1, y + h*0.05); } g.restore();
}

// ---------- clubes ----------
const S = { // simbolos dos escudos, caixa de -50 a 50
  coroa(g){ P(g, [[-42, 30], [-46, -26], [-20, -2], [0, -40], [20, -2], [46, -26], [42, 30]]); g.fill(); g.fillRect(-42, 35, 84, 9); },
  sol(g){ disco(g, 0, 0, 20); g.fill(); for (let i = 0; i < 12; i++){ g.save(); g.rotate(i*TAU/12); P(g, [[-6, -25], [0, -48], [6, -25]]); g.fill(); g.restore(); } },
  pata(g){ g.beginPath(); g.ellipse(0, 18, 27, 22, 0, 0, TAU); g.fill(); for (const [x, y] of [[-34, -8], [-13, -28], [13, -28], [34, -8]]){ g.beginPath(); g.ellipse(x, y, 10, 14, x*0.012, 0, TAU); g.fill(); } },
  ancora(g){ g.lineWidth = 10; g.lineCap = 'round'; disco(g, 0, -34, 9); g.stroke(); P(g, [[0, -24], [0, 38]], false); g.stroke(); P(g, [[-20, -12], [20, -12]], false); g.stroke(); g.beginPath(); g.arc(0, 4, 36, 0.25, Math.PI - 0.25); g.stroke(); },
  engrenagem(g){ for (let i = 0; i < 10; i++){ g.save(); g.rotate(i*TAU/10); g.fillRect(-8, -48, 16, 20); g.restore(); } g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.arc(0, 0, 16, 0, TAU, true); g.fill(); },
  farol(g){ P(g, [[-12, -20], [12, -20], [20, 46], [-20, 46]]); g.fill(); g.fillRect(-16, -38, 32, 13); P(g, [[-14, -41], [14, -41], [0, -50]]); g.fill(); P(g, [[22, -36], [50, -48], [50, -22]]); g.fill(); P(g, [[-22, -36], [-50, -48], [-50, -22]]); g.fill(); },
  muralha(g){ P(g, [[-44, 44], [-44, -36], [-28, -36], [-28, -20], [-10, -20], [-10, -36], [10, -36], [10, -20], [28, -20], [28, -36], [44, -36], [44, 44], [14, 44], [14, 18], [-14, 18], [-14, 44]]); g.fill(); },
  onda(g){ g.lineWidth = 11; g.lineCap = 'round'; for (const y of [-24, 2, 28]){ g.beginPath(); g.moveTo(-44, y); g.bezierCurveTo(-26, y - 26, -18, y + 18, 0, y); g.bezierCurveTo(18, y - 18, 26, y + 26, 44, y); g.stroke(); } },
  raio(g){ P(g, [[12, -50], [-32, 8], [-4, 8], [-14, 50], [34, -12], [5, -12]]); g.fill(); },
  montanha(g){ P(g, [[-50, 40], [-14, -34], [4, -2], [16, -20], [50, 40]]); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; P(g, [[-14, -34], [-26, -10], [-15, -16], [-8, -4], [-1, -12]]); g.fill(); g.restore(); },
  colmeia(g){ for (const [x, y] of [[0, -28], [-24, 14], [24, 14]]){ g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i*TAU/6 + TAU/12)*24, y + Math.sin(i*TAU/6 + TAU/12)*24); g.fill(); } },
  estrela(g){ g.beginPath(); for (let i = 0; i < 10; i++){ const r = i % 2 ? 19 : 48, k = i*TAU/10 - TAU/4; g.lineTo(Math.cos(k)*r, Math.sin(k)*r); } g.fill(); },
  chama(g){ g.beginPath(); g.moveTo(4, -50); g.bezierCurveTo(10, -20, 40, -8, 36, 20); g.bezierCurveTo(33, 42, 14, 48, 0, 48); g.bezierCurveTo(-20, 48, -36, 36, -36, 14); g.bezierCurveTo(-36, -4, -22, -12, -20, -28); g.bezierCurveTo(-8, -20, -8, -8, -6, -2); g.bezierCurveTo(6, -14, 6, -34, 4, -50); g.fill(); },
  espada(g){ P(g, [[0, -50], [9, -36], [9, 14], [-9, 14], [-9, -36]]); g.fill(); g.fillRect(-28, 14, 56, 9); g.fillRect(-5, 23, 10, 18); disco(g, 0, 44, 7); g.fill(); },
  vulcao(g){ P(g, [[-50, 42], [-18, -12], [18, -12], [50, 42]]); g.fill(); for (const [x, y, r] of [[0, -26, 9], [-15, -36, 6], [15, -40, 7]]){ disco(g, x, y, r); g.fill(); } },
  diamante(g){ P(g, [[-26, -34], [26, -34], [48, -8], [0, 46], [-48, -8]]); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 4; P(g, [[-48, -8], [48, -8]], false); g.stroke(); P(g, [[-14, -8], [0, 46], [14, -8], [0, -34]]); g.stroke(); g.restore(); },
  asas(g){ for (const s of [-1, 1]) for (let i = 0; i < 4; i++){ P(g, [[s*4, -8 + i*13], [s*(50 - i*8), -34 + i*15], [s*(40 - i*7), -12 + i*14]]); g.fill(); } disco(g, 0, -20, 9); g.fill(); },
  caravela(g){ P(g, [[-44, 22], [44, 22], [28, 44], [-28, 44]]); g.fill(); g.fillRect(-3, -48, 6, 68); g.beginPath(); g.moveTo(6, -42); g.quadraticCurveTo(48, -20, 38, 14); g.lineTo(6, 14); g.fill(); g.beginPath(); g.moveTo(-6, -34); g.quadraticCurveTo(-38, -14, -32, 14); g.lineTo(-6, 14); g.fill(); },
  arvore(g){ P(g, [[0, -50], [28, -14], [14, -14], [36, 12], [18, 12], [44, 36], [-44, 36], [-18, 12], [-36, 12], [-14, -14], [-28, -14]]); g.fill(); g.fillRect(-6, 36, 12, 12); },
  cruzeiro(g){ for (const [x, y, r] of [[0, -32, 13], [0, 34, 15], [-29, -4, 12], [29, -9, 12], [11, 12, 7]]){ g.beginPath(); for (let i = 0; i < 10; i++){ const k = i*TAU/10 - TAU/4, q = i % 2 ? r*0.42 : r; g.lineTo(x + Math.cos(k)*q, y + Math.sin(k)*q); } g.fill(); } },
  moinho(g){ for (let i = 0; i < 4; i++){ g.save(); g.rotate(i*TAU/4 + 0.45); P(g, [[-3, -8], [-3, -50], [17, -46], [15, -12]]); g.fill(); g.restore(); } disco(g, 0, 0, 9); g.fill(); }
};
// [sigla, nome, pais, cor principal, cor secundaria, simbolo, forma do escudo, desenho da camisa]
const CLUBES = [
  ['CDM', 'Coroa de Madri', 'Espanha', '#f8fafc', '#1e3a8a', 'coroa', 0, 'faixaPeito'], ['SOL', 'Sol da Catalunha', 'Espanha', '#a50044', '#004d98', 'sol', 1, 'listras'], ['URS', 'Ursos de Madri', 'Espanha', '#c8102e', '#f8fafc', 'pata', 2, 'listrasFinas'],
  ['CEL', 'Celeste de Manchester', 'Inglaterra', '#6cabdd', '#f8fafc', 'ancora', 3, 'ombros'], ['FOR', 'Fornalha de Manchester', 'Inglaterra', '#da291c', '#111827', 'engrenagem', 0, 'degrade'], ['FAR', 'Farol de Liverpool', 'Inglaterra', '#b80d24', '#f8fafc', 'farol', 1, 'riscas'],
  ['MUR', 'Muralha de Londres', 'Inglaterra', '#ef0107', '#f8fafc', 'muralha', 2, 'mangas'], ['TAM', 'Tâmisa Londres', 'Inglaterra', '#034694', '#f8fafc', 'onda', 3, 'ondas'], ['RAI', 'Raio de Londres', 'Inglaterra', '#f8fafc', '#132257', 'raio', 1, 'diagonal'],
  ['ALP', 'Alpes de Munique', 'Alemanha', '#dc052d', '#f8fafc', 'montanha', 0, 'chevron'], ['COL', 'Colmeia de Dortmund', 'Alemanha', '#fde100', '#111827', 'colmeia', 3, 'hexagonos'], ['ZEN', 'Zênite de Turim', 'Itália', '#f8fafc', '#111827', 'estrela', 1, 'listras'],
  ['FMI', 'Forja de Milão', 'Itália', '#fb090b', '#111827', 'chama', 2, 'listras'], ['ESP', 'Espada de Milão', 'Itália', '#0068a8', '#111827', 'espada', 0, 'listrasFinas'], ['VES', 'Vesúvio de Nápoles', 'Itália', '#12a0d7', '#f8fafc', 'vulcao', 3, 'degrade'],
  ['LUZ', 'Luz de Paris', 'França', '#004170', '#da291c', 'diamante', 1, 'faixaCentral'], ['ASA', 'Asas de Lisboa', 'Portugal', '#e30613', '#f8fafc', 'asas', 2, 'ombros'], ['CAR', 'Caravela do Porto', 'Portugal', '#00428c', '#f8fafc', 'caravela', 0, 'listras'],
  ['FLO', 'Floresta de Lisboa', 'Portugal', '#00805a', '#f8fafc', 'arvore', 3, 'aros'], ['MOI', 'Moinho de Amsterdã', 'Holanda', '#f8fafc', '#d2122e', 'moinho', 2, 'faixaCentral']
];
const TIMES_LPF = CLUBES.map(([short, name, country, c1, c2, simbolo, forma, padrao], i) => { // cada clube tem uma combinacao de patrocinios que nao se repete
  const master = i % 12, reserva = (master + 6) % 12, livres = [...Array(12).keys()].filter(k => k !== master && k !== reserva), q = i >= 12 ? 5 : 0;
  return { id: short.toLowerCase(), short, name, country, c1, c2, simbolo, forma, padrao, n: i, master, reserva, manga: livres[(i*3 + 1 + q) % 10], costas: livres[(i*3 + 4 + q) % 10], calcao: livres[(i*3 + 8 + q) % 10] };
});
// na LBF sao 45 marcas: cada clube leva cinco, e todas aparecem em pelo menos dois
const TIMES_LBF = CLUBES_BR.map(([short, name, country, c1, c2, simbolo, forma, padrao], i) => { const N = MARCAS_BR.length, s = k => (i*5 + k*9 + (i/9 | 0)*4) % N; return { id: 'br-' + short.toLowerCase(), short, name, country, c1, c2, simbolo, forma, padrao, n: i, master: s(0), reserva: s(1), manga: s(2), costas: s(3), calcao: s(4) }; });
const TIMES_FAVELA = CLUBES_FAVELA.map(([short, name, country, c1, c2, simbolo, forma, padrao, bairro], i) => { const s = k => (i + k*3 + (k ? i/10 | 0 : 0)) % 20; return { id: 'lf-' + short.toLowerCase(), short, name, country, bairro, c1, c2, simbolo, forma, padrao, n: i, master: s(0), reserva: s(3), manga: s(1), costas: s(2), calcao: s(4) }; });
Object.assign(S, SIMBOLOS_FAVELA);
export const LIGAS = {
  lpf: { id: 'lpf', sigla: 'LPF', nome: 'Liga Premier de Futsal', marcas: MARCAS_LPF, times: TIMES_LPF, escura: '#071638', viva: '#ffd21f', extra: '#00a94f', piso: [3, 9], foraPiso: 'rgba(58,28,8,.42)', inicial: ['cdm', 'sol'] },
  lbf: { id: 'lbf', sigla: 'LBF', nome: 'Liga Brasileira de Futsal', marcas: MARCAS_BR, times: TIMES_LBF, escura: '#002a6e', viva: '#ffdf00', extra: '#009b3a', piso: [10, 5], foraPiso: 'rgba(0,74,38,.66)', inicial: ['br-gav', 'br-bfu'] },
  lfspf: { id: 'lfspf', sigla: 'LFSPF', nome: 'Liga das Favelas de Futsal de São Paulo', marcas: MARCAS_FAVELA, times: TIMES_FAVELA, escura: '#17336f', viva: '#f2a51d', extra: '#1f8a4a', piso: [0, 1], foraPiso: 'rgba(0,0,0,0)', palco: 'favela', inicial: ['lf-prs', 'lf-hlp'] }
};
export let LIGA = LIGAS.lpf, MARCAS = MARCAS_LPF, TIMES = TIMES_LPF;
export function trocarLiga(id){ LIGA = LIGAS[id]; MARCAS = LIGA.marcas; TIMES = LIGA.times; logoLPF = LIGA.logo; logoGrande = LIGA.logoG; }
const FORMAS = [
  g => { g.beginPath(); g.moveTo(-42, -50); g.lineTo(42, -50); g.lineTo(42, 6); g.quadraticCurveTo(40, 40, 0, 58); g.quadraticCurveTo(-40, 40, -42, 6); g.closePath(); },
  g => { g.beginPath(); g.moveTo(0, -56); g.quadraticCurveTo(24, -44, 46, -46); g.quadraticCurveTo(48, 26, 0, 58); g.quadraticCurveTo(-48, 26, -46, -46); g.quadraticCurveTo(-24, -44, 0, -56); g.closePath(); },
  g => { P(g, [[0, -58], [48, -30], [48, 28], [0, 58], [-48, 28], [-48, -30]]); }, g => { disco(g, 0, 0, 54); }
];
const cacheEsc = new Map();
export function escudo(t){                                    // canvas 256 x 256
  if (cacheEsc.has(t.id + t.c1)) return cacheEsc.get(t.id + t.c1);
  const c = document.createElement('canvas'); c.width = c.height = 768; const g = c.getContext('2d'); g.scale(3, 3); g.translate(128, 126); g.scale(2.02, 2.02);
  const ouro = '#e8c25a', forma = FORMAS[t.forma], escuro = t.id.startsWith('br-') && lum(t.c1) < 0.6 ? t.c1 : lum(t.c1) < lum(t.c2) ? t.c1 : t.c2, claro = escuro === t.c1 ? t.c2 : t.c1; forma(g); g.fillStyle = escuro; g.fill(); g.save(); g.clip(); const baixa = t.forma >= 2 ? 9 : 0; g.fillStyle = claro; g.fillRect(-60, -60, 120, 27 + baixa); g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.fillRect(0, -33 + baixa, 60, 120); g.globalAlpha = 1; g.restore();
  g.lineWidth = 6; g.strokeStyle = '#0a0f1c'; forma(g); g.stroke(); g.lineWidth = 3; g.strokeStyle = ouro; forma(g); g.stroke();
  g.fillStyle = contraste(claro); g.font = fonte(17); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.short, 0, -40 + baixa*0.6);
  const s = document.createElement('canvas'); s.width = s.height = 600; const q = s.getContext('2d'); q.translate(300, 300); q.scale(5.7, 5.7); q.fillStyle = q.strokeStyle = lum(escuro) > 0.55 ? '#0b1220' : lum(claro) > 0.3 ? claro : '#fff'; S[t.simbolo](q); if (t.bairro) g.drawImage(s, -25, -27 + baixa*0.8, 50, 50); else g.drawImage(s, -29 + baixa*0.3, -26 + baixa*0.6, 60 - baixa*0.6, 60 - baixa*0.6);
  if (t.bairro){                                                // varzea: faixa com o nome do bairro e tinta de estencil gasta
    const tinta = lum(t.c1) > 0.75 || lum(t.c1) < 0.04 ? t.c2 : t.c1; g.fillStyle = '#0a0f1c'; P(g, [[-58, 27], [58, 27], [52, 38], [58, 49], [-58, 49], [-52, 38]]); g.fill(); g.fillStyle = tinta; P(g, [[-54, 29.5], [54, 29.5], [48.5, 38], [54, 46.5], [-54, 46.5], [-48.5, 38]]); g.fill(); g.fillStyle = contraste(tinta); g.font = fonte(11.5); g.fillText(t.bairro.toUpperCase(), 0, 38.8, 88);
    g.globalCompositeOperation = 'source-atop'; let h = t.n*7919 + 13; const r = () => (h = (h*16807) % 2147483647)/2147483647; for (let i = 0; i < 420; i++){ g.fillStyle = r() < 0.5 ? 'rgba(10,12,18,.16)' : 'rgba(255,246,225,.16)'; g.beginPath(); g.arc((r() - 0.5)*120, (r() - 0.5)*120, 0.3 + r()*1.1, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
  }
  cacheEsc.set(t.id + t.c1, c); return c;
}

// ---------- uniforme: pinta a textura do modelo (coordenadas 1024 x 1024, em pe) ----------
const PADROES = { // frente (cx 165), costas (cx 560) e mangas; k = 1 no corpo e 0 nas mangas
  faixaPeito(g, x, y, w, h, c, k){ g.fillStyle = c; if (k){ g.fillRect(x, y + h*0.24, w, 10); g.fillRect(x, y + h*0.24 + 16, w, 4); } else g.fillRect(x, y + h - 26, w, 14); },
  listras(g, x, y, w, h, c){ g.fillStyle = c; for (let i = -6; i <= 6; i++) if (i % 2) g.fillRect(x + w/2 + i*27 - 13.5, y, 27, h); },
  listrasFinas(g, x, y, w, h, c){ g.fillStyle = c; for (let i = -10; i <= 10; i++) if (i % 2) g.fillRect(x + w/2 + i*16 - 8, y, 16, h); },
  ombros(g, x, y, w, h, c, k){ g.fillStyle = c; if (k) g.fillRect(x, y, w, h*0.14); else g.fillRect(x, y, w, h*0.3); },
  degrade(g, x, y, w, h, c){ const q = g.createLinearGradient(0, y + h*0.35, 0, y + h); q.addColorStop(0, c + '00'); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(x, y, w, h); },
  riscas(g, x, y, w, h, c){ g.fillStyle = c; g.globalAlpha = 0.55; for (let i = 0; i < w; i += 18) g.fillRect(x + i, y, 1.8, h); g.globalAlpha = 1; },
  mangas(g, x, y, w, h, c, k){ if (!k){ g.fillStyle = c; g.fillRect(x, y, w, h); } },
  ondas(g, x, y, w, h, c){ g.strokeStyle = c; g.globalAlpha = 0.28; g.lineWidth = 5; for (let j = 0; j < h; j += 26){ g.beginPath(); for (let i = 0; i <= w; i += 6) g.lineTo(x + i, y + j + Math.sin(i*0.11)*8); g.stroke(); } g.globalAlpha = 1; },
  diagonal(g, x, y, w, h, c, k){ if (!k) return; g.fillStyle = c; P(g, [[x, y + h*0.02], [x + w*0.26, y + h*0.02], [x + w, y + h*0.72], [x + w, y + h*0.95]]); g.fill(); },
  chevron(g, x, y, w, h, c, k){ g.strokeStyle = c; g.lineWidth = 13; for (const d of k ? [0, 26] : [20]){ P(g, [[x, y + h*0.12 + d], [x + w/2, y + h*0.32 + d], [x + w, y + h*0.12 + d]], false); g.stroke(); } },
  hexagonos(g, x, y, w, h, c){ g.strokeStyle = c; g.globalAlpha = 0.35; g.lineWidth = 3; for (let j = 0; j*21 < h; j++) for (let i = 0; i*24 < w + 24; i++){ g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(x + i*24 + (j % 2)*12 + Math.cos(a*TAU/6 + TAU/12)*13, y + j*21 + Math.sin(a*TAU/6 + TAU/12)*13); g.closePath(); g.stroke(); } g.globalAlpha = 1; },
  faixaCentral(g, x, y, w, h, c, k){ if (!k) return; g.fillStyle = '#fff'; g.fillRect(x + w/2 - 48, y, 96, h); g.fillStyle = c; g.fillRect(x + w/2 - 41, y, 82, h); },
  aros(g, x, y, w, h, c){ g.fillStyle = c; for (let i = 0; i < h; i += 64) g.fillRect(x, y + i + 32, w, 32); }
};
const BLOCOS = [[0, 150, 305, 372, 1], [445, 610, 245, 414, 1], [305, 385, 175, 335, 0], [870, 530, 154, 300, 0]];
export function pintarCamisa(g, base, { time, numero, nome, goleiro, alterna, semMarcas }){    // g ja em coordenadas 1024 em pe; base = textura original em pe
  const c1 = goleiro || time.c1, c2 = goleiro ? '#0b1220' : time.c2, tinta = contraste(c1), dupla = !goleiro && ['listras', 'listrasFinas', 'aros', 'faixaCentral'].includes(time.padrao);
  g.fillStyle = c1; g.fillRect(0, 0, 1024, 1024); if (!goleiro) for (const [x, y, w, h, k] of BLOCOS){ g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); PADROES[time.padrao](g, x === 0 ? 15 : x, y, x === 0 ? 300 : x === 445 ? 230 : w, h, c2, k); g.restore(); } else for (const [x, y, w, h] of BLOCOS){ const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#00000000'); q.addColorStop(1, '#00000066'); g.fillStyle = q; g.fillRect(x, y, w, h); }
  { const tom = lum(c1) > 0.5 ? '0,0,0' : '255,255,255', det = goleiro ? '#0b1220' : c2;                     // acabamento: estampa sublimada, gola, punhos, vivos, telas laterais e costuras
    g.save(); g.beginPath(); for (const [x, y, w, h] of BLOCOS) g.rect(x, y, w, h); g.clip(); g.strokeStyle = `rgba(${tom},.055)`; g.lineWidth = 3; const est = time.n % 4; for (let i = -40; i < 80; i++){ g.beginPath(); if (est === 0){ g.moveTo(i*26, 0); g.lineTo(i*26 + 700, 1024); } else if (est === 1){ for (let y = 0; y <= 1024; y += 16) g.lineTo(i*22 + ((y/16) % 2)*11, y); } else if (est === 2) g.arc(i*36 % 1024, (i*131) % 1024, 34, 0, 7); else { g.moveTo(i*30, 0); g.lineTo(i*30 - 420, 1024); g.moveTo(i*30, 0); g.lineTo(i*30 + 420, 1024); } g.stroke(); }
    for (const x of [6, 268, 450, 652]) for (let y = 300; y < 1000; y += 5) for (let k = 0; k < 24; k += 5){ g.fillStyle = `rgba(${tom},.16)`; g.fillRect(x + k + (y % 2)*2, y, 2, 2); }
    g.fillStyle = det; for (const [cx, y, rx, ry] of [[170, 150, 74, 42], [560, 628, 78, 24]]){ g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, TAU); g.fill(); } g.fillRect(0, 502, 300, 7); g.fillRect(440, 1000, 260, 7);
    if (!goleiro) for (const [x, y, w] of [[305, 432, 175], [860, 590, 164]]){ g.fillStyle = det; g.fillRect(x, y + (x > 600 ? 86 : 78), w, 9); }
    g.setLineDash([3, 2.4]); g.lineWidth = 0.9; g.strokeStyle = `rgba(${tom},.34)`; for (const [a, b, c, d] of [[20, 214, 90, 172], [250, 172, 318, 214], [470, 668, 505, 640], [615, 640, 650, 668], [0, 497, 300, 497], [440, 995, 700, 995]]){ g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.restore(); g.setLineDash([]); }
  g.globalCompositeOperation = 'multiply'; g.drawImage(base, 0, 0, 1024, 1024); g.globalCompositeOperation = 'source-over';
  const texto = (s, x, y, n, larg) => { g.font = fonte(n); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (dupla){ g.lineWidth = n*0.13; g.strokeStyle = contraste(tinta); g.strokeText(s, x, y, larg); } g.fillStyle = tinta; g.fillText(s, x, y, larg); };
  const selo = (m, x, y, w, h) => { const M = MARCAS[m]; if (dupla){ g.fillStyle = c1; g.beginPath(); g.roundRect(x - w/2 - 7, y - h/2 - 4, w + 14, h + 8, 5); g.fill(); } const mesma = Math.abs(lum(M.ac) - lum(c1)) < 0.42; marca(g, M, x, y, w, h, { cor: tinta, ac: mesma ? tinta : M.ac }); };
  if (semMarcas){ g.drawImage(logoLPF, 193, 240, 60, 60); texto('ÁRBITRO', 560, 720, 34, 170); return; }
  selo(alterna ? time.reserva : time.master, 171, 356, 184, 50); g.drawImage(escudo(time), 197, 244, 52, 52); g.drawImage(logoGrande, 92, 246, 46, 46);
  texto(String(nome).toUpperCase(), 560, 694, 25, 150); texto(numero, 560, 780, 132); selo(time.costas, 560, 876, 150, 26); selo(time.manga, 382, 470, 84, 24); selo(time.manga, 925, 632, 84, 24); g.drawImage(logoGrande, 360, 410, 44, 44);
}
