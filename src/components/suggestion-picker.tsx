import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Segmented } from '@/components/segmented';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describeActivity } from '@/lib/format';
import * as haptics from '@/lib/haptics';
import { eligibleActivities, MAX_ROLLS, pickSuggestion, type Suggestion } from '@/lib/roll';
import type { Activity, ActivityMinutes } from '@/lib/types';
import { useDowntime } from '@/store/store';

// Delays between shuffle frames: fast at first, slowing down like a slot machine.
const FRAME_DELAYS = [60, 60, 60, 70, 80, 90, 110, 130, 160, 200, 250, 320];

const TIME_OPTIONS = [
  { value: '10', label: '10 min' },
  { value: '30', label: '30 min' },
  { value: 'any', label: 'An hour +' },
] as const;
type Time = (typeof TIME_OPTIONS)[number]['value'];

type Props = {
  title?: string;
  /** Ask how long you have. Left out of the pause, which should stay quick. */
  askTime?: boolean;
  onStart: (suggestion: Suggestion) => void;
  onOpenLibrary: () => void;
  /** Extra buttons under the main ones. */
  children?: ReactNode;
};

/** One suggestion, two rerolls, then a choice of the three. Render only once data has loaded. */
export function SuggestionPicker({ title, askTime, onStart, onOpenLibrary, children }: Props) {
  const activities = useDowntime((s) => s.activities);
  const lastId = useDowntime((s) => s.lastPickId);
  const reducedMotion = useReducedMotion();

  // Most scrolling happens at home, so start there every time.
  const [atHome, setAtHome] = useState(true);
  const [time, setTime] = useState<Time>('any');
  const [options, setOptions] = useState<Suggestion[]>(() => {
    const first = pickSuggestion(eligibleActivities(activities, { atHome: true }), { lastId });
    return first ? [first] : [];
  });
  const [rolls, setRolls] = useState(1);
  const [selectedId, setSelectedId] = useState<string>();
  /** The activity flashing past during a reroll. */
  const [passing, setPassing] = useState<Activity>();

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const scale = useSharedValue(1);
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const candidatesFor = (home: boolean, t: Time) =>
    eligibleActivities(activities, {
      atHome: home,
      minutes: t === 'any' ? undefined : (Number(t) as ActivityMinutes),
    });
  const candidates = candidatesFor(atHome, time);

  const rolling = passing !== undefined;
  const latest = options.at(-1);
  const next = () =>
    pickSuggestion(candidates, { seen: options.map((o) => o.activity.id), lastId });
  const rerollsLeft = Math.min(MAX_ROLLS - rolls, candidates.length - options.length);
  const choosing = !rolling && options.length > 1 && rerollsLeft <= 0;
  const chosen = (choosing && options.find((o) => o.activity.id === selectedId)) || latest;

  /** Drops suggestions that no longer fit. Replacing them doesn't use up a reroll. */
  function changeMoment(home: boolean, t: Time) {
    setAtHome(home);
    setTime(t);
    setSelectedId(undefined);
    const fits = candidatesFor(home, t);
    const kept = options.filter((o) => fits.some((a) => a.id === o.activity.id));
    if (kept.length > 0) return setOptions(kept);
    const replacement = pickSuggestion(fits, { lastId });
    setOptions(replacement ? [replacement] : []);
  }

  function land(suggestion: Suggestion) {
    setPassing(undefined);
    setOptions([...options, suggestion]);
    haptics.success();
  }

  function reroll() {
    const suggestion = next();
    if (!suggestion) return;
    setRolls(rolls + 1);
    if (reducedMotion) return land(suggestion);

    let elapsed = 0;
    const randomCandidate = () => candidates[Math.floor(Math.random() * candidates.length)];
    setPassing(randomCandidate());
    timers.current = FRAME_DELAYS.map((delay, i) => {
      elapsed += delay;
      return setTimeout(() => {
        if (i < FRAME_DELAYS.length - 1) {
          setPassing(randomCandidate());
          haptics.tick();
        } else {
          land(suggestion);
          scale.value = withSequence(withTiming(1.06, { duration: 120 }), withSpring(1));
        }
      }, elapsed);
    });
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {title && (
          <ThemedText style={[styles.title, styles.center]} accessibilityRole="header">
            {title}
          </ThemedText>
        )}
        <Segmented
          options={[
            { value: 'home', label: "I'm home" },
            { value: 'out', label: "I'm out" },
          ]}
          value={atHome ? 'home' : 'out'}
          disabled={rolling}
          onChange={(v) => changeMoment(v === 'home', time)}
        />
        {askTime && (
          <Segmented
            options={TIME_OPTIONS}
            value={time}
            disabled={rolling}
            onChange={(t) => changeMoment(atHome, t)}
          />
        )}

        <View style={styles.stage}>
          {!latest ? (
            <>
              <ThemedText type="subtitle" style={styles.center}>
                Nothing fits right now
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.center}>
                {atHome
                  ? 'Add something to your library that fits the time you have.'
                  : 'Add something you can do anywhere to your library.'}
              </ThemedText>
              <Button title="Open library" onPress={onOpenLibrary} />
            </>
          ) : choosing ? (
            <>
              <ThemedText themeColor="textSecondary" style={styles.center}>
                Those were your rerolls. Pick one:
              </ThemedText>
              {options.map((o) => (
                <Choice
                  key={o.activity.id}
                  suggestion={o}
                  selected={o === chosen}
                  onPress={() => {
                    setSelectedId(o.activity.id);
                    haptics.tick();
                  }}
                />
              ))}
            </>
          ) : (
            <Animated.View style={cardStyle}>
              <SuggestionCard
                suggestion={passing ? { activity: passing } : latest}
                rolling={rolling}
              />
            </Animated.View>
          )}
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <Button
          title={chosen && choosing ? `Start: ${chosen.activity.name}` : "Let's go"}
          size="large"
          disabled={rolling || !chosen}
          onPress={() => chosen && onStart(chosen)}
        />
        {!choosing && (
          <Button
            title={rerollsLeft > 0 ? `Reroll (${rerollsLeft} left)` : 'Reroll'}
            variant="secondary"
            disabled={rolling || rerollsLeft <= 0}
            onPress={reroll}
          />
        )}
        {children}
      </View>
    </ThemedView>
  );
}

