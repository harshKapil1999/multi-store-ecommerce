'use client';

import { useEffect } from 'react';
import { Button } from '@/components/index';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard error:', error);
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-[70vh] p-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="bg-red-50 border border-red-200 dark:bg-red-950/30 dark:border-red-900 rounded-lg p-8">
          <AlertCircle className="h-14 w-14 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-200 mb-2">
            Something went wrong
          </h1>
          <p className="text-sm text-red-700 dark:text-red-300 mb-6">
            {error.message || 'An unexpected error occurred while loading your workspace.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={reset}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full sm:w-auto">
                <Home className="h-4 w-4 mr-2" />
                Go to Dashboard
              </Button>
            </Link>
          </div>
        </div>

        <div className="bg-muted/60 border border-border rounded-lg p-4 text-left">
          <h3 className="font-semibold text-sm text-foreground mb-2">
            What you can try:
          </h3>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Reload the page or retry your last action</li>
            <li>Check your internet connection</li>
            <li>Sign out and sign back in if your session expired</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
