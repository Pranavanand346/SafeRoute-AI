import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BrandColors, Card3DShadow, Radii, Spacing } from '../constants/theme';
import { api, saveToken } from '../services/api';

export default function LoginScreen() {
  const router = useRouter();
  const { vehicle } = useLocalSearchParams<{ vehicle?: string }>();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password || (isRegister && !fullName)) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      if (isRegister) {
        await api.register(email.trim(), fullName.trim(), password);
      }
      const res = await api.login(email.trim(), password);
      await saveToken(res.access_token);
      if (vehicle) {
        await api.addVehicle(vehicle, `My ${vehicle.replace('_', ' ')}`, true).catch(() => {});
      }
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Authentication Error', e.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{isRegister ? 'Create Account' : 'Welcome Back'}</Text>
      <Text style={styles.subtitle}>Connect to SafeRoute AI Intelligence</Text>

      {isRegister && (
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          placeholderTextColor={BrandColors.textMuted}
          value={fullName}
          onChangeText={setFullName}
        />
      )}
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={BrandColors.textMuted}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor={BrandColors.textMuted}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={[styles.cta, Card3DShadow]} onPress={handleSubmit} disabled={loading}>
        {loading ? (
          <ActivityIndicator color={BrandColors.midnightTeal} />
        ) : (
          <Text style={styles.ctaText}>{isRegister ? 'Register & Continue' : 'Sign In'}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsRegister(!isRegister)} style={styles.switchBtn}>
        <Text style={styles.switchText}>
          {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.skipBtn}>
        <Text style={styles.skipText}>Continue as Guest (Read-Only Map)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.midnightTeal, padding: Spacing.lg, justifyContent: 'center' },
  title: { color: BrandColors.textLight, fontSize: 28, fontWeight: '900' },
  subtitle: { color: BrandColors.brightCyan, fontSize: 14, marginBottom: Spacing.lg, marginTop: 4 },
  input: {
    backgroundColor: BrandColors.surfaceCard,
    color: BrandColors.textLight,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: BrandColors.borderGlow,
  },
  cta: {
    backgroundColor: BrandColors.electricLime,
    padding: Spacing.md,
    borderRadius: Radii.pill,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  ctaText: { color: BrandColors.midnightTeal, fontSize: 16, fontWeight: '900' },
  switchBtn: { marginTop: Spacing.md, alignItems: 'center' },
  switchText: { color: BrandColors.icyBlue, fontSize: 13 },
  skipBtn: { marginTop: Spacing.lg, alignItems: 'center' },
  skipText: { color: BrandColors.textMuted, fontSize: 12, textDecorationLine: 'underline' },
});
