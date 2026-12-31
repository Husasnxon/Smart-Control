export type Currency = 'UZS' | 'USD';

export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
  color?: string;
}

export interface Product {
  id: string;
  barcode: string;
  sku: string;
  name: string;
  category: string;
  costPrice: number;       // Tannarxi
  retailPrice: number;     // Chakana narxi
  wholesalePrice?: number; // Ulgurji narxi
  stockQuantity: number;   // Qoldiq (xizmatlarda cheksiz)
  minStockAlert: number;   // Minimal qoldiq ogohlantirishi
  unit: string;            // dona, metr, to'plam, xizmat, nuqta
  hasSerialNumber: boolean;// Seriya raqami mavjudmi?
  serialNumbers?: string[];// Omborda mavjud seriya raqamlari (S/N)
  isService?: boolean;     // O'rnatish / montaj / sozlash xizmatimi?
  warrantyMonths?: number; // Kafolat muddati (oy)
  costPriceUSD?: number;   // Tannarxi ($ da)
  retailPriceUSD?: number; // Chakana narxi ($ da)
  technicianWageUSD?: number; // Ustaga to'lanadigan xizmat haqqi ($ da, masalan: 8$, 12$, 25$)
  technicianWageUZS?: number; // Ustaga to'lanadigan xizmat haqqi (so'mda)
  imageUrl?: string;
  color?: string;
  branchId?: string;       // Biriktirilgan filial ID si
  branchName?: string;     // Biriktirilgan filial nomi
  branchStocks?: Record<string, number>;    // Filiallar bo'yicha qoldiqlar (masalan: { "branch-1": 2, "branch-2": 0 })
  branchSerials?: Record<string, string[]>; // Filiallar bo'yicha seriya raqamlari
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  cashbackBalance: number; // To'plangan cashback (so'mda)
  totalPurchases: number;  // Jami xarid miqdori
  debtBalance: number;     // Qarzdorlik (so'mda)
  debtBalanceUSD?: number; // Qarzdorlik ($ da)
  tier: 'Standard' | 'Silver' | 'Gold' | 'VIP' | 'None';
  cashbackRate: number;    // % da (masalan 1, 2, 3, 5)
  registeredDate: string;
  address?: string;
  debtDueDate?: string;    // Qarzni to'lash muddati (e.g. "2026-10-15")
  lastReminderSent?: string;// Oxirgi eslatma yuborilgan sana
}

export interface CartItem {
  product: Product;
  quantity: number;
  discountPercent: number;
  appliedPrice: number;    // So'mda
  appliedPriceUSD?: number;// $ da
  selectedSerialNumbers?: string[]; // Savatga tanlangan S/N lar
  returnedQuantity?: number; // Qaytarilgan miqdor (vozvrat)
  returnedSerialNumbers?: string[]; // Qaytarilgan S/N lar
}

export interface PaymentDetails {
  cash: number;            // Naqd (so'm)
  cashUSD?: number;        // Naqd ($)
  card: number;            // Karta (so'm)
  debt: number;            // Qarz (so'm)
  debtUSD?: number;        // Qarz ($)
  cashbackUsed: number;    // Cashback (so'm)
  exchangeRate?: number;   // Kurs (1$ = X so'm)
  currencyPaid?: 'UZS' | 'USD' | 'MIXED';
  total: number;           // Jami so'mda
  totalUSD?: number;       // Jami $ da
}

export interface AssignedTechnician {
  id: string;
  fullName: string;
  phone: string;
  role: string;
  wageUSD: number;         // Ustaga tegadigan xizmat haqqi ($ da)
  wageUZS: number;         // Ustaga tegadigan xizmat haqqi (so'mda)
  branchId?: string;       // Ustaning filiali ID si
  branchName?: string;     // Ustaning filiali nomi
}

export interface ReturnedItemRecord {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  serialNumbers?: string[];
  unitPrice: number;
  totalRefund: number;
  refundMethod: 'cash' | 'card' | 'debt_deduction';
  reason: string;
  returnedAt: string;
}

export interface SaleReceipt {
  id: string;
  receiptNumber: string;
  createdAt: string;
  updatedAt?: string;
  cashierName: string;
  customer?: Customer;
  items: CartItem[];
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  totalAmountUSD?: number;
  exchangeRate?: number;
  payments: PaymentDetails;
  cashbackEarned: number;
  isOffline: boolean;
  synced: boolean;
  branchName: string;
  branchId?: string;
  installationAddress?: string; // O'rnatish / obyekt manzili
  warrantyMonths?: number;      // Kafolat muddati
  technicians?: AssignedTechnician[]; // Bir yoki bir nechta biriktirilgan ustalar va ularning ish haqqi
  technicianId?: string;        // Bosh usta ID si (moslik uchun)
  technicianName?: string;      // Bosh usta F.I.Sh. (moslik uchun)
  technicianPhone?: string;     // Usta telefon raqami
  status?: 'completed' | 'partially_returned' | 'returned' | 'edited';
  returnedItems?: ReturnedItemRecord[];
  totalRefunded?: number;
  notes?: string;
}

export type SalaryType = 'fixed' | 'per_job' | 'percentage' | 'fixed_plus_job' | 'fixed_plus_percentage' | 'hybrid';

