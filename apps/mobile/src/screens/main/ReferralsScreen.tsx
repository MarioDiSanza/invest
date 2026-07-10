import { Pressable, StyleSheet, Text, View } from "react-native";
import { FinanceCard } from "../../components/FinanceCard";
import { Metric } from "../../components/Metric";
import { Screen } from "../../components/Screen";
import { colors, radii, spacing, typography } from "../../theme";

export function ReferralsScreen() {
  return (
    <Screen>
      <View style={styles.stack}>
        <FinanceCard>
          <Metric label="Reward credits" value="$25" tone="gold" />
          <Text style={styles.caption}>Ledger credits only. No payout rails are connected.</Text>
        </FinanceCard>
        <FinanceCard>
          <Text style={styles.label}>Your code</Text>
          <Text style={styles.code}>GOLD8K2Q</Text>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Share referral link</Text>
          </Pressable>
        </FinanceCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: "uppercase"
  },
  code: {
    ...typography.display,
    color: colors.textPrimary,
    marginVertical: spacing.md
  },
  button: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center"
  },
  buttonText: {
    ...typography.body,
    color: colors.goldBright,
    fontWeight: "800"
  }
});
