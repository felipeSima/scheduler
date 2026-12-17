import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PrismaService } from '../src/prisma.service';
import { ResourcesController } from '../src/resources/resources.controller';

const resourceId = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const base = {
  resourceId,
  startAt: new Date('2026-12-11T13:00:00.000Z'),
  endAt: new Date('2026-12-11T14:00:00.000Z'),
  createdAt: new Date('2026-12-10T12:00:00.000Z'),
  resource: { id: resourceId, name: 'Sala', type: 'ROOM' as const },
  user: { id: 'user-1', name: 'User One' },
};
const rows = [
  { ...base, id: 'confirmed', status: 'CONFIRMED' as const, cancelledAt: null },
  {
    ...base,
    id: 'cancelled',
    status: 'CANCELLED' as const,
    cancelledAt: new Date('2026-12-10T13:00:00.000Z'),
  },
];

function controllerWithFakeDb() {
  const prisma = {
    resource: { findUnique: async () => ({ id: resourceId }) },
    reservation: {
      findMany: async (args: { where: { status?: string } }) =>
        rows.filter((r) => !args.where.status || r.status === args.where.status),
    },
  } as unknown as PrismaService;
  return new ResourcesController(prisma);
}

describe('GET /resources/:id/reservations', () => {
  it('does not list cancelled reservations for the day', async () => {
    const list = await controllerWithFakeDb().listForDay(resourceId, {
      date: '2026-12-11',
    });
    assert.deepEqual(
      list.map((r) => r.id),
      ['confirmed'],
    );
  });
});
