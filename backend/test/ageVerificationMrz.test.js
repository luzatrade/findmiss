const {
  computeCheckDigit,
  isCheckDigitValid,
  parseMrzFromText,
  resolveBirthDate,
} = require('../src/services/ageVerificationMrz');

const TD3_LINE_1 = 'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<';
const TD3_LINE_2 = 'L898902C36UTO7408122F1204159ZE184226B<<<<<10';
const TD1_LINE_1 = 'I<UTOD231458907<<<<<<<<<<<<<<<';
const TD1_LINE_2 = '7408122F1204159UTO<<<<<<<<<<<6';
const TD1_LINE_3 = 'ERIKSSON<<ANNA<MARIA<<<<<<<<<<';

describe('ageVerificationMrz — check digit ICAO 9303', () => {
  test('calcola i check digit dei vettori ufficiali', () => {
    expect(computeCheckDigit('L898902C3')).toBe(6);
    expect(computeCheckDigit('740812')).toBe(2);
    expect(computeCheckDigit('120415')).toBe(9);
    expect(isCheckDigitValid('740812', '2')).toBe(true);
    expect(isCheckDigitValid('740812', '3')).toBe(false);
  });

  test('i vettori di esempio hanno lunghezze corrette', () => {
    expect(TD3_LINE_1).toHaveLength(44);
    expect(TD3_LINE_2).toHaveLength(44);
    expect(TD1_LINE_1).toHaveLength(30);
    expect(TD1_LINE_2).toHaveLength(30);
    expect(TD1_LINE_3).toHaveLength(30);
  });
});

describe('ageVerificationMrz — passaporto TD3', () => {
  test('estrae data di nascita con tutti i check validi', () => {
    const result = parseMrzFromText(`${TD3_LINE_1}\n${TD3_LINE_2}`);
    expect(result.format).toBe('TD3');
    expect(result.birthDate).toBe('1974-08-12');
    expect(result.expiryDate).toBe('2012-04-15');
    expect(result.documentNumber).toBe('L898902C3');
    expect(result.checks).toEqual({
      birthDate: true,
      expiryDate: true,
      documentNumber: true,
      composite: true,
    });
    expect(result.surname).toBe('ERIKSSON');
  });

  test('tollera rumore OCR (spazi, righe spurie, O al posto di 0 nelle cifre)', () => {
    const noisy = [
      'REPUBBLICA ITALIANA PASSAPORTO',
      TD3_LINE_1,
      'L898902C36 UTO 74O8122F12O4159 ZE184226B<<<<<10',
    ].join('\n');
    const result = parseMrzFromText(noisy);
    expect(result.birthDate).toBe('1974-08-12');
    expect(result.checks.birthDate).toBe(true);
  });

  test('check digit data di nascita errato: data restituita ma non validata', () => {
    const tampered = TD3_LINE_2.replace('7408122', '7408123');
    const result = parseMrzFromText(`${TD3_LINE_1}\n${tampered}`);
    expect(result.birthDate).toBe('1974-08-12');
    expect(result.checks.birthDate).toBe(false);
  });
});

describe('ageVerificationMrz — carta d\'identità TD1 (retro CIE)', () => {
  test('estrae data di nascita e valida il composito', () => {
    const result = parseMrzFromText(`${TD1_LINE_1}\n${TD1_LINE_2}\n${TD1_LINE_3}`);
    expect(result.format).toBe('TD1');
    expect(result.birthDate).toBe('1974-08-12');
    expect(result.checks.birthDate).toBe(true);
    expect(result.checks.expiryDate).toBe(true);
    expect(result.checks.documentNumber).toBe(true);
    expect(result.checks.composite).toBe(true);
    expect(result.givenNames).toBe('ANNA MARIA');
  });

  test('senza MRZ riconoscibile restituisce null', () => {
    expect(parseMrzFromText('Comune di Roma\nCarta di identità\nNato il 15/05/1990')).toBeNull();
  });
});

describe('ageVerificationMrz — secolo di nascita', () => {
  const now = new Date('2026-12-02T10:00:00Z');

  test('anno a due cifre risolto in base all\'età plausibile', () => {
    expect(resolveBirthDate('900515', now)).toBe('1990-05-15');
    expect(resolveBirthDate('050101', now)).toBe('2005-01-01');
    expect(resolveBirthDate('300101', now)).toBe('1930-01-01');
    expect(resolveBirthDate('150101', now)).toBe('2015-01-01');
  });

  test('date impossibili vengono rifiutate', () => {
    expect(resolveBirthDate('901301', now)).toBeNull();
    expect(resolveBirthDate('900230', now)).toBeNull();
  });
});