import {
  Product,
  ProductCategory,
  Customer,
  SaleReceipt,
  Expense,
  ExpenseCategory,
  Employee,
  CustomerOrder,
  ShipmentOrder,
  PurchaseInvoice,
  ServiceTicket,
  CustomerDebtPayment,
  PayrollRecord,
  EmployeeAdvance,
  ObjectHandover,
  Branch,
  StockTransfer,
  CrmLead,
  CrmObjectPassport,
  CrmReminder,
  InstallationProject,
  ProjectReturnRecord,
  StockAuditRecord
} from '@/types';

export interface SyncStore {
  timestamp: number;
  products?: Product[];
  productCategories?: ProductCategory[];
  customers?: Customer[];
  receipts?: SaleReceipt[];
  expenses?: Expense[];
  expenseCategories?: ExpenseCategory[];
  employees?: Employee[];
  customerOrders?: CustomerOrder[];
  shipments?: ShipmentOrder[];
  purchases?: PurchaseInvoice[];
  serviceTickets?: ServiceTicket[];
  customerDebtPayments?: CustomerDebtPayment[];
  payrolls?: PayrollRecord[];
  advances?: EmployeeAdvance[];
  handovers?: ObjectHandover[];
  crmLeads?: CrmLead[];
  crmObjectPassports?: CrmObjectPassport[];
  crmReminders?: CrmReminder[];
  installationProjects?: InstallationProject[];
  projectReturns?: ProjectReturnRecord[];
  stockAudits?: StockAuditRecord[];
  branches?: Branch[];
  stockTransfers?: StockTransfer[];
  exchangeRate?: number;
  baseCurrency?: string;
  deletedProductIds?: string[];
  deletedPurchaseIds?: string[];
}

declare global {
  var __smartControlSyncStore: SyncStore | undefined;
}

const KV_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '');
const KV_TOKEN = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/$/, '');
const SUPABASE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const SYNC_KEY = 'smart_control_central_sync_v1';

export function hasPersistentDatabase(): boolean {
  return Boolean((KV_URL && KV_TOKEN) || (SUPABASE_URL && SUPABASE_KEY));
}

export async function readSyncStore(): Promise<SyncStore | undefined> {
  if (KV_URL && KV_TOKEN) {
    try {
      const res = await fetch(`${KV_URL}/get/${SYNC_KEY}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` },
        cache: 'no-store'
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | SyncStore | null };
        if (json.result) {
          let parsed: unknown = typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
          if (typeof parsed === 'string') {
            parsed = JSON.parse(parsed);
          }
          if (parsed && typeof parsed === 'object' && typeof (parsed as SyncStore).timestamp === 'number') {
            globalThis.__smartControlSyncStore = parsed as SyncStore;
            return parsed as SyncStore;
          }
        }
      }
    } catch (err) {
      console.warn('KV read failed, falling back to memory:', err);
    }
  } else if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const res = await fetch(
        `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/smart_control_sync?id=eq.main&select=payload`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`
          },
          cache: 'no-store'
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ payload?: SyncStore }>;
        if (rows[0]?.payload) {
          globalThis.__smartControlSyncStore = rows[0].payload;
          return rows[0].payload;
        }
      }
    } catch (err) {
      console.warn('Supabase read failed, falling back to memory:', err);
    }
  }

  return globalThis.__smartControlSyncStore;
}

export async function writeSyncStore(store: SyncStore): Promise<void> {
  globalThis.__smartControlSyncStore = store;

  if (KV_URL && KV_TOKEN) {
    try {
      await fetch(`${KV_URL}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(['SET', SYNC_KEY, JSON.stringify(store)])
      });
    } catch (err) {
      console.warn('KV write failed:', err);
    }
  } else if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/smart_control_sync`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          id: 'main',
          payload: store,
          updated_at: new Date().toISOString()
        })
      });
    } catch (err) {
      console.warn('Supabase write failed:', err);
    }
  }
}
