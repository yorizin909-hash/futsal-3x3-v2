<?php
// Servidor das salas para hospedagem comum (FTP + PHP). Fala a mesma lingua do server.js, por perguntas curtas em vez de conexao aberta.
// Os jogadores se ligam direto um no outro (direto.js); aqui so ficam as salas, os amigos e os recados. Serve do PHP 5.6 em diante.
@ini_set('display_errors', '0'); error_reporting(0); @set_time_limit(20); ignore_user_abort(true);
define('PASTA', __DIR__ . '/online_dados/'); define('TRAVA', "<?php exit; ?>\n"); define('LETRAS', 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
define('MAX_SALAS', 200); define('SALAS_POR_REDE', 40); define('CONEXOES_POR_REDE', 200); define('MAX_CONEXOES', 1500);
$VAGAS = array(1, 4, 2, 5, 0, 3); $LIGAS = array('lpf', 'lbf', 'lfspf'); $ESTADOS = array('menu', 'sala', 'jogando');

function sai($o, $cod = 200){ http_response_code($cod); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0'); header('X-Content-Type-Options: nosniff'); echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function js($o){ return json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
function em($a, $k, $p = null){ return is_array($a) && isset($a[$k]) ? $a[$k] : $p; }
function limpo($t, $n){ if (!is_string($t) && !is_int($t)) return ''; $t = trim(preg_replace('/[\x00-\x1f\x7f<>]/u', '', (string)$t)); return preg_match('/^.{0,' . $n . '}/us', $t, $m) ? $m[0] : ''; }
function sorteio($n, $letras){ $r = ''; $t = strlen($letras); for ($i = 0; $i < $n; $i++) $r .= $letras[function_exists('random_int') ? random_int(0, $t - 1) : mt_rand(0, $t - 1)]; return $r; }
function codigoDe($k){ if (!is_string($k) || !preg_match('/^[0-9a-f]{32}$/', $k)) return null; $h = hash('sha256', 'sf:' . $k, true); $r = ''; $l = LETRAS; for ($i = 0; $i < 10; $i++) $r .= $l[ord($h[$i]) & 31]; return $r; }
function codigos($l){ $r = array(); if (is_array($l)) foreach (array_slice($l, 0, 100) as $c) if (is_string($c) && preg_match('/^[A-Z2-9]{10}$/', $c)) $r[$c] = 1; return $r; }

// ---------- arquivos: um para o estado geral e uma caixa de recados por conexao, sempre com trava ----------
function preparar(){ if (is_dir(PASTA)) return true; if (!@mkdir(PASTA, 0755) && !is_dir(PASTA)) return false; @file_put_contents(PASTA . '.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n"); @file_put_contents(PASTA . 'index.html', ''); return true; }
function mexer($arq, $criar, $f){                             // abre, trava, entrega o conteudo e grava o que voltar
  $h = @fopen($arq, $criar ? 'c+' : 'r+'); if (!$h) return null; if (!flock($h, LOCK_EX)){ fclose($h); return null; }
  $t = stream_get_contents($h); $d = json_decode(substr($t, strlen(TRAVA)), true); $r = $f($d); if ($d !== null){ rewind($h); ftruncate($h, 0); fwrite($h, TRAVA . js($d)); fflush($h); } flock($h, LOCK_UN); fclose($h); return $r;
}
function caixa($id){ return PASTA . 'c_' . $id . '.php'; }
function mandar($id, $txt){ if (!is_string($txt)) $txt = js($txt); mexer(caixa($id), false, function(&$c) use ($txt){ if (!$c) return; $c['s']++; $c['m'][] = array($c['s'], $txt); if (count($c['m']) > 300) $c['m'] = array_slice($c['m'], -200); }); }
function estado($f){ return mexer(PASTA . 'estado.php', true, function(&$e) use ($f){ if (!$e) $e = array('salas' => array(), 'con' => array()); return $f($e); }); }

// ---------- salas ----------
function gente($s){ $r = array(); foreach ($s['gente'] as $id => $g) $r[] = array('vaga' => $g['vaga'], 'nome' => $g['nome'], 'ap' => $g['ap'], 'quem' => $g['quem'], 'dono' => $id === $s['dono'], 'n' => $g['n']); return $r; }
function avisa($s){ foreach ($s['gente'] as $id => $g) mandar($id, array('t' => 'sala', 'codigo' => $s['codigo'], 'nome' => $s['nome'], 'liga' => $s['liga'], 'a' => $s['a'], 'b' => $s['b'], 'publica' => $s['publica'], 'senha' => $s['senha'] !== '', 'jogando' => $s['jogando'], 'eu' => $g['vaga'], 'n' => $g['n'], 'dono' => $id === $s['dono'], 'gente' => gente($s))); }
function abertas($e){ $r = array(); foreach ($e['salas'] as $s) if ($s['publica'] && !$s['jogando'] && count($s['gente']) < 6 && count($r) < 50) $r[] = array('codigo' => $s['codigo'], 'nome' => $s['nome'], 'liga' => $s['liga'], 'gente' => count($s['gente']), 'max' => 6, 'senha' => $s['senha'] !== ''); return $r; }
function sair(&$e, $id){
  $cod = em($e['con'][$id], 'sala'); if (!$cod) return; $e['con'][$id]['sala'] = null; if (!isset($e['salas'][$cod])) return; $s = &$e['salas'][$cod]; $g = $s['gente'][$id]; unset($s['gente'][$id]);
  if ($id === $s['dono'] || !count($s['gente'])){ foreach ($s['gente'] as $o => $x){ if (isset($e['con'][$o])) $e['con'][$o]['sala'] = null; mandar($o, array('t' => 'fechou')); } unset($s); unset($e['salas'][$cod]); return; }
  if ($s['jogando']) mandar($s['dono'], array('t' => 'saiu', 'vaga' => $g['vaga'])); avisa($s);
}
function entrada($m, $vaga, $n){ $ap = em($m, 'ap'); return array('vaga' => $vaga, 'nome' => limpo(em($m, 'eu'), 12) ?: 'Jogador', 'ap' => is_array($ap) && strlen(js($ap)) < 1500 ? $ap : null, 'quem' => codigoDe(em($m, 'chave')), 'n' => $n); }

// ---------- amigos: o codigo sai da chave secreta de cada navegador, entao ninguem se passa por outra pessoa ----------
function conexoes($e, $c){ $r = array(); foreach ($e['con'] as $id => $x) if (em($x, 'quem') === $c) $r[] = $id; return $r; }
function amigos($a, $b){ return isset($a['amigos'][$b['quem']]) && isset($b['amigos'][$a['quem']]); }
function cruzar($e, $x, $y){
  $a = $e['con'][$x]; $b = $e['con'][$y]; if ($a['quem'] === $b['quem']) return;
  foreach (array(array($x, $a, $y, $b), array($y, $b, $x, $a)) as $p){ list($i, $u, $j, $v) = $p; if (isset($u['enviados'][$v['quem']]) && !isset($u['amigos'][$v['quem']])){ if (isset($v['amigos'][$u['quem']]) || isset($v['enviados'][$u['quem']])) mandar($i, array('t' => 'aceitou', 'de' => $v['quem'], 'nome' => $v['nome'])); else mandar($j, array('t' => 'pedido', 'de' => $u['quem'], 'nome' => $u['nome'])); } }
  if (amigos($a, $b)){ mandar($x, array('t' => 'ele', 'de' => $b['quem'], 'nome' => $b['nome'], 'estado' => $b['estado'])); mandar($y, array('t' => 'ele', 'de' => $a['quem'], 'nome' => $a['nome'], 'estado' => $a['estado'])); }
}
function contar($e, $id, $est){ $u = $e['con'][$id]; if (!em($u, 'quem')) return; foreach ($e['con'] as $o => $x) if (em($x, 'quem') && isset($u['amigos'][$x['quem']]) && isset($x['amigos'][$u['quem']])) mandar($o, array('t' => 'ele', 'de' => $u['quem'], 'nome' => $u['nome'], 'estado' => $est)); }
function sumir(&$e, $id){ if (!isset($e['con'][$id])) return; sair($e, $id); $u = $e['con'][$id]; unset($e['con'][$id]); @unlink(caixa($id)); if (em($u, 'quem') && !conexoes($e, $u['quem'])){ $e['con'][$id] = $u; contar($e, $id, 'fora'); unset($e['con'][$id]); } }
function pode(&$u, $custo = 1){ $t = microtime(true); $f = min(20, em($u, 'f', 20) + ($t - em($u, 'ft', $t))*2); $u['ft'] = $t; if ($f < $custo){ $u['f'] = $f; return false; } $u['f'] = $f - $custo; return true; }

function agir(&$e, $id, $m, $cru){
  global $VAGAS, $LIGAS, $ESTADOS; if (!isset($e['con'][$id])) return; $u = &$e['con'][$id]; $cod = em($u, 'sala'); $t = em($m, 't');
  $tem = $cod && isset($e['salas'][$cod]); if ($tem) $s = &$e['salas'][$cod]; $dono = $tem && $s['dono'] === $id; $erro = function($msg, $senha = false) use ($id){ $o = array('t' => 'erro', 'msg' => $msg); if ($senha) $o['senha'] = true; mandar($id, $o); };
  if ($t === 'ola'){ $c = codigoDe(em($m, 'chave')); if (!$c || em($u, 'quem') || $cod || count(conexoes($e, $c)) >= 6) return; $u['quem'] = $c; $u['nome'] = limpo(em($m, 'nome'), 12) ?: 'Jogador'; $u['amigos'] = codigos(em($m, 'amigos')); $u['enviados'] = codigos(em($m, 'enviados')); $u['estado'] = in_array(em($m, 'estado'), $ESTADOS, true) ? $m['estado'] : 'menu'; mandar($id, array('t' => 'ola', 'codigo' => $c)); foreach (array_keys($e['con']) as $o) if ($o !== $id && em($e['con'][$o], 'quem')) cruzar($e, $id, $o); }
  elseif ($t === 'lista'){ if (!em($u, 'quem') || !pode($u)) return; $antes = $u['amigos']; $u['amigos'] = codigos(em($m, 'amigos')); $u['enviados'] = codigos(em($m, 'enviados')); foreach ($antes as $c => $x) if (!isset($u['amigos'][$c])) foreach (conexoes($e, (string)$c) as $o) if (isset($e['con'][$o]['amigos'][$u['quem']])) mandar($o, array('t' => 'ele', 'de' => $u['quem'], 'nome' => $u['nome'], 'estado' => 'fora')); foreach ($u['amigos'] + $u['enviados'] as $c => $x) foreach (conexoes($e, (string)$c) as $o) if ($o !== $id) cruzar($e, $id, $o); }
  elseif ($t === 'estado'){ if (!em($u, 'quem') || !pode($u)) return; $u['nome'] = limpo(em($m, 'nome'), 12) ?: 'Jogador'; if (in_array(em($m, 'estado'), $ESTADOS, true)) $u['estado'] = $m['estado']; contar($e, $id, $u['estado']); }
  elseif ($t === 'convidar'){ if (!em($u, 'quem') || !pode($u, 3)) return; $c = limpo(em($m, 'sala'), 8); $para = limpo(em($m, 'para'), 10); $l = array(); foreach (conexoes($e, $para) as $o) if (amigos($u, $e['con'][$o])) $l[] = $o; $dentro = false; if (isset($e['salas'][$c])) foreach ($e['salas'][$c]['gente'] as $g) if ($g['quem'] === $u['quem']) $dentro = true; $ok = $dentro && !$e['salas'][$c]['jogando'] && count($l) > 0 && count($e['salas'][$c]['convidados']) < 50; if ($ok){ $e['salas'][$c]['convidados'][$para] = 1; foreach ($l as $o) mandar($o, array('t' => 'convite', 'de' => $u['quem'], 'sala' => $c, 'liga' => $e['salas'][$c]['liga'])); } mandar($id, array('t' => 'convidado', 'de' => $para, 'ok' => $ok)); }
  elseif ($t === 'criar'){
    if ($cod) return; if (count($e['salas']) >= MAX_SALAS) return $erro('O servidor está cheio. Tente daqui a pouco.'); $n = 0; foreach ($e['salas'] as $x) if (em($e['con'][$x['dono']], 'ip') === $u['ip']) $n++; if ($n >= SALAS_POR_REDE) return $erro('Há salas demais abertas na sua rede. Tente daqui a pouco.');
    do $c = sorteio(5, LETRAS); while (isset($e['salas'][$c])); $g = entrada($m, $VAGAS[0], 0);
    $e['salas'][$c] = array('codigo' => $c, 'nome' => limpo(em($m, 'nome'), 24) ?: 'Sala de ' . $g['nome'], 'liga' => in_array(em($m, 'liga'), $LIGAS, true) ? $m['liga'] : 'lpf', 'a' => limpo(em($m, 'a'), 12), 'b' => limpo(em($m, 'b'), 12), 'publica' => !!em($m, 'publica'), 'senha' => limpo(em($m, 'senha'), 20), 'dono' => $id, 'gente' => array($id => $g), 'jogando' => false, 'convidados' => array(), 'n' => 0); $u['sala'] = $c; avisa($e['salas'][$c]);
  } elseif ($t === 'entrar'){
    if ($cod) return; if (em($u, 'erros', 0) >= 6) return $erro('Muitas tentativas. Recarregue a página.'); $c = strtoupper(limpo(em($m, 'codigo'), 8)); if (!isset($e['salas'][$c])){ $u['erros'] = em($u, 'erros', 0) + 1; return $erro('Não achei essa sala. Confira o código.'); } $x = &$e['salas'][$c];
    $quem = codigoDe(em($m, 'chave')); $senha = limpo(em($m, 'senha'), 20); if ($x['senha'] !== '' && !($quem && isset($x['convidados'][$quem])) && $senha !== $x['senha']){ $u['erros'] = em($u, 'erros', 0) + 1; return $erro($senha !== '' ? 'Senha errada.' : 'Essa sala pede senha.', true); }
    if ($x['jogando']) return $erro('A partida dessa sala já começou.'); $usadas = array(); foreach ($x['gente'] as $g) $usadas[] = $g['vaga']; $livres = array_values(array_diff($VAGAS, $usadas)); if (!$livres) return $erro('A sala está cheia.');
    $x['n']++; $x['gente'][$id] = entrada($m, $livres[0], $x['n']); $u['sala'] = $c; avisa($x);
  } elseif ($t === 'sair') sair($e, $id);
  elseif (!$tem) return;
  elseif ($t === 'times'){ if (!$dono || $s['jogando']) return; $s['a'] = limpo(em($m, 'a'), 12); $s['b'] = limpo(em($m, 'b'), 12); avisa($s); }
  elseif ($t === 'vaga'){ $v = em($m, 'vaga'); if ($s['jogando'] || !in_array($v, $VAGAS, true)) return; foreach ($s['gente'] as $g) if ($g['vaga'] === $v) return; $s['gente'][$id]['vaga'] = $v; avisa($s); }
  elseif ($t === 'comecar'){ if (!$dono || $s['jogando']) return; $s['jogando'] = true; foreach ($s['gente'] as $o => $g) mandar($o, array('t' => 'comecar', 'liga' => $s['liga'], 'a' => $s['a'], 'b' => $s['b'], 'eu' => $g['vaga'], 'n' => $g['n'], 'dono' => $o === $id, 'gente' => gente($s))); }
  elseif ($t === 'voltar'){ if (!$dono) return; $s['jogando'] = false; foreach ($s['gente'] as $o => $g) if ($o !== $id) mandar($o, array('t' => 'voltar')); avisa($s); }
}
// recados que so passam adiante: apresentacao entre os navegadores e, se a ligacao direta falhar, a propria partida
function repassar($e, $id, $m, $cru){
  $cod = em(em($e['con'], $id), 'sala'); if (!$cod || !isset($e['salas'][$cod])) return; $s = $e['salas'][$cod]; $dono = $s['dono'] === $id; $g = $s['gente'][$id]; $t = $m['t'];
  if ($t === 'rtc'){ foreach ($s['gente'] as $o => $x) if ($o !== $id && $x['n'] === em($m, 'para') && ($dono || $o === $s['dono'])) mandar($o, array('t' => 'rtc', 'de' => $g['n'], 'd' => (string)em($m, 'd'))); }
  elseif ($t === 'in' || $t === 'pronto'){ if (!$dono && $s['jogando']) mandar($s['dono'], '{"t":"de","v":' . $g['vaga'] . ',"m":' . $cru . '}'); }
  elseif ($dono){ $so = em($m, 'so'); foreach ($s['gente'] as $o => $x) if ($o !== $id && (!is_array($so) || in_array($x['n'], $so, true))) mandar($o, $cru); }
}
function faxina(){ $marca = PASTA . 'faxina.php'; clearstatcache(); if (@filemtime($marca) > time() - 6) return; @touch($marca); estado(function(&$e){ foreach (array_keys($e['con']) as $id){ $t = @file_get_contents(caixa($id)); $c = $t ? json_decode(substr($t, strlen(TRAVA)), true) : null; if ($t !== false && !$c) continue; $v = em($c, 'v', 0); if (!$v || $v < time() - (em($e['con'][$id], 'quem') ? 100 : 40)) sumir($e, $id); } }); }

// ---------- pedido ----------
if (!preparar() || !is_writable(PASTA)) sai(array('online' => false, 'motivo' => 'a pasta do jogo nao aceita gravacao'));
if (isset($_GET['salas'])){ faxina(); $l = array(); estado(function(&$e) use (&$l){ $l = abertas($e); }); sai(array('online' => true, 'salas' => $l)); }
$corpo = file_get_contents('php://input'); if (strlen($corpo) > 400000) sai(array('fora' => true), 413); $p = json_decode($corpo, true); if (!is_array($p)) sai(array('fora' => true), 400); $id = em($p, 'c');
if ($id === null){
  faxina(); $ip = em($_SERVER, 'REMOTE_ADDR', ''); $id = sorteio(24, 'abcdefghijklmnopqrstuvwxyz0123456789'); $ok = estado(function(&$e) use ($id, $ip){ $n = 0; foreach ($e['con'] as $x) if ($x['ip'] === $ip) $n++; if ($n >= CONEXOES_POR_REDE || count($e['con']) >= MAX_CONEXOES) return false; $e['con'][$id] = array('ip' => $ip, 'sala' => null); return true; });
  if (!$ok) sai(array('fora' => true)); mexer(caixa($id), true, function(&$c){ $c = array('b' => 0, 's' => 0, 'v' => time(), 'm' => array()); }); $novo = $id;
} elseif (!is_string($id) || !preg_match('/^[a-z0-9]{24}$/', $id) || !is_file(caixa($id))) sai(array('fora' => true));
if (em($p, 'sair')){ estado(function(&$e) use ($id){ sumir($e, $id); }); sai(array('fora' => true)); }
// b: numero do pacote, para nao repetir o que ja chegou; a: ultimo recado que o navegador recebeu
$lote = (int)em($p, 'b', 0); $visto = (int)em($p, 'a', 0); $novoLote = mexer(caixa($id), false, function(&$c) use ($lote, $visto){ if (!$c) return false; $c['v'] = time(); $l = array(); foreach ($c['m'] as $x) if ($x[0] > $visto) $l[] = $x; $c['m'] = $l; $n = $lote > $c['b']; if ($n) $c['b'] = $lote; return $n; });
if ($novoLote && is_array(em($p, 'm'))){
  $acoes = array(); $recados = array(); foreach (array_slice($p['m'], 0, 60) as $cru){ if (!is_string($cru) || strlen($cru) > 60000) continue; $m = json_decode($cru, true); if (!is_array($m) || !is_string(em($m, 't'))) continue; if (in_array($m['t'], array('rtc', 'in', 'pronto', 'q', 'vai'), true)) $recados[] = array($m, $cru); else $acoes[] = array($m, $cru); }
  if ($acoes) estado(function(&$e) use ($id, $acoes){ foreach ($acoes as $x) agir($e, $id, $x[0], $x[1]); });
  if ($recados){ $h = @fopen(PASTA . 'estado.php', 'r'); if ($h){ flock($h, LOCK_SH); $e = json_decode(substr(stream_get_contents($h), strlen(TRAVA)), true); flock($h, LOCK_UN); fclose($h); if ($e) foreach ($recados as $x) repassar($e, $id, $x[0], $x[1]); } }
}
faxina(); $r = array('m' => array()); if (isset($novo)) $r['c'] = $novo; $achou = mexer(caixa($id), false, function(&$c) use (&$r){ if (!$c) return false; $r['m'] = $c['m']; return true; }); if (!$achou) sai(array('fora' => true)); sai($r);
