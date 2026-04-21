import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_ITEMS = 5;
const MAX_SIZE_KB = 500 * 1024; // 500 MB
const DEF_EXPIRY = 10;

let items = [];

app.use(express.json({ limit: "600mb" }));

const sizeKB = (content, isFile = false) =>
    (isFile ? content.split(",")[1] || content : content).length / 1024;

const isExpired = (createdAt, expiryMinutes) =>
    Date.now() - new Date(createdAt) > expiryMinutes * 60000;

const liveItems = () =>
    items.filter((i) => !isExpired(i.createdAt, i.expiryMinutes));

setInterval(() => {
    items = liveItems();
}, 5000);

app.get("/api/items", (req, res) => res.json(liveItems()));

app.post("/api/items", (req, res) => {
    const { type, content, fileName, expiryMinutes = DEF_EXPIRY } = req.body;

    if (items.length >= MAX_ITEMS)
        return res
            .status(400)
            .json({ error: `Slots llenos (${MAX_ITEMS}/${MAX_ITEMS}).` });

    const totalUsed = items.reduce(
        (acc, i) => acc + sizeKB(i.content, i.type === "file"),
        0
    );
    if (totalUsed + sizeKB(content, type === "file") > MAX_SIZE_KB)
        return res.status(400).json({ error: `Espacio lleno (Max 500MB).` });

    const item = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        type,
        content,
        fileName,
        expiryMinutes: Number(expiryMinutes),
        createdAt: new Date().toISOString(),
    };
    items.unshift(item);
    res.json(item);
});

app.delete("/api/items/:id", (req, res) => {
    items = items.filter((i) => i.id !== req.params.id);
    res.json({ success: true });
});

app.get("/", (req, res) =>
    res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>share.carrasco.lat</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; overflow: hidden; }
    #items-list::-webkit-scrollbar { width: 5px; }
    #items-list::-webkit-scrollbar-track { background: transparent; }
    #items-list::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 99px; }
    #items-list::-webkit-scrollbar-thumb:hover { background: #9ca3af; }
    .item-text::-webkit-scrollbar { width: 4px; }
    .item-text::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 99px; }
    #text-input:disabled { cursor: not-allowed; }
    #textarea-lock { pointer-events: none; }
  </style>
</head>
<body class="bg-gray-50 h-screen flex flex-col">

  <div id="drop-overlay" class="hidden fixed inset-0 z-[100] bg-violet-600/90 backdrop-blur-md flex flex-col items-center justify-center pointer-events-none">
    <svg class="w-16 h-16 text-white mb-4" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
    </svg>
    <p class="text-white text-2xl font-bold">Suelta para adjuntar</p>
    <p class="text-violet-200 mt-1 text-sm">Luego pulsa Enviar para compartir</p>
  </div>

  <nav class="bg-white/80 backdrop-blur-md border-b border-gray-200 flex-shrink-0">
    <div class="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
      <div class="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center shadow-sm flex-shrink-0">
        <svg class="w-4 h-4" fill="none" stroke="white" stroke-width="2" viewBox="0 0 24 24">
          <circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/>
          <path stroke-linecap="round" d="M8.3 13.2l7.4 4.4M15.7 6.4L8.3 10.8"/>
        </svg>
      </div>
      <h1 class="text-xl font-bold text-violet-600 tracking-tight">share.carrasco.lat</h1>
    </div>
  </nav>

  <div class="max-w-2xl mx-auto w-full px-4 pt-5 flex flex-col flex-1 min-h-0" style="height: calc(100vh - 56px);">

    <div class="flex items-center gap-2 mb-3 flex-shrink-0">
      <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
      <span class="text-xs font-bold uppercase tracking-widest text-gray-400">Nuevo contenido</span>
    </div>

    <div id="upload-card" class="bg-white rounded-2xl border-2 border-gray-200 overflow-hidden mb-5 flex-shrink-0">
      <div id="file-preview" class="hidden px-4 pt-4 pb-3">
        <div class="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-200">
          <div class="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="#ea580c" stroke-width="1.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
            </svg>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-gray-800 truncate" id="preview-name"></p>
            <p class="text-xs text-gray-400 mt-0.5" id="preview-size"></p>
          </div>
          <button id="clear-file" class="w-7 h-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      <div class="relative px-4 pt-4 pb-0" id="textarea-wrap">
        <textarea id="text-input"
          class="w-full h-24 text-base bg-transparent outline-none resize-none overflow-y-auto text-gray-800 placeholder:text-gray-300 leading-snug"
          placeholder="Escribe, pega un link o suelta un archivo..."></textarea>
        <div id="textarea-lock" class="hidden absolute inset-0 flex items-center justify-center rounded-xl">
          <svg class="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
          </svg>
        </div>
      </div>

      <div class="flex items-center justify-between px-3 pb-3 pt-2 border-t border-gray-100 mt-2 gap-3">
        <div class="flex items-center gap-2">
          <button id="attach-btn" title="Adjuntar archivo"
            class="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-violet-600 hover:border-violet-200 hover:bg-violet-50 transition-all flex-shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"/>
            </svg>
          </button>
          <input type="file" id="file-input" class="hidden">
          <select id="time-select" class="text-sm font-semibold px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 outline-none cursor-pointer hover:border-violet-300 transition-colors">
            <option value="10">10 min</option>
            <option value="60">1 hora</option>
            <option value="480">8 horas</option>
            <option value="2880">48 horas</option>
          </select>
        </div>
        <button id="send-btn" class="bg-violet-600 hover:bg-violet-700 active:scale-95 text-white text-sm font-bold px-6 py-2 rounded-xl shadow-lg shadow-violet-200 transition-all disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed">
          Enviar
        </button>
      </div>
    </div>
    <div class="h-8"></div>

    <div class="flex items-center justify-between mb-3 flex-shrink-0">
      <div class="flex items-center gap-2">
        <svg class="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
        </svg>
        <span class="text-xs font-bold uppercase tracking-widest text-gray-400">Compartido</span>
      </div>
      <div class="flex gap-1.5">
        <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full border border-gray-200 bg-gray-50 text-gray-400" id="storage-badge">0 KB / 500 MB</span>
        <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full border border-gray-200 bg-gray-50 text-gray-400" id="count-badge">0 / 5</span>
      </div>
    </div>

    <div id="items-list" class="flex-1 overflow-y-auto min-h-0 pr-1 pb-6" style="scrollbar-width: thin; scrollbar-color: #d1d5db transparent;"></div>
    <div class="flex-shrink-0 h-10"></div>
  </div>

