const { createUserWithLegalConsent } = require('../src/services/userLegalConsent');

describe('createUserWithLegalConsent', () => {
  it('records legacy consent timestamps required by older DB schemas', async () => {
    const legalCreates = [];
    const prisma = {
      $transaction: async (fn) =>
        fn({
          user: {
            create: jest.fn().mockResolvedValue({
              id: 'user-1',
              email: 'test@example.com',
              nickname: null,
              role: 'user',
              created_at: new Date('2026-12-08T12:00:00Z'),
            }),
          },
          legalConsent: {
            create: jest.fn().mockImplementation(({ data }) => {
              legalCreates.push(data);
              return data;
            }),
          },
        }),
    };

    const req = {
      headers: {
        'user-agent': 'jest',
        'x-forwarded-for': '203.0.113.1',
      },
    };

    await createUserWithLegalConsent(prisma, req, {
      userData: {
        email: 'test@example.com',
        password_hash: 'hash',
        role: 'user',
        is_active: true,
        is_verified: false,
      },
      termsVersion: '1.3',
      adultDeclarationAt: '2026-12-08T12:00:00.000Z',
      accepted1341_1342: true,
    });

    expect(legalCreates).toHaveLength(1);
    expect(legalCreates[0]).toMatchObject({
      terms_version: '1.3',
      accepted_1341_1342: true,
      ip_address: '203.0.113.1',
      user_agent: 'jest',
    });
    expect(legalCreates[0].accepted_terms_at).toBeInstanceOf(Date);
    expect(legalCreates[0].accepted_vexatious_clauses_at).toBeInstanceOf(Date);
    expect(legalCreates[0].accepted_adult_declaration_at).toBeInstanceOf(Date);
  });
});