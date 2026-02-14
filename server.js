import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import archiver from 'archiver';
import Tesseract from 'tesseract.js';
import mupdf from 'mupdf';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Ensure temp directory exists
const TEMP_DIR = path.join(__dirname, 'temp');
if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());

// Multer config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, TEMP_DIR),
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    },
});
const upload = multer({
    storage,
    limits: { fileSize: 100 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'), false);
        }
    },
});

// Helper: clean up temp file after delay
function cleanupFile(filePath) {
    setTimeout(() => {
        fs.unlink(filePath, () => { });
    }, 120000);
}

// ─── COMPRESS ENDPOINT ───────────────────────────────────────────────
app.post('/api/compress', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No PDF file uploaded' });
        }

        const inputPath = req.file.path;
        const pdfBytes = fs.readFileSync(inputPath);
        const originalSize = pdfBytes.length;

        // Load and re-serialize the PDF (removes unused objects, optimizes structure)
        const pdfDoc = await PDFDocument.load(pdfBytes, {
            ignoreEncryption: true,
        });

        // Remove metadata to reduce size
        pdfDoc.setTitle('');
        pdfDoc.setAuthor('');
        pdfDoc.setSubject('');
        pdfDoc.setKeywords([]);
        pdfDoc.setProducer('');
        pdfDoc.setCreator('');

        const compressedBytes = await pdfDoc.save({
            useObjectStreams: true,
            addDefaultPage: false,
            objectsPerTick: 100,
        });

        const compressedSize = compressedBytes.length;
        const outputPath = path.join(TEMP_DIR, `compressed_${uuidv4()}.pdf`);
        fs.writeFileSync(outputPath, compressedBytes);

        fs.unlinkSync(inputPath);
        cleanupFile(outputPath);

        res.json({
            success: true,
            originalSize,
            compressedSize,
            reduction: Math.round((1 - compressedSize / originalSize) * 100),
            downloadUrl: `/api/download/${path.basename(outputPath)}`,
            filename: `compressed_${req.file.originalname}`,
        });
    } catch (err) {
        console.error('Compress error:', err);
        if (req.file) fs.unlink(req.file.path, () => { });
        res.status(500).json({ error: 'Failed to compress PDF' });
    }
});

// ─── SPLIT ENDPOINT ──────────────────────────────────────────────────
app.post('/api/split', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No PDF file uploaded' });
        }

        const inputPath = req.file.path;
        const pdfBytes = fs.readFileSync(inputPath);
        const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const totalPages = pdfDoc.getPageCount();

        // Parse page ranges
        let ranges = [];
        const rangeStr = req.body?.ranges || '';

        if (!rangeStr || rangeStr.trim() === '' || rangeStr.trim().toLowerCase() === 'all') {
            for (let i = 0; i < totalPages; i++) {
                ranges.push({ start: i, end: i });
            }
        } else {
            const parts = rangeStr.split(',').map((s) => s.trim());
            for (const part of parts) {
                if (part.includes('-')) {
                    const [s, e] = part.split('-').map((n) => parseInt(n.trim()) - 1);
                    if (!isNaN(s) && !isNaN(e) && s >= 0 && e < totalPages && s <= e) {
                        ranges.push({ start: s, end: e });
                    }
                } else {
                    const pageNum = parseInt(part) - 1;
                    if (!isNaN(pageNum) && pageNum >= 0 && pageNum < totalPages) {
                        ranges.push({ start: pageNum, end: pageNum });
                    }
                }
            }
        }

        if (ranges.length === 0) {
            fs.unlinkSync(inputPath);
            return res.status(400).json({ error: 'Invalid page ranges' });
        }

        // Create ZIP with split PDFs
        const zipPath = path.join(TEMP_DIR, `split_${uuidv4()}.zip`);
        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        archive.pipe(output);

        const originalName = req.file.originalname.replace('.pdf', '');

        for (let i = 0; i < ranges.length; i++) {
            const { start, end } = ranges[i];
            const newPdf = await PDFDocument.create();
            const pageIndices = [];
            for (let p = start; p <= end; p++) {
                pageIndices.push(p);
            }
            const copiedPages = await newPdf.copyPages(pdfDoc, pageIndices);
            copiedPages.forEach((page) => newPdf.addPage(page));

            const newPdfBytes = await newPdf.save();
            const label =
                start === end ? `page_${start + 1}` : `pages_${start + 1}-${end + 1}`;
            archive.append(Buffer.from(newPdfBytes), {
                name: `${originalName}_${label}.pdf`,
            });
        }

        await archive.finalize();
        await new Promise((resolve) => output.on('close', resolve));

        fs.unlinkSync(inputPath);
        cleanupFile(zipPath);

        res.json({
            success: true,
            totalPages,
            splitCount: ranges.length,
            downloadUrl: `/api/download/${path.basename(zipPath)}`,
            filename: `${originalName}_split.zip`,
        });
    } catch (err) {
        console.error('Split error:', err);
        if (req.file) fs.unlink(req.file.path, () => { });
        res.status(500).json({ error: 'Failed to split PDF' });
    }
});

