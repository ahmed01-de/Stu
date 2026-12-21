export type Role = 'employee' | 'manager';
export type StaffType = 'admin' | 'teaching';
export type Gender = 'male' | 'female';
export type Status = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Profile {
  id: string;
  name: string;
  email?: string;
  jobTitle: string;
  unit: string; // الشعبة / الوحدة داخل المركز
  staffType: StaffType;
  gender: Gender;
  role: Role;
  balanceDays: number; // رصيد الإجازة الاعتيادية (أيام، يقبل الكسور بسبب الزمنية)
}

export interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  typeId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (= startDate للزمنية)
  days: number; // عدد الأيام، أو 0 للزمنية
  hours: number; // للزمنية فقط
  reason: string;
  documentsNote: string;
  status: Status;
  managerNote?: string;
  decidedBy?: string;
  createdAt: number;
  decidedAt?: number;
}

export type NewRequest = Omit<LeaveRequest, 'id' | 'status' | 'createdAt' | 'decidedAt' | 'decidedBy' | 'managerNote'>;

export const STATUS_LABEL: Record<Status, string> = {
  pending: 'قيد المراجعة',
  approved: 'موافق عليها',
  rejected: 'مرفوضة',
  cancelled: 'ملغاة',
};