export type SystemRole = 'admin' | 'manager' | 'cashier' | 'technician' | 'warehouse';

export interface EmployeePermissions {
  // Buyurtmalar & Otgruzka (Smetalar)
  onlyAssignedOrders?: boolean;      // Faqat o'zi biriktirilgan (qatnashgan) smeta va otgruzkalarni ko'rish
  canCreateOrders?: boolean;          // Yangi smeta/buyurtma tuzish
  canCreateShipments?: boolean;       // Otgruzka (yuklash) qilish
  canDeleteOrders?: boolean;          // Smetani o'chirish / bekor qilish

  // Savdo & Kassa (POS)
  canMakeSales?: boolean;             // POS Kassada savdo qilish
  canEditReceipts?: boolean;          // Sotilgan chek/tovarni redakt qilish (tahrirlash)
  canDeleteReceipts?: boolean;        // Sotuv chekini o'chirish
  canReturnReceipts?: boolean;        // Vozvrat (qaytarish) qilish
  canGiveDiscount?: boolean;          // Chegirma (skidka) berish
  canEditPrice?: boolean;             // Sotuv narxini qo'lda o'zgartirish
  canCloseZReport?: boolean;          // Smenani yopish (Z-Hisobot)

  // Ombor & Tovar
  canViewStock?: boolean;             // Ombor qoldiqlarini ko'rish
  canViewCostPrice?: boolean;         // Tannarx (kirim narxi) va sof foydani ko'rish
  canManageProducts?: boolean;        // Tovar qo'shish va tahrirlash
  canCreatePurchases?: boolean;       // Kirim nakladnoy (Приход) qilish
  canCancelPurchases?: boolean;       // Kirim nakladnoyini bekor qilish
  canDeletePurchases?: boolean;       // Kirim nakladnoyini butunlay o'chirish
  canAdjustStock?: boolean;           // Spisaniye / inventarizatsiya

  // Servis & Kafolat
  canManageService?: boolean;         // Servis zayavkalarini boshqarish
  canReplaceDevices?: boolean;        // Ombordan yangi qurilmaga almashtirish (Zamen)

  // Moliya & Xarajatlar
  canViewExpenses?: boolean;          // Xarajatlar va kassa chiqimlarini ko'rish
  canCreateExpenses?: boolean;        // Chiqim kiritish
  canDeleteExpenses?: boolean;        // Kassa chiqimi yoki tushumini o'chirish / tozalash
  canViewPayroll?: boolean;           // Xodimlar ish haqi va avanslarni ko'rish
  canManagePayroll?: boolean;         // Xodimga oylik maosh berish / o'chirish
  canManageAdvances?: boolean;        // Xodimga avans to'lash / o'chirish

  // Tizim & Boshqaruv
  canManageSettings?: boolean;        // Sozlamalar va Telegram botni boshqarish
  canManagePermissions?: boolean;     // Xodimlar huquqlarini o'zgartirish
  canViewFinancialReports?: boolean;  // P&L va moliyaviy hisobotlarni ko'rish
  canDeleteLeads?: boolean;           // CRMda lidlarni o'chirish huquqi
  canAccessAllBranches?: boolean;     // Barcha filiallarni ko'rish va boshqarish huquqi (faqat admin yoki belgilangan xodim)
}

