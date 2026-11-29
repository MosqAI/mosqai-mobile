import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { classificationTone, HealthLanguageNote, SafetyBar } from '@/components/health';
import { Badge, Button, Card, EmptyState, ErrorState, Header, Loading, Row, Screen, text } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { useHealthReports, useHousehold } from '@/lib/health';
import { colors, space } from '@/lib/theme';

export default function HealthScreen() {
  const h = useHealthText();
  const { f } = useI18n();
  const home = useHousehold();
  const reports = useHealthReports();
  const household = home.data?.household;
  const now = new Date().toISOString();

  return (
    <Screen
      tab
      header={<Header />}
      refreshing={home.isRefetching}
      onRefresh={() => {
        void home.refetch();
        void reports.refetch();
      }}
    >
      <Text style={text.h1}>{h.hub.title}</Text>
      <SafetyBar />
      <HealthLanguageNote />

      {home.isLoading ? (
        <Loading />
      ) : home.error ? (
        <ErrorState error={home.error} onRetry={home.refetch} />
      ) : !household ? (
        <Card style={{ gap: space(3) }}>
          <Text style={text.h2}>{h.consent.title}</Text>
          <Text style={text.muted}>{h.hub.startText}</Text>
          <Button title={h.hub.start} onPress={() => router.push('/health/setup')} />
        </Card>
      ) : (
        <Card style={styles.list}>
          <Row icon="plus" label={h.hub.report} onPress={() => router.push('/health/report')} />
          <Row
            icon="check-circle"
            label={h.hub.checkIn}
            value={household.checkInDueAt <= now ? h.hub.due : undefined}
            onPress={() => router.push('/health/check-in')}
          />
          <Row icon="lock" label={h.hub.privacy} last onPress={() => router.push('/health/setup')} />
        </Card>
      )}

      <Card style={styles.list}>
        <Row icon="map-pin" label={h.hub.care} onPress={() => router.push('/care')} />
        <Row icon="info" label={h.hub.learn} last onPress={() => router.push('/health/diseases')} />
      </Card>

      {household && (
        <View style={{ gap: space(3) }}>
          <Text style={text.h2}>{h.hub.reports}</Text>
          {reports.isLoading ? (
            <Loading />
          ) : reports.error ? (
            <ErrorState error={reports.error} onRetry={reports.refetch} />
          ) : !reports.data?.length ? (
            <EmptyState icon="inbox" title={h.hub.noReports} text={h.hub.noReportsText} />
          ) : (
            <Card style={{ paddingVertical: 0 }}>
              {reports.data.map((r, i) => (
                <Pressable
                  key={r.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/health/reports/${r.id}`)}
                  style={[styles.report, i < reports.data.length - 1 && styles.divider]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={text.body}>{r.diseaseName} · {r.people}</Text>
                    <Text style={text.faint}>{f.date(r.reportedAt)} · {h.common.selfReported}</Text>
                    {r.followUpDueAt && r.followUpDueAt <= now && <Text style={[text.faint, { color: colors.warning }]}>{h.hub.followUp}</Text>}
                  </View>
                  <Badge label={h.classification[r.classification]} tone={classificationTone[r.classification]} />
                </Pressable>
              ))}
            </Card>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, overflow: 'hidden' },
  report: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3.5) },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
});
