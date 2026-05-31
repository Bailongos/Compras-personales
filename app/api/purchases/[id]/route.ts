import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const purchase = await prisma.purchase.update({
    where: { id },
    data: {
      product: body.product,
      card: body.card,
      merchant: body.merchant ?? '',
      price: body.price,
      bonusRate: body.bonusRate ?? 0,
      installments: body.installments ?? 'Contado',
      purchaseDate: body.purchaseDate ?? '',
      estimatedArrival: body.estimatedArrival ?? '',
      status: body.status ?? 'comprado',
      carrier: body.carrier ?? '',
      trackingCode: body.trackingCode ?? '',
      notes: body.notes ?? '',
    },
  });
  return NextResponse.json(purchase);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.purchase.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