export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, EmployeePermissions> = {
  admin: {
    onlyAssignedOrders: false,
    canCreateOrders: true,
    canCreateShipments: true,
    canDeleteOrders: true,
    canDeleteLeads: true,
    canMakeSales: true,
    canEditReceipts: true,
    canReturnReceipts: true,
    canDeleteReceipts: true,
    canGiveDiscount: true,
    canEditPrice: true,
    canCloseZReport: true,
    canViewStock: true,
    canViewCostPrice: true,
    canManageProducts: true,
    canCreatePurchases: true,
    canCancelPurchases: true,
    canDeletePurchases: true,
    canAdjustStock: true,
    canManageService: true,
    canReplaceDevices: true,
    canViewExpenses: true,
    canCreateExpenses: true,
    canDeleteExpenses: true,
    canViewPayroll: true,
    canManagePayroll: true,
    canManageAdvances: true,
    canManageSettings: true,
    canManagePermissions: true,
    canViewFinancialReports: true,
    canAccessAllBranches: true
  },
  manager: {
    onlyAssignedOrders: false,
    canCreateOrders: true,
    canCreateShipments: true,
    canDeleteOrders: false,
    canDeleteLeads: true,
    canMakeSales: true,
    canEditReceipts: false, // Admin sozlamalardan ruxsat berishi mumkin
    canReturnReceipts: false, // Admin sozlamalardan ruxsat berishi mumkin
    canDeleteReceipts: false, // Admin sozlamalardan ruxsat berishi mumkin
    canGiveDiscount: true,
    canEditPrice: false,
    canCloseZReport: true,
    canViewStock: true,
    canViewCostPrice: true,
    canManageProducts: true,
    canCreatePurchases: true,
    canCancelPurchases: false,
    canDeletePurchases: false,
    canAdjustStock: false,
    canManageService: true,
    canReplaceDevices: true,
    canViewExpenses: false,
    canCreateExpenses: true,
    canDeleteExpenses: false,
    canViewPayroll: false,
    canManagePayroll: false,
    canManageAdvances: false,
    canManageSettings: false,
    canManagePermissions: false,
    canViewFinancialReports: true,
    canAccessAllBranches: false
  },
  cashier: {
    onlyAssignedOrders: false,
    canCreateOrders: true,
    canCreateShipments: true,
    canDeleteOrders: false,
    canDeleteLeads: false,
    canMakeSales: true,
    canEditReceipts: false, // Kassir chekni redakt qilolmaydi (sozlamalardan yoqish mumkin)
    canReturnReceipts: false, // Admin ruxsat bersa ishlaydi
    canDeleteReceipts: false,
    canGiveDiscount: true,
    canEditPrice: false,
    canCloseZReport: true,
    canViewStock: true,
    canViewCostPrice: false,
    canManageProducts: false,
    canCreatePurchases: false,
    canCancelPurchases: false,
    canDeletePurchases: false,
    canAdjustStock: false,
    canManageService: true,
    canReplaceDevices: false,
    canViewExpenses: false,
    canCreateExpenses: false,
    canDeleteExpenses: false,
    canViewPayroll: false,
    canManagePayroll: false,
    canManageAdvances: false,
    canManageSettings: false,
    canManagePermissions: false,
    canViewFinancialReports: false,
    canAccessAllBranches: false
  },
  technician: {
    onlyAssignedOrders: true, // ⭐ Ustalar faqat o'zi qatnashgan smeta va otgruzkalarni ko'radi!
    canCreateOrders: true,
    canCreateShipments: false,
    canDeleteOrders: false,
    canDeleteLeads: false,
    canMakeSales: false,
    canEditReceipts: false,
    canReturnReceipts: false,
    canGiveDiscount: false,
    canEditPrice: false,
    canCloseZReport: false,
    canViewStock: true,
    canViewCostPrice: false,
    canManageProducts: false,
    canCreatePurchases: false,
    canAdjustStock: false,
    canManageService: true,
    canReplaceDevices: true,
    canViewExpenses: false,
    canCreateExpenses: false,
    canViewPayroll: false,
    canManageSettings: false,
    canManagePermissions: false,
    canViewFinancialReports: false,
    canAccessAllBranches: false
  },
  warehouse: {
    onlyAssignedOrders: false,
    canCreateOrders: false,
    canCreateShipments: true,
    canDeleteOrders: false,
    canDeleteLeads: false,
    canMakeSales: false,
    canEditReceipts: false,
    canReturnReceipts: false,
    canGiveDiscount: false,
    canEditPrice: false,
    canCloseZReport: false,
    canViewStock: true,
    canViewCostPrice: true,
    canManageProducts: true,
    canCreatePurchases: true,
    canAdjustStock: true,
    canManageService: false,
    canReplaceDevices: true,
    canViewExpenses: false,
    canCreateExpenses: false,
    canViewPayroll: false,
    canManageSettings: false,
    canManagePermissions: false,
    canViewFinancialReports: false,
    canAccessAllBranches: false
  }
};

export const DEFAULT_ROLE_TABS: Record<SystemRole, ActiveTab[]> = {
  admin: ['dashboard', 'financial_reports', 'crm', 'pos', 'orders', 'inventory', 'warranty', 'technician_portal', 'employees', 'customers', 'expenses', 'ai_advisor', 'sales_history', 'settings'],
  manager: ['dashboard', 'financial_reports', 'crm', 'pos', 'orders', 'inventory', 'warranty', 'customers', 'sales_history', 'expenses'],
  cashier: ['crm', 'pos', 'orders', 'customers', 'warranty', 'sales_history'],
  technician: ['technician_portal'],
  warehouse: ['inventory', 'orders', 'warranty'],
};

export interface Employee {
  id: string;
  fullName: string;
  role: 'Montajchi Usta' | 'Bosh Muhandis' | 'Tarmoq Sozlovchi' | 'Kassir / Menejer' | 'Xavfsizlik Mutaxassisi' | 'Bosh Administrator' | 'Omborchi' | string;
  phone: string;
  status: 'active' | 'on_site' | 'on_leave'; // 'Ishda (Bo'sh)' | 'Obyektda' | 'Ta'tilda'
  salaryType: SalaryType; // Oklad, Ishbay, Foiz, Oklad + Montaj, Oklad + Foiz
  baseSalary?: number;          // Oylik asosiy maosh (oklad)
  commissionPerInstall?: number;// 1 ta montaj/nuqta uchun stavka (so'mda)
  percentageRate?: number;      // Sotuvdan yoki foydadan foiz stavkasi (masalan: 2%, 5%)
  percentageTarget?: 'total_sales' | 'net_profit'; // Foiz hisoblash manbasi
  installationsCompleted: number;// Bajarilgan montajlar soni
  totalEarned: number;          // Jami ishlab topilgan daromad (so'm)
  notes?: string;
  joinedDate: string;
  
  // Auth & Access Control (Login & Parol tizimi)
  username?: string;            // Login (foydalanuvchi nomi)
  login?: string;               // Login alias
  password?: string;            // Parol
  pin?: string;                 // 4 xonali tezkor PIN
  systemRole?: SystemRole;      // Tizimdagi roli
  allowedTabs?: ActiveTab[];    // Ruxsat etilgan bo'limlar
  permissions?: EmployeePermissions; // Granulyar huquqlar (MoySklad uslubida)
  branchId?: string;            // Biriktirilgan filial ID si
  branchName?: string;          // Biriktirilgan filial nomi
  isBlocked?: boolean;          // Bloklanganlik holati
  avatar?: string;
}

