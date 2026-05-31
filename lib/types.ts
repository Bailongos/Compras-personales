export type PurchaseStatus =
  | 'comprado'
  | 'confirmado'
  | 'enviado'
  | 'en_camino'
  | 'en_reparto'
  | 'entregado'
  | 'cancelado'
  | 'devolucion';

export type Purchase = {
  id: string;
  product: string;
  card: string;
  merchant: string;
  price: number;
  bonusRate: number;
  installments: string;
  purchaseDate: string;
  estimatedArrival: string;
  status: PurchaseStatus;
  carrier: string;
  trackingCode: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PurchaseFormData = Omit<Purchase, 'id' | 'createdAt' | 'updatedAt'>;

export const STATUS_OPTIONS: Array<{ value: PurchaseStatus; label: string }> = [
  { value: 'comprado', label: 'Comprado' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'en_camino', label: 'En camino' },
  { value: 'en_reparto', label: 'En reparto' },
  { value: 'entregado', label: 'Entregado' },
  { value: 'cancelado', label: 'Cancelado' },
  { value: 'devolucion', label: 'Devolución' }
];

export const CARD_OPTIONS = ['Banamex', 'HSBC', 'BBVA', 'Nu', 'Liverpool', 'Santander', 'Otro'];

export const EMPTY_FORM: PurchaseFormData = {
  product: '',
  card: 'Banamex',
  merchant: '',
  price: 0,
  bonusRate: 0,
  installments: 'Contado',
  purchaseDate: new Date().toISOString().slice(0, 10),
  estimatedArrival: '',
  status: 'comprado',
  carrier: '',
  trackingCode: '',
  notes: ''
};
