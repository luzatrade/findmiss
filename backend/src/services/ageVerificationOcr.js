const sharp = require('sharp');
const { createWorker, PSM } = require('tesseract.js');
const { getAgeVerificationConfig } = require('../config/ageVerification');
const { extractBirthDatesFromOcrText } = require('./ageVerificationDates');
const { parseMrzFromText } = require('./ageVerificationMrz');
const { zeroBuffer } = require('./ageVerificationZero');

const MRZ_WHITELIST = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<';
const MRZ_PASSES = [
  { top: 0.55, threshold: null },
  { top: 0.55, threshold: 140 },
  { top: 0, threshold: null },
];

let workerPromise = null;
let chain = Promise.resolve();

async function getWorker() {
  if (!workerPromise) {
    const { tessdataPath } = getAgeVerificationConfig();
    workerPromise = createWorker('eng+ita', 1, {
      langPath: tessdataPath,
      gzip: false,
      cacheMethod: 'none',
      logger: () => {},
    }).catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

function exclusive(task) {
  const run = chain.then(task, task);
  chain = run.catch(() => {});
  return run;
}

/**
 * Immagine pronta per l'OCR, interamente in RAM: grayscale, normalize, ritaglio banda, upscale, sharpen.
 */
async function renderOcrImage(documentBuffer, { top = 0, threshold = null } = {}) {
  const base = await sharp(documentBuffer)
    .rotate()
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });

  try {
    const { data, info } = base;
    const cropTop = Math.floor(info.height * top);
    let pipeline = sharp(data, {
      raw: { width: info.width, height: info.height, channels: 1 },
    })
      .extract({ left: 0, top: cropTop, width: info.width, height: info.height - cropTop })
      .resize({ width: Math.min(2400, Math.max(1600, info.width)), fit: 'inside' })
      .sharpen({ sigma: 1.1 });
    if (threshold) pipeline = pipeline.threshold(threshold);
    return await pipeline.png().toBuffer();
  } finally {
    zeroBuffer(base.data);
  }
}

async function recognize(image, parameters) {
  const worker = await getWorker();
  await worker.setParameters({ user_defined_dpi: '300', ...parameters });
  const { data } = await worker.recognize(image);
  return data?.text || '';
}

/**
 * Cerca la MRZ (TD1/TD3). Si ferma alla prima lettura con check digit della data di nascita valido,
 * altrimenti restituisce la migliore lettura parziale.
 */
function readMrz(documentBuffer) {
  return exclusive(async () => {
    let best = null;
    let passes = 0;
    for (const pass of MRZ_PASSES) {
      passes += 1;
      let image = null;
      try {
        // eslint-disable-next-line no-await-in-loop
        image = await renderOcrImage(documentBuffer, pass);
        // eslint-disable-next-line no-await-in-loop
        const text = await recognize(image, {
          tessedit_char_whitelist: MRZ_WHITELIST,
          tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
        });
        const parsed = parseMrzFromText(text);
        if (parsed && (!best || (parsed.checks.birthDate && !best.checks.birthDate))) {
          best = parsed;
        }
        if (best?.checks.birthDate) break;
      } finally {
        zeroBuffer(image);
        image = null;
      }
    }
    return { mrz: best, passes };
  });
}

/** Date stampate sul fronte della carta (fallback quando la MRZ non è leggibile). */
function readPrintedDates(documentBuffer) {
  return exclusive(async () => {
    let image = null;
    try {
      image = await renderOcrImage(documentBuffer, { top: 0 });
      const text = await recognize(image, {
        tessedit_char_whitelist: '',
        tessedit_pageseg_mode: PSM.AUTO,
      });
      return extractBirthDatesFromOcrText(text);
    } finally {
      zeroBuffer(image);
      image = null;
    }
  });
}

async function warmUpOcr() {
  const blank = await sharp({
    create: { width: 240, height: 80, channels: 3, background: '#ffffff' },
  })
    .png()
    .toBuffer();
  await exclusive(() =>
    recognize(blank, {
      tessedit_char_whitelist: MRZ_WHITELIST,
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    })
  );
}

function isOcrReady() {
  return workerPromise !== null;
}

async function shutdownOcr() {
  const pending = workerPromise;
  workerPromise = null;
  if (!pending) return;
  try {
    const worker = await pending;
    await worker.terminate();
  } catch {
    // worker già terminato o mai avviato
  }
}

module.exports = {
  readMrz,
  readPrintedDates,
  renderOcrImage,
  warmUpOcr,
  shutdownOcr,
  isOcrReady,
};