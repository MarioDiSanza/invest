import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { create, open } from "react-native-plaid-link-sdk";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MainStackParamList } from "../../navigation/types";
import { useApi } from "../../context/AuthContext";
import type { BankAccount } from "../../api/types";
import { AccountCard } from "../../components/AccountCard";
import { Screen } from "../../components/Screen";
import { colors, radii, spacing, typography } from "../../theme";

type Props = NativeStackScreenProps<MainStackParamList, "ConnectBank">;

export function ConnectBankScreen({ route, navigation }: Props) {
  const api = useApi();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadAccounts() {
    const response = await api.get<{ accounts: BankAccount[] }>("/finance/accounts");
    setAccounts(response.accounts);
  }

  async function connect(bankAccountId?: string) {
    try {
      setBusy(true);
      setError(null);
      const response = await api.post<{ linkToken: string }>("/plaid/link-token", { bankAccountId });
      create({ token: response.linkToken });
      await open({
        onSuccess: async (success) => {
          if (bankAccountId) {
            await api.post("/plaid/sync");
          } else {
            await api.post("/plaid/exchange-token", {
              publicToken: success.publicToken,
              institutionName: success.metadata.institution?.name
            });
          }
          await loadAccounts();
          navigation.goBack();
        },
        onExit: (exit) => {
          if (exit.error) setError(exit.error.displayMessage ?? exit.error.errorMessage ?? "Plaid Link exited with an error.");
        }
      });
    } catch {
      setError("Could not start Plaid Link. Check sandbox credentials and API connectivity.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadAccounts().catch(() => setError("Could not load linked accounts."));
  }, []);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.stack}>
        <Text style={styles.title}>Linked accounts</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={() => connect()} disabled={busy}>
          {busy ? <ActivityIndicator color={colors.black} /> : <Text style={styles.buttonText}>Connect a bank</Text>}
        </Pressable>
        {accounts.map((account) => (
          <AccountCard key={account.id} account={account} onReauth={() => connect(account.id)} />
        ))}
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
  button: {
    height: 52,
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
  error: {
    ...typography.caption,
    color: colors.redMuted
  }
});
