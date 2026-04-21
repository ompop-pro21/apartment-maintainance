export type UserRole = 'admin' | 'resident';

export interface Flat {
  id: string;
  flat_number: string;
  owner_id: string | null;
  owner_name: string;
  phone: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  flat_id: string;
  month: number;
  year: number;
  base_amount: number;
  penalty_amount: number;
  status: 'Pending' | 'Paid' | 'Overdue' | 'Pending_Cash_Approval';
  due_date: string;
  late_fee_applied_month: string | null;
  created_at: string;
  flats?: Flat;
}

export interface Transaction {
  id: string;
  invoice_id: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  timestamp: string;
  method: 'Razorpay' | 'Cash';
  receipt_token: string;
  amount: number;
  invoices?: Invoice & { flats?: Flat };
}

export interface Expense {
  id: string;
  admin_id: string | null;
  category: string;
  amount: number;
  description: string | null;
  bill_file_url: string | null;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: string | null;
  target_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  timestamp: string;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  invoiceId: string;
}
