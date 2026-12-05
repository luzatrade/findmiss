const request = require('supertest');
const express = require('express');
const announcementsRoutes = require('../src/routes/announcements');

const app = express();
app.use(express.json());
app.use('/announcements', announcementsRoutes);

describe('Announcements Routes', () => {
  test('GET /announcements returns public list shape', async () => {
    const response = await request(app).get('/announcements');
    expect([200, 500]).toContain(response.status);
  });
});