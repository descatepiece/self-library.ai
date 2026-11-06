import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Library, StudyDocument } from '../types';
import { api, isLiveApi } from '../lib/api';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';

interface LibraryContextValue {
  libraries: Library[];
  documents: StudyDocument[];
  activeLibraryId: string | null;
  activeLibrary: Library | null;
  isLoading: boolean;
  setActiveLibraryId: (id: string | null) => void;
  createLibrary: (name: string, description?: string) => Promise<Library>;
  deleteLibrary: (id: string) => Promise<void>;
  uploadFile: (libraryId: string, file: File) => Promise<StudyDocument>;
  deleteDocument: (id: string) => Promise<void>;
  retryDocument: (id: string) => Promise<void>;
  previewDoc: StudyDocument | null;
  setPreviewDoc: (doc: StudyDocument | null) => void;
  refresh: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [activeLibraryId, setActiveLibraryId] = useState<string | null>(isLiveApi() ? null : 'lib-1');
  const [isLoading, setIsLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<StudyDocument | null>(null);

  const { showToast } = useToast();
  const { isAuthenticated, isReady } = useAuth();

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [libs, docs] = await Promise.all([api.getLibraries(), api.getDocuments()]);
      setLibraries(libs);
      setDocuments(docs);
      setActiveLibraryId((current) => {
        if (current && libs.some((l) => l.id === current)) return current;
        return libs[0]?.id || null;
      });
    } catch (e) {
      console.error('Failed to load library data', e);
      showToast('Could not load libraries from storage', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isLiveApi() && (!isReady || !isAuthenticated)) {
      setLibraries([]);
      setDocuments([]);
      setIsLoading(!isReady);
      return;
    }
    void loadData();
  }, [isReady, isAuthenticated, loadData]);

  const createLibrary = async (name: string, description?: string) => {
    try {
      const newLib = await api.createLibrary(name, description);
      setLibraries((prev) => [newLib, ...prev]);
      setActiveLibraryId(newLib.id);
      showToast(`Library "${newLib.name}" created`, 'success');
      return newLib;
    } catch (e) {
      showToast('Failed to create library', 'error');
      throw e;
    }
  };

  const deleteLibrary = async (id: string) => {
    try {
      await api.deleteLibrary(id);
      setLibraries((prev) => prev.filter((l) => l.id !== id));
      setDocuments((prev) => prev.filter((d) => d.libraryId !== id));
      if (activeLibraryId === id) {
        setActiveLibraryId(libraries.find((l) => l.id !== id)?.id || null);
      }
      showToast('Library deleted', 'info');
    } catch (e) {
      showToast('Failed to delete library', 'error');
      throw e;
    }
  };

  const uploadFile = async (libraryId: string, file: File): Promise<StudyDocument> => {
    try {
      const doc = await api.uploadDocument(libraryId, file);

      setDocuments((prev) => [doc, ...prev]);
      setLibraries((prev) =>
        prev.map((l) => (l.id === libraryId ? { ...l, documentCount: l.documentCount + 1 } : l))
      );

      showToast(`Uploaded ${file.name}. Scanning and indexing...`, 'info');

      if (isLiveApi()) {
        void api.pollDocumentStatus(doc.id, (next) => {
          setDocuments((prev) => prev.map((d) => (d.id === doc.id ? next : d)));
          if (next.status === 'ready') {
            showToast(`${file.name} is ready for study questions!`, 'success');
          } else if (next.status === 'failed' || next.status === 'rejected') {
            showToast(next.errorMessage || `${file.name} failed processing`, 'error');
          }
        });
        return doc;
      }

      setTimeout(async () => {
        const scanningDoc = await api.updateDocumentStatus(doc.id, 'scanning');
        setDocuments((prev) => prev.map((d) => (d.id === doc.id ? scanningDoc : d)));

        setTimeout(async () => {
          const processingDoc = await api.updateDocumentStatus(doc.id, 'processing');
          setDocuments((prev) => prev.map((d) => (d.id === doc.id ? processingDoc : d)));

          setTimeout(async () => {
            const snippet = `Extracted from ${file.name}: Key concepts, definitions, and formulas parsed with 1024-dimension multilingual vectors ready for grounded Q&A.`;
            const readyDoc = await api.updateDocumentStatus(doc.id, 'ready', undefined, snippet);
            setDocuments((prev) => prev.map((d) => (d.id === doc.id ? readyDoc : d)));
            showToast(`${file.name} is ready for study questions!`, 'success');
          }, 2400);
        }, 1600);
      }, 1200);

      return doc;
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Upload failed';
      showToast(message, 'error');
      throw e;
    }
  };

  const retryDocument = async (id: string) => {
    const doc = documents.find((d) => d.id === id);
    if (!doc) return;

    showToast(`Retrying processing for ${doc.filename}...`, 'info');

    if (isLiveApi()) {
      const queued = await api.retryDocument(id);
      setDocuments((prev) => prev.map((d) => (d.id === id ? queued : d)));
      void api.pollDocumentStatus(id, (next) => {
        setDocuments((prev) => prev.map((d) => (d.id === id ? next : d)));
        if (next.status === 'ready') {
          showToast(`${doc.filename} is now ready!`, 'success');
        } else if (next.status === 'failed' || next.status === 'rejected') {
          showToast(next.errorMessage || `${doc.filename} failed processing`, 'error');
        }
      });
      return;
    }

    const scanningDoc = await api.updateDocumentStatus(id, 'scanning');
    setDocuments((prev) => prev.map((d) => (d.id === id ? scanningDoc : d)));

    setTimeout(async () => {
      const readyDoc = await api.updateDocumentStatus(
        id,
        'ready',
        undefined,
        `Retried and indexed: ${doc.filename}`
      );
      setDocuments((prev) => prev.map((d) => (d.id === id ? readyDoc : d)));
      showToast(`${doc.filename} is now ready!`, 'success');
    }, 2000);
  };

  const deleteDocument = async (id: string) => {
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      showToast('Document deleted', 'info');
    } catch (e) {
      showToast('Failed to delete document', 'error');
      throw e;
    }
  };

  const activeLibrary = libraries.find((l) => l.id === activeLibraryId) || null;

  return (
    <LibraryContext.Provider
      value={{
        libraries,
        documents,
        activeLibraryId,
        activeLibrary,
        isLoading,
        setActiveLibraryId,
        createLibrary,
        deleteLibrary,
        uploadFile,
        deleteDocument,
        retryDocument,
        previewDoc,
        setPreviewDoc,
        refresh: loadData,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within LibraryProvider');
  }
  return context;
};

