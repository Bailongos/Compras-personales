import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const purchases = await prisma.purchase.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(purchases);
}

export async function POST(request: Request) {
  const body = await request.json();
  const purchase = await prisma.purchase.create({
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
  return NextResponse.json(purchase, { status: 201 });
}
