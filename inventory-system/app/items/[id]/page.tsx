import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import ItemDetailClient from './client';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: PageProps) {
  const { id } = await params;
  
  const item = await prisma.item.findUnique({
    where: { id },
    include: { parts: true },
  });

  if (!item) {
    notFound();
  }

  return <ItemDetailClient item={item} />;
}
