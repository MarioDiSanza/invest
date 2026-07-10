import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AccountCard } from "../../components/AccountCard";
import { FinanceCard } from "../../components/FinanceCard";
import { Screen } from "../../components/Screen";
import { useApi, useAuth } from "../../context/AuthContext";
import type { BankAccount } from "../../api/types";
import type { MainStackParamList, MainTabParamList } from "../../navigation/types";
import { colors, radii, spacing, typography } from "../../theme";

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, "Profile">, NativeStackScreenProps<MainStackParamList>>;

export function ProfileScreen({ navigation }: Props) {
  const api = useApi();
  const { signOut } = useAuth();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);

  useEffect(() => {
    api.get<{ accounts: BankAccount[] }>("/finance/accounts")
      .then((response) => setAccounts(response.accounts))
      .catch(() => undefined);
  }, [api]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.stack}>
        <FinanceCard>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.caption}>JWT session active. Biometric unlock can be layered over this token on device.</Text>
        </FinanceCard>
        <Pressable style={styles.button} onPress={() => navigation.navigate("ConnectBank")}>
          <Text style={styles.buttonText}>Connect a bank</Text>
        </Pressable>
        {accounts.map((account) => (
          <AccountCard key={account.id} account={account} onReauth={() => navigation.navigate("ConnectBank", { bankAccountId: account.id })} />
        ))}
        <FinanceCard>
          <Text style={styles.rowTitle}>Security</Text>
          <Text style={styles.caption}>Plaid Link only. No raw bank credentials are collected or stored.</Text>
        </FinanceCard>
        <Pressable style={styles.secondaryButton} onPress={signOut}>
          <Text style={styles.secondaryText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.md,
    paddingBottom: spacing.xxl
  },
  title: {
    ...typography.title,
    color: colors.textPrimary
  },
  rowTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: "800",
    marginBottom: spacing.sm
  },
  caption: {
    ...typography.caption,
    color: colors.textSecondary
  },
  button: {
    height: 50,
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
  secondaryButton: {
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center"
  },
  secondaryText: {
    ...typography.body,
    color: colors.textPrimary
  }
});
