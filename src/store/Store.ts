import type { LeaveRequest, NewRequest, Profile } from '../types';
import { HOURS_PER_DAY, leaveById } from '../leaveTypes';

export type Unsub = () => void;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  jobTitle: string;
  unit: string;
  staffType: Profile['staffType'];
  gender: Profile['gender'];
}

export interface Store {
  mode: 'demo' | 'firebase';
  onProfile(cb: (p: Profile | null) => void): Unsub;
  signIn(email: string, password: string): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  signOut(): Promise<void>;
  /** وضع التجربة فقط: الدخول كمستخدم تجريبي */
  demoUsers?(): Promise<Profile[]>;
  demoSignIn?(id: string): Promise<void>;

  watchMyRequests(uid: string, cb: (r: LeaveRequest[]) => void): Unsub;
  watchAllRequests(cb: (r: LeaveRequest[]) => void): Unsub;
  watchUsers(cb: (u: Profile[]) => void): Unsub;

  submit(req: NewRequest): Promise<void>;
  cancel(id: string): Promise<void>;
  decide(id: string, approve: boolean, note: string, managerId: string): Promise<void>;
  setBalance(uid: string, days: number): Promise<void>;
  setRole(uid: string, role: Profile['role']): Promise<void>;
}

/** كم يُطرح من رصيد الإجازة الاعتيادية عند الموافقة */
export function balanceCost(r: Pick<LeaveRequest, 'typeId' | 'days' | 'hours'>): number {
  const t = leaveById(r.typeId);
  if (!t?.deductsBalance) return 0;
  return t.unit === 'hours' ? r.hours / HOURS_PER_DAY : r.days;
}

export const sortNewest = (a: LeaveRequest, b: LeaveRequest) => b.createdAt - a.createdAt;