export interface AIInsight {
  id: string;
  type: 'stock_warning' | 'trend' | 'smart_order' | 'dead_stock';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  recommendedAction: string;
  productIds?: string[];
  daysLeft?: number;
  date: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  description?: string;
  color?: string;
  isDefault?: boolean;
  type?: 'expense' | 'income' | 'both';
}

export interface Expense {
  id: string;
  type?: 'expense' | 'income'; // 'expense' (Chiqim / Расход) or 'income' (Kirim / Приход / Tushum) - default 'expense'
  category: string;
  amount: number; // in UZS or base amount
  amountUSD?: number;
  currency?: 'UZS' | 'USD';
  paymentSource: 'Kassa (Naqd)' | 'Hisob raqam / Karta' | 'Valyuta (Naqd USD)';
  paidTo?: string; // Kimga to'landi (Chiqimda)
  paidBy?: string; // Kimdan qabul qilindi (Kirimda)
  notes: string;
  createdAt: string;
  createdBy: string;
  // Bog'langan hujjatlar (Otgruzka / Chek / Smeta / Qarz)
  linkedDocType?: 'shipment' | 'order' | 'receipt' | 'customer_debt' | 'other';
  linkedDocId?: string;
  linkedDocNumber?: string; // Masalan: "OTG-2001", "ZK-1001", "CHK-1001"
  customerId?: string;
  customerName?: string;
  branchId?: string;
  branchName?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  category?: string;
  sku?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  unitPriceUSD?: number;
  discountPercent: number;
  discountAmount?: number;          // Donadagi chegirma summasi (agar foizda emas, summada berilsa)
  costPrice?: number;               // 1 dona kirim/tannarxi (so'mda)
  costPriceUSD?: number;            // 1 dona kirim/tannarxi ($ da)
  totalPrice: number;
  hasSerialNumber: boolean;
  isService?: boolean;
  selectedSerialNumbers?: string[]; // Otgruzkada kiritiladigan / tanlanadigan S/N lar
  returnedQuantity?: number;        // Vozvrat qilingan tovar soni
  unitPriceStr?: string;
  costPriceStr?: string;
  discountPercentStr?: string;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string; // Masalan: "ZK-1001" (Заказ покупателя / Hisob-kitob smetasi)
  createdAt: string;
  organization: string; // "WST Namangan"
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  warehouseName: string; // "Asosiy ombor"
  deliveryAddress?: string;
  projectName?: string;
  projectId?: string; // Bog'langan umumiy loyiha (obyekt) ID si
  isAdditionalEstimate?: boolean; // Qo'shimcha smeta (Dop-smeta / Bosqich)
  estimatePhaseName?: string; // Masalan: "Boshlang'ich smeta", "1-Dop: Hovli va 3-qavat"
  comment?: string;
  currency: 'UZS' | 'USD';
  exchangeRate: number;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  totalAmountUSD?: number;
  totalRefunded?: number; // Vozvrat qilingan summa
  status: 'new' | 'calculated' | 'approved' | 'shipped' | 'in_progress' | 'completed' | 'cancelled' | 'pending_cashier_approval' | 'rejected' | 'partially_returned' | 'returned';
  startedAt?: string;
  completedAt?: string;
  shipmentId?: string;
  receiptId?: string;
  technicians?: AssignedTechnician[];
  technicianId?: string;
  technicianName?: string;
  hasHandoverReport?: boolean;
  handoverReportId?: string;
  createdSource?: 'technician_on_site' | 'office_pos' | 'web';
  requestedByTechnicianName?: string;
  requestedByTechnicianId?: string;
  rejectionReason?: string;
  createdBy?: string;
  branchId?: string;
  branchName?: string;
}

export interface ShipmentOrder {
  id: string;
  shipmentNumber: string; // Masalan: "OTG-2001" (Отгрузка / Yuklash)
  orderId?: string;       // Qaysi hisob-kitobdan olingan
  orderNumber?: string;
  createdAt: string;
  shippedAt?: string;
  createdBy?: string;
  organization: string;   // "WST Namangan"
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  warehouseName: string;  // "Asosiy ombor"
  deliveryAddress?: string;
  projectName?: string;
  projectId?: string; // Bog'langan umumiy loyiha (obyekt) ID si
  isAdditionalEstimate?: boolean; // Qo'shimcha smeta (Dop-smeta / Bosqich)
  estimatePhaseName?: string; // Masalan: "Boshlang'ich smeta", "1-Dop: Hovli va 3-qavat"
  comment?: string;
  currency: 'UZS' | 'USD';
  exchangeRate: number;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  totalAmountUSD?: number;
  totalRefunded?: number; // Vozvrat qilingan summa
  technicians?: AssignedTechnician[];
  status: 'pending' | 'shipped' | 'cancelled' | 'partially_returned' | 'returned';
  receiptId?: string;     // Yaratilgan sotuv cheki ID si
  paymentMethod?: 'cash' | 'card' | 'debt' | 'usd';
  hasHandoverReport?: boolean;
  handoverReportId?: string;
  branchId?: string;
  branchName?: string;
}

