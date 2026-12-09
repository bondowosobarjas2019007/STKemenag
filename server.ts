import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  extractDasarFromInput,
  mapGeminiErrorToFriendlyMessage,
  type DirectoryPegawaiInput,
  type ExtractionPrecisionMode,
} from './lib/parseDasarPdf.ts';
import {
  handleRelayGet,
  handleRelayPost,
  type RelayPostPayload,
} from './lib/sheetsRelay.ts';
import {
  checkAndRecordSecurityGuard,
  unlockSecurityLock,
} from './lib/securityGuard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const portFlagIdx = process.argv.findIndex(
    (arg) => arg === '--port' || arg.startsWith('--port=')
  );
  if (portFlagIdx !== -1) {
    const flag = process.argv[portFlagIdx];
    const rawVal = flag.includes('=')
      ? flag.split('=')[1]
      : process.argv[portFlagIdx + 1];
    const parsed = Number(rawVal);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  const envPort = Number(process.env.PORT);
  if (Number.isFinite(envPort) && envPort > 0) {
    return envPort;
  }
  return 3000;
}

const PORT = resolvePort();
const isExplicitStart = process.env.npm_lifecycle_event === 'start';
const isDevRuntime =
  !isExplicitStart &&
  (process.env.NODE_ENV === 'development' ||
    process.env.npm_lifecycle_event === 'dev' ||
    process.execArgv.some((arg) => arg.includes('tsx')) ||
    process.argv.some((arg) => arg.includes('tsx')));

const distDirFromFile = path.resolve(__dirname, 'dist');
const distDirFromCwd = path.resolve(process.cwd(), 'dist');
const resolvedDistPath = fs.existsSync(path.join(distDirFromFile, 'index.html'))
  ? distDirFromFile
  : distDirFromCwd;

const isProd =
  isExplicitStart ||
  (!isDevRuntime &&
    (process.env.NODE_ENV === 'production' ||
      Boolean(process.env.K_SERVICE) ||
      fs.existsSync(path.join(resolvedDistPath, 'index.html'))));

