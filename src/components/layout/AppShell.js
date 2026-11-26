import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, Keyboard, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ROLE_META, ROLES } from '../../services/userService';
import HeaderBar from './HeaderBar';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid-outline', mobile: true },
  { key: 'control', label: 'Operación', icon: 'hand-left-outline', mobile: true },
  { key: 'alertas', label: 'Alertas', icon: 'warning-outline', mobile: true },
  { key: 'historial', label: 'Historial', icon: 'stats-chart-outline', mobile: true },
  { key: 'ia', label: 'Asistente IA', icon: 'sparkles-outline', mobile: true },
  { key: 'config', label: 'Configuración', icon: 'settings-outline', mobile: false },
];

export default function AppShell({ activeTab, onSelectTab, sirod, user, onLogout, children }) {
  const { colors } = useTheme();
  const { showSidebar, isMobile, isShortHeight } = useResponsive();
  const styles = useMemo(() => createStyles(colors, isShortHeight), [colors, isShortHeight]);
  const { activeAlertsCount, activeZone, zonasList, setActiveZoneId, addZone, permissions } = sirod;

  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const roleKey = user?.role || ROLES.INVITADO;
  const roleMeta = ROLE_META[roleKey] || ROLE_META.invitado;
  const flujoActivo =
    (activeZone.actual.caudal_lpm || 0) > 0.05 || Boolean(activeZone.actual.valvula_abierta);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.root}>
        {showSidebar && (
          <View style={styles.sidebar}>
            <View style={styles.brandBox}>
              <View style={styles.logoCircle}>
                <Ionicons name="water" size={isShortHeight ? 18 : 22} color={colors.cyan} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.brandName}>SIROD</Text>
                <Text style={styles.brandSub} numberOfLines={1}>
                  UNIAJC Sede Sur
                </Text>
              </View>
            </View>

            {/* Menú desplazable para que nunca se monten botones al girar el celular */}
            <ScrollView
              style={styles.navScroll}
              contentContainerStyle={styles.navList}
              showsVerticalScrollIndicator={false}
            >
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.key;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.navItem, active && styles.navItemActive]}
                    onPress={() => onSelectTab(item.key)}
                  >
                    <Ionicons
                      name={item.icon}
                      size={isShortHeight ? 17 : 19}
                      color={active ? colors.cyan : colors.textSecondary}
                    />
                    <Text
                      style={[styles.navText, active && styles.navTextActive]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {item.key === 'alertas' && activeAlertsCount > 0 && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{activeAlertsCount}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.sidebarFooter}>
              {!isShortHeight && (
                <View style={styles.systemCard}>
                  <Text style={styles.sysTitle}>Estado del sistema</Text>
                  <View style={styles.sysRow}>
                    <Ionicons
                      name={activeZone.actual.online ? 'checkmark-circle' : 'close-circle'}
                      size={16}
                      color={activeZone.actual.online ? colors.green : colors.red}
                    />
                    <Text
                      style={[
                        styles.sysStatus,
                        { color: activeZone.actual.online ? colors.green : colors.red },
                      ]}
                    >
                      {activeZone.actual.online ? 'ESP32 Activo' : 'Sin señal'}
                    </Text>
                  </View>
                  <Text style={styles.sysMeta}>
                    Válvula: {flujoActivo ? 'ABIERTA' : 'CERRADA'}
                  </Text>
                  <Text style={styles.sysMeta}>Alertas activas: {activeAlertsCount}</Text>
                </View>
              )}

              <View style={styles.userCard}>
                {!isShortHeight && (
                  <View style={styles.userInfoRow}>
                    <View style={styles.userAvatar}>
                      <Ionicons
                        name={
                          roleKey === ROLES.ADMIN
                            ? 'shield-checkmark-outline'
                            : roleKey === ROLES.TRABAJADOR
                            ? 'person-outline'
                            : 'eye-outline'
                        }
                        size={16}
                        color={colors.cyan}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.userName} numberOfLines={1}>
                        {user?.name || 'Invitado'}
                      </Text>
                      <Text style={styles.userRole} numberOfLines={1}>
                        {roleMeta.label}
                      </Text>
                    </View>
                  </View>
                )}

                <Pressable style={styles.logoutBtn} onPress={onLogout}>
                  <Ionicons name="log-out-outline" size={15} color={colors.red} />
                  <Text style={styles.logoutText} numberOfLines={1}>
                    {user?.isGuest ? 'Salir de invitado' : 'Cerrar sesión'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        <View style={styles.mainColumn}>
          <HeaderBar
            zonasList={zonasList}
            activeZone={activeZone}
            onSelectZone={setActiveZoneId}
            onAddZone={addZone}
            onOpenConfig={() => onSelectTab('config')}
            onLogout={onLogout}
            user={user}
            permissions={permissions}
            isMobile={isMobile}
          />

          <View style={styles.contentArea}>{children}</View>

          {isMobile && !keyboardVisible && (
            <View style={styles.bottomBar}>
              {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
                const active = activeTab === item.key;
                return (
                  <Pressable
                    key={item.key}
                    style={styles.bottomItem}
                    onPress={() => onSelectTab(item.key)}
                  >
                    <View>
                      <Ionicons
                        name={item.icon}
                        size={21}
                        color={active ? colors.cyan : colors.textSecondary}
                      />
                      {item.key === 'alertas' && activeAlertsCount > 0 && (
                        <View style={styles.mobileBadge}>
                          <Text style={styles.mobileBadgeText}>{activeAlertsCount}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>
                      {item.key === 'ia' ? 'IA' : item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors, short) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    root: {
      flex: 1,
      flexDirection: 'row',
      backgroundColor: colors.bgPrimary,
    },
    sidebar: {
      width: short ? 200 : 245,
      backgroundColor: colors.bgSidebar,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      padding: short ? 10 : 16,
      gap: short ? 8 : 14,
    },
    brandBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingBottom: short ? 4 : 6,
    },
    logoCircle: {
      width: short ? 34 : 40,
      height: short ? 34 : 40,
      borderRadius: 10,
      backgroundColor: colors.cyanSoft,
      borderWidth: 1,
      borderColor: colors.cyan,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandName: {
      color: colors.textPrimary,
      fontSize: short ? 16 : 18,
      fontWeight: '800',
      letterSpacing: 1,
    },
    brandSub: {
      color: colors.textMuted,
      fontSize: 10.5,
    },
    navScroll: {
      flex: 1,
    },
    navList: {
      gap: short ? 4 : 6,
      paddingBottom: 6,
    },
    navItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingHorizontal: short ? 10 : 12,
      paddingVertical: short ? 8 : 11,
      borderRadius: 10,
    },
    navItemActive: {
      backgroundColor: colors.cyanSoft,
      borderWidth: 1,
      borderColor: colors.cyan,
    },
    navText: {
      color: colors.textSecondary,
      fontSize: short ? 13 : 14,
      fontWeight: '600',
      flex: 1,
    },
    navTextActive: {
      color: colors.cyan,
    },
    badge: {
      backgroundColor: colors.red,
      borderRadius: 10,
      paddingHorizontal: 6,
      paddingVertical: 1,
    },
    badgeText: {
      color: colors.white,
      fontSize: 10.5,
      fontWeight: '700',
    },
    sidebarFooter: {
      gap: 8,
    },
    systemCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 4,
    },
    sysTitle: {
      color: colors.textSecondary,
      fontSize: 11,
      textTransform: 'uppercase',
      fontWeight: '700',
    },
    sysRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginVertical: 2,
    },
    sysStatus: {
      fontSize: 14,
      fontWeight: '700',
    },
    sysMeta: {
      color: colors.textMuted,
      fontSize: 12,
    },
    userCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: short ? 6 : 10,
      gap: 8,
    },
    userInfoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    userAvatar: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: colors.cyanSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    userName: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '700',
    },
    userRole: {
      color: colors.cyan,
      fontSize: 11,
      fontWeight: '600',
    },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.redSoft,
      borderRadius: 9,
      paddingVertical: 7,
      paddingHorizontal: 8,
    },
    logoutText: {
      color: colors.red,
      fontSize: 12,
      fontWeight: '700',
    },
    mainColumn: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    contentArea: {
      flex: 1,
    },
    bottomBar: {
      flexDirection: 'row',
      backgroundColor: colors.bgSidebar,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingVertical: 8,
      paddingHorizontal: 4,
    },
    bottomItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    bottomLabel: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
    },
    bottomLabelActive: {
      color: colors.cyan,
    },
    mobileBadge: {
      position: 'absolute',
      top: -4,
      right: -8,
      backgroundColor: colors.red,
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    mobileBadgeText: {
      color: colors.white,
      fontSize: 9,
      fontWeight: '800',
    },
  });