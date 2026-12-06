const https = require('https');
const { URL } = require('url');
const { isAllowedRemoteMediaUrl } = require('./remoteMediaUrl');

const MAX_STORED_IMAGE_BYTES = Number(process.env.MEDIA_MAX_IMAGE_BYTES) || 4 * 1024 * 1024;
const MAX_STORED_VIDEO_BYTES = Number(process.env.MEDIA_MAX_VIDEO_BYTES) || 12 * 1024 * 1024;
const MAX_VIDEO_DURATION_SEC = Number(process.env.MEDIA_MAX_VIDEO_DURATION_SEC) || 15;

function headRemoteUrl(url) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      reject(new Error('URL non valido'));
      return;
    }

    const req = https.request(
      {
        method: 'HEAD',
        hostname: parsed.hostname,
        path: `${parsed.pathname}${parsed.search}`,
        protocol: parsed.protocol,
      },
      (res) => {
        resolve({
          statusCode: res.statusCode,
          contentType: (res.headers['content-type'] || '').split(';')[0].trim(),
          contentLength: Number(res.headers['content-length'] || 0),
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(12_000, () => {
      req.destroy(new Error('Timeout verifica media'));
    });
    req.end();
  });
}

async function validateStoredMediaUrl(url, { type, durationSeconds } = {}) {
  const isVideo = type === 'video';

  if (!isAllowedRemoteMediaUrl(url)) {
    return { ok: false, error: 'URL media non consentito' };
  }

  if (url.startsWith('/uploads/')) {
    return { ok: true };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { ok: false, error: 'URL non valido' };
  }

  const isVercelBlobHost =
    parsedUrl.hostname.includes('.blob.vercel-storage.com') ||
    parsedUrl.hostname === 'blob.vercel-storage.com';

  if (isVercelBlobHost) {
    if (isVideo) {
      const duration = Number(durationSeconds);
      if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_VIDEO_DURATION_SEC + 0.5) {
        return {
          ok: false,
          error: `Durata video non valida (max ${MAX_VIDEO_DURATION_SEC} secondi)`,
        };
      }
    }
    // Blob pubblici: consentiti in allowlist; HEAD subito dopo upload può fallire (propagazione CDN).
    return { ok: true, vercelBlob: true };
  }

  let head;
  try {
    head = await headRemoteUrl(url);
  } catch (error) {
    return { ok: false, error: error.message || 'Impossibile verificare il file' };
  }

  if (head.statusCode < 200 || head.statusCode >= 400) {
    return { ok: false, error: `Media non raggiungibile (${head.statusCode})` };
  }

  const maxBytes = isVideo ? MAX_STORED_VIDEO_BYTES : MAX_STORED_IMAGE_BYTES;
  if (head.contentLength > 0 && head.contentLength > maxBytes) {
    return {
      ok: false,
      error: isVideo
        ? `Video troppo grande dopo ottimizzazione (max ${Math.round(maxBytes / (1024 * 1024))} MB)`
        : `Immagine troppo grande dopo ottimizzazione (max ${Math.round(maxBytes / (1024 * 1024))} MB)`,
    };
  }

  if (isVideo) {
    const duration = Number(durationSeconds);
    if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_VIDEO_DURATION_SEC + 0.5) {
      return {
        ok: false,
        error: `Durata video non valida (max ${MAX_VIDEO_DURATION_SEC} secondi)`,
      };
    }
    if (head.contentType && !head.contentType.startsWith('video/')) {
      return { ok: false, error: 'Il file registrato non risulta un video' };
    }
  } else if (head.contentType && !head.contentType.startsWith('image/')) {
    return { ok: false, error: 'Il file registrato non risulta un\'immagine' };
  }

  return { ok: true, contentLength: head.contentLength, contentType: head.contentType };
}

module.exports = {
  validateStoredMediaUrl,
  MAX_STORED_IMAGE_BYTES,
  MAX_STORED_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SEC,
};