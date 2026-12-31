// Monta a pasta pronta para a hospedagem (FileZilla, FTP, public_html). Leva o site e o servidor online, que so liga se houver Node.js.
// uso: npm ci --omit=dev && node ferramentas/pacote.js <pasta de saida>
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..'), saida = process.argv[2];
if (!saida || fs.existsSync(saida)){ console.error('informe uma pasta de saida que ainda nao exista'); process.exit(1); }
let n = 0, total = 0; const copia = r => { const a = path.join(raiz, r), b = path.join(saida, r); if (fs.statSync(a).isDirectory()) return fs.readdirSync(a).forEach(f => copia(path.join(r, f))); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); n++; total += fs.statSync(b).size; };
[...fs.readdirSync(raiz).filter(f => /\.(js|css|html|php)$/.test(f)), 'package.json', 'package-lock.json', 'lib', 'assets', 'node_modules/ws'].forEach(copia);
fs.writeFileSync(path.join(saida, '.htaccess'), `# Street Futsal: tipos de arquivo, compressao e atualizacao
DirectoryIndex index.html
<IfModule mod_mime.c>
  AddType text/javascript .js
  AddType text/css .css
  AddType model/gltf-binary .glb
  AddType font/woff2 .woff2
  AddType image/webp .webp
  AddType audio/mpeg .mp3
  AddType audio/wav .wav
</IfModule>
<IfModule mod_deflate.c>
  <IfModule mod_filter.c>
    AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript model/gltf-binary
  </IfModule>
</IfModule>
<IfModule mod_headers.c>
  Header set Cache-Control "no-cache"
  Header set X-Content-Type-Options "nosniff"
</IfModule>
# a parte do servidor online nao aparece para os visitantes
<IfModule mod_alias.c>
  RedirectMatch 404 "/(server\\.js|package(-lock)?\\.json|node_modules(/.*)?|online_dados(/.*)?)$"
</IfModule>
`);
console.log(`${n + 1} arquivos, ${(total/1e6).toFixed(1)} MB em ${saida}`);