// ─── OCR ENDPOINT ────────────────────────────────────────────────────
app.post('/api/ocr', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No PDF file uploaded' });
        }

        const inputPath = req.file.path;
        const language = req.body?.language || 'por';
        const pdfBuffer = fs.readFileSync(inputPath);

        // Use mupdf to render PDF pages to PNG images
        const doc = mupdf.Document.openDocument(pdfBuffer, 'application/pdf');
        const numPages = doc.countPages();

        let fullText = '';
        const pageTexts = [];

        // Create tesseract worker
        const worker = await Tesseract.createWorker(language);

        for (let pageNum = 0; pageNum < numPages; pageNum++) {
            const page = doc.loadPage(pageNum);
            // Scale 2x for better OCR quality
            const scaleMatrix = mupdf.Matrix.scale(2, 2);
            const pixmap = page.toPixmap(scaleMatrix, mupdf.ColorSpace.DeviceRGB, false);
            const pngBuffer = pixmap.asPNG();

            // OCR the image
            const {
                data: { text },
            } = await worker.recognize(pngBuffer);

            pageTexts.push({
                page: pageNum + 1,
                text: text.trim(),
            });
            fullText += `--- Página ${pageNum + 1} ---\n${text.trim()}\n\n`;

            pixmap.destroy();
            page.destroy();
        }

        await worker.terminate();
        doc.destroy();

        // Save text to file
        const textPath = path.join(TEMP_DIR, `ocr_${uuidv4()}.txt`);
        fs.writeFileSync(textPath, fullText, 'utf-8');

        fs.unlinkSync(inputPath);
        cleanupFile(textPath);

        res.json({
            success: true,
            numPages,
            language,
            text: fullText,
            pageTexts,
            downloadUrl: `/api/download/${path.basename(textPath)}`,
            filename: `${req.file.originalname.replace('.pdf', '')}_ocr.txt`,
        });
    } catch (err) {
        console.error('OCR error:', err);
        if (req.file) fs.unlink(req.file.path, () => { });
        res.status(500).json({ error: 'Failed to perform OCR on PDF' });
    }
});

// ─── DOWNLOAD ENDPOINT ──────────────────────────────────────────────
app.get('/api/download/:filename', (req, res) => {
    const filePath = path.join(TEMP_DIR, req.params.filename);

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'File not found' });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentTypes = {
        '.pdf': 'application/pdf',
        '.zip': 'application/zip',
        '.txt': 'text/plain',
    };

    res.setHeader(
        'Content-Type',
        contentTypes[ext] || 'application/octet-stream'
    );
    res.setHeader(
        'Content-Disposition',
        `attachment; filename="${req.params.filename}"`
    );

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
});

// ─── PAGE COUNT ENDPOINT ────────────────────────────────────────────
app.post('/api/pagecount', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No PDF file uploaded' });
        }

        const pdfBytes = fs.readFileSync(req.file.path);
        const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const pageCount = pdfDoc.getPageCount();

        fs.unlinkSync(req.file.path);

        res.json({ success: true, pageCount });
    } catch (err) {
        console.error('Page count error:', err);
        if (req.file) fs.unlink(req.file.path, () => { });
        res.status(500).json({ error: 'Failed to read PDF' });
    }
});

// Error handling
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ error: 'File too large. Maximum size is 100MB.' });
        }
        return res.status(400).json({ error: err.message });
    }
    if (err.message === 'Only PDF files are allowed') {
        return res.status(400).json({ error: err.message });
    }
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
    console.log(`🚀 MeuPDF API server running on http://localhost:${PORT}`);
});
