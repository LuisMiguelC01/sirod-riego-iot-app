import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import StatusBadge from '../components/common/StatusBadge';
import FormattedText from '../components/common/FormattedText';
import {
  askSirodAssistant,
  generateDailyDiagnostic,
  isGeminiConfigured,
} from '../services/geminiService';

const QUICK_PROMPTS = [
  '¿Cómo está la cancha deportiva hoy?',
  '¿Debo abrir o cerrar la válvula de bola?',
  'Analiza el agua del aljibe (TDS)',
  '¿Cómo reducimos los 13.000 L/día de riego?',
];

export default function AsistenteIAScreen({
  sirod,
  messages,
  setMessages,
  onResetChat,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { activeZone, allAlerts } = sirod;
  const geminiReady = isGeminiConfigured();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('Analizando lecturas del ESP32...');
  const [androidKbPadding, setAndroidKbPadding] = useState(0);

  const isSendingRef = useRef(false);
  const scrollRef = useRef(null);
  const kbOpenRef = useRef(false);
  const idleHeightRef = useRef(0);
  const currentHeightRef = useRef(0);

  const scrollToBottom = (delay = 90) => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, delay);
  };

  useEffect(() => {
    if (Platform.OS !== 'android') {
      const sub = Keyboard.addListener('keyboardWillShow', () => scrollToBottom(80));
      return () => sub.remove();
    }

    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      kbOpenRef.current = true;
      const kbHeight = e?.endCoordinates?.height || 0;

      // Esperar un instante para comprobar si Android redimensionó el contenedor o no
      setTimeout(() => {
        const idleH = idleHeightRef.current;
        const currH = currentHeightRef.current;
        const shrunkByOS = idleH > 0 && currH > 0 ? idleH - currH : 0;

        // Si Android NO encogió la ventana, subimos la barra manualmente sobre el teclado
        if (shrunkByOS < kbHeight * 0.45) {
          const offset = Math.max(0, Math.round(kbHeight - insets.bottom + 12));
          setAndroidKbPadding(offset);
        } else {
          setAndroidKbPadding(0);
        }
        scrollToBottom(80);
      }, 60);
    });

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      kbOpenRef.current = false;
      setAndroidKbPadding(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [insets.bottom]);

  const handleContainerLayout = (e) => {
    const h = e.nativeEvent.layout.height;
    currentHeightRef.current = h;
    if (!kbOpenRef.current && h > 0) {
      idleHeightRef.current = h;
    }
  };

  const handleRunDiagnostic = async () => {
    if (isSendingRef.current) return;

    isSendingRef.current = true;
    setSending(true);
    setLoadingLabel('Generando diagnóstico proactivo con sensores en vivo...');

    const reqMsg = {
      id: `diag_u_${Date.now()}`,
      role: 'user',
      text: `Analizar estado actual de ${activeZone.nombre}`,
    };
    setMessages((prev) => [...prev, reqMsg]);
    scrollToBottom(80);

    try {
      const result = await generateDailyDiagnostic(activeZone, allAlerts);
      setMessages((prev) => [
        ...prev,
        {
          id: `diag_a_${Date.now()}`,
          role: 'assistant',
          senderLabel: 'SIROD IA • Diagnóstico Proactivo',
          text: result,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `diag_err_${Date.now()}`,
          role: 'assistant',
          text: `No se pudo generar el diagnóstico con Gemini: ${error.message}`,
        },
      ]);
    } finally {
      isSendingRef.current = false;
      setSending(false);
      scrollToBottom(120);
    }
  };

  const handleSend = async (overrideText) => {
    const textToSend = (overrideText !== undefined ? overrideText : input).trim();
    if (!textToSend || isSendingRef.current) return;

    isSendingRef.current = true;
    setSending(true);
    setLoadingLabel('Analizando lecturas del ESP32...');
    setInput('');

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: textToSend };
    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    scrollToBottom(80);

    try {
      const reply = await askSirodAssistant(textToSend, activeZone, allAlerts, updatedHistory);
      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', text: reply },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: `Ocurrió un problema conectando con Gemini API: ${error.message}`,
        },
      ]);
    } finally {
      isSendingRef.current = false;
      setSending(false);
      scrollToBottom(120);
    }
  };

  const chatBody = (
    <>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollToBottom(50)}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Asistente Inteligente SIROD</Text>
            <Text style={styles.pageSub}>
              Diagnóstico operativo y soporte hídrico conectado a tus sensores en vivo.
            </Text>
          </View>
          <View style={styles.headerActions}>
            <StatusBadge
              label={geminiReady ? 'Gemini API Activa' : 'Modo Local'}
              color={geminiReady ? colors.purple : colors.amber}
              bg={geminiReady ? colors.purpleSoft : colors.amberSoft}
            />
            {messages.length > 1 && (
              <Pressable
                style={styles.clearBtn}
                onPress={onResetChat}
                accessibilityLabel="Limpiar chat"
              >
                <Ionicons name="trash-outline" size={16} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.diagBar}>
          <View style={styles.diagTitleRow}>
            <Ionicons name="sparkles" size={18} color={colors.purple} />
            <View style={{ flex: 1 }}>
              <Text style={styles.diagTitle}>Diagnóstico Proactivo Diario</Text>
              <Text style={styles.diagSub} numberOfLines={1}>
                Envía el análisis de {activeZone.nombre} al chat
              </Text>
            </View>
          </View>
          <Pressable
            style={[styles.diagBtn, sending && { opacity: 0.55 }]}
            onPress={handleRunDiagnostic}
            disabled={sending}
          >
            <Text style={styles.diagBtnText}>Analizar ahora</Text>
          </Pressable>
        </View>

        <View style={styles.chipsWrap}>
          {QUICK_PROMPTS.map((prompt) => (
            <Pressable
              key={prompt}
              style={styles.chip}
              onPress={() => handleSend(prompt)}
              disabled={sending}
            >
              <Text style={styles.chipText}>{prompt}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.chatList}>
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <View
                key={msg.id}
                style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}
              >
                <Text style={[styles.bubbleSender, isUser && { color: colors.textOnAccent }]}>
                  {isUser ? 'Tú' : msg.senderLabel || 'SIROD IA'}
                </Text>
                <FormattedText
                  text={msg.text}
                  color={isUser ? colors.textOnAccent : colors.textPrimary}
                  accentColor={isUser ? colors.textOnAccent : colors.cyan}
                  fontSize={13.5}
                />
              </View>
            );
          })}

          {sending && (
            <View style={[styles.bubble, styles.aiBubble, styles.loadingBubble]}>
              <ActivityIndicator size="small" color={colors.purple} />
              <Text style={styles.loadingText}>{loadingLabel}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Escribe tu pregunta sobre humedad, válvula o TDS..."
          placeholderTextColor={colors.textMuted}
          value={input}
          onChangeText={setInput}
          onFocus={() => scrollToBottom(120)}
          returnKeyType="send"
          blurOnSubmit={false}
          multiline
          maxLength={400}
        />
        <Pressable
          style={[styles.sendBtn, (sending || !input.trim()) && { opacity: 0.5 }]}
          onPress={() => handleSend()}
          disabled={sending || !input.trim()}
        >
          <Ionicons name="send" size={18} color={colors.textOnAccent} />
        </Pressable>
      </View>
    </>
  );

  if (Platform.OS === 'ios') {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior="padding"
        keyboardVerticalOffset={90}
      >
        {chatBody}
      </KeyboardAvoidingView>
    );
  }

  return (
    <View
      style={[styles.container, { paddingBottom: androidKbPadding }]}
      onLayout={handleContainerLayout}
    >
      {chatBody}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    scroll: {
      flex: 1,
    },
    content: {
      padding: 14,
      gap: 12,
      paddingBottom: 18,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    clearBtn: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor: colors.bgCard,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pageTitle: {
      color: colors.textPrimary,
      fontSize: 19,
      fontWeight: '700',
    },
    pageSub: {
      color: colors.textSecondary,
      fontSize: 12.5,
      marginTop: 2,
    },
    diagBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.bgCard,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.purple,
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 10,
    },
    diagTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      flex: 1,
    },
    diagTitle: {
      color: colors.textPrimary,
      fontSize: 13.5,
      fontWeight: '700',
    },
    diagSub: {
      color: colors.textMuted,
      fontSize: 11,
    },
    diagBtn: {
      backgroundColor: colors.purpleSoft,
      borderWidth: 1,
      borderColor: colors.purple,
      borderRadius: 9,
      paddingHorizontal: 11,
      paddingVertical: 7,
    },
    diagBtnText: {
      color: colors.purple,
      fontSize: 12,
      fontWeight: '700',
    },
    chipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
    },
    chip: {
      backgroundColor: colors.bgCard,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 6,
    },
    chipText: {
      color: colors.cyan,
      fontSize: 12,
      fontWeight: '600',
    },
    chatList: {
      gap: 10,
    },
    bubble: {
      maxWidth: '90%',
      borderRadius: 14,
      padding: 12,
      gap: 5,
    },
    userBubble: {
      alignSelf: 'flex-end',
      backgroundColor: colors.cyan,
    },
    aiBubble: {
      alignSelf: 'flex-start',
      backgroundColor: colors.bgCard,
      borderWidth: 1,
      borderColor: colors.border,
    },
    bubbleSender: {
      color: colors.purple,
      fontSize: 11,
      fontWeight: '700',
    },
    loadingBubble: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    loadingText: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    inputBar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: colors.bgSidebar,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    input: {
      flex: 1,
      minHeight: 42,
      maxHeight: 96,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 13,
      paddingVertical: 9,
      color: colors.textPrimary,
      fontSize: 14,
    },
    sendBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.cyan,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });