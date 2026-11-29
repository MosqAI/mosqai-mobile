import { router } from 'expo-router';
import { useState } from 'react';
import { FormError } from '@/components/health';
import { useNotice } from '@/components/notice';
import { Button, Card, Field, Header, Screen } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import { useAuth } from '@/lib/auth';
import { space } from '@/lib/theme';

export default function PasswordScreen() {
  const h = useHealthText().password;
  const { changePassword } = useAuth();
  const notice = useNotice();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const mismatch = again.length > 0 && again !== next;

  const save = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await changePassword(current, next);
      notice.show({ title: h.saved, message: h.savedText, icon: 'check' });
      router.back();
    } catch (e) {
      setError(e);
    }
    setBusy(false);
  };

  return (
    <Screen header={<Header title={h.title} back />}>
      <Card style={{ gap: space(3) }}>
        <Field icon="lock" secure value={current} onChangeText={setCurrent} placeholder={h.current} accessibilityLabel={h.current} />
        <Field icon="key" secure value={next} onChangeText={setNext} placeholder={h.next} accessibilityLabel={h.next} />
        <Field icon="key" secure value={again} onChangeText={setAgain} placeholder={h.confirm} accessibilityLabel={h.confirm} error={mismatch ? h.mismatch : undefined} />
      </Card>
      <FormError error={error} />
      <Button title={h.title} loading={busy} disabled={!current || next.length < 10 || next !== again} onPress={() => void save()} />
    </Screen>
  );
}
