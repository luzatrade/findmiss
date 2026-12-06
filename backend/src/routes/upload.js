const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireAdvertiser } = require('../middleware/auth');
const { requireAdultVerified } = require('../middleware/requireAdultVerified');
const { rejectIfPublisherTermsMissing } = require('../utils/publisherTerms');
const { recordListingSecurityLog } = require('../services/listingSecurityLog');
const { processImage } = require('../services/imageCompression');
const { isAllowedRemoteMediaUrl } = require('../utils/remoteMediaUrl');
const { validateStoredMediaUrl } = require('../utils/validateStoredMediaUrl');

const router = express.Router();
const prisma = new PrismaClient();
const { uploadLimiter } = require('../middleware/rateLimit');

router.use(uploadLimiter);

/** JSON parse su questa route (il router upload è montato prima di express.json() in server.js). */
const parseRegisterJson = express.json({ limit: '5mb' });

function isReelsAutoPublishEnabled() {
  return process.env.REELS_AUTO_PUBLISH !== 'false';
}

/** Il feed /api/reels elenca solo annunci `active` con media `is_reel`. */
async function publishReelToPublicFeed(announcementId) {
  const ann = await prisma.announcement.findUnique({
    where: { id: announcementId },
    select: { status: true },
  });
  if (!ann) return;

  const data = { has_video: true };
  if (ann.status !== 'suspended' && ann.status !== 'removed') {
    data.status = 'active';
  }

  await prisma.announcement.update({
    where: { id: announcementId },
    data,
  });
}

const UPLOADS_ROOT = process.env.UPLOADS_PATH
  ? path.resolve(process.env.UPLOADS_PATH)
  : path.join(__dirname, '../../uploads');

const allowedImageTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/avif',
]);
const allowedVideoTypes = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/3gpp',
]);
const MAX_FILE_SIZE_MB = Number(process.env.UPLOAD_MAX_MB) || 100;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const MAX_IMAGE_UPLOAD_BYTES = Number(process.env.UPLOAD_MAX_IMAGE_BYTES) || 5 * 1024 * 1024;

function defaultExtension(mimetype, originalname) {
  const fromName = path.extname(originalname || '');
  if (fromName) return fromName;
  if (mimetype === 'image/jpeg' || mimetype === 'image/jpg') return '.jpg';
  if (mimetype === 'image/png') return '.png';
  if (mimetype === 'image/webp') return '.webp';
  if (mimetype === 'image/gif') return '.gif';
  if (mimetype === 'image/heic' || mimetype === 'image/heif') return '.heic';
  if (mimetype === 'video/mp4') return '.mp4';
  if (mimetype === 'video/webm') return '.webm';
  if (mimetype === 'video/quicktime') return '.mov';
  return '.bin';
}

function isAllowedUpload(file) {
  const mimetype = (file.mimetype || '').toLowerCase();
  if (allowedImageTypes.has(mimetype) || allowedVideoTypes.has(mimetype)) {
    return true;
  }
  const name = (file.originalname || '').toLowerCase();
  if (mimetype === 'application/octet-stream' || mimetype === '') {
    return /\.(jpe?g|png|webp|gif|heic|heif|mp4|webm|mov|m4v|3gp)$/i.test(name);
  }
  return false;
}

function isVideoUpload(file) {
  const mimetype = (file?.mimetype || '').toLowerCase();
  if (mimetype.startsWith('video')) return true;
  return /\.(mp4|webm|mov|m4v|3gp)$/i.test(file?.originalname || '');
}

function interruptedUploadMessage(req) {
  const files = req.files?.length ? req.files : req.file ? [req.file] : [];
  const isReel = req.body?.is_reel === 'true' || req.body?.is_reel === true;
  if (isReel || files.some(isVideoUpload)) {
    return `Upload interrotto. Riprova con un video MP4/MOV (max ${MAX_FILE_SIZE_MB}MB) e connessione stabile.`;
  }
  return 'Upload interrotto. Riprova con JPG/PNG (max 12MB) e connessione stabile.';
}

