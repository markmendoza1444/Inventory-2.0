'use client';

import { useState, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, Package, Printer } from 'lucide-react';
import Link from 'next/link';

interface Part {
  id: string;
  name: string;
  serialNumber: string | null;
}

interface Item {
  id: string;
  name: string;
  status: string;
  parts: Part[];
}

export default function ItemDetailClient({ item: initialItem }: { item: Item }) {
  const [item, setItem] = useState(initialItem);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const handleReceive = async () => {
    if (!confirm('Are you sure you want to mark this item as Received? This will add it to stock.')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Received' }),
      });

      if (response.ok) {
        const updatedItem = await response.json();
        setItem(updatedItem);
        router.refresh();
      } else {
        alert('Failed to update status');
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const qrValue = origin ? `${origin}/items/${item.id}` : item.id;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center justify-between no-print">
          <Link href="/" className="flex items-center text-gray-500 hover:text-gray-700">
            <ArrowLeft size={20} className="mr-2" /> Back to Dashboard
          </Link>
          <button
            onClick={handlePrint}
            className="flex items-center px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
          >
            <Printer size={20} className="mr-2" /> Print QR
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="md:flex">
            {/* Left Side: QR Code & Status */}
            <div className="p-8 bg-gray-50 md:w-1/3 flex flex-col items-center justify-center border-r border-gray-100">
              <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
                {origin && (
                  <QRCodeCanvas
                    value={qrValue}
                    size={200}
                    level={"H"}
                    includeMargin={true}
                  />
                )}
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-500 mb-2">Scan for details</p>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    item.status === 'Received'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {item.status === 'Received' && <CheckCircle size={16} className="mr-1" />}
                  {item.status}
                </span>
              </div>
              
              {item.status === 'Pending' && (
                <button
                  onClick={handleReceive}
                  disabled={loading}
                  className="mt-6 w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors disabled:opacity-50 no-print"
                >
                  {loading ? 'Processing...' : 'Mark as Received'}
                </button>
              )}
            </div>

            {/* Right Side: Details */}
            <div className="p-8 md:w-2/3">
              <div className="flex items-center mb-6">
                <div className="p-3 bg-blue-100 text-blue-600 rounded-lg mr-4">
                  <Package size={32} />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{item.name}</h1>
                  <p className="text-gray-500 text-sm">ID: {item.id}</p>
                </div>
              </div>

              <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Included Parts</h2>
              
              <div className="space-y-4">
                {item.parts.map((part) => (
                  <div key={part.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div>
                      <p className="font-medium text-gray-900">{part.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500 uppercase">Serial Number</p>
                      <p className={`font-mono ${part.serialNumber ? 'text-gray-800' : 'text-gray-400 italic'}`}>
                        {part.serialNumber || 'N/A'}
                      </p>
                    </div>
                  </div>
                ))}
                
                {item.parts.length === 0 && (
                  <p className="text-gray-500 italic">No parts listed for this item.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
