import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDays, daysBetween, fmtNum, prettyDate, today } from '../dates';
import { CATEGORIES, eligibility, HOURS_PER_DAY, LEAVE_TYPES, leaveById, PAY_LABEL, PROCEDURE_NOTE } from '../leaveTypes';
import { showAlert } from '../dialog';
import { balanceCost, store } from '../store';
import type { LeaveRequest, Profile } from '../types';
import { Button, C, Card, DateField, Field, InfoRow, ROW, s, Segmented, T } from '../ui';

export function NewRequestScreen({ me, myRequests, onDone }: { me: Profile; myRequests: LeaveRequest[]; onDone: () => void }) {
  const [typeId, setTypeId] = useState<string | null>(null);
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(today());
  const [hours, setHours] = useState('2');
  const [reason, setReason] = useState('');
  const [docs, setDocs] = useState('');
  const [busy, setBusy] = useState(false);

  const t = typeId ? leaveById(typeId) : undefined;
  const isHours = t?.unit === 'hours';
  const endDate = t?.fixedDays ? addDays(start, t.fixedDays - 1) : isHours ? start : end;
  const days = isHours ? 0 : Math.max(0, daysBetween(start, endDate));
  const h = Math.max(0, Math.min(HOURS_PER_DAY, Number(hours) || 0));
  const cost = t ? balanceCost({ typeId: t.id, days, hours: h }) : 0;

  const problem = useMemo(() => {
    if (!t) return 'اختر نوع الإجازة';
    if (!isHours && days < 1) return 'تاريخ الانتهاء قبل تاريخ البدء';
    if (isHours && (h < 1 || h > HOURS_PER_DAY)) return `عدد الساعات بين 1 و ${HOURS_PER_DAY}`;
    if (t.deductsBalance && cost > me.balanceDays + 1e-9)
      return `رصيدك (${fmtNum(me.balanceDays)} يوم) لا يكفي. يمكنك طلب إجازة اعتيادية بدون راتب.`;
    if (t.oncePerService && myRequests.some((r) => r.typeId === t.id && (r.status === 'approved' || r.status === 'pending')))
      return 'تُمنح إجازة الحج مرة واحدة فقط طوال مدة الخدمة، ولديك طلب سابق بها';
    if (t.documents && !docs.trim()) return 'اذكر الوثائق الثبوتية المرفقة';
    if (!reason.trim()) return 'اكتب سبب الإجازة';
    return null;
  }, [t, isHours, days, h, cost, me.balanceDays, myRequests, docs, reason]);

  const submit = async () => {
    if (!t || problem) return;
    setBusy(true);
    try {
      await store.submit({
        userId: me.id, userName: me.name, typeId: t.id, startDate: start, endDate,
        days, hours: isHours ? h : 0, reason: reason.trim(), documentsNote: docs.trim(),
      });
      setTypeId(null);
      setReason('');
      setDocs('');
      showAlert('تم إرسال الطلب', 'سيظهر طلبك في "طلباتي" بانتظار موافقة الإدارة.');
      onDone();
    } catch (e: any) {
      showAlert('تعذر الإرسال', e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!t) {
    return (
      <View>
        <BalanceCard me={me} />
        <T style={s.h2}>اختر نوع الإجازة</T>
        {CATEGORIES.map((cat) => (
          <View key={cat} style={{ marginBottom: 8 }}>
            <T style={{ color: C.primary, fontWeight: '700', fontSize: 14, marginBottom: 6 }}>{cat}</T>
            {LEAVE_TYPES.filter((x) => x.category === cat).map((x) => {
              const block = eligibility(x, me);
              return (
                <Pressable key={x.id} disabled={!!block} onPress={() => setTypeId(x.id)}>
                  <Card style={{ paddingVertical: 12, opacity: block ? 0.5 : 1 }}>
                    <View style={{ flexDirection: ROW, justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <T style={{ fontWeight: '700', flexShrink: 1 }}>{x.name}</T>
                      <Text style={{ color: C.muted, fontSize: 13 }}>{PAY_LABEL[x.pay]}</Text>
                    </View>
                    <T style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>{block ?? x.entitlement}</T>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View>
      <Card style={{ backgroundColor: C.primarySoft, borderColor: '#b9d9d9' }}>
        <View style={{ flexDirection: ROW, justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <T style={{ fontWeight: '800', fontSize: 18, flexShrink: 1, color: C.primaryDark }}>{t.name}</T>
          <Pressable onPress={() => setTypeId(null)} hitSlop={12}>
            <Text style={{ color: C.primary, fontWeight: '700' }}>تغيير</Text>
          </Pressable>
        </View>
        <InfoRow k="الراتب" v={PAY_LABEL[t.pay]} />
        <InfoRow k="المدة / الاستحقاق" v={t.entitlement} />
        <T style={{ fontSize: 14, color: C.ink, marginTop: 6, lineHeight: 22 }}>{t.conditions}</T>
        {t.documents ? <T style={{ fontSize: 14, color: C.primaryDark, marginTop: 6, fontWeight: '700' }}>الوثائق المطلوبة: {t.documents}</T> : null}
      </Card>

      <Card>
        {isHours ? (
          <>
            <DateField label="تاريخ المغادرة" value={start} onChange={setStart} />
            <Field label="عدد الساعات" value={hours} onChangeText={setHours} keyboardType="number-pad" maxLength={1}
              hint={`تُطرح من رصيد الإجازة الاعتيادية: كل ${HOURS_PER_DAY} ساعات = يوم واحد`} />
          </>
        ) : (
          <View style={{ flexDirection: ROW, gap: 10 }}>
            <DateField label="تاريخ البدء" value={start} onChange={(v) => { setStart(v); if (v > end) setEnd(v); }} />
            {t.fixedDays ? (
              <View style={{ flex: 1, marginBottom: 14 }}>
                <T style={s.label}>تاريخ الانتهاء</T>
                <View style={[s.input, { justifyContent: 'center', backgroundColor: C.bg }]}>
                  <T>{prettyDate(endDate)}</T>
                </View>
              </View>
            ) : (
              <DateField label="تاريخ الانتهاء" value={end} onChange={setEnd} minimumDate={start} />
            )}
          </View>
        )}

        <View style={{ backgroundColor: C.bg, borderRadius: 12, padding: 12, marginBottom: 14 }}>
          <InfoRow k="المدة المطلوبة" v={isHours ? `${h} ساعة` : `${days} يوم`} />
          {t.deductsBalance ? (
            <>
              <InfoRow k="رصيدك الحالي" v={`${fmtNum(me.balanceDays)} يوم`} />
              <InfoRow k="الرصيد بعد الموافقة" v={`${fmtNum(me.balanceDays - cost)} يوم`} />
            </>
          ) : null}
        </View>

        <Field label="سبب الإجازة" value={reason} onChangeText={setReason} multiline />
        {t.documents ? (
          <Field label="الوثائق الثبوتية المرفقة" value={docs} onChangeText={setDocs} placeholder={t.documents}
            hint="سلّم النسخة الأصلية إلى الإدارة مع الطلب" />
        ) : (
          <Field label="ملاحظات (اختياري)" value={docs} onChangeText={setDocs} />
        )}

        <T style={{ fontSize: 13, color: C.muted, marginBottom: 12, lineHeight: 20 }}>{PROCEDURE_NOTE}</T>
        {problem ? <T style={{ color: C.danger, marginBottom: 10, fontSize: 14 }}>{problem}</T> : null}
        <Button title="إرسال الطلب" onPress={submit} busy={busy} disabled={!!problem} />
      </Card>
    </View>
  );
}

export function BalanceCard({ me }: { me: Profile }) {
  const teaching = me.staffType === 'teaching';
  return (
    <Card style={{ backgroundColor: C.primary, borderColor: C.primary }}>
      <T style={{ color: '#cfe6e6', fontSize: 14 }}>{teaching ? 'تدريسي — تتمتع بالعطلة الصيفية' : 'رصيد الإجازة الاعتيادية'}</T>
      <View style={{ flexDirection: ROW, alignItems: 'baseline', gap: 6, marginTop: 2 }}>
        <Text style={{ color: '#fff', fontSize: 40, fontWeight: '800' }}>{fmtNum(me.balanceDays)}</Text>
        <Text style={{ color: '#fff', fontSize: 16 }}>يوم</Text>
      </View>
      <T style={{ color: '#cfe6e6', fontSize: 13 }}>يستحق الموظف 3 أيام شهريًا (36 يومًا سنويًا). يحدّث الرصيد مدير المركز.</T>
    </Card>
  );
}
