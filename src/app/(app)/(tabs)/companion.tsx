import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Backdrop } from '@/components/backdrop';
import { callAmbulance, HealthLanguageNote, SafetyBar } from '@/components/health';
import { Icon } from '@/components/icon';
import { Button, Header, TAB_BAR_SPACE, text } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useHealthText } from '@/i18n/health';
import { useCompanion, type CompanionAction, type CompanionReply } from '@/lib/health';
import { colors, fonts, radius, space } from '@/lib/theme';

type Entry = { id: number; mine: string } | { id: number; reply: CompanionReply };

const open: Record<CompanionAction, () => void> = {
  CALL: callAmbulance,
  CARE: () => router.push('/care'),
  REPORT: () => router.push('/health/report'),
  CHECK_IN: () => router.push('/health/check-in'),
  CONSENT: () => router.push('/health/setup'),
  INSIGHTS: () => router.push('/reports'),
  DISEASES: () => router.push('/health/diseases'),
  DEVICES: () => router.push('/devices/add'),
};

export default function CompanionScreen() {
  const h = useHealthText();
  const c = h.companion;
  const { lang } = useI18n();
  const chat = useCompanion();
  const scroll = useRef<ScrollView>(null);
  // Held in memory only, and gone when the app closes.
  const [log, setLog] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');

  const last = log.findLast((e) => 'reply' in e);
  const current = last && 'reply' in last ? last.reply : null;

  const send = (message: string, shown = message) => {
    if (!message.trim() || chat.isPending) return;
    setDraft('');
    setLog((all) => [...all, { id: all.length, mine: shown }]);
    chat.mutate(
      { message: message.trim(), state: current?.state ?? null, language: lang },
      { onSuccess: (reply) => setLog((all) => [...all, { id: all.length, reply }]) },
    );
  };

  const choices = current ? current.choices : c.starters.map(([id, label]) => ({ id, label }));

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop />
      <Header title={c.title} />
      <View style={styles.top}>
        <SafetyBar />
      </View>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.log}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        <HealthLanguageNote />
        <View style={styles.bubble}>
          <Text style={text.body}>{c.welcome}</Text>
          <Text style={text.faint}>{c.privacy}</Text>
        </View>

        {log.map((e) =>
          'mine' in e ? (
            <View key={e.id} style={[styles.bubble, styles.mine]}>
              <Text style={[text.body, { color: '#fff' }]}>{e.mine}</Text>
            </View>
          ) : (
            <View key={e.id} accessibilityLiveRegion="polite" style={[styles.bubble, e.reply.urgent && styles.urgent]}>
              {e.reply.messages.map((m, i) => (
                <Text key={i} style={text.body}>{m}</Text>
              ))}
              {e.reply.sources.map((s) => (
                <Text key={s.url} style={styles.source} accessibilityRole="link" onPress={() => void Linking.openURL(s.url)}>{s.title}</Text>
              ))}
              {e.reply === current && (
                <View style={styles.wrap}>
                  {/* The safety bar already offers the call; repeat it only when urgent. */}
                  {e.reply.actions
                    .filter((a) => a !== 'CALL' || e.reply.urgent)
                    .map((a) => (
                      <Button key={a} size="sm" variant={a === 'CALL' ? 'danger' : 'secondary'} title={c.actions[a]} onPress={open[a]} />
                    ))}
                </View>
              )}
            </View>
          ),
        )}
        {chat.isPending && <ActivityIndicator color={colors.brand} />}
        {chat.error && <Text accessibilityRole="alert" style={styles.failed}>{c.failed}</Text>}

        {!chat.isPending && (
          <View style={styles.wrap}>
            {choices.map((o) => (
              <Pressable key={o.id} accessibilityRole="button" onPress={() => send(o.id, o.label)} style={styles.choice}>
                <Text style={styles.choiceText}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={() => send(draft)}
          placeholder={c.placeholder}
          placeholderTextColor={colors.textFaint}
          accessibilityLabel={c.placeholder}
          maxLength={600}
          returnKeyType="send"
          style={styles.input}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={c.send} onPress={() => send(draft)} style={[styles.send, (!draft.trim() || chat.isPending) && { opacity: 0.5 }]}>
          <Icon name="chevron-right" size={20} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: space(5), paddingVertical: space(2) },
  log: { paddingHorizontal: space(5), paddingBottom: space(3), gap: space(3) },
  bubble: { alignSelf: 'flex-start', maxWidth: '92%', gap: space(2), padding: space(3), borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.brand, borderColor: colors.brand },
  urgent: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  source: { fontFamily: fonts.regular, fontSize: 12, color: colors.brand, textDecorationLine: 'underline' },
  failed: { fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  choice: { paddingHorizontal: space(3), paddingVertical: space(2), borderRadius: radius.md, borderWidth: 1, borderColor: colors.brand, backgroundColor: colors.card },
  choiceText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.brand },
  composer: { flexDirection: 'row', gap: space(2), paddingHorizontal: space(5), paddingTop: space(2), paddingBottom: TAB_BAR_SPACE - 14 },
  input: { flex: 1, minHeight: 46, paddingHorizontal: space(3.5), borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  send: { width: 46, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand },
});
