// Teclas do jogo: cada acao tem uma tecla padrao, que o jogo usa por dentro. Aqui o jogador escolhe qual tecla do teclado aciona cada uma.
export const ACOES = [
  ['KeyW', 'Cima'], ['KeyS', 'Baixo'], ['KeyA', 'Esquerda'], ['KeyD', 'Direita'], ['Space', 'Correr'], ['KeyJ', 'Passe'], ['KeyK', 'Chute'], ['KeyL', 'Carrinho'], ['ShiftLeft', 'Drible'],
  ['KeyI', 'Drible no ar 1'], ['KeyU', 'Drible no ar 2'], ['KeyO', 'Final de combo'], ['KeyC', 'Trocar câmera'], ['KeyH', 'Lista de dribles'], ['Escape', 'Configurações']
];
const SETAS = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft' }, PADRAO = Object.fromEntries(ACOES.map(([c]) => [c, c]));
const NOMES = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', Escape: 'Esc', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', AltRight: 'Alt dir.', Enter: 'Enter', Tab: 'Tab', Backspace: 'Apagar', ArrowUp: 'Seta cima', ArrowDown: 'Seta baixo', ArrowLeft: 'Seta esq.', ArrowRight: 'Seta dir.', Comma: ',', Period: '.', Slash: '/', Semicolon: 'Ç', Quote: '~', BracketLeft: '´', BracketRight: '[', Backquote: "'", Minus: '-', Equal: '=' };
let mapa = { ...PADRAO }; try { const g = JSON.parse(localStorage.getItem('controles') || 'null'); if (g) for (const [c] of ACOES) if (typeof g[c] === 'string') mapa[c] = g[c]; } catch {}
const grava = () => { try { localStorage.setItem('controles', JSON.stringify(mapa)); } catch {} };
export const nomeTecla = c => NOMES[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
export const teclaDe = acao => mapa[acao];                    // tecla fisica escolhida para a acao
export const rotulo = letra => nomeTecla(mapa[letra === 'Shift' ? 'ShiftLeft' : 'Key' + letra] || letra);
export function acaoDe(fisica){ for (const [c] of ACOES) if (mapa[c] === fisica) return c; return SETAS[fisica] && !Object.values(mapa).includes(fisica) ? SETAS[fisica] : null; }
export function definir(acao, fisica){ const outra = ACOES.find(([c]) => c !== acao && mapa[c] === fisica); if (outra) mapa[outra[0]] = mapa[acao]; mapa[acao] = fisica; grava(); return outra?.[1] || null; }      // tecla repetida: as duas acoes trocam entre si
export function restaurar(){ mapa = { ...PADRAO }; grava(); }
