// نافذة تنبيه/تأكيد تعمل على iOS و Android والويب (Alert لا يعمل على الويب)
import React, { useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, Text, View } from 'react-native';
import { C, ROW, T } from './ui';

type Btn = { text: string; style?: 'cancel' | 'destructive' | 'default'; onPress?: () => void };
type D = { title: string; message?: string; buttons: Btn[] };

let push: ((d: D | null) => void) | null = null;

export function showAlert(title: string, message?: string, buttons?: Btn[]) {
  const b = buttons?.length ? buttons : [{ text: 'حسنًا' }];
  if (Platform.OS !== 'web') return Alert.alert(title, message, b);
  push?.({ title, message, buttons: b });
}

export function DialogHost() {
  const [d, setD] = useState<D | null>(null);
  useEffect(() => {
    push = setD;
    return () => {
      push = null;
    };
  }, []);
  if (!d) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => setD(null)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 20, width: '100%', maxWidth: 380 }}>
          <T style={{ fontSize: 18, fontWeight: '800', marginBottom: 6 }}>{d.title}</T>
          {d.message ? <T style={{ color: C.muted, fontSize: 15, lineHeight: 22, marginBottom: 16 }}>{d.message}</T> : null}
          <View style={{ flexDirection: ROW, gap: 10 }}>
            {d.buttons.map((b, i) => (
              <Pressable
                key={i}
                onPress={() => {
                  setD(null);
                  b.onPress?.();
                }}
                style={{
                  flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: b.style === 'cancel' ? C.bg : b.style === 'destructive' ? C.danger : C.primary,
                }}
              >
                <Text style={{ color: b.style === 'cancel' ? C.ink : '#fff', fontWeight: '700', fontSize: 15 }}>{b.text}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
