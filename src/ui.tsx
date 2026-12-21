import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
  ActivityIndicator, I18nManager, Platform, Pressable, StyleSheet, Text, TextInput, TextStyle, View, ViewStyle,
} from 'react-native';
import { fromISO, prettyDate, toISO } from './dates';
import type { Status } from './types';
import { STATUS_LABEL } from './types';

export const C = {
  primary: '#0b5d63',
  primaryDark: '#073f43',
  primarySoft: '#e3f0f0',
  bg: '#f4f6f6',
  card: '#ffffff',
  ink: '#14191a',
  muted: '#5d6a6b',
  line: '#dde3e3',
  accent: '#e0a31a',
  danger: '#b3261e',
  ok: '#1f7a3a',
};

// يعمل التخطيط صحيحًا سواء كان النظام بوضع RTL أم لا
export const RTL = I18nManager.isRTL;
export const ROW: ViewStyle['flexDirection'] = RTL ? 'row' : 'row-reverse';
export const TA: TextStyle['textAlign'] = RTL ? 'left' : 'right';

export const STATUS_COLOR: Record<Status, { bg: string; fg: string }> = {
  pending: { bg: '#fdf1d6', fg: '#7a5300' },
  approved: { bg: '#dcf1e2', fg: C.ok },
  rejected: { bg: '#f9dedc', fg: C.danger },
  cancelled: { bg: '#eceff0', fg: C.muted },
};

export const T = ({ style, ...p }: React.ComponentProps<typeof Text>) => (
  <Text {...p} style={[{ color: C.ink, fontSize: 16, textAlign: TA, writingDirection: 'rtl' }, style]} />
);

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);

export function Button({
  title, onPress, kind = 'primary', busy, disabled, style,
}: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'ok'; busy?: boolean; disabled?: boolean; style?: ViewStyle;
}) {
  const bg = { primary: C.primary, ghost: 'transparent', danger: C.danger, ok: C.ok }[kind];
  const fg = kind === 'ghost' ? C.primary : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        kind === 'ghost' && { borderWidth: 1, borderColor: C.primary },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({
  label, hint, ...p
}: React.ComponentProps<typeof TextInput> & { label: string; hint?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <T style={s.label}>{label}</T>
      <TextInput
        placeholderTextColor="#98a3a4"
        {...p}
        style={[s.input, p.multiline && { minHeight: 84, textAlignVertical: 'top' }, p.style]}
      />
      {hint ? <T style={s.hint}>{hint}</T> : null}
    </View>
  );
}

export function Segmented<V extends string>({
  label, value, options, onChange,
}: { label?: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <T style={s.label}>{label}</T> : null}
      <View style={[s.seg, { flexDirection: ROW }]}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, on && { backgroundColor: C.primary }]}>
              <Text style={{ color: on ? '#fff' : C.ink, fontWeight: on ? '700' : '500', fontSize: 15 }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const StatusBadge = ({ status }: { status: Status }) => (
  <View style={[s.badge, { backgroundColor: STATUS_COLOR[status].bg }]}>
    <Text style={{ color: STATUS_COLOR[status].fg, fontWeight: '700', fontSize: 13 }}>{STATUS_LABEL[status]}</Text>
  </View>
);

export function DateField({
  label, value, onChange, minimumDate,
}: { label: string; value: string; onChange: (v: string) => void; minimumDate?: string }) {
  const [open, setOpen] = useState(false);
  const min = minimumDate ? fromISO(minimumDate) : undefined;
  const press = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: fromISO(value),
        mode: 'date',
        minimumDate: min,
        onChange: (e, d) => e.type === 'set' && d && onChange(toISO(d)),
      });
    } else setOpen((o) => !o);
  };
  if (Platform.OS === 'web') {
    // على الويب: حقل التاريخ الأصلي في المتصفح
    return (
      <View style={{ marginBottom: 14, flex: 1 }}>
        <T style={s.label}>{label}</T>
        {React.createElement('input', {
          type: 'date',
          value,
          min: minimumDate,
          onChange: (e: any) => e.target.value && onChange(e.target.value),
          style: {
            minHeight: 48, border: `1px solid ${C.line}`, borderRadius: 12, padding: '0 12px',
            fontSize: 16, color: C.ink, background: '#fff', fontFamily: 'inherit', boxSizing: 'border-box', width: '100%',
          },
        })}
      </View>
    );
  }
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      <T style={s.label}>{label}</T>
      <Pressable onPress={press} style={[s.input, { justifyContent: 'center' }]}>
        <T>{prettyDate(value)}</T>
      </Pressable>
      {open && Platform.OS === 'ios' ? (
        <View style={s.iosPicker}>
          <DateTimePicker
            value={fromISO(value)}
            mode="date"
            display="inline"
            locale="ar-IQ"
            minimumDate={min}
            accentColor={C.primary}
            onChange={(_, d) => d && onChange(toISO(d))}
          />
          <Button title="تم" onPress={() => setOpen(false)} />
        </View>
      ) : null}
    </View>
  );
}

export const InfoRow = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: ROW, justifyContent: 'space-between', paddingVertical: 6, gap: 12 }}>
    <T style={{ color: C.muted, fontSize: 14 }}>{k}</T>
    <T style={{ fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{v}</T>
  </View>
);

export const Empty = ({ text }: { text: string }) => (
  <View style={{ padding: 32, alignItems: 'center' }}>
    <Text style={{ color: C.muted, fontSize: 15, textAlign: 'center' }}>{text}</Text>
  </View>
);

export const s = StyleSheet.create({
  card: {
    backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth, borderColor: C.line,
  },
  btn: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, color: C.muted, marginBottom: 6, fontWeight: '600' },
  hint: { fontSize: 13, color: C.muted, marginTop: 4 },
  input: {
    minHeight: 48, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: '#fff',
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: C.ink, textAlign: TA, writingDirection: 'rtl',
  },
  seg: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 3, gap: 3 },
  segItem: { flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  iosPicker: { backgroundColor: '#fff', borderRadius: 12, marginTop: 8, padding: 8, borderWidth: 1, borderColor: C.line },
  h1: { fontSize: 24, fontWeight: '800' },
  h2: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
});
