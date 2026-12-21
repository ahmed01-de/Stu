import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { store } from '../store';
import type { Profile } from '../types';
import { Button, C, Card, Field, ROW, s, Segmented, T } from '../ui';

export function Brand() {
  return (
    <View style={{ backgroundColor: C.primary, paddingTop: 28, paddingBottom: 30, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 14, alignSelf: 'flex-end' }}>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>إج</Text>
      </View>
      <T style={{ color: '#fff', fontSize: 26, fontWeight: '800' }}>إجازات الموظفين</T>
      <T style={{ color: '#cfe6e6', fontSize: 15, marginTop: 4 }}>مركز الحاسبة الإلكترونية — الجامعة التقنية الجنوبية</T>
    </View>
  );
}

export function LoginScreen() {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <Brand />
        <View style={{ padding: 16 }}>{store.mode === 'demo' ? <DemoLogin /> : <AccountLogin />}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function DemoLogin() {
  const [users, setUsers] = useState<Profile[]>([]);
  useEffect(() => {
    store.demoUsers?.().then(setUsers);
  }, []);
  return (
    <>
      <Card style={{ backgroundColor: '#fdf1d6', borderColor: '#f0d58f' }}>
        <T style={{ fontWeight: '700', color: '#6b4a00' }}>وضع التجربة</T>
        <T style={{ fontSize: 14, color: '#6b4a00', marginTop: 4 }}>
          البيانات محفوظة على هذا الجهاز فقط. اربط التطبيق بـ Firebase ليعمل لجميع الموظفين (راجع ملف README).
        </T>
      </Card>
      <T style={[s.h2, { marginTop: 8 }]}>اختر مستخدمًا للتجربة</T>
      {users.map((u) => (
        <Pressable key={u.id} onPress={() => store.demoSignIn?.(u.id)}>
          <Card>
            <View style={{ flexDirection: ROW, justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexShrink: 1 }}>
                <T style={{ fontWeight: '700' }}>{u.name}</T>
                <T style={{ color: C.muted, fontSize: 14 }}>{u.jobTitle} · {u.unit}</T>
              </View>
              <Text style={{ color: u.role === 'manager' ? C.accent : C.primary, fontWeight: '700' }}>
                {u.role === 'manager' ? 'مدير' : 'موظف'}
              </Text>
            </View>
          </Card>
        </Pressable>
      ))}
    </>
  );
}

function AccountLogin() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [f, setF] = useState({ name: '', email: '', password: '', jobTitle: '', unit: '', staffType: 'admin' as 'admin' | 'teaching', gender: 'male' as 'male' | 'female' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  const go = async () => {
    setErr('');
    if (!f.email || !f.password) return setErr('أدخل البريد الإلكتروني وكلمة المرور');
    if (mode === 'up' && (!f.name.trim() || !f.jobTitle.trim() || !f.unit.trim())) return setErr('أكمل جميع الحقول');
    setBusy(true);
    try {
      if (mode === 'in') await store.signIn(f.email, f.password);
      else await store.register(f);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <Segmented value={mode} onChange={setMode} options={[{ value: 'in', label: 'تسجيل الدخول' }, { value: 'up', label: 'حساب جديد' }]} />
      {mode === 'up' && (
        <>
          <Field label="الاسم الكامل" value={f.name} onChangeText={set('name')} />
          <Field label="العنوان الوظيفي" value={f.jobTitle} onChangeText={set('jobTitle')} placeholder="مثال: مبرمج، مهندس، فني" />
          <Field label="الشعبة / الوحدة" value={f.unit} onChangeText={set('unit')} placeholder="مثال: شعبة الشبكات" />
          <Segmented label="صفة الموظف" value={f.staffType} onChange={set('staffType')} options={[{ value: 'admin', label: 'إداري / فني' }, { value: 'teaching', label: 'تدريسي' }]} />
          <Segmented label="الجنس" value={f.gender} onChange={set('gender')} options={[{ value: 'male', label: 'ذكر' }, { value: 'female', label: 'أنثى' }]} />
        </>
      )}
      <Field label="البريد الإلكتروني" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={{ textAlign: 'left', writingDirection: 'ltr' }} />
      <Field label="كلمة المرور" value={f.password} onChangeText={set('password')} secureTextEntry style={{ textAlign: 'left', writingDirection: 'ltr' }} />
      {err ? <T style={{ color: C.danger, marginBottom: 10 }}>{err}</T> : null}
      <Button title={mode === 'in' ? 'دخول' : 'إنشاء الحساب'} onPress={go} busy={busy} />
    </Card>
  );
}