<script>
  const MAX_ITEMS = 5, MAX_KB = 500 * 1024, DEF_EXP = 10;
  let items = [], pendingFile = null;

  const isUrl = s => { try { const u = new URL(s); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; } };
  const sizeKB = (c, isFile) => ((isFile ? c.split(',')[1] || c : c).length) / 1024;
  const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b/1024) + ' KB' : (b/1048576).toFixed(1) + ' MB';
  const fmtMB = kb => kb < 1024 ? Math.round(kb) + ' KB' : (kb/1024).toFixed(1) + ' MB';
  const timeLeft = (createdAt, exp) => {
    const d = new Date(createdAt).getTime() + exp * 60000 - Date.now();
    if (d <= 0) return 'Expirado';
    const m = Math.floor(d/60000), h = Math.floor(m/60), days = Math.floor(h/24);
    return days > 0 ? days+'d '+(h%24)+'h' : h > 0 ? h+'h '+(m%60)+'min' : m+'min';
  };

  const $ = id => document.getElementById(id);
  const textInput = $('text-input'), sendBtn = $('send-btn'),
        attachBtn = $('attach-btn'), lockOverlay = $('textarea-lock');

  // Pre-create toast
  const toast = Object.assign(document.createElement('div'), {
    className: 'fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-lg opacity-0 transition-opacity duration-200 pointer-events-none z-50'
  });
  document.body.appendChild(toast);
  let toastTimer;
  const showToast = msg => {
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 1800);
  };

  const api = {
    get: () => fetch('/api/items').then(r => r.json()),
    add: (type, content, fileName, expiryMinutes) => fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, content, fileName, expiryMinutes })
    }).then(r => r.json()),
    del: id => fetch('/api/items/' + id, { method: 'DELETE' })
  };

  const showFilePreview = (name, bytes, base64) => {
    pendingFile = { name, bytes, base64 };
    $('preview-name').textContent = name;
    $('preview-size').textContent = fmtSize(bytes);
    $('file-preview').classList.remove('hidden');
    $('textarea-wrap').classList.add('hidden');
  };

  const clearFilePreview = () => {
    pendingFile = null;
    $('file-preview').classList.add('hidden');
    $('textarea-wrap').classList.remove('hidden');
    $('file-input').value = '';
  };

  const renderCard = item => {
    const isFile = item.type === 'file', isLink = item.type === 'link';
    const tl = timeLeft(item.createdAt, item.expiryMinutes || DEF_EXP);
    const tagCls = isFile ? 'bg-orange-50 text-orange-600 border-orange-100'
                 : isLink ? 'bg-blue-50 text-blue-600 border-blue-100'
                 : 'bg-gray-100 text-gray-500 border-gray-200';
    const tagLabel = isFile ? 'Archivo' : isLink ? 'Link' : 'Texto';

    const bodyHtml = isFile
      ? \`<div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="#ea580c" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
          </div>
          <div>
            <p class="text-sm font-semibold text-gray-800 truncate">\${item.fileName || 'Archivo'}</p>
            <p class="text-sm text-gray-400 mt-0.5">\${fmtMB(sizeKB(item.content, true))}</p>
          </div>
        </div>\`
      : \`<pre class="item-text text-sm text-gray-700 font-mono whitespace-pre-wrap break-words leading-relaxed max-h-32 overflow-y-auto">\${item.content.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>\`;

    const actionsHtml = isFile
      ? \`<a href="\${item.content}" download="\${item.fileName || 'archivo'}" class="flex-1 flex items-center justify-center gap-1.5 text-sm font-semibold py-2 rounded-xl bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          Descargar
        </a>\`
      : (isLink ? \`<a href="\${item.content}" target="_blank" rel="noopener noreferrer" class="flex-1 flex items-center justify-center gap-1.5 text-sm font-semibold py-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-100 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
          Abrir
        </a>\` : '')
      + \`<button onclick="copyItem('\${item.id}')" class="flex-1 flex items-center justify-center gap-1.5 text-sm font-semibold py-2 rounded-xl bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
          Copiar
        </button>\`;

    return \`<div class="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-2.5 hover:shadow-md transition-shadow">
      <div class="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border \${tagCls}">\${tagLabel}</span>
          <span class="flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-full">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path stroke-linecap="round" d="M12 6v6l4 2"/></svg>
            <span data-timer="\${item.id}">\${tl}</span>
          </span>
        </div>
        <button onclick="deleteItem('\${item.id}')" class="w-7 h-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="px-4 py-3">\${bodyHtml}</div>
      <div class="px-3 pb-3 flex gap-2">\${actionsHtml}</div>
    </div>\`;
  };

  const render = () => {
    const totalKB = items.reduce((a, i) => a + sizeKB(i.content, i.type === 'file'), 0);
    $('storage-badge').textContent = fmtMB(totalKB) + ' / 500 MB';
    $('count-badge').textContent = items.length + ' / ' + MAX_ITEMS;

    const full = items.length >= MAX_ITEMS || totalKB >= MAX_KB;
    textInput.disabled = full;
    textInput.placeholder = full ? '' : 'Escribe, pega un link o suelta un archivo...';
    sendBtn.disabled = full;
    attachBtn.disabled = full;
    lockOverlay.classList.toggle('hidden', !full);
    attachBtn.classList.toggle('opacity-40', full);
    attachBtn.classList.toggle('cursor-not-allowed', full);
    attachBtn.classList.toggle('hover:text-violet-600', !full);
    attachBtn.classList.toggle('hover:border-violet-200', !full);
    attachBtn.classList.toggle('hover:bg-violet-50', !full);

    $('items-list').innerHTML = items.length
      ? items.map(renderCard).join('')
      : \`<div class="text-center py-14">
          <div class="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <svg class="w-6 h-6" fill="none" stroke="#9ca3af" stroke-width="1.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
            </svg>
          </div>
          <p class="text-base text-gray-400">Nada compartido aún</p>
        </div>\`;
  };

  window.deleteItem = async id => { await api.del(id); items = items.filter(i => i.id !== id); render(); };
  window.copyItem = async id => {
    const it = items.find(i => i.id === id);
    if (it) try { await navigator.clipboard.writeText(it.content); showToast('¡Copiado!'); }
             catch { showToast('No se pudo copiar'); }
  };

  sendBtn.onclick = async () => {
    const expiry = parseInt($('time-select').value) || DEF_EXP;
    let res;
    if (pendingFile) {
      res = await api.add('file', pendingFile.base64, pendingFile.name, expiry);
      if (res.error) { alert(res.error); return; }
      clearFilePreview();
    } else {
      const text = textInput.value.trim();
      if (!text) return;
      res = await api.add(isUrl(text) ? 'link' : 'text', text, null, expiry);
      if (res.error) { alert(res.error); return; }
      textInput.value = '';
    }
    items.unshift(res);
    render();
  };

  const handleFile = f => {
    if (!f) return;
    if (f.size > MAX_KB * 1024) { alert('Archivo muy grande (Max 500MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => showFilePreview(f.name, f.size, reader.result);
    reader.readAsDataURL(f);
  };

  $('clear-file').onclick = clearFilePreview;
  attachBtn.onclick = () => { if (!attachBtn.disabled) $('file-input').click(); };
  $('file-input').onchange = e => { handleFile(e.target.files[0]); e.target.value = ''; };

  // Drag & drop
  let dragDepth = 0;
  const dropOverlay = $('drop-overlay');
  document.body.addEventListener('dragenter', e => {
    if (!e.dataTransfer.types?.includes('Files')) return;
    e.preventDefault();
    if (++dragDepth === 1) dropOverlay.classList.remove('hidden');
  });
  document.body.addEventListener('dragleave', e => {
    e.preventDefault();
    if (--dragDepth <= 0) { dragDepth = 0; dropOverlay.classList.add('hidden'); }
  });
  document.body.addEventListener('dragover', e => e.preventDefault());
  document.body.addEventListener('drop', e => {
    e.preventDefault(); dragDepth = 0; dropOverlay.classList.add('hidden');
    handleFile(e.dataTransfer.files?.[0]);
  });

  setInterval(() => {
    items.forEach(i => {
      const el = document.querySelector(\`[data-timer="\${i.id}"]\`);
      if (el) el.textContent = timeLeft(i.createdAt, i.expiryMinutes || DEF_EXP);
    });
  }, 10000);

  api.get().then(data => { items = data; render(); }).catch(() => render());
<\/script>
</body></html>`)
);

app.listen(PORT, () =>
    console.log(
        `\n🚀 share.carrasco.lat corriendo en http://localhost:${PORT}\n`
    )
);
