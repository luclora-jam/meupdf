export function renderHome(container) {
    container.innerHTML = `
    <section class="hero">
      <div class="hero-badge">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
          <polyline points="13 2 13 9 20 9"/>
        </svg>
        Ferramentas de PDF gratuitas
      </div>
      <h1>Trabalhe com seus <span>PDFs</span><br/>de forma simples</h1>
      <p>Comprima, divida e extraia texto de arquivos PDF com apenas alguns cliques. Rápido, gratuito e direto no navegador.</p>
    </section>

    <div class="features-grid">
      <a href="#/compress" class="feature-card feature-card--coral" id="card-compress">
        <div class="feature-icon feature-icon--coral">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="4 14 10 14 10 20"/>
            <polyline points="20 10 14 10 14 4"/>
            <line x1="14" y1="10" x2="21" y2="3"/>
            <line x1="3" y1="21" x2="10" y2="14"/>
          </svg>
        </div>
        <h3>Compactar PDF</h3>
        <p>Reduza o tamanho do seu arquivo PDF mantendo a qualidade. Ideal para envio por e-mail.</p>
        <div class="feature-arrow">
          Acessar <span>→</span>
        </div>
      </a>

      <a href="#/split" class="feature-card feature-card--ocean" id="card-split">
        <div class="feature-icon feature-icon--ocean">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="3" width="7" height="18" rx="1"/>
            <rect x="15" y="3" width="7" height="18" rx="1"/>
            <line x1="12" y1="6" x2="12" y2="18" stroke-dasharray="2 2"/>
          </svg>
        </div>
        <h3>Dividir PDF</h3>
        <p>Separe páginas específicas ou divida seu PDF em múltiplos arquivos menores.</p>
        <div class="feature-arrow">
          Acessar <span>→</span>
        </div>
      </a>

      <a href="#/ocr" class="feature-card feature-card--amber" id="card-ocr">
        <div class="feature-icon feature-icon--amber">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="4 7 4 4 20 4 20 7"/>
            <line x1="9" y1="20" x2="15" y2="20"/>
            <line x1="12" y1="4" x2="12" y2="20"/>
          </svg>
        </div>
        <h3>OCR de PDF</h3>
        <p>Extraia texto de PDFs escaneados ou imagens usando reconhecimento óptico de caracteres.</p>
        <div class="feature-arrow">
          Acessar <span>→</span>
        </div>
      </a>
    </div>

    <footer class="footer">
      MeuPDF &mdash; Feito com ❤️ para simplificar o trabalho com PDFs
    </footer>
  `;
}
