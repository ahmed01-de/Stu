import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { fmtNum, prettyDate, toISO } from '../dates';
import { CATEGORIES, LEAVE_TYPES, leaveById, PAY_LABEL, PROCEDURE_NOTE } from '../leaveTypes';
import { showAlert } from '../dialog';
import { balanceCost, store } from '../store';
import type { LeaveRequest, Profile } from '../types';
import { Button, C, Card, Empty, Field, InfoRow, ROW, s, Segmented, StatusBadge, T, TA } from '../ui';

const period = (r: LeaveRequest) =>
  r.hours > 0
    ? `${prettyDate(r.startDate)} — ${r.hours} ساعة`
    : r.startDate === r.endDate
      ? `${prettyDate(r.startDate)} (يوم واحد)`
      : `${prettyDate(r.startDate)} ← ${prettyDate(r.endDate)} (${r.days} يوم)`;

function RequestCard({ r, showName, children }: { r: LeaveRequest; showName?: boolean; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const t = leaveById(r.typeId);
  return (
    <Pressable onPress={() => setOpen((o) => !o)}>
      <Card>
        <View style={{ flexDirection: ROW, justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flexShrink: 1 }}>
            {showName ? <T style={{ fontWeight: '800' }}>{r.userName}</T> : null}
            <T style={{ fontWeight: showName ? '500' : '700', color: showName ? C.primary : C.ink }}>{t?.name ?? r.typeId}</T>
          </View>
          <StatusBadge status={r.status} />
        </View>
        <T style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>{period(r)}</T>
        {open || children ? (
          <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 }}>
            {t ? <InfoRow k="الراتب" v={PAY_LABEL[t.pay]} /> : null}
            <InfoRow k="السبب" v={r.reason} />
            {r.documentsNote ? <InfoRow k={t?.documents ? 'الوثائق' : 'ملاحظات'} v={r.documentsNote} /> : null}
            <InfoRow k="تاريخ التقديم" v={prettyDate(toISO(new Date(r.createdAt)))} />
            {r.managerNote ? <InfoRow k="ملاحظة الإدارة" v={r.managerNote} /> : null}
          </View>
        ) : null}
        {children}
      </Card>
    </Pressable>
  );
}

export function MyRequestsScreen({ requests }: { requests: LeaveRequest[] }) {
  if (!requests.length) return <Empty text={'لم تقدّم أي طلب إجازة بعد.\nاستخدم "طلب إجازة" لتقديم طلبك الأول.'} />;
  return (
    <View>
      <T style={s.h2}>طلباتي ({requests.length})</T>
      {requests.map((r) => (
        <RequestCard key={r.id} r={r}>
          {r.status === 'pending' ? (
            <Button
              title="إلغاء الطلب"
              kind="ghost"
              style={{ marginTop: 10 }}
              onPress={() =>
                showAlert('إلغاء الطلب', 'هل تريد إلغاء طلب الإجازة هذا؟', [
                  { text: 'تراجع', style: 'cancel' },
                  { text: 'إلغاء الطلب', style: 'destructive', onPress: () => store.cancel(r.id).catch((e) => showAlert('خطأ', e.message)) },
                ])
              }
            />
          ) : null}
        </RequestCard>
      ))}
    </View>
  );
}

export function ManagerRequestsScreen({ me, requests, users }: { me: Profile; requests: LeaveRequest[]; users: Profile[] }) {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const list = filter === 'pending' ? requests.filter((r) => r.status === 'pending') : requests;
  const pending = requests.filter((r) => r.status === 'pending').length;
  return (
    <View>
      <Segmented value={filter} onChange={setFilter} options={[{ value: 'pending', label: `بانتظار القرار (${pending})` }, { value: 'all', label: 'كل الطلبات' }]} />
      {!list.length ? <Empty text={filter === 'pending' ? 'لا توجد طلبات بانتظار القرار' : 'لا توجد طلبات'} /> : null}
      {list.map((r) => (
        <RequestCard key={r.id} r={r} showName>
          {r.status === 'pending' ? <Decide r={r} me={me} user={users.find((u) => u.id === r.userId)} /> : null}
        </RequestCard>
      ))}
    </View>
  );
}

function Decide({ r, me, user }: { r: LeaveRequest; me: Profile; user?: Profile }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'' | 'ok' | 'no'>('');
  const cost = balanceCost(r);
  const short = !!user && cost > user.balanceDays + 1e-9;
  const act = async (approve: boolean) => {
    setBusy(approve ? 'ok' : 'no');
    try {
      await store.decide(r.id, approve, note.trim(), me.id);
    } catch (e: any) {
      showAlert('تعذر الحفظ', e.message);
    } finally {
      setBusy('');
    }
  };
  return (
    <View style={{ marginTop: 10 }}>
      {cost > 0 && user ? (
        <T style={{ fontSize: 14, color: short ? C.danger : C.muted, marginBottom: 8 }}>
          رصيد الموظف {fmtNum(user.balanceDays)} يوم، وتُطرح {fmtNum(cost)} يوم عند الموافقة{short ? ' — الرصيد لا يكفي' : ''}
        </T>
      ) : null}
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="ملاحظة للموظف (اختياري)"
        placeholderTextColor="#98a3a4"
        style={[s.input, { marginBottom: 10 }]}
      />
      <View style={{ flexDirection: ROW, gap: 10 }}>
        <Button title="موافقة" kind="ok" style={{ flex: 1 }} busy={busy === 'ok'} disabled={!!busy || short} onPress={() => act(true)} />
        <Button title="رفض" kind="danger" style={{ flex: 1 }} busy={busy === 'no'} disabled={!!busy} onPress={() => act(false)} />
      </View>
    </View>
  );
}

