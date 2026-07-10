import { Pressable, StyleSheet, Text, View } from "react-native";
import { FinanceCard } from "../../components/FinanceCard";
import { Screen } from "../../components/Screen";
import { colors, radii, spacing, typography } from "../../theme";

export function SavingsScreen() {
  return (
    <Screen>
      <View style={styles.stack}>
        <FinanceCard>
          <Text style={styles.label}>Emergency fund</Text>
          <Text style={styles.value}>$4,280</Text>
          <Text style={styles.caption}>of $10,000 by Dec 2026</Text>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Add to goal</Text>
          </Pressable>
        </FinanceCard>
        <FinanceCard>
          <View style={styles.row}>
            <Text style={styles.label}>Round-ups</Text>
            <Text style={styles.status}>Stubbed</Text>
          </View>
          <Text style={styles.caption}>
            Track-only for now. No money movement is performed in this scaffold.
          </Text>
        </FinanceCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: "800"
  },
  value: {
    ...typography.display,
    color: colors.goldBright,
    marginTop: spacing.sm
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm
  },
  button: {
    marginTop: spacing.lg,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  buttonText: {
    ...typography.body,
    color: colors.black,
    fontWeight: "800"
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  status: {
    ...typography.caption,
    color: colors.goldBright
  }
});
