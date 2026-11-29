import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { describeEvent } from '@/components/device-event';
import { Card, DetailRow, ErrorState, Header, Loading, Screen, text } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { deviceName } from '@/lib/format';
import { useDeviceActivity } from '@/lib/health';
import { useDevice } from '@/lib/queries';

export default function HistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const h = useHealthText();
  const { t, f } = useI18n();
  const device = useDevice(id);
  const { data, error, isLoading, refetch, isRefetching } = useDeviceActivity(id);
  const name = device.data ? deviceName(device.data) : id;

  return (
    <Screen header={<Header title={h.history.title} back />} onRefresh={refetch} refreshing={isRefetching}>
      {isLoading ? (
        <Loading />
      ) : !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <Card>
            <Text style={text.h2}>{h.history.last30}</Text>
            <DetailRow label={h.history.reported} value={`${data.performance.reportedDays} / ${data.performance.days}`} />
            <DetailRow label={h.history.captures} value={data.performance.reportedDays ? data.performance.captures : h.common.none} />
            <DetailRow label={h.history.drops} value={data.performance.disconnections} />
            <DetailRow label={h.history.signal} value={data.performance.signalDbm === null ? h.common.none : `${data.performance.signalDbm} dBm`} last />
          </Card>
          <Card>
            <Text style={text.h2}>{h.history.schedules}</Text>
            {data.schedules.filter((s) => s.enabled).map((s) => (
              <DetailRow
                key={s.id}
                label={`${s.time} · ${s.days.length ? s.days.map((d) => t.controls.weekdays[d]).join(', ') : t.controls.everyDay}`}
                value={s.action === 'ON' ? t.controls.ruleOn : t.controls.ruleOff}
              />
            ))}
            {!data.schedules.some((s) => s.enabled) && <Text style={text.muted}>{t.home.noSchedule}</Text>}
          </Card>
          <Card>
            <Text style={text.h2}>{h.history.title}</Text>
            {data.events.map((e, i) => (
              <DetailRow key={e.id} label={f.dateTime(e.at)} value={describeEvent(h, e, name)} last={i === data.events.length - 1} />
            ))}
            {!data.events.length && <Text style={text.muted}>{h.history.empty}</Text>}
          </Card>
        </>
      )}
    </Screen>
  );
}
