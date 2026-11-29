import { router } from 'expo-router';
import { DemoNote } from '@/components/health';
import { TrendChart } from '@/components/trend-chart';
import { Icon } from '@/components/icon';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, DetailRow, EmptyState, ErrorState, Header, Loading, Pills, Screen, text } from '@/components/ui';
import { fmt, useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { formatChange } from '@/lib/format';
import { useInsights } from '@/lib/health';
import { useReport } from '@/lib/queries';
import { colors, fonts, radius, space } from '@/lib/theme';
import type { SpeciesRisk } from '@/lib/types';

const riskTone = { HIGH: 'danger', MEDIUM: 'warning', UNKNOWN: 'neutral' } as const;
const barColor: Record<SpeciesRisk, string> = { HIGH: colors.danger, MEDIUM: colors.violet, UNKNOWN: colors.textFaint };

export default function ReportsScreen() {
  const { t, f } = useI18n();
  const h = useHealthText().insights;
  const [days, setDays] = useState(7);
  const { data, error, isLoading, refetch, isRefetching } = useReport(days);
  const insights = useInsights(days);
  const i = insights.data;

  return (
    <Screen
      tab
      onRefresh={() => {
        void refetch();
        void insights.refetch();
      }}
      refreshing={isRefetching} header={<Header />}>
      <Text style={text.h1}>{t.reports.title}</Text>
      <Pills options={[7, 30, 90].map((d) => ({ value: d, label: fmt(t.reports.days, { days: d }) }))} value={days} onChange={setDays} />

      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <Card style={styles.total}>
            <View style={styles.totalIcon}>
              <Icon name="target" size={22} color={colors.textMuted} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={text.muted}>{t.reports.totalCaptured}</Text>
              <Text style={styles.totalValue}>{data.total}</Text>
              <Text style={text.faint}>{fmt(t.reports.totalSub, { days: data.days })}</Text>
            </View>
          </Card>

          <DemoNote show={i?.isDemo} />
          {i && (
            <Card>
              <TrendChart data={i.daily} />
              <DetailRow label={h.today} value={i.today ?? h.notEnough} />
              <DetailRow label={h.change} value={formatChange(i.change) ?? h.notEnough} />
              <DetailRow label={h.coverage} value={`${Math.round(i.coverage * 100)}%`} />
              <DetailRow label={h.latest} value={i.latest ? f.dateTime(i.latest.capturedAt) : h.notEnough} last />
            </Card>
          )}

          <Text style={text.h2}>{t.reports.breakdown}</Text>
          {data.total === 0 ? (
            <EmptyState icon="inbox" title={t.reports.emptyTitle} text={t.reports.emptyText} />
          ) : (
            data.species.map((s) => {
              const share = s.count / data.total;
              return (
                <Card key={s.species} style={styles.speciesCard}>
                  <View style={styles.speciesHead}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.speciesName}>{t.species.name[s.species]}</Text>
                      <Text style={text.faint}>{t.species.note[s.species]}</Text>
                    </View>
                    <Badge label={t.species.risk[s.risk]} tone={riskTone[s.risk]} />
                  </View>
                  <View style={styles.barRow}>
                    <View style={styles.barTrack}>
                      <View style={[styles.bar, { width: `${share * 100}%`, backgroundColor: barColor[s.risk] }]} />
                    </View>
                    <Text style={styles.count}>
                      {s.count} <Text style={text.faint}>({Math.round(share * 100)}%)</Text>
                    </Text>
                  </View>
                </Card>
              );
            })
          )}
          {data.unidentified > 0 && (
            <Card>
              <DetailRow label={h.unidentified} value={data.unidentified} last />
            </Card>
          )}
          <Card style={{ gap: space(2) }}>
            <Text style={text.h2}>{h.meaningTitle}</Text>
            <Text style={text.muted}>{h.meaning}</Text>
            <Button size="sm" variant="secondary" title={h.ask} onPress={() => router.push('/companion')} />
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  total: { flexDirection: 'row', alignItems: 'center', gap: space(4) },
  totalIcon: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  totalValue: { fontSize: 24, fontFamily: fonts.display, fontWeight: '600', color: colors.text, letterSpacing: -0.5 },
  speciesCard: { gap: space(3) },
  speciesHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space(3) },
  speciesName: { fontSize: 16, fontFamily: fonts.semibold, fontWeight: '600', color: colors.text },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  barTrack: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: 'rgba(148,163,184,0.25)', overflow: 'hidden' },
  bar: { height: '100%', borderRadius: radius.pill },
  count: { fontSize: 14, fontFamily: fonts.semibold, fontWeight: '600', color: colors.text, minWidth: 74, textAlign: 'right' },
});