export interface HandoverPhoto {
  id: string;
  url: string;        // Base64 compressed image (200-300KB)
  caption?: string;   // Masalan: "Darvoza ustidagi 1-kamera", "DVR shkafi va blok pitaniya"
  timestamp: string;
}

export interface ObjectHandover {
  id: string;
  handoverNumber: string;         // e.g. "AKT-1001" (Obyekt Qabul Qilish Dalolatnomasi)
  orderId?: string;               // Bog'langan smeta ID si
  orderNumber?: string;
  shipmentId?: string;            // Bog'langan otgruzka ID si
  shipmentNumber?: string;
  receiptId?: string;             // Bog'langan sotuv cheki ID si
  receiptNumber?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  installationAddress: string;
  projectName?: string;
  projectId?: string; // Bog'langan umumiy loyiha ID si
  gpsLocation?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    mapUrl?: string;
  };
  technicians: {
    id: string;
    fullName: string;
    phone?: string;
    role?: string;
    wageUSD?: number;
    wageUZS?: number;
  }[];
  installedItems: {
    productId: string;
    productName: string;
    quantity: number;
    unit: string;
    serialNumbers?: string[];
  }[];
  returnedItems?: {
    productId: string;
    productName: string;
    quantity: number;
    unit: string;
    serialNumbers?: string[];
  }[];
  extraItems?: {
    productId: string;
    productName: string;
    quantity: number;
    unit: string;
    serialNumbers?: string[];
  }[];
  photos: HandoverPhoto[];
  videoNoteUrl?: string;          // Telegram yoki tashqi video havola
  clientRating: number;           // 1 dan 5 gacha baho
  clientFeedback?: string;        // Mijozning sharhi va mulohazasi
  clientSignature: string;        // Sensor ekranda chizilgan elektron imzo (Base64)
  clientNameConfirmed?: string;   // Imzolagan shaxs F.I.Sh.
  technicianNotes?: string;       // Usta izohi / tavsiyalari (e.g. "Parol admin12345 qilib topshirildi")
  warrantyPeriodMonths?: number;  // Kafolat muddati (oy)
  createdAt: string;              // e.g. "2026-10-05 17:30"
  createdBy: string;              // Topshirgan usta ismi
  status: 'submitted' | 'approved' | 'rejected';
}

export interface InstallationProject {
  id: string;
  projectNumber: string;               // e.g. "PRJ-1001"
  name: string;                        // e.g. "Grand Hotel Mehmonxonasi", "Akfa 3-bino"
  customerId?: string;
  customerName: string;
  customerPhone: string;
  address: string;
  startDate: string;                   // "2026-11-09"
  targetEndDate?: string;              // "2027-01-31"
  actualEndDate?: string;
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold' | 'cancelled';
  technicians?: AssignedTechnician[];
  primaryTechnicianId?: string;
  primaryTechnicianName?: string;
  branchId?: string;
  branchName?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ProjectReturnRecord {
  id: string;
  returnNumber: string;                // e.g. "VOZ-1001"
  projectId: string;
  projectName?: string;
  customerId?: string;
  customerName?: string;
  createdAt: string;
  createdBy?: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    unitPriceUSD?: number;
    totalPrice: number;
    serialNumbers?: string[];
  }[];
  totalAmount: number;
  totalAmountUSD?: number;
  notes?: string;
  returnedToWarehouse: boolean;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  category?: string;
  sku?: string;
  quantity: number;
  unit: string;
  costPrice: number;       // So'mda tannarx
  costPriceUSD?: number;   // $ da tannarx
  retailPrice: number;     // Chakana narx (so'mda)
  retailPriceUSD?: number; // Chakana narx ($ da)
  totalCost: number;       // Jami tannarx (so'mda)
  hasSerialNumber: boolean;
  serialNumbers: string[]; // Ushbu kirimda kelgan S/N lar
}

export interface PurchasePaymentRecord {
  id: string;
  purchaseId: string;
  invoiceNumber: string;
  supplierName: string;
  amount: number;       // in UZS
  amountUSD: number;    // in USD
  currency: 'UZS' | 'USD';
  paymentMethod: 'cash' | 'card' | 'bank_transfer' | 'usd';
  date: string;
  notes?: string;
  paidBy?: string;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;         // Masalan: "PR-1001" (Приход / Kirim nakladnoy)
  supplierInvoiceNumber?: string;// Yetkazib beruvchining schot-faktura raqami
  supplierName: string;          // Yetkazib beruvchi korxona nomi
  supplierPhone?: string;        // Telefon raqami
  createdAt: string;
  warehouseName: string;         // "Asosiy Ombor"
  currency: 'UZS' | 'USD';
  exchangeRate: number;
  items: PurchaseItem[];
  totalQuantity: number;
  totalAmount: number;           // Jami summa (so'mda)
  totalAmountUSD: number;        // Jami summa ($ da)
  paymentStatus: 'paid' | 'partial' | 'debt'; // To'langan, qisman, nasiya
  paymentMethod?: 'cash' | 'card' | 'bank_transfer' | 'usd';
  paidAmount?: number;           // To'langan summa (so'mda)
  paidAmountUSD?: number;        // To'langan summa ($ da)
  debtAmount?: number;           // Qolgan qarz (so'mda)
  debtAmountUSD?: number;        // Qolgan qarz ($ da)
  payments?: PurchasePaymentRecord[]; // Bog'langan to'lovlar tarixi
  status: 'received' | 'draft' | 'cancelled';
  notes?: string;
  receivedBy: string;            // Qabul qilgan xodim
  receivedById?: string;         // Qabul qilgan xodim ID si
  branchId?: string;
  branchName?: string;
}

