'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewItemPage() {
  const router = useRouter();
  const [itemName, setItemName] = useState('');
  const [parts, setParts] = useState([{ name: '', serialNumber: '' }]);
  const [loading, setLoading] = useState(false);

  const addPart = () => {
    setParts([...parts, { name: '', serialNumber: '' }]);
  };

  const removePart = (index: number) => {
    const newParts = [...parts];
    newParts.splice(index, 1);
    setParts(newParts);
  };

  const updatePart = (index: number, field: 'name' | 'serialNumber', value: string) => {
    const newParts = [...parts];
    newParts[index][field] = value;
    setParts(newParts);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName) return;

    setLoading(true);
    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: itemName,
          parts: parts.filter(p => p.name.trim() !== ''), // Filter out empty parts
        }),
      });

      if (response.ok) {
        router.push('/');
        router.refresh();
      } else {
        alert('Failed to create item');
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow-md">
        <div className="flex items-center mb-6">
          <Link href="/" className="mr-4 text-gray-500 hover:text-gray-700">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="text-2xl font-bold text-gray-800">Add New Item</h1>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Item Name (e.g., System Unit)
            </label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
              placeholder="Enter item name"
              required
            />
          </div>

          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-700">Parts</h2>
              <button
                type="button"
                onClick={addPart}
                className="flex items-center px-3 py-1 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200"
              >
                <Plus size={16} className="mr-1" /> Add Part
              </button>
            </div>

            {parts.map((part, index) => (
              <div key={index} className="flex gap-4 mb-3 items-start">
                <div className="flex-1">
                  <input
                    type="text"
                    value={part.name}
                    onChange={(e) => updatePart(index, 'name', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md text-black"
                    placeholder="Part Name (e.g., RAM)"
                    required
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="text"
                    value={part.serialNumber}
                    onChange={(e) => updatePart(index, 'serialNumber', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md text-black"
                    placeholder="Serial Number (Optional)"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removePart(index)}
                  className="p-2 text-red-500 hover:text-red-700"
                  disabled={parts.length === 1}
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={20} className="mr-2" />
              {loading ? 'Saving...' : 'Save Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
