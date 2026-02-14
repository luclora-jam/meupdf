import { createUploadArea, formatFileSize } from '../utils.js';

export function renderCompress(container) {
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
          <h1 class="page-title">Compactar PDF</h1>
          <p class="page-subtitle">Reduza o tamanho do arquivo mantendo a qualidade</p>
        </div>
      </div>

      <div id="upload-zone"></div>

      <div class="btn-group">
        <button class="btn btn-primary" id="compress-btn" disabled>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <polyline points="4 14 10 14 10 20"/>
            <polyline points="20 10 14 10 14 4"/>
            <line x1="14" y1="10" x2="21" y2="3"/>
            <line x1="3" y1="21" x2="10" y2="14"/>
          </svg>
          Compactar
        </button>
      </div>

      <div class="progress-container" id="progress">
        <div class="progress-label">
          <span id="progress-text">Compactando...</span>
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
        <div class="result-title">✅ Compactação concluída!</div>
        <div class="result-stats">
          <div class="result-stat">
            <div class="result-stat-value" id="original-size">-</div>
            <div class="result-stat-label">Tamanho original</div>
          </div>
          <div class="result-stat">
            <div class="result-stat-value" id="compressed-size">-</div>
            <div class="result-stat-label">Tamanho final</div>
          </div>
          <div class="result-stat">
            <div class="result-stat-value" id="reduction">-</div>
            <div class="result-stat-label">Redução</div>
          </div>
        </div>
        <div class="btn-group">
          <button class="btn btn-download" id="download-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Baixar PDF compactado
          </button>
          <button class="btn btn-outline" id="new-btn">Compactar outro arquivo</button>
        </div>
      </div>
    </div>
  `;

    let selectedFile = null;
    let downloadData = null;

    const uploadZone = document.getElementById('upload-zone');
    const compressBtn = document.getElementById('compress-btn');
    const progress = document.getElementById('progress');
    const error = document.getElementById('error');
    const result = document.getElementById('result');
    const downloadBtn = document.getElementById('download-btn');
    const newBtn = document.getElementById('new-btn');

    createUploadArea(uploadZone, (file) => {
        selectedFile = file;
        compressBtn.disabled = false;
        error.classList.remove('active');
        result.classList.remove('active');
        downloadData = null;
    });

    compressBtn.addEventListener('click', async () => {
        if (!selectedFile) return;

        error.classList.remove('active');
        result.classList.remove('active');
        progress.classList.add('active');
        compressBtn.disabled = true;

        try {
            const formData = new FormData();
            formData.append('pdf', selectedFile);

            const response = await fetch('/api/compress', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            progress.classList.remove('active');

            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Falha ao compactar o PDF');
            }

            downloadData = data;
            document.getElementById('original-size').textContent = formatFileSize(data.originalSize);
            document.getElementById('compressed-size').textContent = formatFileSize(data.compressedSize);
            document.getElementById('reduction').textContent = `${data.reduction}%`;
            result.classList.add('active');
        } catch (err) {
            progress.classList.remove('active');
            document.getElementById('error-text').textContent = err.message;
            error.classList.add('active');
            compressBtn.disabled = false;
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
        compressBtn.disabled = true;
        result.classList.remove('active');
        error.classList.remove('active');
        // Re-render upload area
        uploadZone.innerHTML = '';
        createUploadArea(uploadZone, (file) => {
            selectedFile = file;
            compressBtn.disabled = false;
            error.classList.remove('active');
            result.classList.remove('active');
            downloadData = null;
        });
    });
}
