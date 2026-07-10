import { Pressable, StyleSheet, Text, View } from "react-native";
import type { BankAccount } from "../api/types";
import { colors, radii, spacing, typography } from "../theme";
import { FinanceCard } from "./FinanceCard";

type Props = {
  account: BankAccount;
  onReauth?: () => void;
};

export function AccountCard({ account, onReauth }: Props) {
  const statusColor = account.status === "healthy" ? colors.green : account.status === "needs_reauth" ? colors.goldBright : colors.redMuted;
  return (
    <FinanceCard>
      <View style={styles.row}>
        <View>
          <Text style={styles.name}>{account.name}</Text>
          <Text style={styles.caption}>
            {account.institutionName ?? "Linked bank"} {account.mask ? `••${account.mask}` : ""}
          </Text>
        </View>
        <View style={[styles.badge, { borderColor: statusColor }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>{account.status.replace("_", " ")}</Text>
        </View>
      </View>
      <Text style={styles.balance}>${Number(account.currentBalance).toLocaleString()}</Text>
      {account.status === "needs_reauth" ? (
        <Pressable style={styles.reauth} onPress={onReauth}>
          <Text style={styles.reauthText}>Refresh login</Text>
        </Pressable>
      ) : null}
    </FinanceCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md
  },
  name: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: "800"
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs
  },
  badge: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    height: 28,
    justifyContent: "center"
  },
  badgeText: {
    ...typography.caption,
    textTransform: "capitalize"
  },
  balance: {
    ...typography.title,
    color: colors.textPrimary,
    marginTop: spacing.lg
  },
  reauth: {
    marginTop: spacing.md,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  reauthText: {
    ...typography.body,
    color: colors.black,
    fontWeight: "800"
  }
});
