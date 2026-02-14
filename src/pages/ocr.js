import { createUploadArea } from '../utils.js';

export function renderOcr(container) {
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
          <h1 class="page-title">OCR de PDF</h1>
          <p class="page-subtitle">Extraia texto de PDFs escaneados ou imagens</p>
        </div>
      </div>

      <div id="upload-zone"></div>

      <div class="form-group">
        <label class="form-label">Idioma do documento</label>
        <select class="form-select" id="language">
          <option value="por">Português</option>
          <option value="eng">Inglês</option>
          <option value="spa">Espanhol</option>
          <option value="fra">Francês</option>
          <option value="deu">Alemão</option>
          <option value="ita">Italiano</option>
          <option value="por+eng">Português + Inglês</option>
        </select>
        <p class="form-hint">Selecione o idioma principal do texto no PDF para melhores resultados.</p>
      </div>

      <div class="btn-group">
        <button class="btn btn-amber" id="ocr-btn" disabled>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="4 7 4 4 20 4 20 7"/>
            <line x1="9" y1="20" x2="15" y2="20"/>
            <line x1="12" y1="4" x2="12" y2="20"/>
          </svg>
          Extrair texto
        </button>
      </div>

      <div class="progress-container" id="progress">
        <div class="progress-label">
          <span id="progress-text">Processando OCR... isso pode levar alguns minutos</span>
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
        <div class="result-title">✅ OCR concluído!</div>
        <div class="result-stats">
          <div class="result-stat">
            <div class="result-stat-value" id="num-pages">-</div>
            <div class="result-stat-label">Páginas processadas</div>
          </div>
          <div class="result-stat">
            <div class="result-stat-value" id="char-count">-</div>
            <div class="result-stat-label">Caracteres extraídos</div>
          </div>
        </div>

        <div class="text-preview" id="text-preview"></div>

        <div class="btn-group">
          <button class="btn btn-download" id="download-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Baixar texto (TXT)
          </button>
          <button class="btn btn-outline" id="copy-btn">
            📋 Copiar texto
          </button>
          <button class="btn btn-outline" id="new-btn">Processar outro arquivo</button>
        </div>
      </div>
    </div>
  `;

    let selectedFile = null;
    let downloadData = null;
    let extractedText = '';

    const uploadZone = document.getElementById('upload-zone');
    const ocrBtn = document.getElementById('ocr-btn');
    const language = document.getElementById('language');
    const progress = document.getElementById('progress');
    const error = document.getElementById('error');
    const result = document.getElementById('result');
    const downloadBtn = document.getElementById('download-btn');
    const copyBtn = document.getElementById('copy-btn');
    const newBtn = document.getElementById('new-btn');
    const textPreview = document.getElementById('text-preview');

    createUploadArea(uploadZone, (file) => {
        selectedFile = file;
        ocrBtn.disabled = false;
        error.classList.remove('active');
        result.classList.remove('active');
        downloadData = null;
        extractedText = '';
    });

    ocrBtn.addEventListener('click', async () => {
        if (!selectedFile) return;

        error.classList.remove('active');
        result.classList.remove('active');
        progress.classList.add('active');
        ocrBtn.disabled = true;

        try {
            const formData = new FormData();
            formData.append('pdf', selectedFile);
            formData.append('language', language.value);

            const response = await fetch('/api/ocr', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            progress.classList.remove('active');

            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Falha ao realizar OCR no PDF');
            }

            downloadData = data;
            extractedText = data.text;
            document.getElementById('num-pages').textContent = data.numPages;
            document.getElementById('char-count').textContent = data.text.length.toLocaleString('pt-BR');
            textPreview.textContent = data.text;
            result.classList.add('active');
        } catch (err) {
            progress.classList.remove('active');
            document.getElementById('error-text').textContent = err.message;
            error.classList.add('active');
            ocrBtn.disabled = false;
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

    copyBtn.addEventListener('click', async () => {
        if (!extractedText) return;
        try {
            await navigator.clipboard.writeText(extractedText);
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '✅ Copiado!';
            setTimeout(() => { copyBtn.innerHTML = originalText; }, 2000);
        } catch {
            // Fallback
            const textarea = document.createElement('textarea');
            textarea.value = extractedText;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            textarea.remove();
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '✅ Copiado!';
            setTimeout(() => { copyBtn.innerHTML = originalText; }, 2000);
        }
    });

    newBtn.addEventListener('click', () => {
        selectedFile = null;
        downloadData = null;
        extractedText = '';
        ocrBtn.disabled = true;
        result.classList.remove('active');
        error.classList.remove('active');
        textPreview.textContent = '';
        uploadZone.innerHTML = '';
        createUploadArea(uploadZone, (file) => {
            selectedFile = file;
            ocrBtn.disabled = false;
            error.classList.remove('active');
            result.classList.remove('active');
            downloadData = null;
            extractedText = '';
        });
    });
}
