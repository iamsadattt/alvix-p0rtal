import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable, FadeInView, FloatingOrb, MOTION } from '../components/motion';
import { useAuth } from '../context/AuthContext';
import { defaultApiUrl } from '../lib/storage';
import { colors, radius, spacing } from '../lib/theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { user, apiUrl, updateApiUrl, loginAdmin, loginApplicant } = useAuth();
  const [kind, setKind] = useState<'applicant' | 'admin'>('applicant');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const [showServer, setShowServer] = useState(false);
  const [serverDraft, setServerDraft] = useState(apiUrl);
  const [serverSavedMsg, setServerSavedMsg] = useState('');

  // Sliding pill thumb state for Student / Staff switcher
  const [segWidth, setSegWidth] = useState(0);
  const thumbX = useRef(new Animated.Value(0)).current;
  const labelFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setServerDraft(apiUrl);
  }, [apiUrl]);

  useEffect(() => {
    if (user) {
      router.replace(user.role === 'APPLICANT' ? '/(applicant)' : '/(staff)');
    }
  }, [user]);

  useEffect(() => {
    if (segWidth <= 0) return;
    const half = (segWidth - 8) / 2;
    Animated.spring(thumbX, {
      toValue: kind === 'applicant' ? 0 : half,
      tension: 180,
      friction: 18,
      useNativeDriver: true,
    }).start();
    labelFade.setValue(0.35);
    Animated.timing(labelFade, {
      toValue: 1,
      duration: 220,
      easing: MOTION.easeOut,
      useNativeDriver: true,
    }).start();
  }, [kind, segWidth, thumbX, labelFade]);

  async function handleSubmit() {
    setErr('');
    if (!identifier.trim() || !password) {
      setErr(
        kind === 'admin'
          ? 'Enter your email and password.'
          : 'Enter your passport number and password.',
      );
      return;
    }
    setLoading(true);
    try {
      const signedIn =
        kind === 'admin'
          ? await loginAdmin(identifier, password)
          : await loginApplicant(identifier, password);
      router.replace(signedIn.role === 'APPLICANT' ? '/(applicant)' : '/(staff)');
    } catch (e: any) {
      setErr(e?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveServer() {
    setServerSavedMsg('');
    const saved = await updateApiUrl(serverDraft);
    setServerDraft(saved);
    setServerSavedMsg('Saved server URL');
    setTimeout(() => setServerSavedMsg(''), 2500);
  }

  const thumbWidth = segWidth > 0 ? (segWidth - 8) / 2 : 0;

  return (
    <LinearGradient colors={[colors.brand950, colors.brand900, colors.brand700]} style={styles.flex}>
      <FloatingOrb
        size={260}
        color="rgba(37, 99, 235, 0.22)"
        style={{ top: -60, right: -80 }}
        driftY={22}
        driftX={-12}
        duration={7000}
      />
      <FloatingOrb
        size={220}
        color="rgba(124, 58, 237, 0.18)"
        style={{ bottom: -40, left: -70 }}
        driftY={-18}
        driftX={16}
        duration={8200}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.container,
            { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <FadeInView duration={420} offsetY={22} scaleFrom={0.96} style={styles.card}>
            <FadeInView delay={80} duration={360} offsetY={12} style={styles.brandWrap}>
              <Image source={require('../../assets/logo.jpg')} style={styles.logo} />
              <Text style={styles.title}>Alvix Education</Text>
              <Animated.Text style={[styles.subtitle, { opacity: labelFade }]}>
                {kind === 'applicant' ? 'Student Self-Service Portal' : 'Staff Companion Portal'}
              </Animated.Text>
            </FadeInView>

            <View
              style={styles.segment}
              onLayout={(e) => setSegWidth(e.nativeEvent.layout.width)}
            >
              {thumbWidth > 0 && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.segThumb,
                    { width: thumbWidth, transform: [{ translateX: thumbX }] },
                  ]}
                />
              )}
              <Pressable
                onPress={() => {
                  setKind('applicant');
                  setIdentifier('');
                  setErr('');
                }}
                style={styles.segBtn}
              >
                <Ionicons
                  name="school-outline"
                  size={15}
                  color={kind === 'applicant' ? '#fff' : colors.subtle}
                />
                <Text style={[styles.segText, kind === 'applicant' && styles.segTextActive]}>
                  Student
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setKind('admin');
                  setIdentifier('');
                  setErr('');
                }}
                style={styles.segBtn}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={15}
                  color={kind === 'admin' ? '#fff' : colors.subtle}
                />
                <Text style={[styles.segText, kind === 'admin' && styles.segTextActive]}>
                  Staff
                </Text>
              </Pressable>
            </View>

            <Animated.View style={{ opacity: labelFade }}>
              <Text style={styles.lbl}>
                {kind === 'admin' ? 'Email address' : 'Passport number'}
              </Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name={kind === 'admin' ? 'mail-outline' : 'card-outline'}
                  size={18}
                  color={colors.subtle}
                  style={styles.inputIcon}
                />
                <TextInput
                  value={identifier}
                  onChangeText={(t) => setIdentifier(kind === 'applicant' ? t.toUpperCase() : t)}
                  placeholder={kind === 'admin' ? 'admin@example.com' : 'Passport number'}
                  placeholderTextColor="#64748b"
                  autoCapitalize={kind === 'admin' ? 'none' : 'characters'}
                  keyboardType={kind === 'admin' ? 'email-address' : 'default'}
                  autoCorrect={false}
                  style={styles.input}
                />
              </View>
            </Animated.View>

            <Text style={styles.lbl}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.subtle}
                style={styles.inputIcon}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#64748b"
                secureTextEntry={!showPw}
                autoCapitalize="none"
                style={[styles.input, { paddingRight: 44 }]}
              />
              <Pressable
                onPress={() => setShowPw((v) => !v)}
                style={styles.eyeBtn}
                accessibilityLabel={showPw ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPw ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.subtle}
                />
              </Pressable>
            </View>

            {err ? (
              <FadeInView duration={220} offsetY={6} style={styles.errBox}>
                <Ionicons name="alert-circle" size={16} color="#fca5a5" />
                <Text style={styles.errText}>{err}</Text>
              </FadeInView>
            ) : null}

            <AnimatedPressable
              onPress={handleSubmit}
              disabled={loading}
              scaleTo={0.965}
              style={{ marginTop: 6 }}
            >
              <LinearGradient
                colors={loading ? ['#334155', '#334155'] : [colors.accent500, colors.purple]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.submitText}>Sign in</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </AnimatedPressable>

            <Pressable onPress={() => setShowServer((v) => !v)} style={styles.serverToggle}>
              <Ionicons name="server-outline" size={14} color={colors.subtle} />
              <Text style={styles.serverToggleText}>
                {showServer ? 'Hide Server URL' : `Server: ${apiUrl}`}
              </Text>
            </Pressable>

            {showServer && (
              <FadeInView duration={240} offsetY={8} style={styles.serverBox}>
                <Text style={styles.serverHint}>
                  Use your PC&apos;s Wi-Fi IP (e.g. http://192.168.1.10:4000) when testing on a real phone.
                </Text>
                <TextInput
                  value={serverDraft}
                  onChangeText={setServerDraft}
                  placeholder={defaultApiUrl()}
                  placeholderTextColor="#64748b"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.serverInput}
                />
                <View style={styles.serverActions}>
                  <AnimatedPressable
                    onPress={() => setServerDraft(defaultApiUrl())}
                    style={styles.serverGhost}
                  >
                    <Text style={styles.serverGhostText}>Default</Text>
                  </AnimatedPressable>
                  <AnimatedPressable onPress={handleSaveServer} style={styles.serverSave}>
                    <Text style={styles.serverSaveText}>Save URL</Text>
                  </AnimatedPressable>
                </View>
                {serverSavedMsg ? <Text style={styles.serverSaved}>{serverSavedMsg}</Text> : null}
              </FadeInView>
            )}
          </FadeInView>

          <FadeInView delay={180} duration={360} offsetY={10}>
            <Text style={styles.footerHint}>
              Accounts are managed by Alvix Education Consultancy staff.
            </Text>
          </FadeInView>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 24,
  },
  brandWrap: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logo: {
    width: 62,
    height: 62,
    borderRadius: 18,
    marginBottom: 12,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.subtle,
    fontSize: 13.5,
    marginTop: 4,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: 'rgba(10,15,30,0.45)',
    borderRadius: radius.md,
    padding: 4,
    marginBottom: 20,
    position: 'relative',
  },
  segThumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    backgroundColor: colors.accent500,
    borderRadius: radius.sm,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.sm,
    zIndex: 1,
  },
  segText: {
    color: colors.subtle,
    fontSize: 13.5,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  lbl: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.subtle,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputWrap: {
    position: 'relative',
    marginBottom: 14,
    justifyContent: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: 13,
    zIndex: 1,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingLeft: 40,
    paddingRight: 14,
    color: '#fff',
    fontSize: 15,
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    padding: 4,
  },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(220,38,38,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.45)',
    borderRadius: radius.sm,
    padding: 10,
    marginBottom: 12,
  },
  errText: {
    color: '#fecaca',
    fontSize: 13,
    flex: 1,
  },
  submitBtn: {
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingVertical: 6,
  },
  serverToggleText: {
    color: colors.subtle,
    fontSize: 12,
  },
  serverBox: {
    marginTop: 8,
    backgroundColor: 'rgba(10,15,30,0.4)',
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  serverHint: {
    color: '#cbd5e1',
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 8,
  },
  serverInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#fff',
    fontSize: 13,
    marginBottom: 8,
  },
  serverActions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  serverGhost: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  serverGhostText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  serverSave: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.accent500,
  },
  serverSaveText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  serverSaved: {
    color: '#6ee7b7',
    fontSize: 11.5,
    marginTop: 6,
    textAlign: 'right',
  },
  footerHint: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 18,
  },
});
