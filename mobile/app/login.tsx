import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BrandColors, Fonts } from '../constants/theme';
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
      if (isRegister) await api.register(email.trim(), fullName.trim(), password);
      const res = await api.login(email.trim(), password);
      await saveToken(res.access_token);
      if (vehicle) await api.addVehicle(vehicle, `My ${vehicle.replace('_', ' ')}`, true).catch(() => {});
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Authentication Error', e.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>SAFEROUTE</Text>
        <Text style={styles.tag}>{isRegister ? 'REGISTER' : 'SIGN IN'}</Text>
      </View>

      <View style={styles.heroBox}>
        <Text style={styles.title}>{isRegister ? 'CREATE ACCOUNT.' : 'WELCOME BACK.'}</Text>
      </View>

      {isRegister && (
        <TextInput style={styles.input} placeholder="Full Name" placeholderTextColor="#52606A" value={fullName} onChangeText={setFullName} />
      )}
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#52606A" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#52606A" secureTextEntry value={password} onChangeText={setPassword} />

      <TouchableOpacity style={styles.cta} onPress={handleSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color={BrandColors.ink} /> : <Text style={styles.ctaTxt}>{isRegister ? 'REGISTER →' : 'SIGN IN →'}</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsRegister(!isRegister)} style={styles.linkRow}>
        <Text style={styles.linkTxt}>{isRegister ? 'HAVE AN ACCOUNT? SIGN IN' : 'NO ACCOUNT? REGISTER'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.linkRow}>
        <Text style={styles.linkTxt}>CONTINUE AS GUEST →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BrandColors.background, paddingTop: 42 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  brand: { fontFamily: Fonts.display, fontSize: 18, color: BrandColors.ink },
  tag: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
  heroBox: { padding: 16, borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  title: { fontFamily: Fonts.display, fontSize: 36, color: BrandColors.ink },
  input: { minHeight: 52, borderBottomWidth: 1.5, borderColor: BrandColors.ink, paddingHorizontal: 16, fontFamily: Fonts.body, fontSize: 14, color: BrandColors.ink },
  cta: { minHeight: 56, backgroundColor: BrandColors.primary, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  ctaTxt: { fontFamily: Fonts.display, fontSize: 22, color: BrandColors.ink },
  linkRow: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1.5, borderColor: BrandColors.ink },
  linkTxt: { fontFamily: Fonts.mono, fontSize: 11, color: BrandColors.ink },
});
