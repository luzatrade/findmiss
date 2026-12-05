const { validatePublisherContent } = require('../src/utils/moderation/contentFilter');

describe('contentFilter', () => {
  test('blocks tariff patterns', () => {
    const r = validatePublisherContent({ title: 'Sofia 150€/h Milano' });
    expect(r.ok).toBe(false);
  });

  test('blocks explicit paid-service keywords', () => {
    const r = validatePublisherContent({ description: 'Servizio sessuale completo' });
    expect(r.ok).toBe(false);
  });

  test('allows neutral hosting copy', () => {
    const r = validatePublisherContent({
      title: 'Anna',
      description: 'Disponibile su appuntamento a Roma, profilo verificato.',
    });
    expect(r.ok).toBe(true);
  });
});