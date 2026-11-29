import { useLocalSearchParams } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import { HealthLanguageNote, SafetyBar } from '@/components/health';
import { Button, Card, ErrorState, Header, Loading, Screen, text } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import { useDiseases } from '@/lib/health';
import { space } from '@/lib/theme';

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <View style={{ gap: space(1) }}>
      <Text style={text.h2}>{title}</Text>
      {items.map((item) => (
        <Text key={item} style={text.muted}>{items.length > 1 ? `•  ${item}` : item}</Text>
      ))}
    </View>
  );
}

export default function DiseaseScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const h = useHealthText();
  const { data, error, isLoading, refetch } = useDiseases();
  const d = data?.find((x) => x.code === code);
  return (
    <Screen header={<Header title={d?.name ?? h.learn.title} back />}>
      <SafetyBar />
      <HealthLanguageNote />
      {isLoading ? (
        <Loading />
      ) : !d ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <Card style={{ gap: space(4) }}>
            <Text style={text.body}>{d.content.summary}</Text>
            <Section title={h.learn.urgent} items={d.content.urgentSigns} />
            <Section title={h.learn.symptoms} items={d.content.symptoms} />
            <Section title={h.learn.care} items={[d.content.care]} />
            <Section title={h.learn.prevention} items={d.content.prevention} />
            <Section title={h.learn.mosquitoes} items={[d.vectorNote]} />
          </Card>
          <Text style={text.faint}>
            {h.learn.source}: {d.sourceTitle}. {d.validated ? '' : h.learn.unvalidated}
          </Text>
          <Button variant="secondary" title={h.common.open} onPress={() => void Linking.openURL(d.sourceUrl)} />
        </>
      )}
    </Screen>
  );
}
