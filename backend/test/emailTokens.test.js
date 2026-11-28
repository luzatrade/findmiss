const {
  createEmailToken,
  consumeEmailToken,
  PURPOSE_VERIFY,
} = require('../src/services/emailTokens');

jest.mock('@prisma/client', () => {
  const tokens = new Map();
  let idSeq = 1;

  return {
    PrismaClient: jest.fn().mockImplementation(() => ({
      emailToken: {
        deleteMany: jest.fn(async () => ({ count: 0 })),
        create: jest.fn(async ({ data }) => {
          const id = String(idSeq++);
          tokens.set(data.token_hash, { ...data, id, user: { id: data.user_id, email: 'a@test.it' } });
          return { id, ...data };
        }),
        findUnique: jest.fn(async ({ where }) => tokens.get(where.token_hash) || null),
        update: jest.fn(async ({ where, data }) => {
          const entry = [...tokens.values()].find((t) => t.id === where.id);
          if (entry) Object.assign(entry, data);
          return entry;
        }),
      },
      user: {
        update: jest.fn(async ({ where, data }) => ({ id: where.id, email: 'a@test.it', ...data })),
      },
    })),
  };
});

describe('emailTokens', () => {
  test('creates and consumes verify token', async () => {
    const raw = await createEmailToken('user-1', PURPOSE_VERIFY, 60000);
    expect(raw).toMatch(/^[a-f0-9]{64}$/);

    const first = await consumeEmailToken(raw, PURPOSE_VERIFY);
    expect(first.ok).toBe(true);

    const second = await consumeEmailToken(raw, PURPOSE_VERIFY);
    expect(second.ok).toBe(false);
  });
});