import { z } from 'zod';

export const signUpSchema = z
  .object({
    email: z.string().email().max(254).trim().toLowerCase(),
    password: z.string().min(8).max(128),
    name: z.string().min(1).max(100).trim(),
    isMinor: z.boolean().default(false),
    guardianConsent: z.boolean().optional(),
    turnstileToken: z.string().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.isMinor && !value.guardianConsent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Parental consent is required for users under 18',
        path: ['guardianConsent'],
      });
    }
  });

export const signInSchema = z
  .object({
    email: z.string().email().max(254).trim().toLowerCase(),
    password: z.string().min(8).max(128),
  })
  .strict();

export const signOutSchema = z.object({}).strict();

export const sendOtpSchema = z
  .object({
    email: z.string().email().max(254).trim().toLowerCase(),
  })
  .strict();

export const verifyOtpSchema = z
  .object({
    email: z.string().email().max(254).trim().toLowerCase(),
    code: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
    name: z.string().min(1).max(100).trim().optional(),
  })
  .strict();

export const googleAuthSchema = z
  .object({
    idToken: z.string().min(10),
  })
  .strict();

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;
