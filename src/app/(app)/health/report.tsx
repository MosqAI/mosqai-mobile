import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Checks, DateField, FormError, HealthLanguageNote, Question, SafetyBar, Stepper, YesNo } from '@/components/health';
import { Button, Card, ErrorState, Header, Loading, Pills, Screen } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import { useCreateReport, useDiseases, useHousehold, type Basis, type Disease, type TestStatus } from '@/lib/health';
import { space } from '@/lib/theme';

function ReportForm({ diseases, size, initial }: { diseases: Disease[]; size: number; initial?: string }) {
  const h = useHealthText();
  const save = useCreateReport();
  // No disease is preselected: that would be suggesting a diagnosis.
  const [code, setCode] = useState(initial ?? '');
  const [basis, setBasis] = useState<Basis | ''>('');
  const [people, setPeople] = useState(1);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [onset, setOnset] = useState('');
  const [visited, setVisited] = useState<boolean | null>(null);
  const [result, setResult] = useState<TestStatus | ''>('');
  const [testType, setTestType] = useState('');
  const [testDate, setTestDate] = useState('');
  const disease = diseases.find((d) => d.code === code);
  const hasResult = result === 'POSITIVE' || result === 'NEGATIVE';

  const submit = () =>
    save.mutate(
      {
        diseaseCode: code,
        basis,
        people,
        symptoms,
        onsetDate: onset || null,
        visitedCare: visited,
        testStatus: result || 'NOT_TESTED',
        testType: hasResult && testType ? testType : null,
        testDate: hasResult && testDate ? testDate : null,
      },
      { onSuccess: (r) => router.replace(`/health/reports/${r.id}`) },
    );

  return (
    <>
      <Card style={{ gap: space(4) }}>
        <Question label={h.report.disease} hint={h.report.diseaseHint}>
          <Pills
            options={diseases.map((d) => ({ value: d.code, label: d.name }))}
            value={code}
            onChange={(v) => {
              setCode(v);
              setSymptoms([]);
              setTestType('');
              setBasis('');
            }}
          />
        </Question>
        {disease && (
          <>
            <Question label={h.report.basis}>
              <Pills<Basis | ''> options={disease.reportBases.map((b) => ({ value: b, label: h.basis[b] }))} value={basis} onChange={setBasis} />
            </Question>
            <Question label={h.report.people}>
              <Stepper label={h.report.people} value={people} max={size} onChange={setPeople} />
            </Question>
            <Question label={h.report.symptoms}>
              <Checks options={disease.content.symptoms} value={symptoms} onChange={setSymptoms} />
            </Question>
            <Question label={h.report.onset}>
              <DateField label={h.report.onset} value={onset} onChange={setOnset} />
            </Question>
            <Question label={h.report.visited}>
              <YesNo value={visited} onChange={setVisited} />
            </Question>
            <Question label={h.report.result}>
              <Pills<TestStatus | ''>
                options={(Object.keys(h.test) as TestStatus[]).map((s) => ({ value: s, label: h.test[s] }))}
                value={result}
                onChange={setResult}
              />
            </Question>
            {hasResult && (
              <>
                <Question label={h.report.testType}>
                  <Pills options={disease.testTypes.map((t) => ({ value: t, label: t }))} value={testType} onChange={setTestType} />
                </Question>
                <Question label={h.report.testDate} hint={h.report.confirmHint}>
                  <DateField label={h.report.testDate} value={testDate} onChange={setTestDate} />
                </Question>
              </>
            )}
          </>
        )}
      </Card>
      <FormError error={save.error} />
      <Button title={h.common.save} disabled={!disease || !basis} loading={save.isPending} onPress={submit} />
    </>
  );
}

export default function NewReportScreen() {
  const h = useHealthText();
  const { disease } = useLocalSearchParams<{ disease?: string }>();
  const home = useHousehold();
  const diseases = useDiseases();

  return (
    <Screen header={<Header title={h.hub.report} back />}>
      <SafetyBar />
      <HealthLanguageNote />
      {home.isLoading || diseases.isLoading ? (
        <Loading />
      ) : home.error || diseases.error || !diseases.data ? (
        <ErrorState error={home.error ?? diseases.error} onRetry={diseases.refetch} />
      ) : !home.data?.household ? (
        <Button title={h.hub.start} onPress={() => router.replace('/health/setup')} />
      ) : (
        <ReportForm diseases={diseases.data} size={home.data.household.size} initial={disease} />
      )}
    </Screen>
  );
}
