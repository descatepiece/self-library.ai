import { FastifyPluginAsync } from 'fastify';
import { AppError, ErrorCode } from '../lib/errors';
import { AdminRepository } from '../repositories/admin.repo';
import { UsersRepository } from '../repositories/users.repo';
import { z } from 'zod';
import { parseWith } from '../lib/validate';
import { getLlmProvider, getModelConfig, updateModelConfig } from '../providers/llm';

export const ADMIN_EMAIL = 'descatelaptop@gmail.com';

const updatePlanSchema = z.object({
  plan: z.enum(['free', 'compatible', 'max', 'pro']),
});

const updateModelConfigSchema = z.object({
  provider: z.enum(['hybrid', 'gemini', 'ollama', 'anthropic']).optional(),
  geminiModel: z.string().min(1).optional(),
  geminiApiKey: z.string().optional(),
  ollamaModel: z.string().min(1).optional(),
  ollamaBaseUrl: z.string().url().optional(),
  anthropicModel: z.string().min(1).optional(),
  anthropicApiKey: z.string().optional(),
  temperature: z.number().min(0).max(1).optional(),
});

export const adminRoutes: FastifyPluginAsync = async (fastify) => {
  // Common preHandler to verify user is authenticated and is descatelaptop@gmail.com
  const verifyAdmin = async (request: any) => {
    if (!request.user?.ownerId) {
      throw new AppError(ErrorCode.UNAUTHORIZED, 'Authentication required');
    }
    const users = UsersRepository.fromDb(fastify.mongo);
    const user = await users.findById(request.user.ownerId);
    if (!user || user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      throw new AppError(ErrorCode.FORBIDDEN, `Admin access restricted to ${ADMIN_EMAIL}`);
    }
    return user;
  };

  fastify.get('/admin/stats', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async () => {
    const adminRepo = AdminRepository.fromDb(fastify.mongo);
    const stats = await adminRepo.getClusterStats();
    return stats;
  });

  fastify.get('/admin/users', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async (request) => {
    const adminRepo = AdminRepository.fromDb(fastify.mongo);
    const query = request.query as { limit?: string; skip?: string };
    const limit = query.limit ? Math.min(parseInt(query.limit, 10) || 50, 200) : 50;
    const skip = query.skip ? Math.max(parseInt(query.skip, 10) || 0, 0) : 0;
    const items = await adminRepo.listUsers(limit, skip);
    return { items, total: items.length };
  });

  fastify.patch('/admin/users/:userId/plan', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async (request) => {
    const params = request.params as { userId: string };
    const body = parseWith(updatePlanSchema, request.body);
    const adminRepo = AdminRepository.fromDb(fastify.mongo);
    const ok = await adminRepo.updateUserPlan(params.userId, body.plan);
    if (!ok) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Target user not found');
    }
    return { ok: true, userId: params.userId, plan: body.plan };
  });

  fastify.get('/admin/model-config', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async () => {
    const config = getModelConfig();
    return {
      config,
      availableOptions: {
        providers: [
          { id: 'hybrid', label: 'Hybrid (Gemini Free Tier -> Ollama Fallback)', description: 'Tries Google Gemini 1.5 Flash cloud first; falls back to local Ollama if rate-limited or offline.' },
          { id: 'gemini', label: 'Google Gemini (Cloud Free Tier)', description: 'Direct Google Gemini API with 15 RPM / 1M TPM free tier.' },
          { id: 'ollama', label: 'Ollama Local LLM (100% Free / Local)', description: 'Runs 100% private and offline on your machine with zero API limits.' },
          { id: 'anthropic', label: 'Anthropic Claude (Paid API)', description: 'Direct Anthropic Messages API with Claude 3.5 Sonnet / Haiku.' },
        ],
        geminiModels: [
          'gemini-1.5-flash',
          'gemini-1.5-pro',
          'gemini-2.0-flash-exp',
          'gemini-2.0-flash-thinking-exp',
        ],
        ollamaModels: [
          'llama3.1',
          'llama3.2',
          'llama3.2:3b',
          'qwen2.5',
          'qwen2.5:7b',
          'mistral',
          'deepseek-r1:8b',
          'phi3',
        ],
      },
    };
  });

  fastify.patch('/admin/model-config', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async (request) => {
    const body = parseWith(updateModelConfigSchema, request.body);
    const updated = updateModelConfig(body);
    return { ok: true, config: updated };
  });

  fastify.post('/admin/model-config/test', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async () => {
    const provider = getLlmProvider();
    const start = Date.now();
    try {
      const response = await provider.generate({
        system: 'You are a system health diagnostic bot. Respond only with the single word: OPERATIONAL.',
        user: 'Health check',
        maxTokens: 10,
        temperature: 0,
      });
      const latencyMs = Date.now() - start;
      return {
        ok: true,
        latencyMs,
        model: provider.model,
        response: response.text.trim(),
      };
    } catch (err: any) {
      const latencyMs = Date.now() - start;
      return {
        ok: false,
        latencyMs,
        model: provider.model,
        error: err?.message || 'Model did not respond',
      };
    }
  });

  fastify.get('/admin/audit-logs', {
    preHandler: [fastify.authenticate, verifyAdmin],
  }, async (request) => {
    const adminRepo = AdminRepository.fromDb(fastify.mongo);
    const query = request.query as { limit?: string };
    const limit = query.limit ? Math.min(parseInt(query.limit, 10) || 50, 100) : 50;
    const items = await adminRepo.getRecentAuditLogs(limit);
    return { items };
  });
};
