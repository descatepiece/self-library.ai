import React, { useState, useMemo } from 'react';
import { Link, useLocation } from 'wouter';
import { useLibrary } from '../../context/LibraryContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { CreateLibraryModal } from '../../components/shared/CreateLibraryModal';
import {
  BookOpen,
  Plus,
  Search,
  ArrowUpDown,
  Trash2,
  ExternalLink,
  MessageSquare,
  FileText,
} from 'lucide-react';
import { Dialog } from '../../components/ui/Dialog';

export const LibrariesPage: React.FC = () => {
  const { libraries, deleteLibrary, setActiveLibraryId } = useLibrary();
  const [, setLocation] = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'docs'>('updated');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [libraryToDelete, setLibraryToDelete] = useState<string | null>(null);

  const filteredLibraries = useMemo(() => {
    let result = libraries.filter(
      (l) =>
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (l.description && l.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    result.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'docs') return b.documentCount - a.documentCount;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return result;
  }, [libraries, searchQuery, sortBy]);

  const confirmDelete = async () => {
    if (!libraryToDelete) return;
    await deleteLibrary(libraryToDelete);
    setLibraryToDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-app-ink tracking-tight">
            My Libraries
          </h1>
          <p className="text-xs text-app-ink-secondary mt-0.5">
            Manage your notes collections, uploaded documents, and subject scopes.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsCreateOpen(true)}
        >
          Create Library
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] shadow-1">
        <div className="relative w-full sm:w-72 flex items-center">
          <Search className="w-3.5 h-3.5 text-[var(--text-soft)] absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search libraries..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] placeholder:text-[var(--text-soft)] focus:outline-none focus:border-[var(--primary)]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-[var(--text-soft)] flex items-center gap-1 font-mono">
            <ArrowUpDown className="w-3 h-3 text-[var(--text-soft)]" /> Sort by:
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="text-xs bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] rounded px-2.5 py-1.5 focus:outline-none focus:border-[var(--primary)]"
          >
            <option value="updated">Recently Updated</option>
            <option value="name">Alphabetical</option>
            <option value="docs">Document Count</option>
          </select>
        </div>
      </div>

      {/* Grid or Empty */}
      {filteredLibraries.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-5 h-5 text-[var(--text-soft)]" />}
          title={searchQuery ? 'No matching libraries found' : 'Your library list is empty'}
          description={
            searchQuery
              ? `No library matched "${searchQuery}". Try a different keyword.`
              : 'You haven\'t created any libraries yet. Create your first study library to organize notes by subject or exam.'
          }
          actionLabel={searchQuery ? 'Clear Search' : 'Create Library'}
          onAction={searchQuery ? () => setSearchQuery('') : () => setIsCreateOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLibraries.map((lib) => (
            <div
              key={lib.id}
              className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] shadow-1 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-sm font-semibold text-[var(--text)] tracking-tight line-clamp-1 font-serif">
                    {lib.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">
                    {lib.documentCount} {lib.documentCount === 1 ? 'doc' : 'docs'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-soft)] line-clamp-2 mb-4 leading-relaxed">
                  {lib.description || 'No description provided.'}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-soft)]">
                  <span>Updated {new Date(lib.updatedAt).toLocaleDateString()}</span>
                  <span>
                    {(lib.totalSizeBytes / (1024 * 1024)).toFixed(1)} MB
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => setLibraryToDelete(lib.id)}
                    className="p-1.5 rounded text-[var(--text-soft)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    title="Delete library"
                    aria-label="Delete library"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2">
                    <Link href={`/app/libraries/${lib.id}`}>
                      <Button variant="secondary" size="sm">
                        View Files
                      </Button>
                    </Link>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setActiveLibraryId(lib.id);
                        setLocation('/app/ask');
                      }}
                    >
                      Ask Notes
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={!!libraryToDelete}
        onClose={() => setLibraryToDelete(null)}
        title="Delete this library?"
        description="This will permanently delete the library, its documents, and all generated vector embeddings. This action cannot be undone."
      >
        <div className="flex items-center justify-end gap-2 pt-4">
          <Button variant="secondary" size="sm" onClick={() => setLibraryToDelete(null)}>
            Cancel
          </Button>
          <Button variant="destructive" size="sm" onClick={confirmDelete}>
            Confirm Deletion
          </Button>
        </div>
      </Dialog>

      <CreateLibraryModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </div>
  );
};

