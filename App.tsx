import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, I18nManager, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DialogHost } from './src/dialog';
import { LoginScreen } from './src/screens/LoginScreen';
import { NewRequestScreen } from './src/screens/NewRequestScreen';
import { EmployeesScreen, GuideScreen, ManagerRequestsScreen, MyRequestsScreen } from './src/screens/RequestScreens';
import { store } from './src/store';
import type { LeaveRequest, Profile } from './src/types';
import { C, ROW, T } from './src/ui';

// التطبيق عربي بالكامل: تفعيل اتجاه اليمين لليسار (يسري بعد إعادة تشغيل التطبيق أول مرة)
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

type Tab = 'mine' | 'new' | 'guide' | 'inbox' | 'staff';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Root />
      <DialogHost />
    </SafeAreaProvider>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const [me, setMe] = useState<Profile | null | undefined>(undefined);
  useEffect(() => store.onProfile(setMe), []);

  if (me === undefined)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primary }}>
        <ActivityIndicator color="#fff" size="large" />
      </View>
    );
  return (
    <View style={{ flex: 1, backgroundColor: C.primary, paddingTop: insets.top }}>
      {me ? <Home me={me} /> : <LoginScreen />}
    </View>
  );
}

function Home({ me }: { me: Profile }) {
  const insets = useSafeAreaInsets();
  const manager = me.role === 'manager';
  const [tab, setTab] = useState<Tab>(manager ? 'inbox' : 'mine');
  const [mine, setMine] = useState<LeaveRequest[]>([]);
  const [all, setAll] = useState<LeaveRequest[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);

  useEffect(() => store.watchMyRequests(me.id, setMine), [me.id]);
  useEffect(() => {
    if (!manager) return;
    const a = store.watchAllRequests(setAll);
    const b = store.watchUsers(setUsers);
    return () => {
      a();
      b();
    };
  }, [manager]);
  useEffect(() => {
    if (!manager && (tab === 'inbox' || tab === 'staff')) setTab('mine');
  }, [manager, tab]);

  const pending = all.filter((r) => r.status === 'pending').length;
  const tabs: { id: Tab; label: string; badge?: number }[] = manager
    ? [
        { id: 'inbox', label: 'الطلبات', badge: pending },
        { id: 'staff', label: 'الموظفون' },
        { id: 'new', label: 'طلب إجازة' },
        { id: 'mine', label: 'طلباتي' },
      ]
    : [
        { id: 'mine', label: 'طلباتي' },
        { id: 'new', label: 'طلب إجازة' },
        { id: 'guide', label: 'الدليل' },
      ];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: C.primary, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, flexDirection: ROW, justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexShrink: 1 }}>
          <T style={{ color: '#fff', fontSize: 19, fontWeight: '800' }}>{me.name}</T>
          <T style={{ color: '#cfe6e6', fontSize: 13 }}>
            {manager ? 'مدير' : me.jobTitle} · مركز الحاسبة الإلكترونية{store.mode === 'demo' ? ' · وضع التجربة' : ''}
          </T>
        </View>
        <Pressable onPress={() => store.signOut()} hitSlop={10} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.14)' }}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>خروج</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {tab === 'mine' && <MyRequestsScreen requests={mine} />}
        {tab === 'new' && <NewRequestScreen me={me} myRequests={mine} onDone={() => setTab('mine')} />}
        {tab === 'guide' && <GuideScreen />}
        {tab === 'inbox' && <ManagerRequestsScreen me={me} requests={all} users={users} />}
        {tab === 'staff' && <EmployeesScreen me={me} users={users} requests={all} />}
      </ScrollView>

      <View style={{ flexDirection: ROW, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingBottom: Math.max(insets.bottom, 8), paddingTop: 6 }}>
        {tabs.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
              <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: on ? C.primary : 'transparent', marginBottom: 6 }} />
              <Text style={{ color: on ? C.primary : C.muted, fontWeight: on ? '800' : '600', fontSize: 14 }}>
                {t.label}
                {t.badge ? ` (${t.badge})` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
