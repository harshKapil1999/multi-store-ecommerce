'use client';

import { useSelectedStore } from '@/contexts/store-context';
import { usePages, useCreatePage, useDeletePage, useTogglePublish } from '@/hooks/usePages';
import { Card, Button } from '@/components/index';
import Link from 'next/link';
import { Plus, Edit, Trash2, Eye, EyeOff, Home, Loader2, ExternalLink, Files } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { buildStorePageTemplates } from '@/lib/page-templates';

export default function PagesPage() {
  const { store: selectedStore, selectedStoreId } = useSelectedStore();
  const { data: pagesData, isLoading, error, refetch } = usePages(selectedStoreId || '');
  const deletePage = useDeletePage(selectedStoreId || '');
  const togglePublish = useTogglePublish(selectedStoreId || '');
  const createPage = useCreatePage(selectedStoreId || '');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isGeneratingLegal, setIsGeneratingLegal] = useState(false);

  const pages = Array.isArray(pagesData) ? pagesData : [];

  const handleDelete = async (pageId: string) => {
    if (!window.confirm('Are you sure you want to delete this page?')) return;
    setDeletingId(pageId);
    try {
      await deletePage.mutateAsync(pageId);
    } finally {
      setDeletingId(null);
    }
  };

  const handleTogglePublish = async (pageId: string) => {
    await togglePublish.mutateAsync(pageId);
  };

  const generateLegalPages = async () => {
    if (!selectedStoreId) return;
    setIsGeneratingLegal(true);
    try {
      const templates = Object.values(buildStorePageTemplates(selectedStore));
      const existingSlugs = new Set(pages.map((page: any) => page.slug));
      const missing = templates.filter((template) => !existingSlugs.has(template.slug));
      if (!missing.length) {
        toast.info('All standard legal policy pages already exist for your store.');
        return;
      }
      for (const template of missing) {
        await createPage.mutateAsync({
          title: template.title,
          slug: template.slug,
          description: template.description,
          metaTitle: template.title,
          metaDescription: template.description,
          isPublished: false,
          sections: [
            {
              type: 'text_content',
              title: template.title,
              content: template.content,
              order: 0,
              isVisible: true,
            },
          ],
        });
      }
    } catch {
      // Individual create mutations already show the backend error message.
    } finally {
      setIsGeneratingLegal(false);
    }
  };

  if (!selectedStoreId) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Pages</h1>
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Please select a store to manage pages</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/dashboard/storefront" className="merchant-panel merchant-form block">
        <strong>Homepage & storefront</strong>
        <p>Edit homepage sections, branding and navigation in your storefront editor. →</p>
      </Link>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pages</h1>
          <p className="text-muted-foreground">Create and manage dynamic pages for your store</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={generateLegalPages} disabled={isGeneratingLegal}>
            {isGeneratingLegal ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Files className="mr-2 h-4 w-4" />
            )}
            Generate Legal Drafts
          </Button>
          <Link href={`/dashboard/pages/new`}>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Page
            </Button>
          </Link>
        </div>
      </div>

      {error ? (
        <Card className="p-6 text-center space-y-3" role="alert">
          <p className="text-destructive text-sm">Couldn&apos;t load your store pages.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : isLoading ? (
        <div className="flex justify-center items-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : pages.length === 0 ? (
        <Card className="p-12 text-center">
          <h3 className="text-lg font-semibold mb-2">No pages yet</h3>
          <p className="text-muted-foreground mb-6">
            Create your first page to start customizing your store
          </p>
          <Link href="/dashboard/pages/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Page
            </Button>
          </Link>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                    Slug
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                    Sections
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                    Type
                  </th>
                  <th className="px-6 py-3 text-right text-sm font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page: any) => (
                  <tr key={page._id} className="border-b hover:bg-muted/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {page.isHomePage && <Home className="h-4 w-4 text-blue-600" />}
                        <span className="font-medium">{page.title}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">/{page.slug}</td>
                    <td className="px-6 py-4 text-sm">{page.sections?.length || 0} section(s)</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          page.isPublished
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {page.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {page.isHomePage ? 'Home Page' : 'Regular Page'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const storefrontUrl = (
                              process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'
                            ).replace(/\/$/, '');
                            const pageUrl = page.isHomePage
                              ? `${storefrontUrl}/${selectedStore?.slug || ''}`
                              : `${storefrontUrl}/${selectedStore?.slug || ''}/${page.slug}`;
                            window.open(pageUrl, '_blank', 'noopener,noreferrer');
                          }}
                          title="View page"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTogglePublish(page._id)}
                          title={page.isPublished ? 'Unpublish' : 'Publish'}
                        >
                          {page.isPublished ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Link href={`/dashboard/pages/${page._id}`}>
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(page._id)}
                          disabled={deletingId === page._id}
                        >
                          {deletingId === page._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4 text-red-600" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
