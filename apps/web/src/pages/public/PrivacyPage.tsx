import React from 'react';
import { Link } from 'wouter';
import { Badge } from '../../components/ui/Badge';
import { ShieldCheck, Lock, CheckCircle2, AlertCircle } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="space-y-12 max-w-3xl mx-auto text-app-ink">
      <div className="space-y-3">
        <Badge variant="success" icon={<ShieldCheck className="w-3 h-3" />}>
          DPDP Act 2023 Compliant
        </Badge>
        <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight">
          Privacy, Security &amp; Trust
        </h1>
        <p className="text-xs sm:text-sm text-app-ink-secondary leading-relaxed">
          Students upload personal and sometimes sensitive study materials. Security is a primary product pillar, not an afterthought.
        </p>
      </div>

      <div className="space-y-8 text-xs sm:text-sm leading-relaxed">
        {/* Pillar 1 */}
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-app-ink flex items-center gap-2">
            <Lock className="w-4 h-4 text-study-success" />
            1. Your Notes are 100% Private
          </h2>
          <p className="text-app-ink-secondary">
            Every library, document, and 1024-dimension vector embedding stored in PostgreSQL is partitioned by <code>owner_id</code> with <strong>Row-Level Security (RLS)</strong> enforced at the database kernel level. User A cannot query or read chunks belonging to User B.
          </p>
        </section>

        {/* Pillar 2 */}
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-app-ink flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-study-success" />
            2. Never Used for AI Training
          </h2>
          <p className="text-app-ink-secondary">
            Your notes, questions, and test submissions are processed under enterprise API terms with <strong>zero data retention for training</strong>. We never use student uploads to train or fine-tune public foundation models.
          </p>
        </section>

        {/* Pillar 3 */}
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-app-ink flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-study-success" />
            3. India DPDP Act 2023 Compliance
          </h2>
          <p className="text-app-ink-secondary">
            We adhere to the Digital Personal Data Protection (DPDP) Act 2023 principles:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-app-ink-secondary">
            <li><strong>Purpose Limitation:</strong> Uploaded materials are accessed solely to generate answers, tests, and summaries for your account.</li>
            <li><strong>Data Erasure:</strong> When you delete a document or delete your account in Settings, all files, OCR extractions, and pgvector embeddings are erased immediately.</li>
            <li><strong>Protection of Minors:</strong> We implement a verified parental consent declaration for student accounts under 18 years of age.</li>
            <li><strong>Right to Data Portability:</strong> One-click &ldquo;Download My Data&rdquo; button in Settings exports your entire profile and activity log.</li>
          </ul>
        </section>

        {/* Pillar 4 */}
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-app-ink flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-study-success" />
            4. Sandboxed Ingestion Security
          </h2>
          <p className="text-app-ink-secondary">
            All file uploads go directly to private object storage via pre-signed URLs. Files are scanned with ClamAV for malware, checked for magic-byte MIME validity, and parsed in isolated container sandboxes to defend against polyglot files and zip-bomb decompression attacks.
          </p>
        </section>
      </div>

      <div className="p-4 rounded-lg bg-app-surface border border-app-border text-xs text-app-ink-secondary space-y-1">
        <span className="font-semibold text-app-ink">Contact &amp; Grievance Officer:</span>
        <p>
          For privacy inquiries or compliance requests: <code>privacy@selflibrary.edu</code> &bull; Response within 48 hours.
        </p>
      </div>
    </div>
  );
};

