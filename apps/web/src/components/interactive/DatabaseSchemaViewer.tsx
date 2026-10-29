import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Database, Table, Key, Shield, Search, Sparkles } from 'lucide-react';
import { WatermelonCard } from '../ui/WatermelonCard';
import { WatermelonBadge } from '../ui/WatermelonBadge';

interface ColumnDef {
  name: string;
  type: string;
  isPk?: boolean;
  isFk?: boolean;
  desc: string;
}

interface TableDef {
  name: string;
  category: 'core' | 'rag' | 'chat' | 'tests' | 'notes';
  columns: ColumnDef[];
  notes: string;
}

const TABLES: TableDef[] = [
  {
    name: 'profiles',
    category: 'core',
    notes: 'User profiles with DPDP Act 2023 consent tracking & language preference',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Maps to auth user id' },
      { name: 'display_name', type: 'text', desc: 'Student display name' },
      { name: 'preferred_language', type: 'text', desc: 'Default: hinglish' },
      { name: 'plan', type: 'text', desc: 'free | pro' },
      { name: 'is_minor', type: 'boolean', desc: 'DPDP Act minor flag' },
      { name: 'guardian_consent_at', type: 'timestamptz', desc: 'Parental consent timestamp' },
    ],
  },
  {
    name: 'libraries',
    category: 'core',
    notes: 'Subject/exam collections (e.g., Physics Sem 3, UPSC History)',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Primary key UUID' },
      { name: 'owner_id', type: 'uuid', isFk: true, desc: 'FK profiles(id)' },
      { name: 'name', type: 'text', desc: 'Library name (1-120 chars)' },
      { name: 'description', type: 'text', desc: 'Optional description' },
    ],
  },
  {
    name: 'documents',
    category: 'rag',
    notes: 'Uploaded files with SHA256 deduplication and virus scanning status',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Primary key UUID' },
      { name: 'library_id', type: 'uuid', isFk: true, desc: 'FK libraries(id)' },
      { name: 'owner_id', type: 'uuid', isFk: true, desc: 'FK profiles(id)' },
      { name: 'filename', type: 'text', desc: 'Original filename' },
      { name: 'mime_type', type: 'text', desc: 'application/pdf, etc.' },
      { name: 'storage_key', type: 'text', desc: 'Random S3 key (never filename)' },
      { name: 'sha256', type: 'text', desc: 'Duplicate detection hash' },
      { name: 'status', type: 'text', desc: 'uploaded|scanning|processing|ready|failed' },
      { name: 'detected_language', type: 'text', desc: 'eng, hin, mar, kan...' },
      { name: 'page_count', type: 'int', desc: 'Total pages parsed' },
    ],
  },
  {
    name: 'chunks',
    category: 'rag',
    notes: 'Core vector store with 1024-dim BGE-M3 embeddings and tsvector keyword index',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Chunk UUID' },
      { name: 'document_id', type: 'uuid', isFk: true, desc: 'FK documents(id)' },
      { name: 'page_number', type: 'int', desc: 'Original page/slide' },
      { name: 'heading', type: 'text', desc: 'Section/slide title' },
      { name: 'content', type: 'text', desc: 'Chunk text (400-700 tokens)' },
      { name: 'embedding', type: 'vector(1024)', desc: 'Multilingual BGE-M3 vector' },
      { name: 'tsv', type: 'tsvector', desc: 'Stored full-text search index' },
    ],
  },
  {
    name: 'conversations',
    category: 'chat',
    notes: 'Chat threads with strict or extended grounding mode',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Conversation UUID' },
      { name: 'owner_id', type: 'uuid', isFk: true, desc: 'FK profiles(id)' },
      { name: 'library_id', type: 'uuid', isFk: true, desc: 'FK libraries(id)' },
      { name: 'title', type: 'text', desc: 'Auto-generated title' },
      { name: 'mode', type: 'text', desc: 'strict | extended' },
    ],
  },
  {
    name: 'messages',
    category: 'chat',
    notes: 'Individual queries & grounded answers with JSONB source citations',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Message UUID' },
      { name: 'conversation_id', type: 'uuid', isFk: true, desc: 'FK conversations(id)' },
      { name: 'role', type: 'text', desc: 'user | assistant' },
      { name: 'content', type: 'text', desc: 'Message text' },
      { name: 'citations', type: 'jsonb', desc: '[{chunk_id, doc, page, snippet}]' },
      { name: 'grounded', type: 'boolean', desc: 'false if refusal' },
      { name: 'feedback', type: 'smallint', desc: 'Thumbs up (1), down (-1)' },
    ],
  },
  {
    name: 'tests',
    category: 'tests',
    notes: 'Mock tests generated strictly from uploaded material',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Test UUID' },
      { name: 'owner_id', type: 'uuid', isFk: true, desc: 'FK profiles(id)' },
      { name: 'library_id', type: 'uuid', isFk: true, desc: 'FK libraries(id)' },
      { name: 'title', type: 'text', desc: 'Exam title' },
      { name: 'language', type: 'text', desc: 'Test language' },
      { name: 'difficulty', type: 'text', desc: 'easy | medium | hard' },
    ],
  },
  {
    name: 'test_questions',
    category: 'tests',
    notes: 'Questions with verified source chunks, rubric & answer keys',
    columns: [
      { name: 'id', type: 'uuid', isPk: true, desc: 'Question UUID' },
      { name: 'test_id', type: 'uuid', isFk: true, desc: 'FK tests(id)' },
      { name: 'type', type: 'text', desc: 'mcq|true_false|fill_blank|short|long' },
      { name: 'question', type: 'text', desc: 'Question text' },
      { name: 'options', type: 'jsonb', desc: '4 options array for MCQ' },
      { name: 'correct_index', type: 'int', desc: '0-3 correct option' },
      { name: 'source_chunk_ids', type: 'uuid[]', desc: 'Array of verified chunk UUIDs' },
    ],
  },
];

