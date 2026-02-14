/**
 * Format file size in human-readable form
 */
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Create a reusable upload area with drag & drop + click support
 */
export function createUploadArea(container, onFileSelected) {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
    <div class="upload-area" id="drop-zone">
      <div class="upload-icon">📄</div>
      <p class="upload-text">Arraste seu PDF aqui ou <strong>clique para selecionar</strong></p>
      <p class="upload-hint">Tamanho máximo: 100MB • Apenas arquivos PDF</p>
      <input type="file" accept=".pdf,application/pdf" id="file-input" style="display:none" />
    </div>
    <div class="file-selected" id="file-info" style="display:none;">
      <div class="file-selected-icon">📎</div>
      <div class="file-selected-info">
        <div class="file-selected-name" id="file-name"></div>
        <div class="file-selected-size" id="file-size"></div>
      </div>
      <button class="file-remove-btn" id="file-remove" title="Remover">✕</button>
    </div>
  `;

    container.appendChild(wrapper);

    const dropZone = wrapper.querySelector('#drop-zone');
    const fileInput = wrapper.querySelector('#file-input');
    const fileInfo = wrapper.querySelector('#file-info');
    const fileName = wrapper.querySelector('#file-name');
    const fileSize = wrapper.querySelector('#file-size');
    const fileRemove = wrapper.querySelector('#file-remove');

    function handleFile(file) {
        if (!file || file.type !== 'application/pdf') {
            return;
        }

        fileName.textContent = file.name;
        fileSize.textContent = formatFileSize(file.size);
        fileInfo.style.display = 'flex';

        if (onFileSelected) onFileSelected(file);
    }

    // Click to select
    dropZone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFile(e.target.files[0]);
        }
    });

    // Drag & drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    // Remove file
    fileRemove.addEventListener('click', () => {
        fileInfo.style.display = 'none';
        fileInput.value = '';
    });
}