export function EmployeesScreen({ me, users, requests }: { me: Profile; users: Profile[]; requests: LeaveRequest[] }) {
  const sorted = [...users].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  return (
    <View>
      <T style={s.h2}>الموظفون ({users.length})</T>
      {sorted.map((u) => (
        <EmployeeCard key={u.id} u={u} isMe={u.id === me.id} taken={requests.filter((r) => r.userId === u.id && r.status === 'approved').length} />
      ))}
    </View>
  );
}

function EmployeeCard({ u, isMe, taken }: { u: Profile; isMe: boolean; taken: number }) {
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(String(u.balanceDays));
  const saveBal = async () => {
    const n = Number(val.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0) return showAlert('قيمة غير صحيحة', 'أدخل عدد أيام صحيحًا');
    try {
      await store.setBalance(u.id, Math.round(n * 100) / 100);
      setEdit(false);
    } catch (e: any) {
      showAlert('خطأ', e.message);
    }
  };
  const toggleRole = () => {
    const next = u.role === 'manager' ? 'employee' : 'manager';
    showAlert('تغيير الصلاحية', next === 'manager' ? `منح ${u.name} صلاحية مدير (مراجعة الطلبات وتعديل الأرصدة)؟` : `سحب صلاحية المدير من ${u.name}؟`, [
      { text: 'تراجع', style: 'cancel' },
      { text: 'تأكيد', onPress: () => store.setRole(u.id, next).catch((e) => showAlert('خطأ', e.message)) },
    ]);
  };
  return (
    <Card>
      <View style={{ flexDirection: ROW, justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flexShrink: 1 }}>
          <T style={{ fontWeight: '700' }}>{u.name}{isMe ? ' (أنت)' : ''}</T>
          <T style={{ color: C.muted, fontSize: 14 }}>{u.jobTitle} · {u.unit}</T>
          <T style={{ color: C.muted, fontSize: 13 }}>
            {u.staffType === 'teaching' ? 'تدريسي' : 'إداري / فني'} · {u.role === 'manager' ? 'مدير' : 'موظف'} · إجازات موافق عليها: {taken}
          </T>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: C.primary }}>{fmtNum(u.balanceDays)}</Text>
          <Text style={{ fontSize: 12, color: C.muted }}>يوم رصيد</Text>
        </View>
      </View>
      {edit ? (
        <View style={{ marginTop: 10 }}>
          <Field label="رصيد الإجازة الاعتيادية (أيام)" value={val} onChangeText={setVal} keyboardType="decimal-pad" />
          <View style={{ flexDirection: ROW, gap: 10 }}>
            <Button title="حفظ" style={{ flex: 1 }} onPress={saveBal} />
            <Button title="إلغاء" kind="ghost" style={{ flex: 1 }} onPress={() => { setVal(String(u.balanceDays)); setEdit(false); }} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: ROW, gap: 10, marginTop: 10 }}>
          <Button title="تعديل الرصيد" kind="ghost" style={{ flex: 1, minHeight: 42 }} onPress={() => setEdit(true)} />
          {!isMe ? <Button title={u.role === 'manager' ? 'سحب صلاحية المدير' : 'جعله مديرًا'} kind="ghost" style={{ flex: 1, minHeight: 42 }} onPress={toggleRole} /> : null}
        </View>
      )}
    </Card>
  );
}

export function GuideScreen() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <View>
      <T style={s.h2}>دليل أنواع الإجازات</T>
      <T style={{ fontSize: 14, color: C.muted, marginBottom: 12, lineHeight: 21 }}>
        وفق قانون الخدمة المدنية رقم (24) لسنة 1960 المعدل وقانون الخدمة الجامعية رقم (23) لسنة 2008 المعدل.
      </T>
      {CATEGORIES.map((cat) => (
        <View key={cat} style={{ marginBottom: 8 }}>
          <T style={{ color: C.primary, fontWeight: '800', marginBottom: 6 }}>{cat}</T>
          {LEAVE_TYPES.filter((t) => t.category === cat).map((t) => (
            <Pressable key={t.id} onPress={() => setOpen(open === t.id ? null : t.id)}>
              <Card style={{ paddingVertical: 12 }}>
                <View style={{ flexDirection: ROW, justifyContent: 'space-between', gap: 8 }}>
                  <T style={{ fontWeight: '700', flexShrink: 1 }}>{t.name}</T>
                  <Text style={{ color: C.muted }}>{open === t.id ? '−' : '+'}</Text>
                </View>
                {open === t.id ? (
                  <View style={{ marginTop: 6 }}>
                    <InfoRow k="الراتب" v={PAY_LABEL[t.pay]} />
                    <InfoRow k="المدة" v={t.entitlement} />
                    <T style={{ fontSize: 14, lineHeight: 22, marginTop: 4 }}>{t.conditions}</T>
                    {t.documents ? <T style={{ fontSize: 14, marginTop: 4, fontWeight: '700', color: C.primaryDark }}>الوثائق: {t.documents}</T> : null}
                  </View>
                ) : null}
              </Card>
            </Pressable>
          ))}
        </View>
      ))}
      <Card style={{ backgroundColor: '#fdf1d6', borderColor: '#f0d58f' }}>
        <T style={{ fontWeight: '700', color: '#6b4a00', marginBottom: 4 }}>ملاحظة إجرائية مهمة</T>
        <T style={{ fontSize: 14, color: '#6b4a00', lineHeight: 22, textAlign: TA }}>{PROCEDURE_NOTE}</T>
      </Card>
    </View>
  );
}

