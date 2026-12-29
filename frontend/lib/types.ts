export type Role = "admin" | "cashier";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface ShopSettings {
  id: number;
  shopName: string;
  legalName: string | null;
  nit: string | null;
  address1: string;
  address2: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  email: string | null;
  currencyCode: string;
  currencySymbol: string;
  gstEnabled: boolean;
  gstNumber: string | null;
  panNumber: string | null;
  defaultTaxRate: number;
  loyaltyEnabled: boolean;
  pointsPerUnit: number;
  pointValue: number;
  receiptHeader: string | null;
  receiptFooter: string;
  showGst: boolean;
  autoPrintReceipt: boolean;
  usbPrinterWidth: 58 | 80;
  lowStockAlert: number;
  allowNegativeStock: boolean;
  barcodeLabelShowProductName: boolean;
  pincode: string | null;
}

export interface Product {
  id: number;
  barcode: string;
  // Links this product to an external system (e.g. an e-commerce
  // storefront) over the External Stock API — see Settings > Integrations.
  sku: string | null;
  name: string;
  category: string | null;
  hsn: string | null;
  unit: string | null;
  purchasePrice?: number;
  sellingPrice: number;
  taxRate: number;
  discountType: "percent" | "amount" | null;
  discountValue: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

// A credential for an external system to call the External Stock API.
// Never carries the plaintext key or webhook secret except right after
// creation/rotation — see Settings > Integrations.
export interface ApiKey {
  id: number;
  name: string;
  keyPrefix: string;
  canWrite: boolean;
  webhookUrl: string | null;
  webhookSecretSet: boolean;
  lastUsedAt: string | null;
  revoked: boolean;
  createdAt: string;
}

// Only present in the response right after POST/PATCH — the one moment the
// admin can see (and must copy down) the real secrets.
export interface ApiKeyWithSecrets extends ApiKey {
  apiKey?: string;
  webhookSecret?: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  loyaltyPoints: number;
  totalSpent: number;
  totalDue: number;
  creditBalance: number;
  visits: number;
  createdAt: string;
}

export interface InvoiceItem {
  id: number;
  productId: number | null;
  name: string;
  unit: string | null;
  quantity: number;
  price: number;
  purchasePrice?: number | null;
  product?: { purchasePrice: number } | null;
  taxRate: number;
  taxAmount: number;
  total: number;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  customerId: number | null;
  customerName: string;
  customerPhone: string | null;
  subtotal: number;
  discountType: "percent" | "amount" | null;
  discountValue: number;
  discountAmount: number;
  taxAmount: number;
  loyaltyDiscount: number;
  totalAmount: number;
  paymentMethod: "CASH" | "UPI" | "TRANSFER" | "CARD" | "MIXED";
  paymentBreakdown?: { method: PaymentMethod; amount: number }[] | null;
  amountPaid: number;
  changeDue: number;
  dueAmount: number;
  previousDuePaid: number;
  returnValue: number;
  creditApplied: number;
  refundValue: number;
  refundMode: "CASH" | "CREDIT" | null;
  pointsRedeemed: number;
  pointsEarned: number;
  status: "COMPLETED" | "VOIDED";
  voidedAt: string | null;
  voidReason: string | null;
  createdAt: string;
  items: InvoiceItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod = "CASH" | "UPI" | "TRANSFER" | "CARD";

export type RefundMethod = "CASH" | "UPI" | "CARD" | "DUE_ADJUST";

export interface ReturnItem {
  id: number;
  invoiceItemId: number;
  productId: number | null;
  name: string;
  quantity: number;
  refundAmount: number;
}

export interface ReturnRecord {
  id: number;
  invoiceId: number;
  customerId: number | null;
  totalRefund: number;
  refundMethod: RefundMethod;
  note: string | null;
  createdAt: string;
  items: ReturnItem[];
}
