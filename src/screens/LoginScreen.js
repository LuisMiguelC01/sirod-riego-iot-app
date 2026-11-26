import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../hooks/useResponsive';
import { loginWithEmail, USE_FIREBASE_AUTH } from '../services/authService';

export default function LoginScreen({ onBack, onAuthSuccess, onEnterGuest }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { isCompactLandscape } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isCompactLandscape), [colors, isCompactLandscape]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async () => {
    if (loading) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const user = await loginWithEmail(email, password);
      onAuthSuccess(user);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (tipo) => {
    setEmail(tipo === 'admin' ? 'admin@sirod.app' : 'operario@sirod.app');
    setPassword('123456');
    setErrorMsg('');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={isCompactLandscape ? styles.cardLandscape : styles.card}>
            {/* Columna izquierda en horizontal / Cabecera en vertical */}
            <View style={isCompactLandscape ? styles.leftCol : styles.headerCol}>
              <View style={styles.topRow}>
                <Pressable style={styles.backBtn} onPress={onBack}>
                  <Ionicons name="arrow-back" size={17} color={colors.textPrimary} />
                  <Text style={styles.backText}>Volver</Text>
                </Pressable>

                <Pressable style={styles.iconBtn} onPress={toggleTheme}>
                  <Ionicons
                    name={isDark ? 'sunny-outline' : 'moon-outline'}
                    size={17}
                    color={isDark ? colors.amber : colors.purple}
                  />
                </Pressable>
              </View>

              <View style={isCompactLandscape ? styles.titleBlockLeft : styles.titleBlock}>
                <View style={styles.miniLogo}>
                  <Ionicons name="water" size={22} color={colors.cyan} />
                </View>
                <Text style={styles.title}>Iniciar sesión</Text>
                <Text style={[styles.subtitle, isCompactLandscape && styles.textLeft]}>
                  Acceso exclusivo para Administradores y Trabajadores de SIROD — UNIAJC Sede Sur.
                </Text>
              </View>

              {isCompactLandscape && (
                <>
                  <View style={styles.infoBox}>
                    <Ionicons name="shield-checkmark-outline" size={15} color={colors.cyan} />
                    <Text style={styles.infoText}>
                      Las cuentas de trabajador las crea únicamente el Administrador.
                    </Text>
                  </View>

                  <Pressable style={styles.guestLinkBtnLeft} onPress={onEnterGuest}>
                    <Text style={styles.guestLinkText}>
                      ¿Visitante? <Text style={styles.guestLinkAccent}>Entrar como invitado</Text>
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            {/* Columna derecha en horizontal / Formulario en vertical */}
            <View style={isCompactLandscape ? styles.rightCol : styles.formCol}>
              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              <View style={styles.form}>
                <View style={styles.field}>
                  <Text style={styles.label}>Correo electrónico</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="mail-outline" size={17} color={colors.textMuted} />
                    <TextInput
                      style={styles.input}
                      placeholder="admin@sirod.app"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Contraseña</Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="lock-closed-outline" size={17} color={colors.textMuted} />
                    <TextInput
                      style={styles.input}
                      placeholder="Ingresa tu contraseña"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                      onSubmitEditing={handleSubmit}
                    />
                    <Pressable onPress={() => setShowPassword((prev) => !prev)}>
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={18}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>

                {!USE_FIREBASE_AUTH && (
                  <View style={styles.demoRow}>
                    <Pressable style={styles.demoChip} onPress={() => fillDemoAccount('admin')}>
                      <Text style={styles.demoChipText}>Demo Admin</Text>
                    </Pressable>
                    <Pressable style={styles.demoChip} onPress={() => fillDemoAccount('operario')}>
                      <Text style={styles.demoChipText}>Demo Trabajador</Text>
                    </Pressable>
                  </View>
                )}

                <Pressable
                  style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
                  onPress={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={colors.textOnAccent} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Ingresar</Text>
                  )}
                </Pressable>
              </View>

              {!isCompactLandscape && (
                <>
                  <View style={styles.infoBox}>
                    <Ionicons name="shield-checkmark-outline" size={16} color={colors.cyan} />
                    <Text style={styles.infoText}>
                      Por seguridad del sistema hídrico, las cuentas de trabajador son creadas únicamente por el Administrador.
                    </Text>
                  </View>

                  <Pressable style={styles.guestLinkBtn} onPress={onEnterGuest}>
                    <Text style={styles.guestLinkText}>
                      ¿Eres jurado o visitante?{' '}
                      <Text style={styles.guestLinkAccent}>Entrar como invitado (Solo lectura)</Text>
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors, compact) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: compact ? 12 : 18,
    },
    card: {
      width: '100%',
      maxWidth: 440,
      alignSelf: 'center',
      backgroundColor: colors.bgCard,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 16,
    },
    cardLandscape: {
      width: '100%',
      maxWidth: 780,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.bgCard,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 20,
    },
    headerCol: {
      gap: 14,
    },
    formCol: {
      gap: 14,
    },
    leftCol: {
      flex: 0.95,
      gap: 10,
      justifyContent: 'space-between',
    },
    rightCol: {
      flex: 1.05,
      backgroundColor: colors.bgCardAlt,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 10,
    },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 10,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
    },
    backText: {
      color: colors.textPrimary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    titleBlock: {
      alignItems: 'center',
      gap: 6,
    },
    titleBlockLeft: {
      alignItems: 'flex-start',
      gap: 4,
    },
    miniLogo: {
      width: compact ? 40 : 48,
      height: compact ? 40 : 48,
      borderRadius: 12,
      backgroundColor: colors.cyanSoft,
      borderWidth: 1,
      borderColor: colors.cyan,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: colors.textPrimary,
      fontSize: compact ? 19 : 22,
      fontWeight: '800',
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: compact ? 11.5 : 13,
      textAlign: 'center',
      lineHeight: compact ? 16 : 18,
    },
    textLeft: {
      textAlign: 'left',
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.redSoft,
      borderWidth: 1,
      borderColor: colors.red,
      borderRadius: 10,
      padding: 8,
    },
    errorText: {
      color: colors.red,
      fontSize: 11.5,
      fontWeight: '600',
      flex: 1,
    },
    form: {
      gap: compact ? 9 : 12,
    },
    field: {
      gap: 4,
    },
    label: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 11,
      paddingHorizontal: 11,
      height: compact ? 42 : 46,
    },
    input: {
      flex: 1,
      color: colors.textPrimary,
      fontSize: 13.5,
    },
    demoRow: {
      flexDirection: 'row',
      gap: 8,
    },
    demoChip: {
      backgroundColor: colors.cyanSoft,
      borderWidth: 1,
      borderColor: colors.cyan,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    demoChipText: {
      color: colors.cyan,
      fontSize: 11.5,
      fontWeight: '700',
    },
    primaryBtn: {
      backgroundColor: colors.cyan,
      borderRadius: 11,
      paddingVertical: compact ? 11 : 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 2,
    },
    primaryBtnText: {
      color: colors.textOnAccent,
      fontSize: 14.5,
      fontWeight: '700',
    },
    infoBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: compact ? 8 : 10,
    },
    infoText: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 15,
      flex: 1,
    },
    guestLinkBtn: {
      alignItems: 'center',
      paddingVertical: 4,
    },
    guestLinkBtnLeft: {
      alignItems: 'flex-start',
      paddingVertical: 2,
    },
    guestLinkText: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    guestLinkAccent: {
      color: colors.cyan,
      fontWeight: '700',
    },
  });