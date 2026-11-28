const express = require('express');
const request = require('supertest');
const bcrypt = require('bcryptjs');

const USER_ID = 'user-del-1';

jest.mock('../src/middleware/auth', () => ({
  authenticate: (req, _res, next) => {
    req.user = { id: USER_ID, role: 'user' };
    next();
  },
}));

const mockUserDelete = jest.fn();
const mockFindUnique = jest.fn();

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    user: {
      findUnique: (...args) => mockFindUnique(...args),
      delete: (...args) => mockUserDelete(...args),
    },
    refreshToken: { deleteMany: jest.fn() },
    emailToken: { deleteMany: jest.fn() },
    $transaction: jest.fn(async (fn) =>
      fn({
        refreshToken: { deleteMany: jest.fn() },
        emailToken: { deleteMany: jest.fn() },
        user: { delete: (...args) => mockUserDelete(...args) },
      })
    ),
  })),
}));

const userRoutes = require('../src/routes/users');

describe('DELETE /users/account', () => {
  const app = express();
  app.use(express.json());
  app.use('/api/users', userRoutes);

  beforeEach(() => {
    jest.clearAllMocks();
    mockFindUnique.mockResolvedValue({
      id: USER_ID,
      password_hash: bcrypt.hashSync('secret123', 10),
    });
    mockUserDelete.mockResolvedValue({});
  });

  test('richiede password corretta', async () => {
    const res = await request(app)
      .delete('/api/users/account')
      .send({ password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUserDelete).toHaveBeenCalledWith({ where: { id: USER_ID } });
  });

  test('rifiuta password errata', async () => {
    const res = await request(app)
      .delete('/api/users/account')
      .send({ password: 'wrong' });

    expect(res.status).toBe(400);
    expect(mockUserDelete).not.toHaveBeenCalled();
  });
});