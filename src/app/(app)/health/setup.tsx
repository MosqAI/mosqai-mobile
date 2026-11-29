import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { ConsentRow, FormError, HealthLanguageNote, Question, Stepper } from '@/components/health';
import { useNotice } from '@/components/notice';
import { Button, Card, ErrorState, Header, Loading, Pills, Screen, text } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import { useEraseHealth, useHealthAreas, useHousehold, useRegisterHousehold, useUpdateHousehold, type Household } from '@/lib/health';
import { useDevices } from '@/lib/queries';
import { space } from '@/lib/theme';

function Setup({ household, areas, suggested }: { household: Household | null; areas: { name: string }[]; suggested: string }) {
  const h = useHealthText();
  const notice = useNotice();
  const register = useRegisterHousehold();
  const update = useUpdateHousehold();
  const erase = useEraseHealth();
  // Consent is never pre-ticked.
  const [store, setStore] = useState(household !== null);
  const [share, setShare] = useState(household?.shareConsent ?? false);
  const [size, setSize] = useState(household?.size ?? 1);
  const [areaName, setArea] = useState(household?.areaName ?? suggested);

  const confirmErase = () =>
    notice.show({
      title: h.setup.eraseTitle,
      message: h.setup.eraseText,
      icon: 'trash-2',
      actions: [
        { label: h.setup.cancel, variant: 'secondary' },
        { label: h.setup.confirm, variant: 'danger', onPress: () => erase.mutate(undefined, { onSuccess: () => router.back() }) },
      ],
    });

  const save = () => {
    const onSuccess = () => router.back();
    if (household) update.mutate({ areaName, size, shareConsent: share }, { onSuccess });
    else register.mutate({ areaName, size, storeConsent: true, shareConsent: share }, { onSuccess });
  };

  return (
    <>
      <Card style={{ gap: space(2) }}>
        <Text style={text.h2}>{h.consent.title}</Text>
        {/* Withdrawing storage means erasing, so it always asks first. */}
        <ConsentRow title={h.consent.store} body={h.consent.storeText} value={store} onChange={(v) => (household ? confirmErase() : setStore(v))} />
        <ConsentRow title={h.consent.share} body={h.consent.shareText} value={share} onChange={setShare} />
        <Text style={text.faint}>{h.consent.adult}</Text>
      </Card>
      <Card style={{ gap: space(4) }}>
        <Question label={h.setup.size}>
          <Stepper label={h.setup.size} value={size} max={30} onChange={setSize} />
        </Question>
        <Question label={h.setup.area}>
          <Pills options={areas.map((a) => ({ value: a.name, label: a.name }))} value={areaName} onChange={setArea} />
        </Question>
      </Card>
      <FormError error={register.error ?? update.error ?? erase.error} />
      <Button title={h.common.save} onPress={save} disabled={!store || !areaName} loading={register.isPending || update.isPending} />
      {household && <Button title={h.setup.erase} variant="danger" onPress={confirmErase} loading={erase.isPending} />}
    </>
  );
}

export default function HealthSetupScreen() {
  const h = useHealthText();
  const home = useHousehold();
  const areas = useHealthAreas();
  const devices = useDevices();
  const error = home.error ?? areas.error;
  const list = areas.data ?? [];
  const site = devices.data?.[0]?.area;

  return (
    <Screen header={<Header title={h.hub.privacy} back />}>
      <HealthLanguageNote />
      {home.isLoading || areas.isLoading || devices.isLoading ? (
        <Loading />
      ) : error || !home.data ? (
        <ErrorState error={error} onRetry={() => { void home.refetch(); void areas.refetch(); }} />
      ) : (
        <Setup household={home.data.household} areas={list} suggested={(site && list.find((a) => a.name.startsWith(site))?.name) || ''} />
      )}
    </Screen>
  );
}
