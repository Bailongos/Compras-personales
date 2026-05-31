import { Purchase, PurchaseStatus } from './types';

export const STORAGE_KEY = 'compra-track-purchases-v1';

const today = new Date().toISOString();

export const initialPurchases: Purchase[] = [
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
    createdAt: today,
    updatedAt: today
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
    createdAt: today,
    updatedAt: today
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
    createdAt: today,
    updatedAt: today
  },
  {
    id: 'hsbc-smart-tv-tcl',
    product: '4u TCL Smart TV Pantalla 40\" 40Q3K',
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
    createdAt: today,
    updatedAt: today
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
    createdAt: today,
    updatedAt: today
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
    createdAt: today,
    updatedAt: today
  }
];

export function getBonusAmount(price: number, bonusRate: number): number {
  return price * bonusRate;
}

export function getRealTotal(price: number, bonusRate: number): number {
  return price - getBonusAmount(price, bonusRate);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2
  }).format(value);
}

export function formatDate(value: string): string {
  if (!value) return 'Sin fecha';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return 'Sin fecha';
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(year, month - 1, day));
}

export function getStatusLabel(status: PurchaseStatus): string {
  const labels: Record<PurchaseStatus, string> = {
    comprado: 'Comprado',
    confirmado: 'Confirmado',
    enviado: 'Enviado',
    en_camino: 'En camino',
    en_reparto: 'En reparto',
    entregado: 'Entregado',
    cancelado: 'Cancelado',
    devolucion: 'Devolución'
  };
  return labels[status];
}

export function getStatusTone(status: PurchaseStatus): string {
  const tones: Record<PurchaseStatus, string> = {
    comprado: 'tone-neutral',
    confirmado: 'tone-info',
    enviado: 'tone-purple',
    en_camino: 'tone-warning',
    en_reparto: 'tone-orange',
    entregado: 'tone-success',
    cancelado: 'tone-danger',
    devolucion: 'tone-danger'
  };
  return tones[status];
}

export function getDaysUntil(date: string): number | null {
  if (!date) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return null;
  const target = new Date(year, month - 1, day);
  return Math.round((target.getTime() - todayStart.getTime()) / 86400000);
}

export function getArrivalText(date: string): string {
  const days = getDaysUntil(date);
  if (days === null) return 'Sin fecha estimada';
  if (days < 0) return `Atrasado ${Math.abs(days)} día${Math.abs(days) === 1 ? '' : 's'}`;
  if (days === 0) return 'Llega hoy';
  if (days === 1) return 'Llega mañana';
  return `Faltan ${days} días`;
}
