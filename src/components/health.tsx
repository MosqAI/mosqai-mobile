import { useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Button, Pills, text, type Tone } from '@/components/ui';
import { useHealthText } from '@/i18n/health';
import type { Classification } from '@/lib/health';
import { colors, fonts, radius, space, switchThumb } from '@/lib/theme';

export const callAmbulance = () => void Linking.openURL('tel:912');

/** Always on screen wherever health is discussed: never depends on the companion understanding. */
export function SafetyBar() {
  const h = useHealthText();
  return (
    <View style={styles.safety}>
      <Text style={styles.safetyText}>{h.safety.line}</Text>
      <Button size="sm" variant="danger" icon="phone" title={h.safety.call} onPress={callAmbulance} />
    </View>
  );
}

export function HealthLanguageNote() {
  const h = useHealthText();
  return h.safety.english ? <Text style={text.faint}>{h.safety.english}</Text> : null;
}

export function DemoNote({ show }: { show?: boolean }) {
  const h = useHealthText();
  if (!show) return null;
  return (
    <View style={styles.demo}>
      <Icon name="info" size={14} color={colors.warning} />
      <Text style={[text.faint, { color: colors.warning, flex: 1 }]}>{h.common.demo}</Text>
    </View>
  );
}

export const classificationTone: Record<Classification, Tone> = {
  SUSPECTED: 'warning',
  TEST_CONFIRMED: 'danger',
  UNVERIFIED: 'neutral',
  TESTED_NEGATIVE: 'success',
};

export function Question({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: space(2) }}>
      <Text style={styles.question}>{label}</Text>
      {children}
      {hint && <Text style={text.faint}>{hint}</Text>}
    </View>
  );
}

export function YesNo({ value, onChange }: { value: boolean | null; onChange: (v: boolean) => void }) {
  const h = useHealthText();
  return (
    <Pills
      options={[{ value: 'yes', label: h.common.yes }, { value: 'no', label: h.common.no }]}
      value={value === null ? '' : value ? 'yes' : 'no'}
      onChange={(v) => onChange(v === 'yes')}
    />
  );
}

export function Checks({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <View style={styles.checks}>
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <Pressable
            key={o}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}
            style={[styles.check, on && styles.checkOn]}
          >
            <Text style={[styles.checkText, on && { color: '#fff' }]}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, max, onChange, label }: { value: number; max: number; onChange: (v: number) => void; label: string }) {
  const button = (sign: string, next: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${sign}`}
      disabled={next < 1 || next > max}
      onPress={() => onChange(next)}
      style={[styles.step, (next < 1 || next > max) && { opacity: 0.4 }]}
    >
      <Text style={styles.stepText}>{sign}</Text>
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {button('−', value - 1)}
      <Text style={styles.stepText}>{value}</Text>
      {button('+', value + 1)}
    </View>
  );
}

const DAY = 86_400_000;
const kigaliDate = (offset = 0) => new Date(Date.now() + 2 * 3_600_000 + offset * DAY).toISOString().slice(0, 10);

/** No native picker dependency: two shortcuts and a typed date. Empty means not recorded. */
export function DateField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const h = useHealthText();
  const [days] = useState(() => ({ today: kigaliDate(), yesterday: kigaliDate(-1) }));
  return (
    <>
      <Pills
        options={[{ value: days.today, label: h.common.today }, { value: days.yesterday, label: h.common.yesterday }]}
        value={value}
        onChange={onChange}
      />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={h.common.datePlaceholder}
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={label}
        maxLength={10}
        style={styles.input}
      />
    </>
  );
}

export function ConsentRow({ title, body, value, onChange }: { title: string; body: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.consent}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.question}>{title}</Text>
        <Text style={text.faint}>{body}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={title} trackColor={{ true: colors.brand, false: colors.border }} {...switchThumb} />
    </View>
  );
}

export function FormError({ error }: { error: unknown }) {
  return error instanceof Error ? <Text accessibilityRole="alert" style={styles.error}>{error.message}</Text> : null;
}

const styles = StyleSheet.create({
  safety: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    paddingVertical: space(2),
    paddingHorizontal: space(3),
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
  safetyText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.text },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    padding: space(2),
    borderRadius: radius.sm,
    backgroundColor: colors.warningSoft,
  },
  question: { fontFamily: fonts.medium, fontWeight: '500', fontSize: 14, color: colors.text },
  checks: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  check: { paddingHorizontal: space(3.5), paddingVertical: space(1.5), borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  checkText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space(4) },
  step: { width: 40, height: 40, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  stepText: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  input: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: space(3), color: colors.text, fontFamily: fonts.regular, backgroundColor: colors.card },
  consent: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(2) },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger },
});
