import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client.js';

const adapter = new PrismaBetterSqlite3({
  url: process.env['DATABASE_URL'] ?? 'file:./prisma/dev.db',
});

const prisma = new PrismaClient({ adapter });

const today = new Date();

const purchases = [
  {
    id: 'banamex-macbook-neo',
    product: 'Macbook neo',
    card: 'Banamex',
    merchant: 'MacStore Diego Valdez',
    price: 11999,
    bonusRate: 0.15,
    installments: '18 MSI',
    purchaseDate: '2026-05-29',
    estimatedArrival: '2026-06-03',
    status: 'comprado',
    carrier: '',
    trackingCode: '',
    notes: 'Pendiente de confirmar guía.',
  },
  {
    id: 'banamex-ipad-switch-2',
    product: 'iPad - Switch 2',
    card: 'Banamex',
    merchant: 'Business Adriana',
    price: 8947.04,
    bonusRate: 0.1,
    installments: '12 MSI',
    purchaseDate: '2026-05-29',
    estimatedArrival: '2026-06-05',
    status: 'confirmado',
    carrier: '',
    trackingCode: '',
    notes: 'Compra tomada de la hoja de control.',
  },
  {
    id: 'hsbc-monitor-lg',
    product: 'LG Monitor 27GX704A Ultragear OLED',
    card: 'HSBC',
    merchant: 'Business Ale',
    price: 6899.15,
    bonusRate: 0.1,
    installments: '12 MSI',
    purchaseDate: '2026-05-26',
    estimatedArrival: '2026-06-01',
    status: 'en_camino',
    carrier: '',
    trackingCode: '',
    notes: 'Revisar fecha real de entrega.',
  },
  {
    id: 'hsbc-smart-tv-tcl',
    product: '4u TCL Smart TV Pantalla 40" 40Q3K',
    card: 'HSBC',
    merchant: 'Business Adriana',
    price: 10493.46,
    bonusRate: 0.1,
    installments: '12 MSI',
    purchaseDate: '2026-05-28',
    estimatedArrival: '2026-06-04',
    status: 'comprado',
    carrier: '',
    trackingCode: '',
    notes: '',
  },
  {
    id: 'hsbc-switch-tapo-basculas',
    product: 'Switch 2 + Timbre Tapo + 2 básculas Omron',
    card: 'HSBC',
    merchant: 'Business iPhone',
    price: 10639,
    bonusRate: 0.1,
    installments: '12 MSI',
    purchaseDate: '2026-05-29',
    estimatedArrival: '2026-06-06',
    status: 'confirmado',
    carrier: '',
    trackingCode: '',
    notes: 'Pedido combinado.',
  },
  {
    id: 'hsbc-jbl-charge-6',
    product: '3 JBL Charge 6',
    card: 'HSBC',
    merchant: 'MercadoLibre',
    price: 5819.52,
    bonusRate: 0.1,
    installments: '12 MSI',
    purchaseDate: '2026-05-29',
    estimatedArrival: '2026-06-02',
    status: 'enviado',
    carrier: 'Mercado Envíos',
    trackingCode: '',
    notes: '',
  },
];

async function main() {
  for (const purchase of purchases) {
    await prisma.purchase.upsert({
      where: { id: purchase.id },
      update: purchase,
      create: {
        ...purchase,
        createdAt: today,
        updatedAt: today,
      },
    });
  }
  console.log('Seed data inserted');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
