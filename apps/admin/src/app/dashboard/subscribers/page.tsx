'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSelectedStore } from '@/contexts/store-context';
import { apiClient } from '@/lib/api-client';
export default function Subscribers() {
  const { selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useQuery({
    queryKey: ['subscribers', selectedStoreId, page],
    enabled: !!selectedStoreId,
    queryFn: async () =>
      (await apiClient.get(`/stores/${selectedStoreId}/newsletter?page=${page}&limit=50`)).data
        .data,
  });
  return (
    <div>
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">PEOPLE WHO WANT TO HEAR FROM YOU</span>
          <h1>Email subscribers.</h1>
          <p>Customers who joined through your storefront’s email signup.</p>
        </div>
      </div>
      <section className="merchant-panel merchant-form">
        {error ? (
          <p role="alert" className="merchant-error">
            Unable to load your subscribers. Please try again.
          </p>
        ) : isLoading ? (
          <p>Loading subscribers…</p>
        ) : data?.data?.length ? (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="py-4">Email</th>
                    <th>Status</th>
                    <th>Consent date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(
                    (subscriber: {
                      _id: string;
                      email: string;
                      status: string;
                      consentAt: string;
                    }) => (
                      <tr className="border-b" key={subscriber._id}>
                        <td className="py-5 pr-5">{subscriber.email}</td>
                        <td className="capitalize pr-4">{subscriber.status}</td>
                        <td>{new Date(subscriber.consentAt).toLocaleDateString('en-IN')}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {data.total} subscribers · Page {page}
              </span>
              <div className="flex gap-2">
                <button
                  aria-label="Previous page"
                  className="merchant-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  aria-label="Next page"
                  className="merchant-secondary"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="merchant-empty">
            <Mail size={30} />
            <h3>Your community starts here.</h3>
            <p>
              Enable an email signup section in your storefront editor. New subscribers will appear
              here with their consent date.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
