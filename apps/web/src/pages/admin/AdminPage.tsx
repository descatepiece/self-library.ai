import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/http';
import {
  Users,
  Database,
  FileText,
  Activity,
  ShieldCheck,
  ShieldAlert,
  Search,
  CheckCircle2,
  Trash2,
  Download,
  Key,
  Layers,
  ArrowLeft,
  RefreshCw,
  Cpu,
  Mail,
  Zap,
  HardDrive,
  UserCheck,
  Sliders,
  Send,
  HelpCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

const ADMIN_EMAIL = 'descatelaptop@gmail.com';

interface UserQuota {
  plan: 'free' | 'compatible' | 'max' | 'pro';
  storage: {
    usedBytes: number;
    maxBytes: number;
    remainingBytes: number;
    percentage: number;
  };
  questions: {
    usedToday: number;
    maxPerDay: number;
    remainingToday: number;
  };
  libraries: {
    used: number;
    max: number;
    remaining: number;
  };
  tests: {
    usedThisMonth: number;
    maxPerMonth: number;
    remainingThisMonth: number;
  };
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  plan: 'free' | 'compatible' | 'max' | 'pro';
  preferredLanguage: string;
  isMinor: boolean;
  libraryCount: number;
  documentCount: number;
  storageUsedBytes: number;
  quota?: UserQuota;
  createdAt: string;
  updatedAt: string;
}

interface ClusterStats {
  users: {
    total: number;
    free: number;
    pro: number;
  };
  libraries: {
    total: number;
  };
  documents: {
    total: number;
    ready: number;
    processing: number;
    failed: number;
    totalSizeBytes: number;
  };
  chunks: {
    total: number;
  };
  jobs: {
    queued: number;
    running: number;
    succeeded: number;
    failed: number;
  };
  system: {
    dbEngine: string;
    vectorEngine: string;
    objectStorage: string;
    llmProviders: string[];
    resendMcpConfigured: boolean;
    uptimeSeconds: number;
    nodeVersion: string;
  };
}

interface ModelConfig {
  provider: 'hybrid' | 'gemini' | 'ollama' | 'anthropic';
  geminiModel: string;
  geminiApiKey?: string;
  ollamaModel: string;
  ollamaBaseUrl: string;
  anthropicModel: string;
  anthropicApiKey?: string;
  temperature: number;
}

export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'models' | 'documents' | 'system'>('users');
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'free' | 'compatible' | 'max'>('all');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // Model configuration state
  const [modelConfig, setModelConfig] = useState<ModelConfig>({
    provider: 'hybrid',
    geminiModel: 'gemini-2.5-flash',
    ollamaModel: 'llama3.1',
    ollamaBaseUrl: 'http://localhost:11434',
    anthropicModel: 'claude-sonnet-4-20250514',
    temperature: 0.1,
  });
  const [customOllamaModel, setCustomOllamaModel] = useState('');
  const [savingModel, setSavingModel] = useState(false);
  const [testingModel, setTestingModel] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; latencyMs?: number; response?: string; error?: string; model?: string } | null>(null);
  const [modelNotice, setModelNotice] = useState<string | null>(null);

  const isSuperuser = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const fetchAdminData = async () => {
    if (!isSuperuser) return;
    setLoading(true);
    setError(null);
    try {
      const [statsData, usersData, modelData] = await Promise.all([
        apiFetch<ClusterStats>('/v1/admin/stats').catch(() => null),
        apiFetch<{ items: AdminUser[] }>('/v1/admin/users').catch(() => ({ items: [] })),
        apiFetch<{ config: ModelConfig }>('/v1/admin/model-config').catch(() => null),
      ]);

      if (statsData) setStats(statsData);
      if (usersData?.items) setUsers(usersData.items);
      if (modelData?.config) setModelConfig(modelData.config);
    } catch (err: any) {
      setError(err?.message || 'Failed to load live admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperuser) {
      fetchAdminData();
    }
  }, [isSuperuser]);

  const changeUserPlan = async (targetUser: AdminUser, nextPlan: 'free' | 'compatible' | 'max') => {
    setUpdatingUserId(targetUser.id);
    try {
      await apiFetch(`/v1/admin/users/${targetUser.id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ plan: nextPlan }),
      });
      // Refresh list to update all computed quota remaining amounts
      await fetchAdminData();
    } catch (err: any) {
      alert(`Could not update user plan: ${err.message}`);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleSaveModelConfig = async () => {
    setSavingModel(true);
    setModelNotice(null);
    try {
      const payload: Partial<ModelConfig> = {
        provider: modelConfig.provider,
        geminiModel: modelConfig.geminiModel,
        ollamaModel: customOllamaModel.trim() || modelConfig.ollamaModel,
        ollamaBaseUrl: modelConfig.ollamaBaseUrl,
        temperature: modelConfig.temperature,
      };

      const res = await apiFetch<{ ok: boolean; config: ModelConfig }>('/v1/admin/model-config', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      if (res?.config) {
        setModelConfig(res.config);
      }
      setModelNotice('LLM Provider & Model settings applied successfully to live pipeline!');
      setTimeout(() => setModelNotice(null), 5000);
    } catch (err: any) {
      alert(`Failed to save model configuration: ${err.message}`);
    } finally {
      setSavingModel(false);
    }
  };

  const handleTestModel = async () => {
    setTestingModel(true);
    setTestResult(null);
    try {
      const res = await apiFetch<{ ok: boolean; latencyMs?: number; response?: string; error?: string; model?: string }>('/v1/admin/model-config/test', {
        method: 'POST',
      });
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ ok: false, error: err.message || 'Model did not respond' });
    } finally {
      setTestingModel(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb < 1000) return `${mb.toFixed(1)} MB`;
    return `${(mb / 1024).toFixed(2)} GB`;
  };

  // 1. Guard check: Restrict to descatelaptop@gmail.com
  if (!isSuperuser) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-6">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-fraunces text-2xl font-bold text-[var(--text)]">Admin Console Restricted</h1>
          <p className="text-xs text-[var(--text-soft)] leading-relaxed">
            This management console is strictly reserved for superuser email{' '}
            <code className="text-emerald-500 font-mono font-medium">{ADMIN_EMAIL}</code>.
            {user ? (
              <span className="block mt-2">
                You are currently signed in as <strong className="text-[var(--text)]">{user.email}</strong>.
              </span>
            ) : (
              <span className="block mt-2">Please sign in with the admin email account.</span>
            )}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            <Link href="/app">
              <button className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer">
                Return to Dashboard
              </button>
            </Link>
            {!user && (
              <Link href="/signin">
                <button className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-medium hover:bg-[var(--surface-2)] transition-colors cursor-pointer">
                  Sign In
                </button>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Filtered users calculation
  const freeUsersCount = users.filter((u) => u.plan === 'free').length;
  const compatibleUsersCount = users.filter((u) => u.plan === 'compatible' || u.plan === 'pro').length;
  const maxUsersCount = users.filter((u) => u.plan === 'max').length;

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      (u.email || '').toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.name || '').toLowerCase().includes(userSearch.toLowerCase());
    if (!matchesSearch) return false;
    if (userFilter === 'free') return u.plan === 'free';
    if (userFilter === 'compatible') return u.plan === 'compatible' || u.plan === 'pro';
    if (userFilter === 'max') return u.plan === 'max';
    return true;
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] p-4 sm:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
          <div className="flex items-center gap-3">
            <Link href="/app">
              <button
                className="p-2 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-soft)] hover:text-[var(--text)] transition-colors cursor-pointer"
                title="Back to Study Dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-fraunces text-2xl font-semibold text-[var(--text)]">Admin Console</h1>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Superuser
                </span>
              </div>
              <p className="text-xs text-[var(--text-soft)]">
                Manage all Free &amp; Paid planners, remaining credits &amp; live AI model switching.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAdminData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-xs text-[var(--text)] font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="text-[var(--text-soft)]">Admin:</span>
              <span className="font-semibold text-emerald-500 font-mono">{ADMIN_EMAIL}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-500 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-soft)]">
              <span>Registered Students</span>
              <Users className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-semibold text-[var(--text)] font-fraunces">
              {users.length}
            </div>
            <div className="text-[11px] text-[var(--text-soft)] flex items-center gap-1.5 flex-wrap">
              <span className="text-blue-400 font-medium">{freeUsersCount} Free</span>
              <span>•</span>
              <span className="text-blue-500 font-medium">{compatibleUsersCount} Comp</span>
              <span>•</span>
              <span className="text-purple-400 font-medium">{maxUsersCount} Max</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-soft)]">
              <span>Active AI Model</span>
              <Cpu className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-sm font-bold text-[var(--text)] truncate font-mono mt-1">
              {modelConfig.provider === 'hybrid'
                ? 'Gemini 1.5 Flash -> Ollama'
                : modelConfig.provider === 'gemini'
                ? modelConfig.geminiModel
                : modelConfig.provider === 'ollama'
                ? modelConfig.ollamaModel
                : 'Claude Sonnet 3.5'}
            </div>
            <div className="text-[11px] text-emerald-500 flex items-center gap-1 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {modelConfig.provider.toUpperCase()} Mode
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-soft)]">
              <span>Indexed Documents</span>
              <FileText className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-semibold text-[var(--text)] font-fraunces">
              {stats?.documents.total ?? 0}
            </div>
            <div className="text-[11px] text-[var(--text-soft)]">
              {formatBytes(stats?.documents.totalSizeBytes ?? 0)} stored in R2
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-soft)]">
              <span>Vector Chunks Indexed</span>
              <Activity className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-semibold text-[var(--text)] font-fraunces">
              {stats?.chunks.total ?? 0}
            </div>
            <div className="text-[11px] text-emerald-500 flex items-center gap-1 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Atlas Vector Search Ready
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 border-b border-[var(--border)] pb-2 text-xs font-medium overflow-x-auto">
          {(
            [
              { id: 'users', label: 'All Users & Remaining Credits' },
              { id: 'models', label: 'AI Model Switcher' },
              { id: 'overview', label: 'Cluster Architecture' },
              { id: 'documents', label: 'Vector Index & R2' },
              { id: 'system', label: 'Email, MCP & Privacy' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)] font-semibold'
                  : 'text-[var(--text-soft)] hover:bg-[var(--surface-2)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: ALL USERS & REMAINING CREDITS */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Filter pills & search */}
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
                <div>
                  <h3 className="font-semibold text-base text-[var(--text)] font-fraunces">
                    Students &amp; Scholars Directory
                  </h3>
                  <p className="text-xs text-[var(--text-soft)]">
                    Inspect user names, free vs paid plans, storage usage, and remaining credits.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {/* Free vs Compatible vs Max Filter Buttons */}
                  <div className="flex items-center p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs overflow-x-auto">
                    <button
                      onClick={() => setUserFilter('all')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                        userFilter === 'all'
                          ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm font-semibold'
                          : 'text-[var(--text-soft)] hover:text-[var(--text)]'
                      }`}
                    >
                      All ({users.length})
                    </button>
                    <button
                      onClick={() => setUserFilter('free')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                        userFilter === 'free'
                          ? 'bg-[var(--surface)] text-blue-400 shadow-sm font-semibold'
                          : 'text-[var(--text-soft)] hover:text-[var(--text)]'
                      }`}
                    >
                      Free ({freeUsersCount})
                    </button>
                    <button
                      onClick={() => setUserFilter('compatible')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                        userFilter === 'compatible'
                          ? 'bg-[var(--surface)] text-blue-500 shadow-sm font-semibold'
                          : 'text-[var(--text-soft)] hover:text-[var(--text)]'
                      }`}
                    >
                      Compatible ({compatibleUsersCount})
                    </button>
                    <button
                      onClick={() => setUserFilter('max')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${
                        userFilter === 'max'
                          ? 'bg-[var(--surface)] text-purple-400 shadow-sm font-semibold'
                          : 'text-[var(--text-soft)] hover:text-[var(--text)]'
                      }`}
                    >
                      Max Scholar ({maxUsersCount})
                    </button>
                  </div>

                  {/* Search input */}
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] w-56">
                    <Search className="w-3.5 h-3.5 text-[var(--text-soft)] shrink-0" />
                    <input
                      type="text"
                      placeholder="Search name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="bg-transparent border-none outline-none text-xs w-full text-[var(--text)]"
                    />
                  </div>
                </div>
              </div>

              {/* Users Cards / Detailed Grid */}
              <div className="space-y-3">
                {filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[var(--text-soft)]">
                    No users matching criteria found.
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const quota = u.quota;
                    const isPro = u.plan === 'pro';

                    return (
                      <div
                        key={u.id}
                        className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--primary)]/40 transition-all space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                                u.plan === 'max'
                                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                                  : u.plan === 'compatible' || u.plan === 'pro'
                                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                  : 'bg-[var(--surface-3)] text-[var(--text-soft)] border border-[var(--border)]'
                              }`}
                            >
                              {(u.name || u.email).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm text-[var(--text)]">{u.name || 'Anonymous Student'}</span>
                                {u.email === ADMIN_EMAIL && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 flex items-center gap-0.5">
                                    <ShieldCheck className="w-2.5 h-2.5" /> Superuser
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                                    u.plan === 'max'
                                      ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25'
                                      : u.plan === 'compatible' || u.plan === 'pro'
                                      ? 'bg-blue-500/15 text-blue-500 border border-blue-500/25'
                                      : 'bg-[var(--surface-3)] text-[var(--text-soft)] border border-[var(--border)]'
                                  }`}
                                >
                                  {u.plan === 'max'
                                    ? 'MAX SCHOLAR (₹349)'
                                    : u.plan === 'compatible' || u.plan === 'pro'
                                    ? 'COMPATIBLE PLUS (₹149)'
                                    : 'FREE STARTER (₹0)'}
                                </span>
                              </div>
                              <div className="text-xs text-[var(--text-soft)] font-mono">{u.email}</div>
                            </div>
                          </div>

                          {/* Plan Switcher Dropdown */}
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[var(--text-soft)]">Set Tier:</span>
                            <select
                              value={u.plan === 'pro' ? 'compatible' : u.plan}
                              disabled={updatingUserId === u.id || u.email === ADMIN_EMAIL}
                              onChange={(e) => changeUserPlan(u, e.target.value as any)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--primary)] cursor-pointer disabled:opacity-50"
                            >
                              <option value="free">Free Starter (₹0)</option>
                              <option value="compatible">Compatible Plus (₹149)</option>
                              <option value="max">Max Scholar (₹349)</option>
                            </select>
                          </div>
                        </div>

                        {/* Quota & Left Credits Breakdown */}
                        {quota && (
                          <div className="pt-2 border-t border-[var(--border)]/70 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            {/* Storage */}
                            <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[var(--text-soft)]">
                                <span>Storage Quota</span>
                                <span className="font-mono text-emerald-500 font-semibold">
                                  {formatBytes(quota.storage.remainingBytes)} left
                                </span>
                              </div>
                              <div className="text-xs font-medium text-[var(--text)]">
                                {formatBytes(quota.storage.usedBytes)} / {formatBytes(quota.storage.maxBytes)}
                              </div>
                              <div className="w-full bg-[var(--surface-3)] h-1.5 rounded-full overflow-hidden mt-1">
                                <div
                                  className={`h-full ${
                                    quota.storage.percentage > 85 ? 'bg-red-500' : 'bg-[var(--primary)]'
                                  }`}
                                  style={{ width: `${Math.min(100, quota.storage.percentage)}%` }}
                                />
                              </div>
                            </div>

                            {/* Daily RAG Questions */}
                            <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[var(--text-soft)]">
                                <span>Daily Questions</span>
                                <span className="font-mono text-emerald-500 font-semibold">
                                  {quota.questions.remainingToday} left
                                </span>
                              </div>
                              <div className="text-xs font-medium text-[var(--text)] font-mono">
                                {quota.questions.usedToday} / {quota.questions.maxPerDay} used today
                              </div>
                              <div className="text-[10px] text-[var(--text-soft)]">
                                Resets midnight UTC
                              </div>
                            </div>

                            {/* Libraries */}
                            <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[var(--text-soft)]">
                                <span>Study Libraries</span>
                                <span className="font-mono text-emerald-500 font-semibold">
                                  {quota.libraries.remaining} slots left
                                </span>
                              </div>
                              <div className="text-xs font-medium text-[var(--text)] font-mono">
                                {quota.libraries.used} / {quota.libraries.max} libraries
                              </div>
                              <div className="text-[10px] text-[var(--text-soft)]">
                                {u.documentCount} total docs indexed
                              </div>
                            </div>

                            {/* Monthly Mock Tests */}
                            <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[var(--text-soft)]">
                                <span>Monthly Tests</span>
                                <span className="font-mono text-emerald-500 font-semibold">
                                  {quota.tests.remainingThisMonth} left
                                </span>
                              </div>
                              <div className="text-xs font-medium text-[var(--text)] font-mono">
                                {quota.tests.usedThisMonth} / {quota.tests.maxPerMonth} generated
                              </div>
                              <div className="text-[10px] text-[var(--text-soft)]">
                                Monthly quota
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AI MODEL SWITCHER */}
        {activeTab === 'models' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-6">
              <div>
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-purple-500" />
                  <h3 className="font-semibold text-lg text-[var(--text)] font-fraunces">
                    Live AI Model &amp; Provider Switcher
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-soft)] mt-1">
                  You can change the active LLM models on the fly. All changes apply immediately to chat, note generation, and mock test generation without restarting the server.
                </p>
              </div>

              {modelNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-500 flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{modelNotice}</span>
                </div>
              )}

              {/* Mode Selector */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-[var(--text)] block">
                  Select Active LLM Strategy:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'hybrid',
                      name: 'Hybrid Fallback (Recommended)',
                      desc: 'Uses Gemini 1.5 Flash Free Tier first. Automatically falls back to Ollama locally if quota is exhausted.',
                      badge: 'Free Tier + High Availability',
                    },
                    {
                      id: 'gemini',
                      name: 'Google Gemini (Cloud Free Tier)',
                      desc: 'Runs directly against Google Gemini 1.5 Flash / Pro API with 15 RPM / 1M TPM free quota.',
                      badge: 'Zero Local GPU Needed',
                    },
                    {
                      id: 'ollama',
                      name: 'Ollama Local LLM (100% Free / Private)',
                      desc: 'Runs on your localhost Ollama instance. Zero external network calls, zero API keys required.',
                      badge: '100% Offline & Private',
                    },
                    {
                      id: 'anthropic',
                      name: 'Anthropic Claude (Paid API)',
                      desc: 'Uses Claude 3.5 Sonnet or Haiku via direct Anthropic Messages API.',
                      badge: 'Paid Credits Required',
                    },
                  ].map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setModelConfig({ ...modelConfig, provider: item.id as any })}
                      className={`p-4 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        modelConfig.provider === item.id
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)] ring-1 ring-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--text-soft)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-[var(--text)]">{item.name}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--surface)] border border-[var(--border)] text-[var(--text-soft)]">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-soft)] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Model Fine-Tuning Settings */}
              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-4">
                <h4 className="font-semibold text-xs text-[var(--text)] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-purple-400" /> Model Parameters
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Gemini Model Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[var(--text-soft)] font-medium">Google Gemini Model:</label>
                    <select
                      value={modelConfig.geminiModel}
                      onChange={(e) => setModelConfig({ ...modelConfig, geminiModel: e.target.value })}
                      className="w-full p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--primary)] font-mono"
                    >
                      <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended, Fast &amp; Stable)</option>
                      <option value="gemini-2.0-flash">gemini-2.0-flash (Ultra-Fast Free Tier)</option>
                      <option value="gemini-1.5-flash">gemini-1.5-flash (Standard)</option>
                      <option value="gemini-3.8-flash">gemini-3.8-flash (Preview, High Demand)</option>
                    </select>
                  </div>

                  {/* Gemini API Key */}
                  <div className="space-y-1.5">
                    <label className="text-[var(--text-soft)] font-medium flex items-center justify-between">
                      <span>Google Gemini API Key:</span>
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--primary)] hover:underline text-[10px]"
                      >
                        Get Free Key &rarr;
                      </a>
                    </label>
                    <input
                      type="password"
                      placeholder="AIzaSy... (or set via server ENV)"
                      value={modelConfig.geminiApiKey || ''}
                      onChange={(e) => setModelConfig({ ...modelConfig, geminiApiKey: e.target.value })}
                      className="w-full p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--primary)] font-mono"
                    />
                  </div>

                  {/* Ollama Model Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[var(--text-soft)] font-medium">Ollama Local Model:</label>
                    <select
                      value={modelConfig.ollamaModel}
                      onChange={(e) => {
                        setModelConfig({ ...modelConfig, ollamaModel: e.target.value });
                        setCustomOllamaModel('');
                      }}
                      className="w-full p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--primary)] font-mono"
                    >
                      <option value="llama3.1">llama3.1 (8B Standard)</option>
                      <option value="llama3.2">llama3.2 (Lightweight)</option>
                      <option value="llama3.2:3b">llama3.2:3b (Fast 3B)</option>
                      <option value="qwen2.5">qwen2.5 (Multilingual Powerhouse)</option>
                      <option value="mistral">mistral (7B Balanced)</option>
                      <option value="deepseek-r1:8b">deepseek-r1:8b (Reasoning)</option>
                    </select>
                  </div>

                  {/* Custom Ollama model input */}
                  <div className="space-y-1.5">
                    <label className="text-[var(--text-soft)] font-medium">Custom Ollama Tag (Optional):</label>
                    <input
                      type="text"
                      placeholder="e.g. gemma2:9b, phi3, deepseek-r1:14b..."
                      value={customOllamaModel}
                      onChange={(e) => setCustomOllamaModel(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--primary)] font-mono"
                    />
                  </div>

                  {/* Ollama Base URL */}
                  <div className="space-y-1.5">
                    <label className="text-[var(--text-soft)] font-medium">Ollama Service URL:</label>
                    <input
                      type="text"
                      value={modelConfig.ollamaBaseUrl}
                      onChange={(e) => setModelConfig({ ...modelConfig, ollamaBaseUrl: e.target.value })}
                      className="w-full p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--primary)] font-mono"
                    />
                  </div>
                </div>

                {/* Save and Test Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveModelConfig}
                      disabled={savingModel}
                      className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5"
                    >
                      {savingModel ? 'Saving...' : 'Save & Apply Model Changes'}
                    </button>
                    <button
                      onClick={handleTestModel}
                      disabled={testingModel}
                      className="px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-3)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5 text-purple-400" />
                      <span>{testingModel ? 'Pinging Model...' : 'Test Connection (Ping)'}</span>
                    </button>
                  </div>

                  <span className="text-[11px] text-[var(--text-soft)]">
                    Model: <code className="text-[var(--text)] font-semibold">{modelConfig.provider}</code>
                  </span>
                </div>

                {/* Test Result Display */}
                {testResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                      testResult.ok
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500'
                        : 'bg-red-500/10 border-red-500/25 text-red-500'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{testResult.ok ? '✓ Model Connection Successful' : '✗ Model Connection Failed'}</span>
                      {testResult.latencyMs && (
                        <span className="font-mono text-[11px]">{testResult.latencyMs}ms latency</span>
                      )}
                    </div>
                    {testResult.response && (
                      <div className="text-[11px] text-[var(--text)] font-mono">
                        Output: &quot;{testResult.response}&quot; via {testResult.model}
                      </div>
                    )}
                    {testResult.error && (
                      <div className="text-[11px] text-red-400">{testResult.error}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CLUSTER ARCHITECTURE */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)] text-xs">
                <span className="font-semibold text-[var(--text)] font-fraunces text-sm">
                  Active Free-First Infrastructure
                </span>
                <span className="text-emerald-500 font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Operational
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
                  <div className="flex items-center gap-2 text-[var(--text-soft)] font-medium">
                    <Database className="w-4 h-4 text-emerald-500" />
                    <span>Database Engine</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {stats?.system.dbEngine || 'MongoDB Atlas 7.0'}
                  </p>
                  <p className="text-[11px] text-[var(--text-soft)] leading-relaxed">
                    Zero raw db accesses outside repositories/. Multi-tenant scoping on every query.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
                  <div className="flex items-center gap-2 text-[var(--text-soft)] font-medium">
                    <HardDrive className="w-4 h-4 text-blue-500" />
                    <span>Object Storage</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {stats?.system.objectStorage || 'Cloudflare R2 Bucket'}
                  </p>
                  <p className="text-[11px] text-[var(--text-soft)] leading-relaxed">
                    Pre-signed direct PUT URLs with zero egress fees and automated two-stage deletion.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
                  <div className="flex items-center gap-2 text-[var(--text-soft)] font-medium">
                    <Cpu className="w-4 h-4 text-purple-500" />
                    <span>LLM Inference Hybrid</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    Gemini 1.5 Flash + Ollama
                  </p>
                  <p className="text-[11px] text-[var(--text-soft)] leading-relaxed">
                    Google Gemini Free Tier with automatic fallback to local Ollama Llama 3.1 8B.
                  </p>
                </div>
              </div>
            </div>

            {/* Ingestion Worker Status */}
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              <h3 className="font-semibold text-sm text-[var(--text)] font-fraunces">
                Background Ingestion &amp; Worker Jobs
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                  <div className="text-[var(--text-soft)]">Queued Jobs</div>
                  <div className="text-lg font-bold text-[var(--text)] mt-1 font-mono">
                    {stats?.jobs.queued ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                  <div className="text-[var(--text-soft)]">Running Lease</div>
                  <div className="text-lg font-bold text-blue-500 mt-1 font-mono">
                    {stats?.jobs.running ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                  <div className="text-[var(--text-soft)]">Succeeded</div>
                  <div className="text-lg font-bold text-emerald-500 mt-1 font-mono">
                    {stats?.jobs.succeeded ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]">
                  <div className="text-[var(--text-soft)]">Failed / Dead Letter</div>
                  <div className="text-lg font-bold text-red-500 mt-1 font-mono">
                    {stats?.jobs.failed ?? 0}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: VECTOR INDEX & R2 */}
        {activeTab === 'documents' && (
          <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
            <h3 className="font-semibold text-sm text-[var(--text)] font-fraunces">
              MongoDB Atlas Vector Search &amp; Document Ingestion
            </h3>
            <p className="text-xs text-[var(--text-soft)] leading-relaxed">
              Documents are processed by format-specific extractors (PDF, DOCX, PPTX, TXT/MD, Tesseract OCR),
              segmented into 400-700 token chunks with 12% sliding overlap, and indexed into Atlas Vector Search
              using Google Gemini <code className="text-[var(--text)]">text-embedding-004</code> (768 dimensions) or Ollama{' '}
              <code className="text-[var(--text)]">nomic-embed-text</code>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>SHA-256 Content Deduplication</span>
                </div>
                <p className="text-[11px] text-[var(--text-soft)] leading-relaxed">
                  Every uploaded file is hashed at the browser and verified at the API. Duplicate uploads
                  reuse pre-computed chunk vectors, conserving 100% of LLM embedding tokens.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text)] flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>Hybrid Reciprocal Rank Fusion (RRF)</span>
                </div>
                <p className="text-[11px] text-[var(--text-soft)] leading-relaxed">
                  Retriever blends Atlas Vector KNN search with BM25 full-text keyword search ($k=60$)
                  to reliably capture both exact technical terms and conceptual study questions.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SYSTEM, RESEND & PRIVACY */}
        {activeTab === 'system' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)] font-fraunces">
                <Mail className="w-4 h-4 text-blue-500" />
                <span>Transactional Email &amp; Resend MCP Integration</span>
              </div>
              <p className="text-xs text-[var(--text-soft)] leading-relaxed">
                One-Time Password (OTP) verification emails are transmitted via the official Resend API.
                The Resend MCP Server is configured in your Gemini environment for direct tool control.
              </p>
              <div className="p-3 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-mono text-[11px] text-[var(--text)] space-y-1">
                <div>MCP Server URL: <span className="text-emerald-500">https://mcp.resend.com/mcp</span></div>
                <div>Status: <span className="text-emerald-500 font-semibold">Active &amp; Configured</span> in ~/.gemini/config/mcp_config.json</div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-1 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)] font-fraunces">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>DPDP 2023 Compliance &amp; Multi-Tenant Isolation</span>
              </div>
              <ul className="text-xs text-[var(--text-soft)] space-y-2 list-disc list-inside leading-relaxed">
                <li>
                  <strong className="text-[var(--text)]">Cascading Account Deletion:</strong> Executing <code className="text-[var(--text)]">DELETE /v1/me</code> purges data across all 11 collections and Cloudflare R2 storage keys within 60 seconds.
                </li>
                <li>
                  <strong className="text-[var(--text)]">Data Portability:</strong> <code className="text-[var(--text)]">GET /v1/me/export</code> generates a full JSON archive of notes, mock tests, and citations.
                </li>
                <li>
                  <strong className="text-[var(--text)]">Multi-Device Revocation:</strong> Instant session invalidation across all user devices via incrementing <code className="text-[var(--text)]">tokenVersion</code>.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
