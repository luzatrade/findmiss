const sharp = require('sharp');
const { verifyAgeInVolatileMemory, parseAgeFromBirthDate } = require('../src/services/verifyAgeInVolatileMemory');

async function solidPng(r, g, b, size = 240) {
  return sharp({
    create: { width: size, height: size, channels: 3, background: { r, g, b } },
  })
    .png()
    .toBuffer();
}

describe('verifyAgeInVolatileMemory', () => {
  test('parseAgeFromBirthDate rejects minors', () => {
    const minor = parseAgeFromBirthDate('2010-01-01');
    expect(minor.ok).toBe(false);
  });

  test('verify passes for adult with liveness movement', async () => {
    const documentBuffer = await solidPng(180, 150, 120);
    const selfieBuffer = await solidPng(175, 148, 118);
    const frame1 = await solidPng(40, 40, 40);
    const frame2 = await solidPng(200, 200, 200);

    const result = await verifyAgeInVolatileMemory({
      documentBuffer,
      selfieBuffer,
      livenessFrames: [frame1, frame2],
      birthDate: '1990-05-01',
    });

    expect(result.success).toBe(true);
    expect(result.ageVerificationRefHash).toMatch(/^[a-f0-9]{64}$/);
  });
});