function SuggestionCard({ suggestion, rolling }: { suggestion: Suggestion; rolling: boolean }) {
  const { activity, pick } = suggestion;
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText style={styles.emoji}>{activity.emoji}</ThemedText>
      <ThemedText type="subtitle" style={styles.center}>
        {activity.name}
      </ThemedText>
      {!rolling && (
        <>
          {pick && <ThemedText style={[styles.pick, styles.center]}>{pick}</ThemedText>}
          <ThemedText type="small" themeColor="textSecondary">
            {describeActivity(activity)}
          </ThemedText>
          {activity.firstStep !== '' && (
            <ThemedText style={[styles.center, styles.firstStep]}>
              Just start: {activity.firstStep}
            </ThemedText>
          )}
        </>
      )}
    </ThemedView>
  );
}

function Choice({
  suggestion: { activity, pick },
  selected,
  onPress,
}: {
  suggestion: Suggestion;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.choice,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: selected ? theme.accent : 'transparent',
        },
      ]}>
      <ThemedText style={styles.choiceEmoji}>{activity.emoji}</ThemedText>
      <View style={styles.flex}>
        <ThemedText>{activity.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {pick ?? (activity.firstStep || describeActivity(activity))}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.four, gap: Spacing.three },
  title: { fontSize: 22, lineHeight: 28, fontWeight: 600 },
  center: { textAlign: 'center' },
  stage: { flex: 1, justifyContent: 'center', gap: Spacing.three },
  card: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
    borderRadius: 28,
  },
  emoji: { fontSize: 64, lineHeight: 78 },
  pick: { fontSize: 20, lineHeight: 26, fontWeight: 600 },
  firstStep: { marginTop: Spacing.two },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 16,
    borderWidth: 2,
  },
  choiceEmoji: { fontSize: 28, lineHeight: 34 },
  flex: { flex: 1 },
  actions: { gap: Spacing.two, paddingHorizontal: Spacing.four, paddingBottom: Spacing.four },
});
