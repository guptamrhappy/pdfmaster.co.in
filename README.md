# 📄 PDFMaster — Privacy-First, Zero-Upload Web PDF Tools

PDFMaster is a fast, free, client-side suite of **21+ PDF and image tools** that run directly inside your web browser. **No PDF files are ever uploaded to a server** — keeping sensitive documents private, fast, and usable even offline.

👉 **Live Website:** [https://pdfmaster.co.in/](https://pdfmaster.co.in/)

---

## Key Architectural Pillars

- **100% On-Device Document Processing:** Documents stay in browser memory using client-side JavaScript (`pdf-lib`, `PDF.js`, `jsPDF`, `JSZip`, `Sortable.js`), **W3C Web Crypto API** (for AES-256 encryption), and **WebAssembly** where genuinely needed (`qpdf.wasm` for local unlocking, `tesseract.min.js` for OCR, `@imgly/background-removal` for signature extraction).
- **Offline-Ready PWA:** Service Worker (`sw.js`, `v154`) precaches the app shell and processing libraries (**191 assets**) so tools continue working offline after first load.
- **Built for Low-RAM Devices:** Adaptive device-memory profiles (`2 GB / 4 GB / 8 GB / 16 GB`) in Compress PDF and IndexedDB offload/session recovery for large files (`>50 MB` in Delete PDF Pages).
- **No Login, No Paywall, No Watermarks:** Open any tool and start immediately across Windows, macOS, Linux, Android, and iOS.
- **Hardened Edge Hosting:** Deployed on Cloudflare Pages with HSTS, CSP, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, and strict `Permissions-Policy` (camera allowed only on `/scan-pdf`).

---

## 🛠️ Live Tool Suite (21 Tools)

### Organize (6)
- **[Merge PDF](https://pdfmaster.co.in/merge-pdf)** — Combine multiple PDFs with drag-and-drop ordering, page ranges, and local password unlock.
- **[Split PDF](https://pdfmaster.co.in/split-pdf)** — Extract custom ranges, split by fixed intervals, or save every page as a ZIP.
- **[PDF Reorder](https://pdfmaster.co.in/pdf-reorder)** — Rearrange pages visually using drag-and-drop thumbnails.
- **[Rotate PDF](https://pdfmaster.co.in/rotate-pdf)** — Rotate individual pages or entire documents 90°, 180°, or 270°.
- **[Delete PDF Pages](https://pdfmaster.co.in/delete-pdf-pages)** — Remove pages/ranges visually with 30-level undo/redo and >50 MB IndexedDB offload.
- **[Insert Blank Page](https://pdfmaster.co.in/insert-blank-page-pdf)** — Insert blank pages cleanly anywhere inside a PDF.

### Edit & Review (4)
- **[PDF Editor](https://pdfmaster.co.in/pdf-editor)** — Text formatting, inline editing, smooth SVG-path pen/highlighter, shapes, signatures with AI background removal, cropping, and mobile touch scaling.
- **[Compare PDF](https://pdfmaster.co.in/compare-pdf)** — Side-by-side synchronized visual PDF diff inspection.
- **[Page Number PDF](https://pdfmaster.co.in/page-number-pdf)** — Add custom page numbering with Skip Cover Page and flexible styles.
- **[Watermark PDF](https://pdfmaster.co.in/watermark-pdf-add)** — Text (incl. Hindi & Arabic) or image watermarks with live preview, opacity, rotation, and tiling.

### Convert & Scan (5)
- **[Photo to PDF](https://pdfmaster.co.in/photo-to-pdf)** — Convert JPG, PNG, WEBP, BMP, GIF, TIFF, SVG, and AVIF images to A4/Letter/Legal/Fit PDFs.
- **[Scan PDF](https://pdfmaster.co.in/scan-pdf)** — Live 1080p camera scanner, automatic 4-corner edge detection, 2.6× loupe, shadow removal, and 5 filters.
- **[PDF to Photo](https://pdfmaster.co.in/pdf-to-photo)** — Render PDF pages as crisp JPG, PNG, WEBP, or BMP images with adjustable DPI (72–300) and ZIP export.
- **[OCR PDF](https://pdfmaster.co.in/ocr-pdf)** — Client-side Tesseract LSTM WebAssembly OCR supporting **15 languages** (including English & Hindi).
- **[Extract Photos](https://pdfmaster.co.in/extract-photos-from-pdf)** — Extract embedded images directly from PDFs without re-encoding loss.

### Security & Privacy (4)
- **[Sign PDF](https://pdfmaster.co.in/sign-pdf)** — Draw, type, or upload signatures with cropping studio and local export.
- **[Protect PDF](https://pdfmaster.co.in/protect-pdf)** — Lock PDFs with AES-256 or RC4-128 encryption via the W3C Web Crypto API in volatile RAM.
- **[Unlock PDF](https://pdfmaster.co.in/unlock-pdf)** — Remove known passwords locally using `qpdf.wasm` with immediate in-memory unlink.
- **[Redact PDF](https://pdfmaster.co.in/pdf-redact)** — Permanently remove sensitive text via pixel-level rasterization on redacted pages, metadata stripping, and post-export verification.

### Optimize & Inspect (2)
- **[Compress PDF](https://pdfmaster.co.in/compress-pdf)** — Reduce PDF size with 5 presets, target KB/MB limits, live preview, and adaptive device RAM profiles.
- **[PDF Metadata](https://pdfmaster.co.in/pdf-metadata)** — Inspect, audit privacy risk, export `.txt`/`.json`, or strip PDF metadata and XMP packets.

---

## 📁 Project Structure

```text
pdfmaster.co.in/
├── index.html                  # Homepage portal
├── <tool-slug>.html            # 21 live PDF & image tool pages
├── about.html, contact.html, faq.html, privacy.html, terms.html, subscribe.html
├── happy-gupta-founder-of-pdfmaster.html
├── 404.html, offline.html, thank-you.html
├── blog/                       # 9 illustrated guides + blog index + styles/scripts
├── css/                        # Page & shared brand-color stylesheets
├── js/                         # Client-side tool logic & modular tool engines
├── assets/
│   ├── blog/                   # Optimized WebP walkthrough screenshots (23 files)
│   ├── fonts/                  # Self-hosted WOFF2 fonts (Sora, DM Sans, Inter, Dancing Script)
│   ├── og-image/               # Social preview images
│   └── vendor/                 # Localized JS/WASM libraries (pdf-lib, PDF.js, qpdf.wasm, etc.)
├── scripts/build-pages.js      # Assembles & validates dist/ for Cloudflare Pages
├── sw.js                       # Offline-first Service Worker
├── _headers / _redirects       # Security headers, CSP & clean URL routing
├── ads.txt / robots.txt / sitemap.xml / manifest.json
└── wrangler.jsonc              # Cloudflare Pages configuration
```

---

## Local Build & Verification

Run locally with any static HTTP server (e.g., `npx serve .` or Python `python3 -m http.server 8128`).

To assemble and validate the production `dist/` directory (verifying `sw.js` precache URLs, `_redirects`, and `_headers` limits):

```bash
node scripts/build-pages.js
```

---

## Team

- **Happy Gupta** — Founder & Lead Developer
- **Sweety Kumari** — UI/UX Designer

⭐ **If you find PDFMaster useful, consider starring the repository!**