function ensureUploadedFileOnDisk(file) {
  if (!file) {
    throw new Error('File vuoto o upload interrotto');
  }

  const mimetype = (file.mimetype || '').toLowerCase();
  file.mimetype = mimetype || file.mimetype;

  if (mimetype.startsWith('image') && file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error(`Immagine troppo grande (max ${MAX_IMAGE_UPLOAD_BYTES / (1024 * 1024)} MB)`);
  }

  if (file.path) {
    try {
      const stat = fs.statSync(file.path);
      if (stat.size > 0) {
        if (!file.filename) {
          file.filename = path.basename(file.path);
        }
        file.size = stat.size;
        return file;
      }
    } catch {
      // Continua con fallback buffer
    }
  }

  if (file.buffer?.length) {
    const folder = isVideoUpload(file) ? 'videos' : 'images';
    const uploadPath = path.join(UPLOADS_ROOT, folder);
    fs.mkdirSync(uploadPath, { recursive: true });
    const ext = defaultExtension(mimetype, file.originalname);
    const filename = file.filename || `file-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    const fullPath = path.join(uploadPath, filename);
    fs.writeFileSync(fullPath, file.buffer);
    file.path = fullPath;
    file.filename = filename;
    file.size = file.buffer.length;
    return file;
  }

  throw new Error('File vuoto o upload interrotto');
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = isVideoUpload(file) ? 'videos' : 'images';
    const uploadPath = path.join(UPLOADS_ROOT, folder);
    fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const mimetype = (file.mimetype || '').toLowerCase();
    const ext = defaultExtension(mimetype, file.originalname);
    cb(null, `file-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (isAllowedUpload(file)) {
    cb(null, true);
  } else {
    cb(new Error('Tipo file non supportato. Usa JPG, PNG, WebP o MP4.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 10,
  },
});

const handleSingleUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Nessun file caricato' });
    }

    const file = ensureUploadedFileOnDisk(req.file);
    const isVideo = file.mimetype.startsWith('video');
    let fileUrl = `/uploads/${isVideo ? 'videos' : 'images'}/${file.filename}`;
    let thumbnailUrl = null;

    if (!isVideo) {
      const optimized = await optimizeUploadedImage(file);
      fileUrl = optimized.fileUrl;
      thumbnailUrl = optimized.thumbnailUrl;
    }

    res.json({
      success: true,
      data: {
        url: fileUrl,
        thumbnail_url: thumbnailUrl,
        type: isVideo ? 'video' : 'image',
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype,
      },
    });
  } catch (error) {
    console.error('Errore upload:', error);
    const message =
      error.message?.includes('interrotto') || error.message?.includes('Unexpected end of form')
        ? interruptedUploadMessage(req)
        : 'Errore upload';
    res.status(500).json({ success: false, error: message });
  }
};

async function optimizeUploadedImage(file) {
  let fileUrl = `/uploads/images/${file.filename}`;
  let thumbnailUrl = null;

  try {
    const processed = await processImage(file.path);
    fileUrl = processed.url;
    thumbnailUrl = processed.thumbnail_url;
  } catch (err) {
    console.warn('Ottimizzazione immagine fallita:', err.message);
  }

  return { fileUrl, thumbnailUrl };
}

async function buildUploadedFileRecord(file, index, basePosition, hasPrimary, isReel) {
  const saved = ensureUploadedFileOnDisk(file);
  const isVideo = saved.mimetype.startsWith('video');
  let fileUrl = `/uploads/${isVideo ? 'videos' : 'images'}/${saved.filename}`;
  let thumbnailUrl = null;

  if (!isVideo) {
    const optimized = await optimizeUploadedImage(saved);
    fileUrl = optimized.fileUrl;
    thumbnailUrl = optimized.thumbnailUrl;
  }

  return {
    type: isVideo ? 'video' : 'image',
    url: fileUrl,
    thumbnail_url: thumbnailUrl,
    position: basePosition + index,
    is_primary: !hasPrimary && index === 0 && !isVideo,
    is_reel: Boolean(isReel && isVideo),
    isVideo,
  };
}

