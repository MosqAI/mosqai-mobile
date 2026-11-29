import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { describeEvent } from '@/components/device-event';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/icon';
import { Card, EmptyState, ErrorState, Header, Loading, Screen, text } from '@/components/ui';
import { fmt, useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { useMarkRead, useNotifications, type AppNotification } from '@/lib/health';
import { colors, space } from '@/lib/theme';

const ICON: Record<AppNotification['kind'], IconName> = {
  POWER: 'power',
  MODE: 'sliders',
  CONNECTIVITY: 'wifi',
  SCHEDULE: 'clock',
  CAPTURES: 'target',
  FOLLOW_UP: 'calendar',
  CHECK_IN: 'check-circle',
};

export default function NotificationsScreen() {
  const h = useHealthText();
  const { f } = useI18n();
  const { data, error, isLoading, refetch, isRefetching } = useNotifications();
  const { mutate: markRead } = useMarkRead();
  // Read on leaving, so what was new is still highlighted while looking at it.
  useFocusEffect(useCallback(() => () => markRead(), [markRead]));

  const title = (n: AppNotification) =>
    n.kind === 'CAPTURES' || n.kind === 'FOLLOW_UP' || n.kind === 'CHECK_IN'
      ? fmt(h.notifications[n.kind], { name: n.subject, value: n.value })
      : describeEvent(h, n, n.subject);
  const go = (n: AppNotification) => {
    if (n.kind === 'CHECK_IN') router.push('/health/check-in');
    else if (n.kind === 'FOLLOW_UP') router.push(`/health/reports/${n.target}`);
    else if (n.kind === 'CAPTURES') router.push(`/devices/${n.target}/captures`);
    else router.push(`/devices/${n.target}/history`);
  };

  return (
    <Screen header={<Header title={h.notifications.title} back />} onRefresh={refetch} refreshing={isRefetching}>
      {isLoading ? (
        <Loading />
      ) : !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.items.length ? (
        <EmptyState icon="bell" title={h.notifications.empty} text={h.notifications.emptyText} />
      ) : (
        <Card style={{ paddingVertical: 0 }}>
          {data.items.map((n, i) => (
            <Pressable key={n.id} accessibilityRole="button" onPress={() => go(n)} style={[styles.row, i < data.items.length - 1 && styles.divider]}>
              <Icon name={ICON[n.kind]} color={n.read ? colors.textFaint : colors.brand} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={n.read ? text.muted : text.body}>{title(n)}</Text>
                <Text style={text.faint}>{f.dateTime(n.at)}</Text>
              </View>
            </Pressable>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3) },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
});
