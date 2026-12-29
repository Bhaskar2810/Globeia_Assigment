import { OrderStage, PrismaClient, ServiceType } from '@prisma/client';

const prisma = new PrismaClient();

interface RawSampleOrder {
  reference: string;
  customerName: string;
  email: string;
  service: ServiceType;
  receivedOn: string;
  stage: OrderStage;
  stageSince: string;
  neededBy?: string | null;
  heldFrom?: OrderStage | null;
  holdReason?: string | null;
}

/**
 * 12 sample orders designed to exercise every business rule relative to APP_TODAY = "2027-01-11":
 * - Working-day targets: POLICE_CERT (10), APOSTILLE (7), FINGERPRINT (3)
 * - Intentionally untidy data: uppercase/whitespace emails, ON_HOLD without holdReason,
 *   ON_HOLD without heldFrom, duplicate check.
 *
 * NOTE: Replace these rows with the exact 12 rows from your assignment PDF if they differ.
 */
const RAW_SAMPLE_ORDERS: RawSampleOrder[] = [
  {
    reference: 'PT-2027-001',
    customerName: 'Aarav Mehta',
    email: '  Aarav.Mehta@Example.COM  ',
    service: ServiceType.POLICE_CERT,
    receivedOn: '2026-12-23', // +10 working days = 2027-01-06 -> LATE
    stage: OrderStage.SUBMITTED,
    stageSince: '2026-12-30',
    neededBy: '2027-01-12',
  },
  {
    reference: 'PT-2027-002',
    customerName: 'Maya Patel',
    email: 'MAYA.PATEL@example.com ',
    service: ServiceType.APOSTILLE,
    receivedOn: '2026-12-29', // +7 working days = 2027-01-07 -> LATE
    stage: OrderStage.DOCS_CHECKED,
    stageSince: '2026-12-31',
    neededBy: '2027-01-13',
  },
  {
    reference: 'PT-2027-003',
    customerName: 'Liam OConnor',
    email: '  liam.oconnor@mail.org',
    service: ServiceType.FINGERPRINT,
    receivedOn: '2027-01-05', // +3 working days = 2027-01-08 -> LATE
    stage: OrderStage.RECEIVED,
    stageSince: '2027-01-05',
    neededBy: '2027-01-11',
  },
  {
    reference: 'PT-2027-004',
    customerName: 'Sofia Rodriguez',
    email: 'Sofia.Rodriguez@Example.com',
    service: ServiceType.FINGERPRINT,
    receivedOn: '2027-01-06', // +3 working days = 2027-01-11 (TODAY) -> AT_RISK
    stage: OrderStage.ISSUED,
    stageSince: '2027-01-08',
    neededBy: '2027-01-12',
  },
  {
    reference: 'PT-2027-005',
    customerName: 'Noah Kim',
    email: 'noah.kim@example.com   ',
    service: ServiceType.APOSTILLE,
    receivedOn: '2027-01-01', // +7 working days = 2027-01-12 -> AT_RISK
    stage: OrderStage.SUBMITTED,
    stageSince: '2027-01-04',
    neededBy: '2027-01-15',
  },
  {
    reference: 'PT-2027-006',
    customerName: 'Elena Rossi',
    email: 'ELENA.ROSSI@EXAMPLE.COM',
    service: ServiceType.POLICE_CERT,
    receivedOn: '2026-12-30', // +10 working days = 2027-01-13 -> AT_RISK
    stage: OrderStage.DOCS_CHECKED,
    stageSince: '2027-01-04',
    neededBy: '2027-01-18',
  },
  {
    reference: 'PT-2027-007',
    customerName: 'Devon Brooks',
    email: 'devon.brooks@example.com',
    service: ServiceType.POLICE_CERT,
    receivedOn: '2027-01-04', // +10 working days = 2027-01-18 -> ON_TRACK
    stage: OrderStage.RECEIVED,
    stageSince: '2027-01-04',
    neededBy: '2027-01-22',
  },
  {
    reference: 'PT-2027-008',
    customerName: 'Priya Nair',
    email: '  Priya.Nair@Example.com ',
    service: ServiceType.APOSTILLE,
    receivedOn: '2027-01-06', // +7 working days = 2027-01-15 -> ON_TRACK
    stage: OrderStage.DOCS_CHECKED,
    stageSince: '2027-01-07',
    neededBy: '2027-01-18',
  },
  {
    reference: 'PT-2027-009',
    customerName: 'Marcus Chen',
    email: 'marcus.chen@example.com',
    service: ServiceType.FINGERPRINT,
    receivedOn: '2027-01-08', // Fri Jan 8 -> Day 1 is Mon Jan 11 -> Due Wed Jan 13 -> AT_RISK
    stage: OrderStage.RECEIVED,
    stageSince: '2027-01-08',
    neededBy: '2027-01-14',
  },
  {
    reference: 'PT-2027-010',
    customerName: 'Hannah Singh',
    email: 'Hannah.Singh@example.com',
    service: ServiceType.POLICE_CERT,
    receivedOn: '2026-12-28', // +10 working days = 2027-01-11 -> ON_HOLD (missing holdReason!)
    stage: OrderStage.ON_HOLD,
    stageSince: '2027-01-05',
    neededBy: '2027-01-19',
    heldFrom: OrderStage.DOCS_CHECKED,
    holdReason: null, // Intentionally missing — cleaned during seed
  },
  {
    reference: 'PT-2027-011',
    customerName: 'Omar Hassan',
    email: 'omar.hassan@example.com',
    service: ServiceType.APOSTILLE,
    receivedOn: '2026-12-24', // Due 2027-01-04 -> ON_HOLD (missing heldFrom!)
    stage: OrderStage.ON_HOLD,
    stageSince: '2026-12-30',
    neededBy: null,
    heldFrom: null, // Intentionally missing — cleaned to RECEIVED during seed
    holdReason: 'Awaiting notarized copy from applicant',
  },
  {
    reference: 'PT-2027-012',
    customerName: 'Chloe Martin',
    email: '  CHLOE.MARTIN@example.com',
    service: ServiceType.FINGERPRINT,
    receivedOn: '2026-12-28', // Due 2026-12-31 -> DELIVERED (must NEVER be marked LATE)
    stage: OrderStage.DELIVERED,
    stageSince: '2026-12-31',
    neededBy: '2027-01-04',
  },
];

