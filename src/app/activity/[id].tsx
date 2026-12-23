import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Segmented } from '@/components/segmented';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ActivityEnergy, ActivityLocation, ActivityMinutes } from '@/lib/types';
import { useDowntime } from '@/store/store';

const QUICK_EMOJI = [
  '🥁',
  '🎮',
  '🎸',
  '🎹',
  '📖',
  '✏️',
  '🎨',
  '🏃',
  '🚶',
  '🧘',
  '🏋️',
  '🍳',
  '🧩',
  '📞',
  '🌱',
  '📷',
];

export default function ActivityEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const existing = useDowntime((s) => s.activities.find((a) => a.id === id));
  const addActivity = useDowntime((s) => s.addActivity);
  const updateActivity = useDowntime((s) => s.updateActivity);
  const setArchived = useDowntime((s) => s.setArchived);
  const theme = useTheme();

  const [name, setName] = useState(existing?.name ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '✨');
  const [location, setLocation] = useState<ActivityLocation>(existing?.location ?? 'home');

  const [minutes, setMinutes] = useState<ActivityMinutes>(existing?.minutes ?? 30);
  const [energy, setEnergy] = useState<ActivityEnergy>(existing?.energy ?? 'medium');
  const [firstStep, setFirstStep] = useState(existing?.firstStep ?? '');
  const [upNext, setUpNext] = useState(existing?.upNext ?? []);
  const [newItem, setNewItem] = useState('');

  const isNew = !existing;
  const canSave = name.trim().length > 0;

  /** The list with whatever is typed but not added yet, without repeats. */
  function withNewItem() {
    const item = newItem.trim();
    return item && !upNext.includes(item) ? [...upNext, item] : upNext;
  }

  function addItem() {
    setUpNext(withNewItem());
    setNewItem('');
  }

  function save() {
    const input = {
      name: name.trim(),
      emoji: emoji.trim() || '✨',
      location,
      minutes,
      energy,
      firstStep: firstStep.trim(),
      upNext: withNewItem(),
    };
    if (existing) updateActivity(existing.id, input);
    else addActivity(input);
    router.back();
  }

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.backgroundElement, color: theme.text },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: isNew ? 'New activity' : 'Edit activity' }} />

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          NAME
        </ThemedText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Play drums"
          placeholderTextColor={theme.textSecondary}
          style={inputStyle}
          autoFocus={isNew}
          returnKeyType="done"
        />
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          EMOJI
        </ThemedText>
        <View style={styles.emojiRow}>
          <TextInput
            value={emoji}
            onChangeText={(t) => setEmoji(Array.from(t).slice(-2).join(''))}
            style={[inputStyle, styles.emojiInput]}
          />
          <View style={styles.quick}>
            {QUICK_EMOJI.map((e) => (
              <Pressable
                key={e}
                accessibilityRole="button"
                accessibilityLabel={`Use ${e}`}
                onPress={() => setEmoji(e)}
                style={[
                  styles.quickItem,
                  emoji === e && { backgroundColor: theme.backgroundSelected },
                ]}>
                <ThemedText style={styles.quickEmoji}>{e}</ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          WHERE CAN YOU DO IT?
        </ThemedText>
        <Segmented
          options={[
            { value: 'home', label: 'At home' },
            { value: 'anywhere', label: 'Anywhere' },
          ]}
          value={location}
          onChange={setLocation}
        />
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          HOW LONG DOES IT TAKE?
        </ThemedText>
        <Segmented
          options={[
            { value: '10', label: '10 min' },
            { value: '30', label: '30 min' },
            { value: '60', label: 'An hour +' },
          ]}
          value={`${minutes}`}
          onChange={(v) => setMinutes(Number(v) as ActivityMinutes)}
        />
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          HOW MUCH ENERGY?
        </ThemedText>
        <Segmented
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
          ]}
          value={energy}
          onChange={setEnergy}
        />
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          TINY FIRST STEP
        </ThemedText>
        <TextInput
          accessibilityLabel="Tiny first step"
          value={firstStep}
          onChangeText={setFirstStep}
          placeholder="e.g. Play along to one song"
          placeholderTextColor={theme.textSecondary}
          style={inputStyle}
          returnKeyType="done"
        />
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          UP NEXT
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Specific picks, such as shows to watch or friends to call. One is suggested each time.
        </ThemedText>
        {upNext.map((item) => (
          <View key={item} style={[styles.item, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.itemText}>{item}</ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item}`}
              hitSlop={12}
              onPress={() => setUpNext(upNext.filter((i) => i !== item))}>
              <ThemedText themeColor="textSecondary">✕</ThemedText>
            </Pressable>
          </View>
        ))}
        <TextInput
          accessibilityLabel="Add to up next"
          value={newItem}
          onChangeText={setNewItem}
          onSubmitEditing={addItem}
          submitBehavior="submit"
          placeholder="Add one"
          placeholderTextColor={theme.textSecondary}
          style={inputStyle}
          returnKeyType="done"
        />
        {newItem.trim() !== '' && (
          <Button title="Add to list" variant="secondary" onPress={addItem} />
        )}
      </View>

      <Button title={isNew ? 'Add to library' : 'Save'} disabled={!canSave} onPress={save} />
      {existing && (
        <Button
          title={existing.archived ? 'Restore to library' : 'Archive'}
          variant="plain"
          onPress={() => {
            setArchived(existing.id, !existing.archived);
            router.back();
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  field: { gap: Spacing.two },
  input: { fontSize: 17, padding: Spacing.three, borderRadius: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 12,
  },
  itemText: { flex: 1 },
  emojiRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  emojiInput: { width: 64, textAlign: 'center', fontSize: 28 },
  quick: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  quickItem: { padding: Spacing.one, borderRadius: 8 },
  quickEmoji: { fontSize: 24, lineHeight: 30 },
});
