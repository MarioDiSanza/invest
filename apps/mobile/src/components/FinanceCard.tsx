import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { colors, radii, shadows, spacing } from "../theme";

export function FinanceCard({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.lg,
    ...shadows.card
  }
});
