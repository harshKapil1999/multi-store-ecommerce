'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { useSelectedStore } from '@/contexts/store-context';
import { apiClient } from '@/lib/api-client';
export default function Subscribers() {
  const { store, selectedStoreId } = useSelectedStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { data, isLoading, error } = useQuery({
    queryKey: ['subscribers', selectedStoreId, page],
    enabled: !!selectedStoreId,
    queryFn: async () =>
      (await apiClient.get(`/stores/${selectedStoreId}/newsletter?page=${page}&limit=50`)).data
        .data,
  });
  const subscribers = (data?.data || []) as Array<{
    _id: string;
    email: string;
    status: string;
    consentAt?: string;
    createdAt?: string;
  }>;
  const filtered = search.trim()
    ? subscribers.filter((sub) =>
        sub.email.toLowerCase().includes(search.trim().toLowerCase())
      )
    : subscribers;

  function exportCsv() {
    if (!filtered.length) return;
    const rows = [
      ['Email', 'Status', 'Consent Date'],
      ...filtered.map((s) => [
        s.email,
        s.status,
        s.consentAt || s.createdAt ? new Date(s.consentAt || s.createdAt!).toISOString() : '',
      ]),
    ];
    const csv = rows
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${store?.slug || 'store'}-subscribers-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">PEOPLE WHO WANT TO HEAR FROM YOU</span>
          <h1>Email subscribers.</h1>
          <p>Customers who joined through your storefront&apos;s email signup.</p>
        </div>
        {filtered.length > 0 && (
          <button type="button" className="merchant-secondary" onClick={exportCsv}>
            <Download size={15} />
            Export CSV
          </button>
        )}
      </div>
      <section className="merchant-panel merchant-form">
        {subscribers.length > 0 && (
          <label className="merchant-banner-search">
            <span className="flex items-center gap-1.5">
              <Search size={14} /> Filter this page
            </span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search subscriber email..."
            />
          </label>
        )}
        {error ? (
          <p role="alert" className="merchant-error">
            Unable to load your subscribers. Please try again.
          </p>
        ) : isLoading ? (
          <p>Loading subscribers…</p>
        ) : filtered.length ? (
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
                  {filtered.map((subscriber) => {
                    const dateVal = subscriber.consentAt || subscriber.createdAt;
                    return (
                      <tr className="border-b" key={subscriber._id}>
                        <td className="py-5 pr-5">{subscriber.email}</td>
                        <td className="capitalize pr-4">{subscriber.status}</td>
                        <td>
                          {dateVal && !Number.isNaN(new Date(dateVal).getTime())
                            ? new Date(dateVal).toLocaleDateString('en-IN')
                            : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {data.total} subscriber(s) · Page {page} of {Math.max(1, data.totalPages || 1)}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Previous page"
                  className="merchant-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Next page"
                  className="merchant-secondary"
                  disabled={page >= (data.totalPages || 1)}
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
            <h3>{subscribers.length ? 'No matching subscribers.' : 'Your community starts here.'}</h3>
            <p>
              {subscribers.length
                ? 'Try a different email search term.'
                : 'Enable an email signup section in your storefront editor. New subscribers will appear here with their consent date.'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
