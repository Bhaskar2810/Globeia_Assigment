import { Order, OrderStage, ServiceType } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockUser = {
  id: '11111111-1111-4111-8111-111111111111',
  username: 'alex_ops',
  email: 'alex@papertrail.dev',
  createdAt: new Date('2027-01-01T00:00:00.000Z'),
};

const mockOrderBase: Order = {
  id: '22222222-2222-4222-8222-222222222222',
  reference: 'PT-2027-001',
  customerName: 'Aarav Mehta',
  email: 'aarav.mehta@example.com',
  service: ServiceType.POLICE_CERT,
  receivedOn: new Date(Date.UTC(2026, 11, 23)),
  stage: OrderStage.SUBMITTED,
  stageSince: new Date(Date.UTC(2026, 11, 30)),
  neededBy: new Date(Date.UTC(2027, 0, 12)),
  heldFrom: null,
  holdReason: null,
  createdAt: new Date('2026-12-23T10:00:00.000Z'),
  updatedAt: new Date('2026-12-30T10:00:00.000Z'),
};

const prismaMock = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  session: {
    findUnique: vi.fn(),
    delete: vi.fn(),
  },
  order: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    updateMany: vi.fn(),
  },
  orderHistory: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock('../config/prisma', () => ({
  prisma: prismaMock,
}));

import app from '../app';

describe('REST API integration & validation tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.session.findUnique.mockResolvedValue({
      id: 'session-1',
      expiresAt: new Date(Date.now() + 60_000),
      user: mockUser,
    });
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => Promise<unknown>) => callback(prismaMock)
    );
  });

  it('rejects unauthenticated access to operations endpoints', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects hold request when reason is missing', async () => {
    const res = await request(app)
      .patch(`/api/orders/${mockOrderBase.id}/hold`)
      .set('Authorization', 'Bearer valid-token')
      .send({ reason: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toMatch(/hold reason/i);
  });

  it('advances an order by one valid stage and writes audit history', async () => {
    prismaMock.order.findUnique.mockResolvedValue(mockOrderBase);
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.orderHistory.create.mockResolvedValue({ id: 'hist-1' });
    prismaMock.order.findUniqueOrThrow.mockResolvedValue({
      ...mockOrderBase,
      stage: OrderStage.ISSUED,
    });

    const res = await request(app)
      .patch(`/api/orders/${mockOrderBase.id}/advance`)
      .set('Authorization', 'Bearer valid-token')
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data.stage).toBe('ISSUED');
    expect(prismaMock.orderHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          previousStage: 'SUBMITTED',
          newStage: 'ISSUED',
          actorName: 'alex_ops',
        }),
      })
    );
  });

  it('rejects advancing a DELIVERED or ON_HOLD order on the server', async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      ...mockOrderBase,
      stage: OrderStage.DELIVERED,
    });

    const res = await request(app)
      .patch(`/api/orders/${mockOrderBase.id}/advance`)
      .set('Authorization', 'Bearer valid-token')
      .send({});

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('restores heldFrom stage and clears hold fields when resuming', async () => {
    prismaMock.order.findUnique.mockResolvedValue({
      ...mockOrderBase,
      stage: OrderStage.ON_HOLD,
      heldFrom: OrderStage.DOCS_CHECKED,
      holdReason: 'Awaiting clear scan',
    });
    prismaMock.order.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.orderHistory.create.mockResolvedValue({ id: 'hist-2' });
    prismaMock.order.findUniqueOrThrow.mockResolvedValue({
      ...mockOrderBase,
      stage: OrderStage.DOCS_CHECKED,
      heldFrom: null,
      holdReason: null,
    });

    const res = await request(app)
      .patch(`/api/orders/${mockOrderBase.id}/resume`)
      .set('Authorization', 'Bearer valid-token')
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data.stage).toBe('DOCS_CHECKED');
    expect(res.body.data.heldFrom).toBeNull();
    expect(res.body.data.holdReason).toBeNull();
  });

  it('normalizes customer email and hides internal data on public tracking endpoint', async () => {
    prismaMock.order.findFirst.mockResolvedValue({
      reference: 'PT-2027-001',
      service: ServiceType.POLICE_CERT,
      stage: OrderStage.SUBMITTED,
      receivedOn: new Date(Date.UTC(2026, 11, 23)),
      heldFrom: null,
    });

    const res = await request(app).post('/api/customer/track').send({
      reference: ' pt-2027-001 ',
      email: '  AARAV.MEHTA@EXAMPLE.COM ',
    });

    expect(res.status).toBe(200);
    expect(prismaMock.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          reference: 'PT-2027-001',
          email: 'aarav.mehta@example.com',
        },
      })
    );
    expect(res.body.data.reference).toBe('PT-2027-001');
    expect(res.body.data.history).toBeUndefined();
    expect(res.body.data.actorName).toBeUndefined();
    expect(res.body.data.holdReason).toBeUndefined();
  });

  it('returns generic 404 when customer reference/email do not match', async () => {
    prismaMock.order.findFirst.mockResolvedValue(null);

    const res = await request(app).post('/api/customer/track').send({
      reference: 'PT-2027-001',
      email: 'wrong@example.com',
    });

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe(
      'We could not find an order matching that reference and email address.'
    );
  });
});
