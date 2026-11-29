import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { classificationTone, DateField, FormError, HealthLanguageNote, Question, SafetyBar, YesNo } from '@/components/health';
import { useNotice } from '@/components/notice';
import { Badge, Button, Card, DetailRow, ErrorState, Header, Loading, Pills, Screen, text } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { useDeleteReport, useHealthReport, useUpdateReport, type HealthReport, type Progress, type TestStatus } from '@/lib/health';
import { space } from '@/lib/theme';

function FollowUp({ report }: { report: HealthReport }) {
  const h = useHealthText();
  const save = useUpdateReport(report.id);
  const [visited, setVisited] = useState(report.visitedCare);
  const [result, setResult] = useState<TestStatus>(report.testStatus);
  const [testType, setTestType] = useState(report.testType ?? '');
  const [testDate, setTestDate] = useState(report.testDate ?? '');
  const [progress, setProgress] = useState<Progress>(report.progress);
  const steps = report.followUpSteps;
  const hasResult = result === 'POSITIVE' || result === 'NEGATIVE';

  return (
    <>
      <Card style={{ gap: space(4) }}>
        {steps.includes('CARE') && (
          <Question label={h.report.visited}>
            <YesNo value={visited} onChange={setVisited} />
          </Question>
        )}
        {steps.includes('TEST') && (
          <Question label={h.report.result}>
            <Pills options={(Object.keys(h.test) as TestStatus[]).map((s) => ({ value: s, label: h.test[s] }))} value={result} onChange={setResult} />
          </Question>
        )}
        {steps.includes('TEST') && hasResult && (
          <>
            <Question label={h.report.testType}>
              <Pills options={report.testTypes.map((t) => ({ value: t, label: t }))} value={testType} onChange={setTestType} />
            </Question>
            <Question label={h.report.testDate} hint={h.report.confirmHint}>
              <DateField label={h.report.testDate} value={testDate} onChange={setTestDate} />
            </Question>
          </>
        )}
        <Question label={h.report.progress}>
          <Pills options={(Object.keys(h.progress) as Progress[]).map((p) => ({ value: p, label: h.progress[p] }))} value={progress} onChange={setProgress} />
        </Question>
      </Card>
      <FormError error={save.error} />
      {save.isSuccess && <Text style={text.muted}>{h.setup.saved}</Text>}
      <Button
        title={h.report.update}
        loading={save.isPending}
        onPress={() =>
          save.mutate({
            visitedCare: visited,
            testStatus: result,
            testType: hasResult && testType ? testType : null,
            testDate: hasResult && testDate ? testDate : null,
            progress,
          })
        }
      />
    </>
  );
}

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const h = useHealthText();
  const { f } = useI18n();
  const notice = useNotice();
  const query = useHealthReport(id);
  const remove = useDeleteReport(id);
  const r = query.data;

  const confirmRemove = () =>
    notice.show({
      title: h.report.remove,
      message: h.report.removeText,
      icon: 'trash-2',
      actions: [
        { label: h.setup.cancel, variant: 'secondary' },
        { label: h.setup.confirm, variant: 'danger', onPress: () => remove.mutate(undefined, { onSuccess: () => router.replace('/health') }) },
      ],
    });

  return (
    <Screen header={<Header title={h.report.title} back />}>
      <SafetyBar />
      <HealthLanguageNote />
      {query.isLoading ? (
        <Loading />
      ) : !r ? (
        <ErrorState error={query.error} onRetry={query.refetch} />
      ) : (
        <>
          <Card>
            <View style={{ gap: space(2), paddingBottom: space(2) }}>
              <Text style={text.h2}>{r.diseaseName}</Text>
              <Badge label={h.classification[r.classification]} tone={classificationTone[r.classification]} />
              <Text style={text.faint}>{h.common.selfReported}</Text>
            </View>
            <DetailRow label={h.report.reported} value={f.date(r.reportedAt)} />
            <DetailRow label={h.report.people} value={r.people} />
            <DetailRow label={h.report.basis} value={h.basis[r.basis]} />
            <DetailRow label={h.report.next} value={r.followUpDueAt ? f.date(r.followUpDueAt) : h.common.none} last />
          </Card>
          <FollowUp key={r.id} report={r} />
          {!!r.updates?.length && (
            <Card>
              <Text style={text.h2}>{h.report.history}</Text>
              {r.updates.map((u, i) => (
                <DetailRow key={`${u.at}-${i}`} label={f.dateTime(u.at)} value={u.via === 'APP' ? h.report.viaApp : h.report.viaCompanion} last={i === r.updates!.length - 1} />
              ))}
            </Card>
          )}
          <FormError error={remove.error} />
          <Button variant="danger" title={h.report.remove} onPress={confirmRemove} />
        </>
      )}
    </Screen>
  );
}
