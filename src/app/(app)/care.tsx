import { Linking, Text, View } from 'react-native';
import { SafetyBar } from '@/components/health';
import { Button, Card, EmptyState, ErrorState, Header, Loading, Screen, text } from '@/components/ui';
import { fmt, useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { useCare } from '@/lib/health';
import { space } from '@/lib/theme';

const MAPS = 'https://www.google.com/maps';

export default function CareScreen() {
  const h = useHealthText();
  const { t, f } = useI18n();
  const { data, error, isLoading, refetch, isRefetching } = useCare();
  const origin = data?.origin;
  // Only a general search and an area centre leave the app: never a disease or a home position.
  const search = origin
    ? `${MAPS}/search/health+facility/@${origin.lat},${origin.lng},13z`
    : `${MAPS}/search/?api=1&query=health+facility+Rwanda`;

  return (
    <Screen header={<Header title={h.care.title} back />} onRefresh={refetch} refreshing={isRefetching}>
      <SafetyBar />
      {isLoading ? (
        <Loading />
      ) : !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.facilities.length ? (
        <EmptyState icon="map-pin" title={h.care.none} text={h.care.noneText} />
      ) : (
        <>
          {origin && <Text style={text.faint}>{fmt(h.care.near, { area: origin.name })}</Text>}
          {data.facilities.map((x) => (
            <Card key={x.id} style={{ gap: space(2) }}>
              <Text style={text.h2}>{x.name}</Text>
              <Text style={text.muted}>
                {h.care.kind[x.kind]} · {x.address}, {x.district}
                {x.distanceKm !== null ? ` · ${fmt(t.distribution.away, { km: x.distanceKm })}` : ''}
              </Text>
              {!!x.services.length && <Text style={text.faint}>{x.services.join(', ')}</Text>}
              <Text style={text.faint}>{fmt(h.care.verified, { date: f.date(x.verifiedAt) })}: {x.verificationSource}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
                {x.phone && <Button size="sm" icon="phone" title={h.care.call} onPress={() => void Linking.openURL(`tel:${x.phone!.replace(/ /g, '')}`)} />}
                <Button size="sm" variant="secondary" title={h.care.map} onPress={() => void Linking.openURL(`${MAPS}/search/?api=1&query=${x.lat},${x.lng}`)} />
                <Button size="sm" variant="secondary" title={h.care.directions} onPress={() => void Linking.openURL(`${MAPS}/dir/?api=1&destination=${x.lat},${x.lng}`)} />
              </View>
            </Card>
          ))}
        </>
      )}
      <Button variant="secondary" icon="map-pin" title={h.care.search} onPress={() => void Linking.openURL(search)} />
      <Text style={text.faint}>{h.care.searchNote}</Text>
    </Screen>
  );
}
