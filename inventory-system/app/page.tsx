import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Plus, QrCode, Package, ExternalLink } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const items = await prisma.item.findMany({
    orderBy: { createdAt: 'desc' },
    include: { parts: true },
  });

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inventory System</h1>
            <p className="text-gray-500 mt-1">Manage your stock and QR codes</p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/scan"
              className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <QrCode className="mr-2" size={20} />
              Scan QR
            </Link>
            <Link
              href="/items/new"
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="mr-2" size={20} />
              Add Item
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/items/${item.id}`}
              className="block bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-100"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                  <Package size={24} />
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    item.status === 'Received'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">{item.name}</h3>
              <div className="text-sm text-gray-500 mb-4">
                {item.parts.length} {item.parts.length === 1 ? 'part' : 'parts'} included
              </div>
              <div className="flex items-center text-blue-600 text-sm font-medium">
                View Details <ExternalLink size={16} className="ml-1" />
              </div>
            </Link>
          ))}
          
          {items.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
              <Package size={48} className="text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg">No items found</p>
              <Link
                href="/items/new"
                className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
              >
                Create your first item
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
