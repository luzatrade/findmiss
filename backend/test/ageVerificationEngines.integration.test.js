/**
 * Test con motori reali (Tesseract + Human/TFJS). Scaricano/caricano i modelli locali, richiedono
 * qualche secondo e ~400 MB di RAM: eseguire con `npm run test:engines`.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const enabled = process.env.AGE_INTEGRATION === '1';
const describeIf = enabled ? describe : describe.skip;

const TD3_LINE_1 = 'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<';
const TD3_LINE_2 = 'L898902C36UTO7408122F1204159ZE184226B<<<<<10';

async function renderPassportPage() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1100">
      <rect width="100%" height="100%" fill="#f4f1e8"/>
      <text x="60" y="140" font-family="sans-serif" font-size="64" fill="#222">PASSAPORTO / PASSPORT</text>
      <text x="40" y="900" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="52" fill="#000" xml:space="preserve">${TD3_LINE_1.replace(/</g, '&lt;')}</text>
      <text x="40" y="990" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="52" fill="#000" xml:space="preserve">${TD3_LINE_2.replace(/</g, '&lt;')}</text>
    </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer();
}

describeIf('motori reali di verifica età', () => {
  jest.setTimeout(120000);

  const engines = require('../src/services/ageVerificationEngines');
  const { readMrz } = require('../src/services/ageVerificationOcr');
  const face = require('../src/services/ageVerificationFace');
  const { zeroEmbedding } = require('../src/services/ageVerificationZero');

  afterAll(async () => {
    await engines.shutdownAgeVerificationEngines();
  });

  test('warm-up carica OCR e Human', async () => {
    await engines.warmUpAgeVerificationEngines();
    expect(engines.getEngineStatus()).toMatchObject({
      ready: true,
      ocr_loaded: true,
      face_loaded: true,
    });
  });

  test('OCR legge la MRZ TD3 con check digit validi', async () => {
    const page = await renderPassportPage();
    const { mrz } = await readMrz(page);
    expect(mrz).not.toBeNull();
    expect(mrz.birthDate).toBe('1974-08-12');
    expect(mrz.checks.birthDate).toBe(true);
    page.fill(0);
  });

  test('Human rileva un solo volto con embedding e non lascia tensori', async () => {
    const sample = fs.readFileSync(path.join(__dirname, 'fixtures', 'face-sample.jpg'));

    const first = await face.detectFaces(Buffer.from(sample), { description: true, antispoof: true });
    expect(first.faces).toHaveLength(1);
    expect(first.faces[0].embedding).toHaveLength(1024);
    const baseline = await face.getTensorCount();
    zeroEmbedding(first.faces[0].embedding);

    for (let i = 0; i < 3; i += 1) {
      const next = await face.detectFaces(Buffer.from(sample), { description: true, antispoof: true });
      expect(next.faces).toHaveLength(1);
      zeroEmbedding(next.faces[0].embedding);
    }
    expect(await face.getTensorCount()).toBe(baseline);
  });

  test('stesso volto: similarità alta', async () => {
    const sample = fs.readFileSync(path.join(__dirname, 'fixtures', 'face-sample.jpg'));
    const a = await face.detectFaces(Buffer.from(sample), { description: true });
    const b = await face.detectFaces(Buffer.from(sample), { description: true });
    const pair = face.verifyFacePair(a.faces[0], b.faces[0]);
    expect(pair.ok).toBe(true);
    face.releaseSnapshots([...a.faces, ...b.faces]);
  });
});
