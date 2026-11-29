import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { FormError, HealthLanguageNote, Question, SafetyBar, YesNo } from '@/components/health';
import { Button, Card, ErrorState, Header, Loading, Screen, text } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import { useCheckIn, useDiseases, useHousehold } from '@/lib/health';
import { space } from '@/lib/theme';

export default function CheckInScreen() {
  const h = useHealthText();
  const home = useHousehold();
  const diseases = useDiseases();
  const save = useCheckIn();
  const [ill, setIll] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const concerns = ill ? Object.keys(answers).filter((code) => answers[code]) : [];

  return (
    <Screen header={<Header title={h.checkIn.title} back />}>
      <SafetyBar />
      <HealthLanguageNote />
      {home.isLoading || diseases.isLoading ? (
        <Loading />
      ) : home.error || diseases.error || !diseases.data ? (
        <ErrorState error={home.error ?? diseases.error} onRetry={diseases.refetch} />
      ) : !home.data?.household ? (
        <Button title={h.hub.start} onPress={() => router.replace('/health/setup')} />
      ) : save.isSuccess ? (
        <Card style={{ gap: space(3) }}>
          <Text style={text.h2}>{h.checkIn.thanks}</Text>
          <Text style={text.muted}>{ill ? h.checkIn.thanksIll : h.checkIn.thanksWell}</Text>
          {ill && (
            <Button
              title={h.checkIn.addReport}
              onPress={() => router.replace({ pathname: '/health/report', params: concerns[0] ? { disease: concerns[0] } : {} })}
            />
          )}
          <Button title={h.checkIn.done} variant="secondary" onPress={() => router.back()} />
        </Card>
      ) : (
        <>
          <Card style={{ gap: space(4) }}>
            <Question label={h.checkIn.anyone}>
              <YesNo value={ill} onChange={setIll} />
            </Question>
            {/* The questions come from the disease catalogue, so new diseases appear here by themselves. */}
            {ill &&
              diseases.data.map((d) => (
                <Question key={d.code} label={d.checkInQuestion}>
                  <YesNo value={answers[d.code] ?? null} onChange={(v) => setAnswers((a) => ({ ...a, [d.code]: v }))} />
                </Question>
              ))}
          </Card>
          <FormError error={save.error} />
          <Button title={h.common.save} disabled={ill === null} loading={save.isPending} onPress={() => save.mutate({ anyoneIll: ill === true, concerns })} />
        </>
      )}
    </Screen>
  );
}
