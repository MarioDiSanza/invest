import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Screen } from "../../components/Screen";
import { colors, radii, spacing, typography } from "../../theme";
import { useAuth } from "../../context/AuthContext";

export function SignupScreen() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSignup() {
    try {
      setError(null);
      await signUp(email, password);
    } catch {
      setError("Could not create account. Use a valid email and 8+ character password.");
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.kicker}>Start free</Text>
        <Text style={styles.title}>Build a smarter money habit.</Text>
      </View>
      <View style={styles.form}>
        <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.textMuted} autoCapitalize="none" value={email} onChangeText={setEmail} />
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.textMuted} secureTextEntry value={password} onChangeText={setPassword} />
        <TextInput style={styles.input} placeholder="Referral code (optional)" placeholderTextColor={colors.textMuted} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.primaryButton} onPress={handleSignup}>
          <Text style={styles.primaryText}>Create account</Text>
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
  error: {
    ...typography.caption,
    color: colors.redMuted
  }
});
