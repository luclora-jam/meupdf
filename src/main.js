import './style.css';
import { renderHome } from './pages/home.js';
import { renderCompress } from './pages/compress.js';
import { renderSplit } from './pages/split.js';
import { renderOcr } from './pages/ocr.js';

const app = document.getElementById('app');

function router() {
    const hash = window.location.hash || '#/';

    // Page transition
    app.classList.add('page-exit');

    setTimeout(() => {
        switch (hash) {
            case '#/compress':
                renderCompress(app);
                break;
            case '#/split':
                renderSplit(app);
                break;
            case '#/ocr':
                renderOcr(app);
                break;
            default:
                renderHome(app);
                break;
        }

        app.classList.remove('page-exit');
        app.classList.add('page-enter');
        setTimeout(() => app.classList.remove('page-enter'), 400);
    }, 200);
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', router);
