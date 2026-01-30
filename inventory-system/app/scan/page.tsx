'use client';

import { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ScanPage() {
  const router = useRouter();
  const [scanResult, setScanResult] = useState<string | null>(null);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      /* verbose= */ false
    );

    scanner.render(onScanSuccess, onScanFailure);

    function onScanSuccess(decodedText: string, decodedResult: any) {
      // Handle the scanned code
      console.log(`Code matched = ${decodedText}`, decodedResult);
      
      // Stop scanning after success
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
      setScanResult(decodedText);
      
      // Parse the ID from the result
      let itemId = decodedText;
      
      // Check if it's a URL
      try {
        const url = new URL(decodedText);
        // If it's a URL from our app
        if (url.pathname.startsWith('/items/')) {
          const parts = url.pathname.split('/');
          itemId = parts[parts.length - 1];
        }
      } catch (e) {
        // Not a URL, assume it's the ID directly
      }

      // Redirect to the item page
      router.push(`/items/${itemId}`);
    }

    function onScanFailure(error: any) {
      // handle scan failure, usually better to ignore and keep scanning.
      // for example:
      // console.warn(`Code scan error = ${error}`);
    }

    // Cleanup function
    return () => {
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
    };
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-md mx-auto">
        <div className="mb-6">
          <Link href="/" className="flex items-center text-gray-500 hover:text-gray-700">
            <ArrowLeft size={20} className="mr-2" /> Back to Dashboard
          </Link>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-md text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Scan QR Code</h1>
          <p className="text-gray-500 mb-6">Point your camera at an item QR code</p>
          
          <div id="reader" className="overflow-hidden rounded-lg"></div>
          
          {scanResult && (
            <div className="mt-4 p-4 bg-green-50 text-green-700 rounded-lg">
              <p className="font-medium">Scanned successfully!</p>
              <p className="text-sm truncate">{scanResult}</p>
              <p className="text-sm mt-2">Redirecting...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
