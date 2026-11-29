import { router } from 'expo-router';
import { Text } from 'react-native';
import { HealthLanguageNote } from '@/components/health';
import { Card, EmptyState, ErrorState, Header, Loading, Row, Screen, text } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import { useDiseases } from '@/lib/health';

export default function DiseasesScreen() {
  const h = useHealthText();
  const { data, error, isLoading, refetch } = useDiseases();
  return (
    <Screen header={<Header title={h.learn.title} back />}>
      <Text style={text.muted}>{h.learn.intro}</Text>
      <HealthLanguageNote />
      {isLoading ? (
        <Loading />
      ) : !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.length ? (
        <EmptyState icon="inbox" title={h.learn.title} text={h.common.none} />
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {data.map((d, i) => (
            <Row
              key={d.code}
              icon={d.support === 'FULL' ? 'shield' : 'info'}
              label={d.name}
              value={d.support === 'FULL' ? h.learn.full : h.learn.awareness}
              last={i === data.length - 1}
              onPress={() => router.push(`/health/diseases/${d.code}`)}
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}
