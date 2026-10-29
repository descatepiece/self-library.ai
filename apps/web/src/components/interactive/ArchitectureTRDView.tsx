import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Server,
  Layers,
  Cpu,
  Database,
  Cloud,
  Shield,
  Zap,
  Code2,
  Terminal,
  Activity,
} from 'lucide-react';
import { WatermelonCard } from '../ui/WatermelonCard';
import { WatermelonBadge } from '../ui/WatermelonBadge';

export const ArchitectureTRDView: React.FC = () => {
  const [selectedComponent, setSelectedComponent] = useState<string>('fastapi');

  const componentsData: Record<
    string,
    { title: string; tech: string; role: string; specs: string[]; code: string }
  > = {
    fastapi: {
      title: 'FastAPI High-Performance Async Gateway',
      tech: 'Python 3.12 • FastAPI • asyncpg • Pydantic v2',
      role: 'Directs streaming chat SSE, upload presigned authorizations, rate limits, and test attempts.',
      specs: [
        'Non-blocking async I/O with connection pooling (PgBouncer)',
        'Never proxies large binary files directly (delegates to S3)',
        'Rate limit enforced in Redis (30 chat req/min, 5 uploads/min)',
        'Strict Pydantic schema validation for all endpoints',
      ],
      code: `@router.post("/v1/chat")
async def chat_stream(req: ChatRequest, user = Depends(get_current_user)):
    # 1. Tenant verification (user.id == owner_id)
    # 2. Redis sliding-window rate limit check
    # 3. Hybrid search (vector cosine + BM25 keyword)
    # 4. Relevance gate threshold check (> 0.35)
    return StreamingResponse(rag_engine.stream_response(req), media_type="text/event-stream")`,
    },
    pgvector: {
      title: 'PostgreSQL 16 + pgvector Knowledge Base',
      tech: 'Postgres 16 • pgvector • HNSW Index • GIN Index',
      role: 'Unified store for relational entities, documents, 1024-dimension multilingual vectors, and full-text search.',
      specs: [
        'Vector dimensionality: 1024 (matching BAAI/bge-m3 model)',
        'HNSW cosine indexing (vector_cosine_ops) for sub-50ms vector queries',
        'GIN index on generated tsvector column for BM25 hybrid ranking',
        'Row-Level Security (RLS) active on all 11 tables with owner_id',
      ],
      code: `-- Hybrid retrieval query (TRD Section 4 & schema.sql)
WITH vector_matches AS (
  SELECT id, content, page_number, 1 - (embedding <=> :q_vector) AS score
  FROM chunks WHERE library_id = :lib_id AND owner_id = :uid
  ORDER BY embedding <=> :q_vector LIMIT 30
),
keyword_matches AS (
  SELECT id, ts_rank(tsv, plainto_tsquery('simple', :q_text)) AS score
  FROM chunks WHERE library_id = :lib_id AND owner_id = :uid AND tsv @@ plainto_tsquery('simple', :q_text)
  ORDER BY score DESC LIMIT 30
)
-- Merged with Reciprocal Rank Fusion (RRF)`,
    },
    claude: {
      title: 'Claude API Grounded Intelligence',
      tech: 'Claude API • Strict Grounding Engine • Structured JSON',
      role: 'Executes strict Q&A over retrieved chunks, generates verifiable mock questions, and grades answers.',
      specs: [
        'Dual-model strategy: Fast model for language detection & query rewrite; Chat model for final answer',
        'Temperature capped at 0.0 - 0.2 for deterministic groundedness',
        'Untrusted context framing (<notes> tag isolation prevents prompt injection)',
        'Post-verification pass verifies every [S#] maps to a real chunk',
      ],
      code: `SYSTEM_PROMPT = """You are Self Library, a study assistant.
You help a student using ONLY their own uploaded notes inside <notes> ... </notes>.
RULES:
1. Use ONLY facts that are written in the NOTES. Never use outside knowledge.
2. If not found: say "Ye information tumhare notes me nahi mila."
3. Cite sources after each claim using snippet ids like [S1].
4. Language: {{answer_language}} (Hinglish/Hindi/Marathi/Kannada/English)."""`,
    },
    workers: {
      title: 'Async Ingestion & Processing Workers',
      tech: 'Celery / RQ • Redis 7 • ClamAV • PyMuPDF',
      role: 'Heavy async background workers for scanning, OCR, text extraction, chunking, and PDF export.',
      specs: [
        'Separated worker pools: ingest-light (text) and ingest-ocr (heavy)',
        'Malware scanning in isolated ClamAV sandbox container',
        'Unicode NFC normalization for Indian script conjuncts',
        'Structure-aware chunking (400-700 tokens, 10-15% overlap)',
      ],
      code: `@celery_app.task(bind=True, max_retries=3)
def process_document(self, document_id: str):
    # 1. ClamAV virus & magic-byte scan
    # 2. Extract text (PyMuPDF) or rasterize & OCR (Tesseract Indic)
    # 3. Clean headers/footers, normalize Unicode NFC
    # 4. Generate 1024-d embeddings in batches
    # 5. Insert chunks with RLS owner_id into pgvector`,
    },
  };

  const current = componentsData[selectedComponent];

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            Self Library Full Architecture Stack (TRD.md)
          </h3>
          <p className="text-xs text-slate-400">
            Postgres 16 + pgvector (1024-dim), FastAPI, Claude API, Redis, Celery &amp; S3
          </p>
        </div>

        <div className="flex items-center gap-2">
          <WatermelonBadge variant="cyan" pulse>
            AP-SOUTH-1 (MUMBAI)
          </WatermelonBadge>
        </div>
      </div>

      {/* Component Selector Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { id: 'fastapi', name: 'API Gateway', icon: <Server className="w-4 h-4" /> },
          { id: 'pgvector', name: 'Postgres pgvector', icon: <Database className="w-4 h-4" /> },
          { id: 'claude', name: 'Claude Grounded AI', icon: <Zap className="w-4 h-4" /> },
          { id: 'workers', name: 'Celery Workers', icon: <Layers className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSelectedComponent(item.id)}
            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
              selectedComponent === item.id
                ? 'bg-slate-900 border-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.3)] ring-1 ring-cyan-500/50 text-white'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-400'
            }`}
          >
            <div
              className={`p-2 rounded-xl ${
                selectedComponent === item.id ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {item.icon}
            </div>
            <div>
              <div className="text-xs font-bold leading-none mb-1">{item.name}</div>
              <div className="text-[10px] text-slate-400 font-mono">Inspect Specs</div>
            </div>
          </button>
        ))}
      </div>

      {/* Detail Showcase */}
      <WatermelonCard className="p-6" glowColor="cyan">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-6">
          <div>
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              {current.title}
            </h4>
            <p className="text-xs text-cyan-400 font-mono mt-0.5">{current.tech}</p>
          </div>
          <p className="text-xs text-slate-300 max-w-md">{current.role}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Specifications */}
          <div className="space-y-3">
            <h5 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              Technical Implementation Standards
            </h5>
            <div className="space-y-2.5">
              {current.specs.map((spec, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs text-slate-300 flex items-start gap-2.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                  <span>{spec}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Code Implementation Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                Backend Code Implementation
              </h5>
              <span className="text-[10px] font-mono text-slate-400">TRD / Schema Aligned</span>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 leading-relaxed overflow-x-auto">
              <code>{current.code}</code>
            </pre>
          </div>
        </div>
      </WatermelonCard>
    </div>
  );
};

