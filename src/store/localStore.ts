// وضع التجربة: البيانات محفوظة على الجهاز نفسه فقط، لتجربة التطبيق دون خادم
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LeaveRequest, Profile } from '../types';
import { balanceCost, sortNewest, Store } from './Store';

const KEY = 'ecc-leave-demo-v1';

interface Data {
  users: Profile[];
  requests: LeaveRequest[];
  current: string | null;
}

const seed = (): Data => ({
  current: null,
  users: [
    { id: 'u1', name: 'أحمد كاظم', jobTitle: 'مبرمج', unit: 'شعبة البرمجيات', staffType: 'admin', gender: 'male', role: 'employee', balanceDays: 24 },
    { id: 'u2', name: 'زينب علي', jobTitle: 'مدرس مساعد', unit: 'شعبة الشبكات', staffType: 'teaching', gender: 'female', role: 'employee', balanceDays: 0 },
    { id: 'u3', name: 'مصطفى جاسم', jobTitle: 'فني صيانة', unit: 'شعبة الصيانة', staffType: 'admin', gender: 'male', role: 'employee', balanceDays: 9.5 },
    { id: 'm1', name: 'مدير المركز', jobTitle: 'مدير مركز الحاسبة الإلكترونية', unit: 'الإدارة', staffType: 'admin', gender: 'male', role: 'manager', balanceDays: 30 },
  ],
  requests: [],
});

let data: Data | null = null;
const listeners = new Set<() => void>();

async function load(): Promise<Data> {
  if (data) return data;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    data = raw ? JSON.parse(raw) : seed();
  } catch {
    data = seed();
  }
  return data!;
}

async function save(mut: (d: Data) => void) {
  const d = await load();
  mut(d);
  listeners.forEach((l) => l());
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
}

function watch<T>(pick: (d: Data) => T, cb: (v: T) => void) {
  const fire = () => data && cb(pick(data));
  listeners.add(fire);
  load().then(fire);
  return () => {
    listeners.delete(fire);
  };
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const localStore: Store = {
  mode: 'demo',
  onProfile: (cb) => watch((d) => d.users.find((u) => u.id === d.current) ?? null, cb),
  async signIn() {
    throw new Error('في وضع التجربة اختر أحد المستخدمين التجريبيين');
  },
  async register(i) {
    const id = uid();
    await save((d) => {
      d.users.push({ id, name: i.name, email: i.email, jobTitle: i.jobTitle, unit: i.unit, staffType: i.staffType, gender: i.gender, role: 'employee', balanceDays: 0 });
      d.current = id;
    });
  },
  signOut: () => save((d) => void (d.current = null)),
  demoUsers: async () => (await load()).users,
  demoSignIn: (id) => save((d) => void (d.current = id)),

  watchMyRequests: (u, cb) => watch((d) => d.requests.filter((r) => r.userId === u).sort(sortNewest), cb),
  watchAllRequests: (cb) => watch((d) => [...d.requests].sort(sortNewest), cb),
  watchUsers: (cb) => watch((d) => [...d.users], cb),

  submit: (req) => save((d) => void d.requests.push({ ...req, id: uid(), status: 'pending', createdAt: Date.now() })),
  cancel: (id) =>
    save((d) => {
      const r = d.requests.find((x) => x.id === id);
      if (r && r.status === 'pending') r.status = 'cancelled';
    }),
  async decide(id, approve, note, managerId) {
    const d = await load();
    const r = d.requests.find((x) => x.id === id);
    if (!r || r.status !== 'pending') throw new Error('هذا الطلب لم يعد قيد المراجعة');
    const u = d.users.find((x) => x.id === r.userId);
    const cost = approve ? balanceCost(r) : 0;
    if (u && cost > u.balanceDays + 1e-9) throw new Error('رصيد الموظف لا يكفي لهذه الإجازة');
    await save(() => {
      r.status = approve ? 'approved' : 'rejected';
      r.managerNote = note;
      r.decidedBy = managerId;
      r.decidedAt = Date.now();
      if (u) u.balanceDays = Math.round((u.balanceDays - cost) * 100) / 100;
    });
  },
  setBalance: (id, days) =>
    save((d) => {
      const u = d.users.find((x) => x.id === id);
      if (u) u.balanceDays = days;
    }),
  setRole: (id, role) =>
    save((d) => {
      const u = d.users.find((x) => x.id === id);
      if (u) u.role = role;
    }),
};
