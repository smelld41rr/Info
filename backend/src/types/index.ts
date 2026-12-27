export type Role = 'analyst' | 'viewer' | 'guest';
export type Permission = 'lookup' | 'personal.details' | 'address.line';

export interface User {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  /** Record groups this user is entitled to view. */
  groups: string[];
  passwordHash: string;
}

export interface LookupQuery {
  countryCode: string;
  number: string;
}

export type SectionName = 'personal' | 'telecom' | 'address';

export interface Field {
  key: string;
  label: string;
  value: string;
  technical: boolean;
  masked: boolean;
  copyable: boolean;
}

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

export interface NormalizedRecord {
  id: string;
  title: string | null;
  personal: Field[];
  telecom: Field[];
  address: Field[];
  /** Present only when the source holds an identifier. The value itself never leaves the server. */
  identity: { label: string; status: 'restricted' } | null;
  additional: ExtraField[];
  /** Labels of expected fields the source did not supply. */
  missing: string[];
  /** How many fields were held back by policy. Their names are not disclosed. */
  withheldCount: number;
}

export interface LookupResponse {
  requestStatus: 'success';
  query: { countryCode: string; maskedNumber: string };
  totalRecords: number;
  responseTimeMs: number;
  demoData: boolean;
  records: NormalizedRecord[];
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
      user?: User;
      sessionId?: string;
      lookup?: LookupQuery;
    }
  }
}
