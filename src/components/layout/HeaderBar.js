import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, Modal, TextInput, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { ROLE_META, ROLES } from '../../services/userService';
import StatusBadge from '../common/StatusBadge';

export default function HeaderBar({
  zonasList,
  activeZone,
  onSelectZone,
  onAddZone,
  onOpenConfig,
  onLogout,
  user,
  permissions,
  isMobile,
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [modalVisible, setModalVisible] = useState(false);
  const [newZoneName, setNewZoneName] = useState('');

  const roleKey = user?.role || ROLES.INVITADO;
  const roleMeta = ROLE_META[roleKey] || ROLE_META.invitado;

  const handleCreateZone = () => {
    if (!permissions?.canManageZones || !newZoneName.trim()) return;
    onAddZone(newZoneName);
    setNewZoneName('');
    setModalVisible(false);
  };

  return (
    <View style={styles.header}>
      <Pressable style={styles.zoneSelector} onPress={() => setModalVisible(true)}>
        <Ionicons name="location-outline" size={18} color={colors.cyan} />
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.zoneLabel} numberOfLines={1}>
            {activeZone.nombre}
          </Text>
          <Text style={styles.zoneSub} numberOfLines={1}>
            {roleMeta.shortLabel} • {user?.name || 'Invitado'}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </Pressable>

      <View style={styles.rightActions}>
        {!isMobile && (
          <StatusBadge
            label={roleMeta.label}
            color={
              roleKey === ROLES.ADMIN
                ? colors.purple
                : roleKey === ROLES.TRABAJADOR
                ? colors.cyan
                : colors.amber
            }
            bg={
              roleKey === ROLES.ADMIN
                ? colors.purpleSoft
                : roleKey === ROLES.TRABAJADOR
                ? colors.cyanSoft
                : colors.amberSoft
            }
            dot={false}
          />
        )}

        <StatusBadge
          label={activeZone.actual.online ? (isMobile ? 'En línea' : 'ESP32 En línea') : 'Offline'}
          color={activeZone.actual.online ? colors.green : colors.red}
          bg={activeZone.actual.online ? colors.greenSoft : colors.redSoft}
        />

        <Pressable style={styles.iconBtn} onPress={toggleTheme} accessibilityLabel="Cambiar tema">
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={isDark ? colors.amber : colors.purple}
          />
        </Pressable>

        {isMobile && (
          <>
            <Pressable style={styles.iconBtn} onPress={onOpenConfig} accessibilityLabel="Configuración">
              <Ionicons name="settings-outline" size={18} color={colors.textPrimary} />
            </Pressable>
            <Pressable style={styles.iconBtn} onPress={onLogout} accessibilityLabel="Salir">
              <Ionicons name="log-out-outline" size={18} color={colors.red} />
            </Pressable>
          </>
        )}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setModalVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Zonas de Riego — UNIAJC Sede Sur</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={styles.zonesScroll} contentContainerStyle={styles.zonesList}>
              {zonasList.map((z) => {
                const selected = z.id === activeZone.id;
                return (
                  <Pressable
                    key={z.id}
                    style={[styles.zoneOption, selected && styles.zoneOptionActive]}
                    onPress={() => {
                      onSelectZone(z.id);
                      setModalVisible(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionName}>{z.nombre}</Text>
                      <Text style={styles.optionMeta}>
                        Humedad: {z.actual.humedad_suelo}% • {z.cultivo}
                      </Text>
                    </View>
                    {selected && <Ionicons name="checkmark-circle" size={20} color={colors.cyan} />}
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Solo el Administrador ve el formulario para crear nuevas zonas */}
            {permissions?.canManageZones && (
              <View style={styles.addRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Agregar nueva zona del campus..."
                  placeholderTextColor={colors.textMuted}
                  value={newZoneName}
                  onChangeText={setNewZoneName}
                />
                <Pressable style={styles.addBtn} onPress={handleCreateZone}>
                  <Ionicons name="add" size={20} color={colors.textOnAccent} />
                </Pressable>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: colors.bgSidebar,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 8,
    },
    zoneSelector: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.bgCard,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 6,
      gap: 7,
      flexShrink: 1,
      maxWidth: '52%',
    },
    zoneLabel: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '700',
    },
    zoneSub: {
      color: colors.textMuted,
      fontSize: 11,
    },
    rightActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.bgCard,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    modalCard: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '80%',
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.borderLight,
      padding: 18,
      gap: 12,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    modalTitle: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
      flex: 1,
    },
    zonesScroll: {
      maxHeight: 280,
    },
    zonesList: {
      gap: 8,
    },
    zoneOption: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      borderRadius: 12,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    zoneOptionActive: {
      borderColor: colors.cyan,
      backgroundColor: colors.cyanSoft,
    },
    optionName: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    optionMeta: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 2,
    },
    addRow: {
      flexDirection: 'row',
      gap: 8,
      paddingTop: 4,
    },
    input: {
      flex: 1,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 9,
      color: colors.textPrimary,
      fontSize: 13,
    },
    addBtn: {
      width: 42,
      borderRadius: 10,
      backgroundColor: colors.cyan,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });