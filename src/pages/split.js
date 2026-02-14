import { createUploadArea, formatFileSize } from '../utils.js';

export function renderSplit(container) {
    container.innerHTML = `
    <div class="page-container">
      <div class="page-header">
        <a href="#/" class="back-btn" title="Voltar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12 19 5 12 12 5"/>
          </svg>
        </a>
        <div>
          <h1 class="page-title">Dividir PDF</h1>
          <p class="page-subtitle">Separe páginas ou divida em múltiplos arquivos</p>
        </div>
      </div>

      <div id="upload-zone"></div>

      <div id="page-info" style="display:none;">
        <div class="form-group">
          <label class="form-label">Intervalo de páginas</label>
          <input type="text" class="form-input" id="page-ranges" placeholder="Ex: 1-3, 5, 7-10 (deixe vazio para todas)"/>
          <p class="form-hint" id="page-count-hint">Carregando informações do PDF...</p>
        </div>
      </div>

      <div class="btn-group">
        <button class="btn btn-ocean" id="split-btn" disabled>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="3" width="7" height="18" rx="1"/>
            <rect x="15" y="3" width="7" height="18" rx="1"/>
          </svg>
          Dividir
        </button>
      </div>

      <div class="progress-container" id="progress">
        <div class="progress-label">
          <span id="progress-text">Dividindo PDF...</span>
          <span id="progress-percent"></span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill indeterminate" id="progress-fill"></div>
        </div>
      </div>

      <div class="error-message" id="error">
        <span>⚠️</span>
        <span id="error-text"></span>
      </div>

      <div class="result-panel" id="result">
        <div class="result-title">✅ PDF dividido com sucesso!</div>
        <div class="result-stats">
          <div class="result-stat">
            <div class="result-stat-value" id="total-pages">-</div>
            <div class="result-stat-label">Total de páginas</div>
          </div>
          <div class="result-stat">
            <div class="result-stat-value" id="split-count">-</div>
            <div class="result-stat-label">Arquivos gerados</div>
          </div>
        </div>
        <div class="btn-group">
          <button class="btn btn-download" id="download-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Baixar arquivos (ZIP)
          </button>
          <button class="btn btn-outline" id="new-btn">Dividir outro arquivo</button>
        </div>
      </div>
    </div>
  `;

    let selectedFile = null;
    let downloadData = null;

    const uploadZone = document.getElementById('upload-zone');
    const splitBtn = document.getElementById('split-btn');
    const pageInfo = document.getElementById('page-info');
    const pageRanges = document.getElementById('page-ranges');
    const pageCountHint = document.getElementById('page-count-hint');
    const progress = document.getElementById('progress');
    const error = document.getElementById('error');
    const result = document.getElementById('result');
    const downloadBtn = document.getElementById('download-btn');
    const newBtn = document.getElementById('new-btn');

    createUploadArea(uploadZone, async (file) => {
        selectedFile = file;
        splitBtn.disabled = false;
        error.classList.remove('active');
        result.classList.remove('active');
        downloadData = null;
        pageInfo.style.display = 'block';
        pageRanges.value = '';

        // Get page count
        try {
            const formData = new FormData();
            formData.append('pdf', file);
            const resp = await fetch('/api/pagecount', { method: 'POST', body: formData });
            const data = await resp.json();
            if (data.success) {
                pageCountHint.textContent = `O PDF tem ${data.pageCount} página(s). Deixe vazio para dividir todas as páginas individualmente.`;
            }
        } catch {
            pageCountHint.textContent = 'Não foi possível obter o número de páginas.';
        }
    });

    splitBtn.addEventListener('click', async () => {
        if (!selectedFile) return;

        error.classList.remove('active');
        result.classList.remove('active');
        progress.classList.add('active');
        splitBtn.disabled = true;

        try {
            const formData = new FormData();
            formData.append('pdf', selectedFile);
            formData.append('ranges', pageRanges.value);

            const response = await fetch('/api/split', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            progress.classList.remove('active');

            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Falha ao dividir o PDF');
            }

            downloadData = data;
            document.getElementById('total-pages').textContent = data.totalPages;
            document.getElementById('split-count').textContent = data.splitCount;
            result.classList.add('active');
        } catch (err) {
            progress.classList.remove('active');
            document.getElementById('error-text').textContent = err.message;
            error.classList.add('active');
            splitBtn.disabled = false;
        }
    });

    downloadBtn.addEventListener('click', () => {
        if (!downloadData) return;
        const a = document.createElement('a');
        a.href = downloadData.downloadUrl;
        a.download = downloadData.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
    });

    newBtn.addEventListener('click', () => {
        selectedFile = null;
        downloadData = null;
        splitBtn.disabled = true;
        result.classList.remove('active');
        error.classList.remove('active');
        pageInfo.style.display = 'none';
        uploadZone.innerHTML = '';
        createUploadArea(uploadZone, async (file) => {
            selectedFile = file;
            splitBtn.disabled = false;
            error.classList.remove('active');
            result.classList.remove('active');
            downloadData = null;
            pageInfo.style.display = 'block';
            pageRanges.value = '';
            try {
                const formData = new FormData();
                formData.append('pdf', file);
                const resp = await fetch('/api/pagecount', { method: 'POST', body: formData });
                const data = await resp.json();
                if (data.success) {
                    pageCountHint.textContent = `O PDF tem ${data.pageCount} página(s). Deixe vazio para dividir todas as páginas individualmente.`;
                }
            } catch {
                pageCountHint.textContent = 'Não foi possível obter o número de páginas.';
            }
        });
    });
}
