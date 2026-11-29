import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, text } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useResetChamber } from '@/lib/queries';
import { colors, space } from '@/lib/theme';

/** "I emptied this trap": counting restarts. Asks twice, because it cannot be undone. */
export function EmptyTrapButton({ deviceId }: { deviceId: string }) {
  const { t } = useI18n();
  const reset = useResetChamber(deviceId);
  const [confirming, setConfirming] = useState(false);

  const press = () => {
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    reset.mutate();
  };

  return (
    <View style={{ gap: space(2) }}>
      <Button title={confirming ? t.devices.emptiedConfirm : t.devices.emptied} icon="check-circle" variant="secondary" loading={reset.isPending} onPress={press} />
      <Text style={[text.faint, reset.isError && { color: colors.danger }]}>
        {reset.isError ? t.devices.emptiedFailed : reset.isSuccess ? t.devices.emptiedDone : t.devices.emptiedHint}
      </Text>
    </View>
  );
}
