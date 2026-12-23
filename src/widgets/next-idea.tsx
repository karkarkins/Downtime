import { Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import type { WidgetIdea } from '@/lib/widget-ideas';

// Runs on its own inside the widget: it can only use its props and SwiftUI components.
// Tapping a widget opens the app without any extra code.
function NextIdea(props: Partial<WidgetIdea>) {
  'widget';
  return (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[
        frame({ maxWidth: 10000, maxHeight: 10000, alignment: 'leading' }),
        containerBackground('#208AEF', 'widget'),
      ]}>
      <Text modifiers={[font({ size: 34 })]}>{props.emoji ?? '🎲'}</Text>
      <Spacer />
      <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle('#FFFFFFCC')]}>
        Got some free time?
      </Text>
      <Text
        modifiers={[
          font({ size: 18, weight: 'bold' }),
          foregroundStyle('#FFFFFF'),
          lineLimit(2),
          minimumScaleFactor(0.7),
        ]}>
        {props.name ?? 'Add an activity'}
      </Text>
    </VStack>
  );
}

// The name matches the widget's entry in app.json.
export default createWidget<Partial<WidgetIdea>>('NextIdea', NextIdea);
