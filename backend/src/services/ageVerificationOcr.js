const sharp = require('sharp');
const { createWorker } = require('tesseract.js');
const { extractBirthDatesFromOcrText } = require('./ageVerificationDates');
const { zeroBuffer } = require('./ageVerificationZero');

let ocrWorkerPromise = null;

async function getOcrWorker() {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = (async () => {
      const worker = await createWorker('ita+eng', 1, {
        logger: () => {},
      });
      return worker;
    })();
  }
  return ocrWorkerPromise;
}

async function preprocessDocumentForOcr(documentBuffer) {
  return sharp(documentBuffer)
    .rotate()
    .grayscale()
    .normalize()
    .sharpen({ sigma: 1.2 })
    .toBuffer();
}

/**
 * OCR in RAM sul documento. Non persiste testo né immagini su disco.
 */
async function recognizeDocumentBirthDates(documentBuffer) {
  let preprocessed = null;
  try {
    preprocessed = await preprocessDocumentForOcr(documentBuffer);
    const worker = await getOcrWorker();
    const { data } = await worker.recognize(preprocessed);
    const text = data?.text || '';
    return extractBirthDatesFromOcrText(text);
  } finally {
    zeroBuffer(preprocessed);
    preprocessed = null;
  }
}

module.exports = {
  recognizeDocumentBirthDates,
  preprocessDocumentForOcr,
};