async function createServer() {
  const app = express();
  app.use(
    ['/api/parse-dasar-pdf', '/api/ekstrak-dasar'],
    express.raw({
      type: ['application/pdf', 'application/octet-stream'],
      limit: '30mb',
    })
  );
  app.use(
    ['/api/parse-dasar-pdf', '/api/ekstrak-dasar'],
    express.text({ type: 'text/plain', limit: '30mb' })
  );
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'situgas-kemenag-jember',
      runtime: 'node',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  const handleParseDasarPdf = async (
    req: express.Request,
    res: express.Response
  ) => {
    const guard = checkAndRecordSecurityGuard(req.headers);
    if (!guard.allowed) {
      res.status(guard.status || 423).json({
        locked: true,
        lockedUntil: guard.lockedUntil,
        remainingSeconds: guard.remainingSeconds,
        reason: guard.reason,
        error: guard.error,
      });
      return;
    }

    try {
      let cleanBase64 = '';
      let textContent = '';
      let isTextOnly = false;
      let fileName = 'dasar_surat.pdf';
      let customDirectory: DirectoryPegawaiInput[] = [];
      let precisionMode: ExtractionPrecisionMode = 'cepat';

      if (Buffer.isBuffer(req.body)) {
        if (req.body.length === 0) {
          res.status(400).json({ error: 'File PDF tidak valid atau kosong.' });
          return;
        }
        cleanBase64 = req.body.toString('base64');
        const rawHeaderName = req.header('x-file-name');
        if (rawHeaderName) {
          try {
            fileName = decodeURIComponent(rawHeaderName);
          } catch {
            fileName = rawHeaderName;
          }
        }
        const rawCustomDir = req.header('x-custom-directory');
        if (rawCustomDir) {
          try {
            const parsedCustom = JSON.parse(decodeURIComponent(rawCustomDir));
            if (Array.isArray(parsedCustom)) customDirectory = parsedCustom;
          } catch {
            customDirectory = [];
          }
        }
        if (req.header('x-precision-mode') === 'teliti') {
          precisionMode = 'teliti';
        }
      } else {
        let parsedBody: Record<string, unknown> = {};
        if (typeof req.body === 'string') {
          try {
            parsedBody = JSON.parse(req.body) as Record<string, unknown>;
          } catch {
            res.status(400).json({ error: 'Format data permintaan tidak valid.' });
            return;
          }
        } else if (req.body && typeof req.body === 'object') {
          parsedBody = req.body as Record<string, unknown>;
        }
        if (typeof parsedBody.fileName === 'string' && parsedBody.fileName) {
          fileName = parsedBody.fileName;
        }
        if (Array.isArray(parsedBody.directory)) {
          customDirectory = parsedBody.directory as DirectoryPegawaiInput[];
        }
        if (parsedBody.precisionMode === 'teliti') {
          precisionMode = 'teliti';
        }

        if (parsedBody.isTextOnly === true && typeof parsedBody.textContent === 'string') {
          isTextOnly = true;
          textContent = parsedBody.textContent.trim();
          if (!textContent) {
            res.status(400).json({ error: 'Konten teks PDF kosong.' });
            return;
          }
        } else {
          const rawBase64 =
            typeof parsedBody.fileBase64 === 'string'
              ? parsedBody.fileBase64
              : typeof parsedBody.docB64 === 'string'
                ? parsedBody.docB64
                : '';
          if (!rawBase64) {
            res.status(400).json({ error: 'File PDF tidak valid atau kosong.' });
            return;
          }
          cleanBase64 = rawBase64
            .replace(/^data:application\/pdf;base64,/, '')
            .trim();
        }
      }

      const result = await extractDasarFromInput({
        base64Pdf: cleanBase64 || undefined,
        textContent: textContent || undefined,
        isTextOnly,
        fileName,
        customDirectory,
        precisionMode,
      });
      res.json(result);
    } catch (err) {
      console.error('Error /api/parse-dasar-pdf:', err);
      res.status(500).json({ error: mapGeminiErrorToFriendlyMessage(err) });
    }
  };

  app.post('/api/parse-dasar-pdf', handleParseDasarPdf);
  app.post('/api/ekstrak-dasar', handleParseDasarPdf);

  app.post('/api/security-unlock', (req, res) => {
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const adminKey = typeof body.adminKey === 'string' ? body.adminKey : '';
    const result = unlockSecurityLock(adminKey);
    res.status(result.status).json({
      success: result.success,
      message: result.message,
    });
  });

  app.get('/api/sheets-tracking', async (req, res) => {
    try {
      const rawAction = String(req.query.action || 'status');
      const action =
        rawAction === 'meta' || rawAction === 'list' ? rawAction : 'status';
      const year = req.query.year ? String(req.query.year) : undefined;
      const overrideUrl = req.header('x-apps-script-url');
      const result = await handleRelayGet({
        action,
        year,
        overrideWebhookUrl: overrideUrl,
      });
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error('Error GET /api/sheets-tracking:', err);
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memproses permintaan jembatan Google Sheets.',
      });
    }
  });

  app.post('/api/sheets-tracking', async (req, res) => {
    try {
      const overrideUrl = req.header('x-apps-script-url');
      const payload = (req.body && typeof req.body === 'object'
        ? req.body
        : {}) as RelayPostPayload;
      const result = await handleRelayPost(payload, overrideUrl);
      res.status(result.status).json(result.body);
    } catch (err) {
      console.error('Error POST /api/sheets-tracking:', err);
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan data melalui jembatan Google Sheets.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  app.use(
    '/api',
    (
      err: { status?: number; type?: string; message?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err?.type === 'entity.too.large' || err?.status === 413) {
        res.status(413).json({
          error:
            'Ukuran file PDF melebihi batas unggahan server (maksimal 25 MB). Silakan kompres PDF terlebih dahulu.',
        });
        return;
      }
      res.status(err?.status || 500).json({
        error: err?.message || 'Terjadi kesalahan pada server API.',
      });
    }
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const indexHtml = path.join(resolvedDistPath, 'index.html');
    app.use(express.static(resolvedDistPath));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `SiTugas Kemenag Jember server listening on http://0.0.0.0:${PORT} (mode=${isProd ? 'production' : 'dev'})`
    );
  });
}

createServer().catch((err) => {
  console.error('Failed to start SiTugas Kemenag Jember server:', err);
  process.exit(1);
});
