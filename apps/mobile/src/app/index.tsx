import { Text, View } from "react-native";

import { tokens } from "@plantpulse/design-tokens";

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <Text className="text-2xl font-bold text-primary">PlantPulse</Text>
      {/* Accent bar: color comes straight from the shared design tokens. */}
      <View
        className="mt-3 h-1 w-16 rounded-full"
        style={{ backgroundColor: tokens.color.primary }}
      />
      <Text className="mt-3 text-sm text-muted-foreground">Care made simple</Text>
    </View>
  );
}
