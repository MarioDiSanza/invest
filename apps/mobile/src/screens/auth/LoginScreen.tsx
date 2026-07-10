import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "../../navigation/types";
import { Screen } from "../../components/Screen";
import { colors, radii, spacing, typography } from "../../theme";
import { useAuth } from "../../context/AuthContext";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("sam@example.com");
  const [password, setPassword] = useState("correct-horse");
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    try {
      setError(null);
      await signIn(email, password);
    } catch {
      setError("Could not sign in. Check the API is running and credentials are correct.");
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.kicker}>Invest</Text>
        <Text style={styles.title}>Your money, linked and clear.</Text>
      </View>
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.textMuted} autoCapitalize="none" value={email} onChangeText={setEmail} />
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.textMuted} secureTextEntry value={password} onChangeText={setPassword} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.primaryButton} onPress={handleLogin}>
          <Text style={styles.primaryText}>Sign in</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("Signup")}>
          <Text style={styles.link}>Create an account</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
    gap: spacing.sm
  },
  kicker: {
    ...typography.caption,
    color: colors.goldBright,
    textTransform: "uppercase"
  },
  title: {
    ...typography.display,
    color: colors.textPrimary
  },
  form: {
    gap: spacing.md
  },
  input: {
    height: 54,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    ...typography.body
  },
  primaryButton: {
    height: 54,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold
  },
  primaryText: {
    ...typography.body,
    color: colors.black,
    fontWeight: "800"
  },
  link: {
    ...typography.body,
    color: colors.goldBright,
    textAlign: "center"
  },
  error: {
    ...typography.caption,
    color: colors.redMuted
  }
});