export type ServiceTicketStatus = 
  | 'received'          // Qabul qilindi
  | 'in_diagnosis'      // Diagnostikada
  | 'in_repair'         // Ta'mirlanmoqda
  | 'ready'             // Tayyor (Mijozga topshirishga)
  | 'replaced'          // Yangisiga almashtirildi (Zamen)
  | 'returned_to_client'// Mijozga topshirildi
  | 'cancelled';        // Bekor qilindi

export interface ServiceTicket {
  id: string;
  ticketNumber: string;               // e.g. "SRV-1001"
  createdAt: string;                  // e.g. "2026-10-04 10:30"
  completedAt?: string;
  serialNumber: string;               // e.g. "HK-4MP-982101"
  productId: string;
  productName: string;
  category: string;
  receiptId?: string;                 // Linked sale receipt ID
  receiptNumber?: string;             // e.g. "CK-1001"
  saleDate?: string;
  warrantyMonths: number;
  isUnderWarranty: boolean;
  warrantyExpiresAt?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  installationAddress?: string;
  assignedTechnicianName?: string;
  assignedTechnicianPhone?: string;
  issueDescription: string;           // Mijoz shikoyati / nosozlik
  diagnosticNotes?: string;           // Usta xulosasi
  solutionNotes?: string;             // Qilingan ishlar
  status: ServiceTicketStatus;
  isWarrantyFree: boolean;            // Bepul kafolatli ta'mir
  repairCost: number;                 // Ta'mir summasi (so'mda)
  repairCostUSD?: number;             // Ta'mir summasi ($ da)
  replacementSerialNumber?: string;   // Agar ombordan zamen qilingan bo'lsa yangi S/N
  receivedBy: string;                 // Qabul qilgan xodim
  branchId?: string;
  branchName?: string;
}

export interface CustomerDebtPayment {
  id: string;
  paymentNumber: string;              // e.g. "QP-1001" (Qarz To'lovi)
  createdAt: string;                  // e.g. "2026-10-04 14:20"
  customerId: string;
  customerName: string;
  customerPhone?: string;
  amountUZS: number;                  // To'langan summa so'mda
  amountUSD: number;                  // To'langan summa $ da
  currencyPaid: 'UZS' | 'USD';        // Qaysi valyutada to'landi
  paymentMethod: 'cash' | 'cashUSD' | 'card' | 'bank_transfer';
  exchangeRate: number;
  previousDebtUZS: number;            // To'lovdan oldingi qarz
  remainingDebtUZS: number;           // To'lovdan keyingi qoldiq qarz
  receiptId?: string;                 // Muayyan chekka bog'langan bo'lsa
  receiptNumber?: string;
  notes?: string;
  cashierName: string;
  branchId?: string;
  branchName?: string;
}

export interface PayrollRecord {
  id: string;
  payrollNumber: string;              // e.g. "IH-0012"
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  periodMonth: string;                // e.g. "2026-10" (yil-oy)
  periodLabel: string;                // e.g. "Oktyabr 2026"
  salaryType: SalaryType;
  baseSalary: number;                 // Asosiy oklad (so'm)
  installationsCount: number;         // Bajarilgan montajlar (per_job yoki fixed_plus_job uchun)
  commissionPerInstall: number;       // 1 montaj stavkasi
  commissionTotal: number;            // Jami montaj haqqi
  percentageRate?: number;            // % stavkasi
  percentageTarget?: 'total_sales' | 'net_profit';
  salesAmountConsidered?: number;     // Hisobga olingan savdo summasi
  percentageTotal?: number;           // Foizdan chiqqan summa
  bonus: number;                      // Bonus (so'm)
  deduction: number;                  // Jarima / ushlab qolish (so'm)
  advancePaid: number;                // Avans sifatida berilgan (so'm)
  totalGross: number;                 // Jami hisoblangan (brutto)
  totalNet: number;                   // Qo'lga beriladigan (netto = gross - advance - deduction)
  paymentMethod: 'cash' | 'card' | 'bank_transfer';
  paidBy: string;                     // Kim berdi
  paidAt: string;                     // Qachon berildi
  notes?: string;
  status: 'paid' | 'pending';
  branchId?: string;
  branchName?: string;
}

export interface EmployeeAdvance {
  id: string;
  advanceNumber: string;              // e.g. "AV-0005"
  employeeId: string;
  employeeName: string;
  amount: number;                     // Avans summasi (so'm)
  paymentMethod: 'cash' | 'card';
  paidBy: string;
  paidAt: string;                     // e.g. "2026-10-04 14:30"
  periodMonth: string;                // Qaysi oy uchun e.g. "2026-10"
  notes?: string;
  branchId?: string;
  branchName?: string;
}

