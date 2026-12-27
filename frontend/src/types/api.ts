import { z } from 'zod';

const fieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string(),
  technical: z.boolean(),
  masked: z.boolean(),
  copyable: z.boolean(),
});
export type Field = z.infer<typeof fieldSchema>;

export type ExtraValue =
  | { type: 'text'; value: string }
  | { type: 'number'; value: number }
  | { type: 'boolean'; value: boolean }
  | { type: 'list'; items: ExtraValue[] }
  | { type: 'group'; fields: ExtraField[] };
export interface ExtraField {
  key: string;
  label: string;
  value: ExtraValue;
}

const extraValueSchema: z.ZodType<ExtraValue> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({ type: z.literal('text'), value: z.string() }),
    z.object({ type: z.literal('number'), value: z.number() }),
    z.object({ type: z.literal('boolean'), value: z.boolean() }),
    z.object({ type: z.literal('list'), items: z.array(extraValueSchema) }),
    z.object({ type: z.literal('group'), fields: z.array(extraFieldSchema) }),
  ]),
);
const extraFieldSchema: z.ZodType<ExtraField> = z.lazy(() =>
  z.object({ key: z.string(), label: z.string(), value: extraValueSchema }),
);

const recordSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  personal: z.array(fieldSchema),
  telecom: z.array(fieldSchema),
  address: z.array(fieldSchema),
  identity: z.object({ label: z.string(), status: z.literal('restricted') }).nullable(),
  additional: z.array(extraFieldSchema),
  missing: z.array(z.string()),
  withheldCount: z.number(),
});
export type LookupRecord = z.infer<typeof recordSchema>;

export const lookupResponseSchema = z.object({
  requestStatus: z.literal('success'),
  query: z.object({ countryCode: z.string(), maskedNumber: z.string() }),
  totalRecords: z.number(),
  responseTimeMs: z.number(),
  demoData: z.boolean(),
  records: z.array(recordSchema),
});
export type LookupResponse = z.infer<typeof lookupResponseSchema>;

export const sessionSchema = z.object({
  user: z.object({ displayName: z.string(), role: z.string(), canLookup: z.boolean() }).nullable(),
  loginRequired: z.boolean(),
  demo: z.boolean(),
  samples: z.array(z.object({ number: z.string(), label: z.string() })),
});
export type Session = z.infer<typeof sessionSchema>;

export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    retryAfterSeconds: z.number().optional(),
  }),
});
