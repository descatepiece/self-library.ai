import React, { useState } from 'react';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { useLibrary } from '../../context/LibraryContext';

export interface CreateLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export const CreateLibraryModal: React.FC<CreateLibraryModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { createLibrary } = useLibrary();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a library name.');
      return;
    }
    if (trimmed.length > 120) {
      setError('Name must be 120 characters or fewer.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      const newLib = await createLibrary(trimmed, description);
      setName('');
      setDescription('');
      onClose();
      if (onCreated) {
        onCreated(newLib.id);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not create library. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Library"
      description="Organize notes by course, semester, or exam subject."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Library Name"
          placeholder="e.g. Physics Semester 3, UPSC Modern History"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError('');
          }}
          error={error}
          autoFocus
          required
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-app-ink">
            Description <span className="text-app-ink-tertiary">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context about syllabus, chapters, or exam dates..."
            className="w-full px-3 py-2 text-sm rounded-md bg-app-surface text-app-ink border border-app-border placeholder:text-app-ink-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-app-border">
          <Button type="button" variant="secondary" size="md" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
            Create Library
          </Button>
        </div>
      </form>
    </Dialog>
  );
};