export const DatabaseSchemaViewer: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState<string>('chunks');

  const activeTable = TABLES.find((t) => t.name === selectedTable) || TABLES[3];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            PostgreSQL 16 + pgvector Schema Architecture (schema.sql)
          </h3>
          <p className="text-xs text-slate-400">
            11 production tables • 1024-dimension HNSW indexing • Row-Level Security on all tables
          </p>
        </div>

        <div className="flex items-center gap-2">
          <WatermelonBadge variant="rind" pulse>
            RLS ON ALL TABLES
          </WatermelonBadge>
          <WatermelonBadge variant="watermelon">
            HNSW 1024-D
          </WatermelonBadge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Table List Sidebar */}
        <div className="space-y-2">
          <div className="text-xs font-mono text-slate-400 uppercase tracking-wider px-2 mb-2">
            Database Tables ({TABLES.length})
          </div>
          {TABLES.map((table) => (
            <button
              key={table.name}
              onClick={() => setSelectedTable(table.name)}
              className={`w-full p-3 rounded-xl border text-left text-xs font-mono transition-all flex items-center justify-between cursor-pointer ${
                selectedTable === table.name
                  ? 'bg-gradient-to-r from-watermelon-950/60 to-slate-900 border-watermelon-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.25)]'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Table className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold">{table.name}</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase">
                {table.category}
              </span>
            </button>
          ))}
        </div>

        {/* Table Schema Details */}
        <div className="lg:col-span-3">
          <WatermelonCard className="p-6" glowColor="emerald">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-mono font-bold text-white">
                    TABLE: {activeTable.name}
                  </h4>
                  <WatermelonBadge variant="rind">RLS PROTECTED</WatermelonBadge>
                </div>
                <p className="text-xs text-slate-400 mt-1">{activeTable.notes}</p>
              </div>

              <div className="text-[11px] font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                CREATE POLICY {activeTable.name}_owner ON {activeTable.name} USING (owner_id = auth.uid())
              </div>
            </div>

            {/* Column Schema Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                    <th className="pb-3 font-semibold">Column</th>
                    <th className="pb-3 font-semibold">Data Type</th>
                    <th className="pb-3 font-semibold">Key</th>
                    <th className="pb-3 font-semibold">Purpose &amp; Constraints</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {activeTable.columns.map((col, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-2.5 font-mono font-semibold text-white flex items-center gap-1.5">
                        {col.name}
                      </td>
                      <td className="py-2.5 font-mono text-cyan-300">
                        {col.type}
                      </td>
                      <td className="py-2.5">
                        {col.isPk ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                            <Key className="w-2.5 h-2.5" /> PK
                          </span>
                        ) : col.isFk ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                            FK
                          </span>
                        ) : (
                          <span className="text-slate-600 font-mono">-</span>
                        )}
                      </td>
                      <td className="py-2.5 text-slate-300">{col.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </WatermelonCard>
        </div>
      </div>
    </div>
  );
};