async function persistAnnouncementMedia(req, res) {
  try {
    const files = req.files?.length ? req.files : req.file ? [req.file] : [];
    if (files.length === 0) {
      return res.status(400).json({ success: false, error: 'Nessun file caricato' });
    }

    const termsGate = rejectIfPublisherTermsMissing(req.body);
    if (!termsGate.ok) {
      return res.status(termsGate.status).json({ success: false, error: termsGate.error });
    }

    const { announcement_id, is_reel } = req.body;
    if (!announcement_id) {
      return res.status(400).json({ success: false, error: 'announcement_id richiesto' });
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id: announcement_id },
      include: {
        media: {
          select: { id: true, is_primary: true, position: true },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    if (announcement.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }

    const basePosition = announcement.media.length;
    let hasPrimary = announcement.media.some((item) => item.is_primary);
    let hasVideo = announcement.has_video;
    const reelUpload = is_reel === 'true' || is_reel === true;
    const createdMedia = [];

    if (reelUpload) {
      await prisma.media.updateMany({
        where: { announcement_id, is_reel: true, type: 'video' },
        data: { is_reel: false },
      });
    }

    for (let index = 0; index < files.length; index += 1) {
      const prepared = await buildUploadedFileRecord(
        files[index],
        index,
        basePosition,
        hasPrimary,
        reelUpload
      );

      if (prepared.isVideo) {
        hasVideo = true;
      }
      if (prepared.is_primary) {
        hasPrimary = true;
      }

      const record = await prisma.media.create({
        data: {
          announcement_id,
          type: prepared.type,
          url: prepared.url,
          thumbnail_url: prepared.thumbnail_url,
          position: prepared.position,
          is_primary: prepared.is_primary,
          is_reel: prepared.is_reel,
          metadata_removed: prepared.type === 'image',
        },
      });

      createdMedia.push(record);
    }

    const publishedReel = reelUpload && createdMedia.some((item) => item.is_reel);

    await prisma.announcement.update({
      where: { id: announcement_id },
      data: { has_video: hasVideo || publishedReel },
    });

    if (publishedReel) {
      await publishReelToPublicFeed(announcement_id);
    }

    await recordListingSecurityLog(prisma, req, {
      announcementId: announcement_id,
      userId: req.user.id,
      termsAcceptedAt: termsGate.termsAcceptedAt,
      termsVersion: termsGate.termsVersion,
    });

    return res.json({
      success: true,
      data: createdMedia,
      published_to_reels: Boolean(publishedReel),
    });
  } catch (error) {
    console.error('Errore upload media annuncio:', error);
    const message =
      error.message?.includes('interrotto') || error.message?.includes('Unexpected end of form')
        ? interruptedUploadMessage(req)
        : 'Errore upload media';
    return res.status(500).json({ success: false, error: message });
  }
}

async function registerRemoteAnnouncementMedia(req, res) {
  try {
    const termsGate = rejectIfPublisherTermsMissing(req.body);
    if (!termsGate.ok) {
      return res.status(termsGate.status).json({ success: false, error: termsGate.error });
    }

    const { announcement_id, is_reel, items } = req.body;

    if (!announcement_id) {
      return res.status(400).json({ success: false, error: 'announcement_id richiesto' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'items richiesto (array url)' });
    }

    const announcement = await prisma.announcement.findUnique({
      where: { id: announcement_id },
      include: {
        media: {
          select: { id: true, is_primary: true, position: true },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Annuncio non trovato' });
    }

    if (announcement.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }

    const basePosition = announcement.media.length;
    let hasPrimary = announcement.media.some((item) => item.is_primary);
    let hasVideo = announcement.has_video;
    const reelUpload = is_reel === true || is_reel === 'true';
    const createdMedia = [];

    if (reelUpload) {
      await prisma.media.updateMany({
        where: { announcement_id, is_reel: true, type: 'video' },
        data: { is_reel: false },
      });
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const type = item.type === 'video' ? 'video' : 'image';
      const url = item.url;
      const thumbnailUrl = item.thumbnail_url || (type === 'image' ? url : null);

      if (!isAllowedRemoteMediaUrl(url)) {
        return res.status(400).json({
          success: false,
          error: 'URL media non consentito (usa Vercel Blob o /uploads)',
        });
      }
      if (thumbnailUrl && !isAllowedRemoteMediaUrl(thumbnailUrl)) {
        return res.status(400).json({ success: false, error: 'URL thumbnail non consentito' });
      }

      const urlValidation = await validateStoredMediaUrl(url, {
        type,
        durationSeconds: item.duration_seconds,
      });
      if (!urlValidation.ok) {
        return res.status(400).json({ success: false, error: urlValidation.error });
      }

      if (thumbnailUrl) {
        const thumbValidation = await validateStoredMediaUrl(thumbnailUrl, { type: 'image' });
        if (!thumbValidation.ok) {
          return res.status(400).json({ success: false, error: thumbValidation.error });
        }
      }

      if (type === 'video' && item.duration_seconds == null) {
        return res.status(400).json({
          success: false,
          error: 'duration_seconds richiesto per i video',
        });
      }

      const isVideo = type === 'video';
      const isReelItem = Boolean(reelUpload && isVideo);
      const isPrimary = !hasPrimary && index === 0 && !isVideo;

      if (isVideo) {
        hasVideo = true;
      }
      if (isPrimary) {
        hasPrimary = true;
      }

      const record = await prisma.media.create({
        data: {
          announcement_id,
          type,
          url,
          thumbnail_url: thumbnailUrl,
          position: basePosition + index,
          is_primary: isPrimary,
          is_reel: isReelItem,
          metadata_removed: type === 'image',
        },
      });

      createdMedia.push(record);
    }

    const publishedReel = reelUpload && createdMedia.some((item) => item.is_reel);

    await prisma.announcement.update({
      where: { id: announcement_id },
      data: { has_video: hasVideo || publishedReel },
    });

    if (publishedReel) {
      await publishReelToPublicFeed(announcement_id);
    }

    try {
      await recordListingSecurityLog(prisma, req, {
        announcementId: announcement_id,
        userId: req.user.id,
        termsAcceptedAt: termsGate.termsAcceptedAt,
        termsVersion: termsGate.termsVersion,
      });
    } catch (logError) {
      console.error('recordListingSecurityLog su register media (non-blocking):', logError);
    }

    return res.json({
      success: true,
      data: createdMedia,
      published_to_reels: Boolean(publishedReel),
    });
  } catch (error) {
    console.error('Errore registrazione media remoto:', error);
    return res.status(500).json({ success: false, error: 'Errore registrazione media' });
  }
}

router.delete('/media/:id', authenticate, requireAdvertiser, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const media = await prisma.media.findUnique({
      where: { id },
      include: { announcement: { select: { id: true, user_id: true } } },
    });

    if (!media) {
      return res.status(404).json({ success: false, error: 'Media non trovato' });
    }

    if (media.announcement.user_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }

    const urlPath = media.url || '';
    const match = urlPath.match(/\/uploads\/(images|videos)\/([^/?#]+)/);
    if (match) {
      const filePath = path.join(UPLOADS_ROOT, match[1], match[2]);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    if (media.thumbnail_url) {
      const thumbMatch = media.thumbnail_url.match(/\/uploads\/(images|videos)\/([^/?#]+)/);
      if (thumbMatch) {
        const thumbPath = path.join(UPLOADS_ROOT, thumbMatch[1], thumbMatch[2]);
        if (fs.existsSync(thumbPath)) {
          fs.unlinkSync(thumbPath);
        }
      }
    }

    const announcementId = media.announcement_id;
    await prisma.media.delete({ where: { id } });

    const videoCount = await prisma.media.count({
      where: { announcement_id: announcementId, type: 'video' },
    });
    await prisma.announcement.update({
      where: { id: announcementId },
      data: { has_video: videoCount > 0 },
    });

    res.json({
      success: true,
      message: 'Media eliminato',
      deleted: { url: media.url, thumbnail_url: media.thumbnail_url },
    });
  } catch (error) {
    console.error('Errore eliminazione media:', error);
    res.status(500).json({ success: false, error: 'Errore eliminazione media' });
  }
});

router.post(
  '/',
  authenticate,
  requireAdvertiser,
  requireAdultVerified,
  upload.single('file'),
  handleSingleUpload
);
router.post(
  '/media/register',
  parseRegisterJson,
  authenticate,
  requireAdvertiser,
  requireAdultVerified,
  registerRemoteAnnouncementMedia
);
router.post(
  '/media',
  authenticate,
  requireAdvertiser,
  requireAdultVerified,
  upload.array('files', 10),
  persistAnnouncementMedia
);
router.post(
  '/media/single',
  authenticate,
  requireAdvertiser,
  requireAdultVerified,
  upload.single('file'),
  persistAnnouncementMedia
);

router.post(
  '/multiple',
  authenticate,
  requireAdvertiser,
  requireAdultVerified,
  upload.array('files', 10),
  async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, error: 'Nessun file caricato' });
    }

    const results = await Promise.all(
      req.files.map(async (file) => {
        const saved = ensureUploadedFileOnDisk(file);
        const isVideo = saved.mimetype.startsWith('video');
        let fileUrl = `/uploads/${isVideo ? 'videos' : 'images'}/${saved.filename}`;
        let thumbnailUrl = null;

        if (!isVideo) {
          const optimized = await optimizeUploadedImage(saved);
          fileUrl = optimized.fileUrl;
          thumbnailUrl = optimized.thumbnailUrl;
        }

        return {
          url: fileUrl,
          thumbnail_url: thumbnailUrl,
          type: isVideo ? 'video' : 'image',
          filename: saved.filename,
          size: saved.size,
          mimetype: saved.mimetype,
        };
      })
    );

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Errore upload multiplo:', error);
    res.status(500).json({ success: false, error: 'Errore upload' });
  }
});

router.delete('/:filename', authenticate, requireAdvertiser, async (req, res) => {
  try {
    const { filename } = req.params;
    const { type = 'images' } = req.query;

    const filePath = path.join(UPLOADS_ROOT, type, filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, error: 'File non trovato' });
    }
  } catch (error) {
    console.error('Errore eliminazione file:', error);
    res.status(500).json({ success: false, error: 'Errore eliminazione' });
  }
});

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: `File troppo grande (max ${MAX_FILE_SIZE_MB}MB)`,
      });
    }
    return res.status(400).json({ success: false, error: error.message });
  }
  if (error.message === 'Tipo file non supportato. Usa JPG, PNG, WebP o MP4.') {
    return res.status(400).json({ success: false, error: error.message });
  }
  if (error.message?.includes('Unexpected end of form') || error.message?.includes('interrotto')) {
    return res.status(400).json({
      success: false,
      error: interruptedUploadMessage(req),
    });
  }
  next(error);
});

module.exports = router;