export interface ZReport {
  id: string;
  reportNumber: string;               // e.g. "Z-0012"
  closedAt: string;                   // e.g. "2026-10-04 22:30"
  openedAt?: string;
  cashierName: string;
  branchName: string;
  branchId?: string;
  receiptsCount: number;
  totalSalesUZS: number;
  totalSalesUSD: number;
  cashUZS: number;
  cardUZS: number;
  cashUSD: number;
  debtUZS: number;
  cashbackUsedUZS: number;
  expensesUZS: number;
  expectedCashUZS: number;
  actualCashUZS: number;
  differenceUZS: number;
  expectedCashUSD?: number;
  actualCashUSD?: number;
  differenceUSD?: number;
  sentToTelegram: boolean;
  notes?: string;
}

export type ActiveTab = 'dashboard' | 'financial_reports' | 'crm' | 'pos' | 'orders' | 'inventory' | 'warranty' | 'technician_portal' | 'customers' | 'employees' | 'expenses' | 'ai_advisor' | 'sales_history' | 'settings';

export type CrmLeadStage = 'new_lead' | 'site_visit' | 'estimate_sent' | 'installation' | 'won' | 'lost';
export type CrmLeadSource = 'phone' | 'telegram' | 'walk_in' | 'recommendation' | 'instagram' | 'other';
export type CrmObjectType = 'xonadon' | 'dokon' | 'ofis' | 'ombor_zavod' | 'davlat' | 'boshqa';

export interface CrmLead {
  id: string;
  leadNumber: string;               // e.g. "LID-1001"
  clientName: string;
  phone: string;
  address?: string;
  source: CrmLeadSource;
  stage: CrmLeadStage;
  objectType: CrmObjectType;
  cameraCountEstimated?: number;
  budgetEstimatedUZS?: number;
  budgetEstimatedUSD?: number;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  siteVisitDate?: string;
  siteVisitTime?: string;
  linkedOrderId?: string;           // Bog'langan smeta ID si
  linkedOrderNumber?: string;
  linkedReceiptId?: string;         // Bog'langan sotuv ID si
  lossReason?: string;
  notes?: string;
  nextActionDate?: string;          // Eslatma / qo'ng'iroq sanasi
  nextActionNote?: string;
  createdAt: string;
  updatedAt: string;
  branchId?: string;
  branchName?: string;
}

export interface CrmObjectInstalledItem {
  id?: string;
  productName: string;
  category?: string;
  serialNumber?: string;
  locationInFacility?: string;      // e.g. "Kirish darvozasi", "Kassa usti", "Ombor burchagi"
  quantity: number;
}

export type FloorPlanPinCategory = 'cctv' | 'intercom' | 'network' | 'alarm_fire' | 'power';

export type FloorPlanPinType = 
  | 'camera_bullet' 
  | 'camera_dome' 
  | 'camera_ptz' 
  | 'nvr_server' 
  | 'intercom_outdoor' 
  | 'intercom_monitor' 
  | 'smart_lock' 
  | 'wifi_router'
  | 'wifi_ap' 
  | 'switch_poe' 
  | 'siren_strobe'
  | 'motion_sensor' 
  | 'smoke_sensor' 
  | 'gas_sensor'
  | 'ups_battery'
  | 'power_box' 
  | 'other';

export interface FloorPlanPinPhoto {
  id: string;
  url: string;
  stage: 'cabling_rough' | 'device_finished' | 'cabling' | 'device' | 'issue';
  caption?: string;
  takenAt?: string;
}

export interface FloorPlanPin {
  id: string;
  pinType: FloorPlanPinType;
  label: string;                  // e.g. "1-Kamera (Darvoza)"
  roomName: string;               // e.g. "Asosiy kirish / Darvoza"
  xPercent: number;               // 0 to 100% position on plan
  yPercent: number;               // 0 to 100% position on plan
  rotationAngle?: number;         // 0 - 360 deg (viewing direction)
  coverageAngle?: number;         // 60, 90, 120, 360 deg
  
  // Cable info (1-bosqich chernovoy)
  cableType?: string;             // e.g. "UTP Cat6 Mis Outdoor"
  cableLengthMeters?: number;     // e.g. 25
  cableRouteNotes?: string;       // e.g. "Gipsokarton shift orqasidan, 2.4m balandlikda qoldirilgan"
  
  // Device & installation info (2-bosqich chistovoy)
  plannedProduct?: string;        // e.g. "Hikvision DS-2CD1043G0-I 4MP"
  serialNumber?: string;          // e.g. "HK-4MP-982101"
  installedDate?: string;
  status: 'planned' | 'cabled' | 'installed' | 'tested' | 'issue';
  
  // Photos before/after plastering (suvoqdan oldin va keyin)
  photos?: FloorPlanPinPhoto[];
  
  notes?: string;
}

export interface ObjectFloorPlan {
  id: string;
  title: string;                  // e.g. "1-Qavat Chizmasi", "Hovli va Fasad loyihasi"
  floorLevel?: number;            // 1, 2, -1 (Podval)
  planImageUrl: string;           // Base64 or URL of floor plan image
  widthPx?: number;
  heightPx?: number;
  pins: FloorPlanPin[];
  notes?: string;
}