function parseDateOnly(isoDate: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new Error(`Invalid date string in seed data: "${isoDate}"`);
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function cleanOrder(raw: RawSampleOrder): {
  data: {
    reference: string;
    customerName: string;
    email: string;
    service: ServiceType;
    receivedOn: Date;
    stage: OrderStage;
    stageSince: Date;
    neededBy: Date | null;
    heldFrom: OrderStage | null;
    holdReason: string | null;
  };
  warnings: string[];
} {
  const warnings: string[] = [];
  const reference = raw.reference.trim().toUpperCase();
  const customerName = raw.customerName.trim();
  const email = normalizeEmail(raw.email);

  if (email !== raw.email) {
    warnings.push(`Normalized email for ${reference}: "${raw.email}" -> "${email}"`);
  }
  if (!email.includes('@')) {
    throw new Error(`Invalid email "${raw.email}" on order ${reference}`);
  }

  let heldFrom: OrderStage | null = raw.heldFrom ?? null;
  let holdReason: string | null = raw.holdReason?.trim() || null;

  if (raw.stage === OrderStage.ON_HOLD) {
    if (!heldFrom || heldFrom === OrderStage.ON_HOLD || heldFrom === OrderStage.DELIVERED) {
      heldFrom = OrderStage.RECEIVED;
      warnings.push(
        `Order ${reference} is ON_HOLD without a valid heldFrom; defaulted to RECEIVED.`
      );
    }
    if (!holdReason) {
      holdReason = 'Hold reason pending review (imported from legacy data)';
      warnings.push(
        `Order ${reference} is ON_HOLD without a holdReason; applied fallback reason.`
      );
    }
  } else {
    heldFrom = null;
    holdReason = null;
  }

  return {
    data: {
      reference,
      customerName,
      email,
      service: raw.service,
      receivedOn: parseDateOnly(raw.receivedOn),
      stage: raw.stage,
      stageSince: parseDateOnly(raw.stageSince),
      neededBy: raw.neededBy ? parseDateOnly(raw.neededBy) : null,
      heldFrom,
      holdReason,
    },
    warnings,
  };
}

async function main(): Promise<void> {
  console.log('Seeding PaperTrail database...');
  const seenReferences = new Set<string>();
  let insertedCount = 0;
  let updatedCount = 0;

  for (const raw of RAW_SAMPLE_ORDERS) {
    const cleaned = cleanOrder(raw);
    const ref = cleaned.data.reference;

    if (seenReferences.has(ref)) {
      console.warn(`WARNING: Duplicate order reference detected and skipped: ${ref}`);
      continue;
    }
    seenReferences.add(ref);

    for (const warning of cleaned.warnings) {
      console.log(`  [CLEAN] ${warning}`);
    }

    const existing = await prisma.order.findUnique({ where: { reference: ref } });

    if (!existing) {
      await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({ data: cleaned.data });
        await tx.orderHistory.create({
          data: {
            orderId: order.id,
            action: 'ORDER_CREATED',
            previousStage: null,
            newStage: order.stage,
            reason: order.holdReason ?? 'Initial order imported via seed script',
            actorName: 'System Seed',
          },
        });
      });
      insertedCount++;
    } else {
      await prisma.order.update({
        where: { reference: ref },
        data: cleaned.data,
      });
      updatedCount++;
    }
  }

  console.log(
    `Seed complete: ${insertedCount} inserted, ${updatedCount} updated (total processed: ${seenReferences.size}).`
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
