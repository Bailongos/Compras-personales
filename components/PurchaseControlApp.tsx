'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CARD_OPTIONS,
  EMPTY_FORM,
  Purchase,
  PurchaseFormData,
  PurchaseStatus,
  STATUS_OPTIONS
} from '@/lib/types';
import {
  formatCurrency,
  formatDate,
  getArrivalText,
  getBonusAmount,
  getRealTotal,
  getStatusLabel,
  getStatusTone,
} from '@/lib/purchases';

type Tab = 'dashboard' | 'compras' | 'calendario' | 'tarjetas';

type Filters = {
  search: string;
  card: string;
  status: string;
};

const visibleStatuses = STATUS_OPTIONS.filter((status) => !['entregado', 'cancelado'].includes(status.value));

function normalizeNumber(value: FormDataEntryValue | null) {
  const numberValue = Number(value ?? 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function getValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? '').trim();
}

function getPurchaseFromForm(formData: FormData): PurchaseFormData {
  return {
    product: getValue(formData, 'product'),
    card: getValue(formData, 'card') || 'Otro',
    merchant: getValue(formData, 'merchant'),
    price: normalizeNumber(formData.get('price')),
    bonusRate: normalizeNumber(formData.get('bonusRate')) / 100,
    installments: getValue(formData, 'installments') || 'Contado',
    purchaseDate: getValue(formData, 'purchaseDate'),
    estimatedArrival: getValue(formData, 'estimatedArrival'),
    status: (getValue(formData, 'status') || 'comprado') as PurchaseStatus,
    carrier: getValue(formData, 'carrier'),
    trackingCode: getValue(formData, 'trackingCode'),
    notes: getValue(formData, 'notes')
  };
}

function sortByArrival(a: Purchase, b: Purchase) {
  if (!a.estimatedArrival && !b.estimatedArrival) return 0;
  if (!a.estimatedArrival) return 1;
  if (!b.estimatedArrival) return -1;
  return a.estimatedArrival.localeCompare(b.estimatedArrival);
}

function downloadTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function purchaseToCsv(purchases: Purchase[]) {
  const headers = [
    'Producto',
    'Tarjeta',
    'Comercio',
    'Precio',
    'Bonificacion %',
    'Bonificacion esperada',
    'Total real',
    'Plazo',
    'Fecha compra',
    'Fecha llegada',
    'Estado',
    'Paqueteria',
    'Guia',
    'Notas'
  ];

  const escapeCsv = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;

  const rows = purchases.map((purchase) => [
    purchase.product,
    purchase.card,
    purchase.merchant,
    purchase.price.toFixed(2),
    (purchase.bonusRate * 100).toFixed(2),
    getBonusAmount(purchase.price, purchase.bonusRate).toFixed(2),
    getRealTotal(purchase.price, purchase.bonusRate).toFixed(2),
    purchase.installments,
    purchase.purchaseDate,
    purchase.estimatedArrival,
    getStatusLabel(purchase.status),
    purchase.carrier,
    purchase.trackingCode,
    purchase.notes
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
}

export default function PurchaseControlApp() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [filters, setFilters] = useState<Filters>({ search: '', card: 'Todas', status: 'Todos' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formDefaults, setFormDefaults] = useState<PurchaseFormData>(EMPTY_FORM);

  const fetchPurchases = useCallback(async () => {
    try {
      const res = await fetch('/api/purchases');
      const data = await res.json();
      setPurchases(data);
    } catch {
      console.error('Error al cargar compras');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  const summary = useMemo(() => {
    const totalSpent = purchases.reduce((sum, purchase) => sum + purchase.price, 0);
    const totalBonus = purchases.reduce((sum, purchase) => sum + getBonusAmount(purchase.price, purchase.bonusRate), 0);
    const delivered = purchases.filter((purchase) => purchase.status === 'entregado').length;
    const active = purchases.filter((purchase) => !['entregado', 'cancelado'].includes(purchase.status)).length;
    const missingGuide = purchases.filter((purchase) => !purchase.trackingCode && !['entregado', 'cancelado'].includes(purchase.status)).length;

    return {
      totalSpent,
      totalBonus,
      totalReal: totalSpent - totalBonus,
      delivered,
      active,
      missingGuide
    };
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    return purchases
      .filter((purchase) => {
        const query = filters.search.toLowerCase();
        const matchesSearch =
          !query ||
          purchase.product.toLowerCase().includes(query) ||
          purchase.merchant.toLowerCase().includes(query) ||
          purchase.card.toLowerCase().includes(query) ||
          purchase.trackingCode.toLowerCase().includes(query);
        const matchesCard = filters.card === 'Todas' || purchase.card === filters.card;
        const matchesStatus = filters.status === 'Todos' || purchase.status === filters.status;
        return matchesSearch && matchesCard && matchesStatus;
      })
      .sort(sortByArrival);
  }, [filters, purchases]);

  const pendingPurchases = useMemo(
    () => purchases.filter((purchase) => !['entregado', 'cancelado'].includes(purchase.status)).sort(sortByArrival),
    [purchases]
  );

  const cardTotals = useMemo(() => {
    const map = new Map<string, { count: number; total: number; bonus: number; real: number; pending: number }>();
    purchases.forEach((purchase) => {
      const current = map.get(purchase.card) ?? { count: 0, total: 0, bonus: 0, real: 0, pending: 0 };
      current.count += 1;
      current.total += purchase.price;
      current.bonus += getBonusAmount(purchase.price, purchase.bonusRate);
      current.real += getRealTotal(purchase.price, purchase.bonusRate);
      if (!['entregado', 'cancelado'].includes(purchase.status)) current.pending += 1;
      map.set(purchase.card, current);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [purchases]);

  const calendarGroups = useMemo(() => {
    const groups = new Map<string, Purchase[]>();
    pendingPurchases.forEach((purchase) => {
      const key = purchase.estimatedArrival || 'Sin fecha estimada';
      const current = groups.get(key) ?? [];
      current.push(purchase);
      groups.set(key, current);
    });
    return Array.from(groups.entries());
  }, [pendingPurchases]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const data = getPurchaseFromForm(formData);

    if (!data.product || !data.card || data.price <= 0) {
      alert('Agrega al menos producto, tarjeta y precio válido.');
      return;
    }

    try {
      if (editingId) {
        await fetch(`/api/purchases/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      } else {
        await fetch('/api/purchases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
      }
      await fetchPurchases();
    } catch {
      alert('Error al guardar la compra.');
    }

    setEditingId(null);
    setFormDefaults(EMPTY_FORM);
    event.currentTarget.reset();
    setActiveTab('compras');
  }

  function startEdit(purchase: Purchase) {
    setEditingId(purchase.id);
    setFormDefaults({
      product: purchase.product,
      card: purchase.card,
      merchant: purchase.merchant,
      price: purchase.price,
      bonusRate: purchase.bonusRate,
      installments: purchase.installments,
      purchaseDate: purchase.purchaseDate,
      estimatedArrival: purchase.estimatedArrival,
      status: purchase.status,
      carrier: purchase.carrier,
      trackingCode: purchase.trackingCode,
      notes: purchase.notes
    });
    setActiveTab('compras');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setFormDefaults(EMPTY_FORM);
  }

  async function deletePurchase(id: string) {
    const confirmDelete = confirm('¿Eliminar esta compra?');
    if (!confirmDelete) return;
    try {
      await fetch(`/api/purchases/${id}`, { method: 'DELETE' });
      await fetchPurchases();
    } catch {
      alert('Error al eliminar la compra.');
    }
  }

  async function updateStatus(id: string, status: PurchaseStatus) {
    try {
      const purchase = purchases.find((p) => p.id === id);
      if (!purchase) return;
      await fetch(`/api/purchases/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...purchase, status }),
      });
      await fetchPurchases();
    } catch {
      alert('Error al actualizar el estado.');
    }
  }

  async function resetDemoData() {
    const confirmReset = confirm('Esto reemplazará tus datos actuales por los datos de ejemplo.');
    if (!confirmReset) return;
    try {
      await fetch('/api/reset', { method: 'POST' });
      await fetchPurchases();
    } catch {
      alert('Error al restaurar datos demo.');
    }
  }

  function exportCsv() {
    downloadTextFile('compras-control.csv', purchaseToCsv(purchases), 'text/csv;charset=utf-8');
  }

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<PurchaseFormData[]>([]);
  const [importing, setImporting] = useState(false);

  function resetImport() {
    setImportText('');
    setImportFile(null);
    setImportPreview([]);
    setImporting(false);
  }

  function parseCsvLine(line: string, delimiter: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  function detectDelimiter(firstLine: string): string {
    const tabCount = (firstLine.match(/\t/g) || []).length;
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semicolonCount = (firstLine.match(/;/g) || []).length;
    if (tabCount >= commaCount && tabCount >= semicolonCount) return '\t';
    if (semicolonCount > commaCount) return ';';
    return ',';
  }

  function parseImportContent(content: string): PurchaseFormData[] {
    const lines = content.trim().split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];

    const delimiter = detectDelimiter(lines[0]);
    const rawHeaders = parseCsvLine(lines[0], delimiter).map(h => h.replace(/^"|"$/g, '').trim().toLowerCase());
    const colMap = new Map<string, number>();
    rawHeaders.forEach((h, i) => {
      if (h.includes('producto') || h.includes('product')) colMap.set('product', i);
      else if (h.includes('tarjeta') || h.includes('card')) colMap.set('card', i);
      else if (h.includes('comercio') || h.includes('merchant') || h.includes('tdc')) colMap.set('merchant', i);
      else if (h.includes('precio') || h.includes('price') || h.includes('total')) colMap.set('price', i);
      else if (h.includes('bonif') || h.includes('bonus') || h.includes('%')) colMap.set('bonusRate', i);
      else if (h.includes('plazo') || h.includes('msi') || h.includes('installment')) colMap.set('installments', i);
      else if (h.includes('fecha compra') || h.includes('fecha de compra') || h.includes('purchase date')) colMap.set('purchaseDate', i);
      else if (h.includes('llegada') || h.includes('fecha estimada') || h.includes('arrival') || h.includes('estimated')) colMap.set('estimatedArrival', i);
      else if (h.includes('estado') || h.includes('status')) colMap.set('status', i);
      else if (h.includes('paqueteria') || h.includes('paquetería') || h.includes('carrier')) colMap.set('carrier', i);
      else if (h.includes('guía') || h.includes('guia') || h.includes('tracking') || h.includes('rastreo')) colMap.set('trackingCode', i);
      else if (h.includes('nota') || h.includes('note') || h.includes('obs')) colMap.set('notes', i);
    });

    if (!colMap.has('product') || !colMap.has('price')) return [];

    const results: PurchaseFormData[] = [];

    for (let r = 1; r < lines.length; r++) {
      const values = parseCsvLine(lines[r], delimiter).map(v => v.trim());
      if (values.length < 2) continue;

      const get = (key: string) => {
        const idx = colMap.get(key);
        return idx !== undefined && idx < values.length ? values[idx] : '';
      };

      const priceRaw = get('price').replace(/[$,MXNs]/gi, '').trim();
      const price = parseFloat(priceRaw);
      if (isNaN(price) || price <= 0) continue;

      const bonusRaw = get('bonusRate').replace(/%/g, '').trim();
      const bonusPct = parseFloat(bonusRaw);
      const bonusRate = isNaN(bonusPct) ? 0 : bonusPct / 100;

      const rawStatus = get('status').toLowerCase();
      const validStatuses = STATUS_OPTIONS.map(s => s.value);
      const status = validStatuses.includes(rawStatus as PurchaseStatus)
        ? rawStatus as PurchaseStatus
        : 'comprado';

      results.push({
        product: get('product'),
        card: get('card') || 'Otro',
        merchant: get('merchant'),
        price,
        bonusRate,
        installments: get('installments') || 'Contado',
        purchaseDate: get('purchaseDate'),
        estimatedArrival: get('estimatedArrival'),
        status,
        carrier: get('carrier'),
        trackingCode: get('trackingCode'),
        notes: get('notes'),
      });
    }

    return results;
  }

  function handleImportTextChange(value: string) {
    setImportText(value);
    setImportFile(null);
    if (value.trim()) {
      setImportPreview(parseImportContent(value));
    } else {
      setImportPreview([]);
    }
  }

  function handleImportFileChange(file: File | null) {
    setImportFile(file);
    setImportText('');
    setImportPreview([]);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setImportText(text);
      setImportPreview(parseImportContent(text));
    };
    reader.readAsText(file);
  }

  async function confirmImport() {
    if (importPreview.length === 0) return;
    setImporting(true);
    let success = 0;
    let errors = 0;
    for (const data of importPreview) {
      try {
        const res = await fetch('/api/purchases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (res.ok) success++; else errors++;
      } catch {
        errors++;
      }
    }
    await fetchPurchases();
    alert(`Importación completada: ${success} importadas${errors ? `, ${errors} con error` : ''}`);
    setShowImport(false);
    resetImport();
  }

  const navItems: Array<{ id: Tab; label: string }> = [
    { id: 'dashboard', label: 'Inicio' },
    { id: 'compras', label: 'Compras' },
    { id: 'calendario', label: 'Calendario' },
    { id: 'tarjetas', label: 'Tarjetas' }
  ];

  if (loading) {
    return <main className="app-shell"><p style={{ color: 'var(--muted)', textAlign: 'center', padding: '4rem' }}>Cargando...</p></main>;
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <span className="eyebrow">CompraTrack</span>
          <h1>Controla qué compraste, con qué tarjeta y qué está por llegar.</h1>
          <p>
            Registra compras, bonificaciones, MSI, guías y fechas estimadas. Todo se guarda en la base de datos.
          </p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => setActiveTab('compras')}>Agregar compra</button>
            <button className="secondary-button" onClick={exportCsv}>Exportar CSV</button>
            <button className="secondary-button" onClick={() => setShowImport(true)}>Importar</button>
          </div>
        </div>
        <div className="hero-panel" aria-label="Resumen rápido">
          <div>
            <span>Compras activas</span>
            <strong>{summary.active}</strong>
          </div>
          <div>
            <span>Total real</span>
            <strong>{formatCurrency(summary.totalReal)}</strong>
          </div>
          <div>
            <span>Sin guía</span>
            <strong>{summary.missingGuide}</strong>
          </div>
        </div>
      </section>

      <nav className="tabs" aria-label="Navegación principal">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={activeTab === item.id ? 'active' : ''}
            onClick={() => setActiveTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {activeTab === 'dashboard' && (
        <section className="grid-section">
          <article className="stat-card">
            <span>Total gastado</span>
            <strong>{formatCurrency(summary.totalSpent)}</strong>
            <small>Antes de bonificaciones</small>
          </article>
          <article className="stat-card success">
            <span>Bonificación esperada</span>
            <strong>{formatCurrency(summary.totalBonus)}</strong>
            <small>Estimado por porcentaje capturado</small>
          </article>
          <article className="stat-card accent">
            <span>Total menos bonificación</span>
            <strong>{formatCurrency(summary.totalReal)}</strong>
            <small>Total real estimado</small>
          </article>
          <article className="stat-card warning">
            <span>Pendientes por llegar</span>
            <strong>{summary.active}</strong>
            <small>{summary.delivered} entregadas</small>
          </article>

          <article className="wide-card">
            <div className="section-title-row">
              <div>
                <span className="eyebrow">Prioridad</span>
                <h2>Lo que falta por recibir</h2>
              </div>
              <button className="ghost-button" onClick={() => setActiveTab('compras')}>Ver todo</button>
            </div>
            <div className="pending-list">
              {pendingPurchases.slice(0, 6).map((purchase) => (
                <PurchaseRow
                  key={purchase.id}
                  purchase={purchase}
                  onEdit={() => startEdit(purchase)}
                  onDelete={() => deletePurchase(purchase.id)}
                  onStatusChange={(status) => updateStatus(purchase.id, status)}
                />
              ))}
            </div>
          </article>
        </section>
      )}

      {activeTab === 'compras' && (
        <section className="workbench">
          <article className="form-card">
            <div className="section-title-row">
              <div>
                <span className="eyebrow">Registro</span>
                <h2>{editingId ? 'Editar compra' : 'Agregar compra'}</h2>
              </div>
              {editingId && <button className="ghost-button" onClick={cancelEdit}>Cancelar</button>}
            </div>
            <PurchaseForm key={editingId ?? 'new'} defaults={formDefaults} onSubmit={handleSubmit} editing={Boolean(editingId)} />
          </article>

          <article className="list-card">
            <div className="section-title-row">
              <div>
                <span className="eyebrow">Control</span>
                <h2>Compras registradas</h2>
              </div>
              <button className="ghost-button" onClick={resetDemoData}>Restaurar demo</button>
            </div>

            <div className="filters">
              <input
                type="search"
                placeholder="Buscar producto, comercio, tarjeta o guía..."
                value={filters.search}
                onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
              />
              <select value={filters.card} onChange={(event) => setFilters((prev) => ({ ...prev, card: event.target.value }))}>
                <option>Todas</option>
                {CARD_OPTIONS.map((card) => <option key={card}>{card}</option>)}
              </select>
              <select value={filters.status} onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}>
                <option value="Todos">Todos</option>
                {STATUS_OPTIONS.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              </select>
            </div>

            <div className="purchase-list">
              {filteredPurchases.length === 0 ? (
                <div className="empty-state">
                  <strong>No hay compras con esos filtros.</strong>
                  <span>Cambia la búsqueda o agrega una compra nueva.</span>
                </div>
              ) : (
                filteredPurchases.map((purchase) => (
                  <PurchaseCard
                    key={purchase.id}
                    purchase={purchase}
                    onEdit={() => startEdit(purchase)}
                    onDelete={() => deletePurchase(purchase.id)}
                    onStatusChange={(status) => updateStatus(purchase.id, status)}
                  />
                ))
              )}
            </div>
          </article>
        </section>
      )}

      {activeTab === 'calendario' && (
        <section className="timeline-section">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">Entregas</span>
              <h2>Calendario de llegada</h2>
            </div>
          </div>

          {calendarGroups.length === 0 ? (
            <div className="empty-state">
              <strong>No hay entregas pendientes.</strong>
              <span>Cuando agregues compras pendientes aparecerán aquí.</span>
            </div>
          ) : (
            calendarGroups.map(([date, items]) => (
              <article className="timeline-day" key={date}>
                <div className="timeline-date">
                  <strong>{date === 'Sin fecha estimada' ? date : formatDate(date)}</strong>
                  <span>{date === 'Sin fecha estimada' ? 'Agrega una fecha para ordenar mejor.' : getArrivalText(date)}</span>
                </div>
                <div className="timeline-items">
                  {items.map((purchase) => (
                    <PurchaseRow
                      key={purchase.id}
                      purchase={purchase}
                      onEdit={() => startEdit(purchase)}
                      onDelete={() => deletePurchase(purchase.id)}
                      onStatusChange={(status) => updateStatus(purchase.id, status)}
                    />
                  ))}
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {activeTab === 'tarjetas' && (
        <section className="cards-section">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">Finanzas</span>
              <h2>Resumen por tarjeta</h2>
            </div>
          </div>
          <div className="card-total-grid">
            {cardTotals.map(([card, data]) => (
              <article className="bank-card" key={card}>
                <span>{card}</span>
                <strong>{formatCurrency(data.real)}</strong>
                <div className="bank-metrics">
                  <p><b>{data.count}</b> compras</p>
                  <p><b>{data.pending}</b> pendientes</p>
                  <p><b>{formatCurrency(data.bonus)}</b> bonificación</p>
                  <p><b>{formatCurrency(data.total)}</b> gastado</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {showImport && (
        <div className="modal-overlay" onClick={() => { if (!importing) { setShowImport(false); resetImport(); } }}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="section-title-row">
              <div>
                <span className="eyebrow">Importar</span>
                <h2>Importar compras</h2>
              </div>
              {!importing && <button className="ghost-button" onClick={() => { setShowImport(false); resetImport(); }}>Cerrar</button>}
            </div>
            <p style={{ color: 'var(--muted)', margin: '0 0 16px', fontSize: '0.92rem', lineHeight: 1.5 }}>
              Pega datos copiados de Google Docs/Sheets o sube un archivo CSV. La primera fila debe tener los nombres de columna.
            </p>

            <label style={{ marginBottom: 12 }}>
              Subir archivo CSV
              <input type="file" accept=".csv,.tsv,.txt" onChange={(e) => handleImportFileChange(e.target.files?.[0] ?? null)} disabled={importing} />
            </label>

            <label style={{ marginBottom: 12 }}>
              O pega los datos aquí
              <textarea
                rows={8}
                placeholder={"Producto\tTarjeta\tPrecio\tBonificación %\nMacbook neo\tBanamex\t11999\t15"}
                value={importText}
                onChange={(e) => handleImportTextChange(e.target.value)}
                disabled={importing}
                style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
              />
            </label>

            {importPreview.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <p style={{ color: 'var(--primary)', fontWeight: 700, marginBottom: 8 }}>
                  {importPreview.length} compra{importPreview.length !== 1 ? 's' : ''} detectada{importPreview.length !== 1 ? 's' : ''}
                </p>
                <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 16, padding: 8 }}>
                  <table style={{ width: '100%', fontSize: '0.82rem', color: 'var(--muted)', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--line)' }}>
                        <th style={{ padding: '6px 8px', textAlign: 'left' }}>Producto</th>
                        <th style={{ padding: '6px 8px', textAlign: 'left' }}>Tarjeta</th>
                        <th style={{ padding: '6px 8px', textAlign: 'right' }}>Precio</th>
                        <th style={{ padding: '6px 8px', textAlign: 'left' }}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importPreview.slice(0, 50).map((item, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                          <td style={{ padding: '6px 8px', color: 'var(--text)' }}>{item.product}</td>
                          <td style={{ padding: '6px 8px' }}>{item.card}</td>
                          <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                          <td style={{ padding: '6px 8px' }}>{getStatusLabel(item.status)}</td>
                        </tr>
                      ))}
                      {importPreview.length > 50 && (
                        <tr><td colSpan={4} style={{ padding: '6px 8px', textAlign: 'center', color: 'var(--warning)' }}>... y {importPreview.length - 50} más</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {importPreview.length > 0 && (
              <button className="primary-button full" onClick={confirmImport} disabled={importing}>
                {importing ? 'Importando...' : `Importar ${importPreview.length} compra${importPreview.length !== 1 ? 's' : ''}`}
              </button>
            )}
          </div>
        </div>
      )}

    </main>
  );
}

function PurchaseForm({ defaults, onSubmit, editing }: { defaults: PurchaseFormData; onSubmit: (event: FormEvent<HTMLFormElement>) => void; editing: boolean }) {
  return (
    <form className="purchase-form" onSubmit={onSubmit}>
      <label>
        Producto
        <input name="product" defaultValue={defaults.product} placeholder="Ej. Macbook neo" required />
      </label>
      <div className="form-grid-two">
        <label>
          Precio
          <input name="price" type="number" min="0" step="0.01" defaultValue={defaults.price || ''} placeholder="11999" required />
        </label>
        <label>
          Bonificación %
          <input name="bonusRate" type="number" min="0" max="100" step="0.01" defaultValue={defaults.bonusRate * 100 || ''} placeholder="15" />
        </label>
      </div>
      <div className="form-grid-two">
        <label>
          Tarjeta
          <select name="card" defaultValue={defaults.card}>
            {CARD_OPTIONS.map((card) => <option key={card}>{card}</option>)}
          </select>
        </label>
        <label>
          Comercio/TDC
          <input name="merchant" defaultValue={defaults.merchant} placeholder="Ej. MercadoLibre" />
        </label>
      </div>
      <div className="form-grid-two">
        <label>
          Plazo
          <input name="installments" defaultValue={defaults.installments} placeholder="12 MSI" />
        </label>
        <label>
          Estado
          <select name="status" defaultValue={defaults.status}>
            {STATUS_OPTIONS.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
        </label>
      </div>
      <div className="form-grid-two">
        <label>
          Fecha de compra
          <input name="purchaseDate" type="date" defaultValue={defaults.purchaseDate} />
        </label>
        <label>
          Fecha estimada de llegada
          <input name="estimatedArrival" type="date" defaultValue={defaults.estimatedArrival} />
        </label>
      </div>
      <div className="form-grid-two">
        <label>
          Paquetería
          <input name="carrier" defaultValue={defaults.carrier} placeholder="DHL, FedEx, Mercado Envíos" />
        </label>
        <label>
          Guía
          <input name="trackingCode" defaultValue={defaults.trackingCode} placeholder="Número de rastreo" />
        </label>
      </div>
      <label>
        Notas
        <textarea name="notes" defaultValue={defaults.notes} placeholder="Detalles del pedido, pendientes o comprobantes." />
      </label>
      <button className="primary-button full" type="submit">{editing ? 'Guardar cambios' : 'Guardar compra'}</button>
    </form>
  );
}

function PurchaseCard({
  purchase,
  onEdit,
  onDelete,
  onStatusChange
}: {
  purchase: Purchase;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: PurchaseStatus) => void;
}) {
  const bonus = getBonusAmount(purchase.price, purchase.bonusRate);
  const realTotal = getRealTotal(purchase.price, purchase.bonusRate);

  return (
    <article className="purchase-card">
      <div className="purchase-main">
        <div>
          <span className={`status-pill ${getStatusTone(purchase.status)}`}>{getStatusLabel(purchase.status)}</span>
          <h3>{purchase.product}</h3>
          <p>{purchase.card} · {purchase.merchant || 'Sin comercio'} · {purchase.installments}</p>
        </div>
        <div className="purchase-price">
          <strong>{formatCurrency(realTotal)}</strong>
          <span>{formatCurrency(purchase.price)} - {formatCurrency(bonus)}</span>
        </div>
      </div>
      <div className="purchase-details">
        <span>Compra: <b>{formatDate(purchase.purchaseDate)}</b></span>
        <span>Llegada: <b>{formatDate(purchase.estimatedArrival)}</b></span>
        <span>{getArrivalText(purchase.estimatedArrival)}</span>
        <span>Guía: <b>{purchase.trackingCode || 'Pendiente'}</b></span>
      </div>
      {purchase.notes && <p className="notes">{purchase.notes}</p>}
      <div className="purchase-actions">
        <select value={purchase.status} onChange={(event) => onStatusChange(event.target.value as PurchaseStatus)}>
          {STATUS_OPTIONS.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select>
        <button className="icon-button edit" onClick={onEdit} title="Editar compra" aria-label="Editar compra">✏️</button>
        <button className="icon-button delete" onClick={onDelete} title="Eliminar compra" aria-label="Eliminar compra">🗑️</button>
      </div>
    </article>
  );
}

function PurchaseRow({
  purchase,
  onEdit,
  onDelete,
  onStatusChange
}: {
  purchase: Purchase;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: PurchaseStatus) => void;
}) {
  return (
    <article className="purchase-row">
      <div>
        <span className={`status-dot ${getStatusTone(purchase.status)}`} />
        <div>
          <strong>{purchase.product}</strong>
          <p>{purchase.card} · {formatCurrency(getRealTotal(purchase.price, purchase.bonusRate))}</p>
        </div>
      </div>
      <div className="row-meta">
        <span>{getArrivalText(purchase.estimatedArrival)}</span>
        <select value={purchase.status} onChange={(event) => onStatusChange(event.target.value as PurchaseStatus)}>
          {visibleStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          <option value="entregado">Entregado</option>
          <option value="cancelado">Cancelado</option>
        </select>
        <button className="mini-button" onClick={onEdit}>Editar</button>
        <button className="mini-button danger" onClick={onDelete}>Eliminar</button>
      </div>
    </article>
  );
}