export interface CrmObjectPassport {
  id: string;
  passportNumber: string;           // e.g. "OBY-1001"
  customerId?: string;
  customerName: string;
  customerPhone: string;
  objectName: string;               // e.g. "Grand Savdo Do'koni #2", "Hovli - Yangi Hayot"
  objectType: CrmObjectType;
  address: string;
  mapLocationUrl?: string;          // Yandex / Google Maps havola
  dvrModel?: string;                // e.g. "Hikvision 8-kanalli 4K NVR"
  dvrSerialNumber?: string;         // e.g. "NVR-7608-5521"
  dvrIpAddress?: string;            // e.g. "192.168.1.100"
  dvrCloudId?: string;              // e.g. "Hik-Connect: 98124912"
  dvrAdminLogin?: string;           // e.g. "admin"
  dvrAdminPassword?: string;        // e.g. "Admin!2026*"
  installedCamerasCount: number;
  hddCapacity?: string;             // e.g. "4 TB WD Purple"
  powerSupply?: string;             // e.g. "12V 20A UPS zaxirali"
  installedItems: CrmObjectInstalledItem[];
  installationDate: string;         // e.g. "2026-10-01"
  warrantyMonths: number;           // e.g. 12, 24
  warrantyExpiresAt: string;        // e.g. "2027-10-01"
  installedByTechnicianName?: string;
  installedByTechnicianPhone?: string;
  handoverReportId?: string;        // Bog'langan topshirish akti
  
  // 2-Bosqichli montaj va 2D Sxema loyihalari
  installationStage?: 'cabling_phase' | 'devices_phase' | 'fully_completed' | 'maintenance';
  cablingCompletedDate?: string;
  cablingTechnicianName?: string;
  floorPlans?: ObjectFloorPlan[];
  qrToken?: string;
  
  notes?: string;
  createdAt: string;
  branchId?: string;
  branchName?: string;
}

export interface CrmReminder {
  id: string;
  title: string;
  type: 'call' | 'visit' | 'maintenance' | 'debt_reminder' | 'warranty_expiring';
  dueDate: string;                  // e.g. "2026-10-09"
  dueTime?: string;                 // e.g. "15:00"
  customerName: string;
  customerPhone: string;
  leadId?: string;
  objectId?: string;
  notes?: string;
  isCompleted: boolean;
  completedAt?: string;
  createdAt: string;
  branchId?: string;
  branchName?: string;
}

export interface Branch {
  id: string;
  name: string;             // e.g. "Bosh Filial (Toshkent)", "Chilonzor-1 Filiali"
  code: string;             // e.g. "BF-01", "CH-02"
  address?: string;
  phone?: string;
  managerName?: string;
  managerId?: string;
  isMain?: boolean;
  status: 'active' | 'inactive';
  createdAt?: string;
  notes?: string;
}

export interface StockTransferItem {
  productId: string;
  productName: string;
  sku?: string;
  category?: string;
  quantity: number;
  unit: string;
  costPrice?: number;
  retailPrice?: number;
  hasSerialNumber?: boolean;
  serialNumbers?: string[];
}

export interface StockTransfer {
  id: string;
  transferNumber: string;   // e.g. "TR-1001"
  createdAt: string;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  items: StockTransferItem[];
  totalQuantity: number;
  totalAmountUZS: number;
  totalAmountUSD: number;
  sentBy: string;
  receivedBy?: string;
  status: 'completed' | 'in_transit' | 'draft' | 'cancelled';
  notes?: string;
}

// -------------------------------------------------------------
// Xavfsizlik & Audit Jurnali (Audit Log & Tarix)
// -------------------------------------------------------------
export type AuditAction = 'create' | 'update' | 'delete' | 'return' | 'payout' | 'status_change';
export type AuditEntityType = 'receipt' | 'expense' | 'purchase' | 'payroll' | 'advance' | 'order' | 'cashflow';

export interface AuditLog {
  id: string;
  timestamp: string;      // e.g. "23.10.2026, 18:55:00"
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityTitle: string;    // e.g. "Chek №CR-7271", "Xarajat: 500 000 so'm", "Prixod №INV-102", "Oylik: Alisher Qodirov"
  performedBy: {
    id: string;
    name: string;
    role: string;
    systemRole?: string;
    branchName?: string;
  };
  adminApproved: boolean; // Amal Administrator huquqi bilan bajarilganmi
  adminName?: string;     // Tasdiqlagan admin ismi
  details: string;        // Inson tushunadigan izoh / Qilingan o'zgarish
  oldValue?: string;
  newValue?: string;
  branchId?: string;
}

export interface StockAuditItem {
  productId: string;
  productName: string;
  sku?: string;
  unit: string;
  systemQty: number;
  actualQty: number;
  diffQty: number;
  costPriceUSD?: number;
  costPriceUZS?: number;
  diffAmountUSD?: number;
  diffAmountUZS?: number;
}

export interface StockAuditRecord {
  id: string;
  auditNumber: string;
  branchId: string;
  branchName: string;
  createdAt: string;
  auditorName: string;
  totalItemsChecked: number;
  shortageCount: number;
  surplusCount: number;
  totalDiffUSD: number;
  totalDiffUZS: number;
  notes?: string;
  items: StockAuditItem[];
}




