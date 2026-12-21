// الوضع الفعلي: حسابات Firebase Authentication وبيانات مشتركة في Cloud Firestore
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {
  addDoc, collection, doc, getFirestore, onSnapshot, orderBy, query, runTransaction,
  setDoc, updateDoc, where,
} from 'firebase/firestore';
import { firebaseConfig } from '../firebaseConfig';
import type { LeaveRequest, Profile } from '../types';
import { balanceCost, sortNewest, Store } from './Store';

const app = initializeApp(firebaseConfig);
// getReactNativePersistence موجودة في نسخة react-native من الحزمة لكنها غير معرّفة في أنواع TypeScript العامة
const rnPersistence = (FirebaseAuth as any).getReactNativePersistence?.(AsyncStorage);
const auth = rnPersistence
  ? FirebaseAuth.initializeAuth(app, { persistence: rnPersistence })
  : FirebaseAuth.getAuth(app);
const db = getFirestore(app);

const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-email': 'البريد الإلكتروني غير صحيح',
  'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة',
  'auth/wrong-password': 'كلمة المرور غير صحيحة',
  'auth/user-not-found': 'لا يوجد حساب بهذا البريد',
  'auth/email-already-in-use': 'هذا البريد مسجل مسبقًا',
  'auth/weak-password': 'كلمة المرور ضعيفة (6 أحرف على الأقل)',
  'auth/network-request-failed': 'تعذر الاتصال بالإنترنت',
  'permission-denied': 'ليست لديك صلاحية لهذا الإجراء',
};

const friendly = (e: any) => new Error(AUTH_ERRORS[e?.code] ?? e?.message ?? 'حدث خطأ غير متوقع');
const wrap = async <T,>(p: Promise<T>) => {
  try {
    return await p;
  } catch (e) {
    throw friendly(e);
  }
};

const asReq = (id: string, d: any) => ({ ...d, id }) as LeaveRequest;

export const firebaseStore: Store = {
  mode: 'firebase',
  onProfile(cb) {
    let unsubDoc: (() => void) | null = null;
    const unsubAuth = FirebaseAuth.onAuthStateChanged(auth, (u) => {
      unsubDoc?.();
      unsubDoc = null;
      if (!u) return cb(null);
      unsubDoc = onSnapshot(
        doc(db, 'users', u.uid),
        (s) => cb(s.exists() ? ({ ...(s.data() as Profile), id: u.uid }) : null),
        () => cb(null),
      );
    });
    return () => {
      unsubDoc?.();
      unsubAuth();
    };
  },
  signIn: (email, password) => wrap(FirebaseAuth.signInWithEmailAndPassword(auth, email.trim(), password)).then(() => {}),
  async register(i) {
    const cred = await wrap(FirebaseAuth.createUserWithEmailAndPassword(auth, i.email.trim(), i.password));
    const p: Omit<Profile, 'id'> = {
      name: i.name, email: i.email.trim(), jobTitle: i.jobTitle, unit: i.unit,
      staffType: i.staffType, gender: i.gender, role: 'employee', balanceDays: 0,
    };
    await wrap(setDoc(doc(db, 'users', cred.user.uid), p));
  },
  signOut: () => FirebaseAuth.signOut(auth),

  watchMyRequests: (uid, cb) =>
    onSnapshot(query(collection(db, 'requests'), where('userId', '==', uid)), (s) =>
      cb(s.docs.map((d) => asReq(d.id, d.data())).sort(sortNewest)),
    ),
  watchAllRequests: (cb) =>
    onSnapshot(query(collection(db, 'requests'), orderBy('createdAt', 'desc')), (s) =>
      cb(s.docs.map((d) => asReq(d.id, d.data()))),
    ),
  watchUsers: (cb) =>
    onSnapshot(collection(db, 'users'), (s) => cb(s.docs.map((d) => ({ ...(d.data() as Profile), id: d.id })))),

  submit: (req) => wrap(addDoc(collection(db, 'requests'), { ...req, status: 'pending', createdAt: Date.now() })).then(() => {}),
  cancel: (id) => wrap(updateDoc(doc(db, 'requests', id), { status: 'cancelled' })),
  decide: (id, approve, note, managerId) =>
    wrap(
      runTransaction(db, async (tx) => {
        const rRef = doc(db, 'requests', id);
        const rSnap = await tx.get(rRef);
        if (!rSnap.exists()) throw new Error('الطلب غير موجود');
        const r = asReq(id, rSnap.data());
        if (r.status !== 'pending') throw new Error('هذا الطلب لم يعد قيد المراجعة');
        const uRef = doc(db, 'users', r.userId);
        const uSnap = await tx.get(uRef);
        const cost = approve ? balanceCost(r) : 0;
        const bal = (uSnap.data()?.balanceDays as number) ?? 0;
        if (cost > bal + 1e-9) throw new Error('رصيد الموظف لا يكفي لهذه الإجازة');
        tx.update(rRef, {
          status: approve ? 'approved' : 'rejected',
          managerNote: note, decidedBy: managerId, decidedAt: Date.now(),
        });
        if (cost > 0) tx.update(uRef, { balanceDays: Math.round((bal - cost) * 100) / 100 });
      }),
    ),
  setBalance: (uid, days) => wrap(updateDoc(doc(db, 'users', uid), { balanceDays: days })),
  setRole: (uid, role) => wrap(updateDoc(doc(db, 'users', uid), { role })),
};
