import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../hooks/useResponsive';
import { CAMPUS_PROFILES } from '../data/cropProfiles';
import {
  ROLES,
  ROLE_META,
  subscribeToUsers,
  createManagedUser,
  updateUserProfile,
  deleteManagedUser,
} from '../services/userService';
import StatusBadge from '../components/common/StatusBadge';

export default function ConfiguracionScreen({ sirod, currentUser }) {
  const { colors } = useTheme();
  const { width } = useResponsive();
  const isWide = width >= 720;
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { activeZone, updateConfig, applyCropProfile, permissions } = sirod;
  const { config, actual } = activeZone;
  const canEdit = permissions?.canEditConfig;
  const isWorker = currentUser?.role === ROLES.TRABAJADOR;

  const [humMin, setHumMin] = useState(config.humedad_min);
  const [humObj, setHumObj] = useState(config.humedad_objetivo);
  const [valorSeco, setValorSeco] = useState(String(config.valor_seco));
  const [valorMojado, setValorMojado] = useState(String(config.valor_mojado));
  const [feedback, setFeedback] = useState('');
  const [usersList, setUsersList] = useState([]);

  // Crear usuario (Admin)
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newRole, setNewRole] = useState(ROLES.TRABAJADOR);
  const [creatingUser, setCreatingUser] = useState(false);
  const [userFormError, setUserFormError] = useState('');

  // Editar / Eliminar usuario (Admin)
  const [editingUid, setEditingUid] = useState(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState(ROLES.TRABAJADOR);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState(null);

  useEffect(() => {
    setHumMin(config.humedad_min);
    setHumObj(config.humedad_objetivo);
    setValorSeco(String(config.valor_seco));
    setValorMojado(String(config.valor_mojado));
  }, [
    activeZone.id,
    config.humedad_min,
    config.humedad_objetivo,
    config.valor_seco,
    config.valor_mojado,
  ]);

  useEffect(() => {
    if (!permissions?.canManageUsers) return;
    const unsub = subscribeToUsers((list) => setUsersList(list));
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [permissions?.canManageUsers]);

  const showNotice = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  };

  const adjustMin = (delta) => {
    const next = Math.max(10, Math.min(85, humMin + delta));
    setHumMin(next);
    if (humObj < next + 5) {
      setHumObj(Math.min(95, next + 5));
    }
  };

  const adjustObj = (delta) => {
    const next = Math.max(humMin + 5, Math.min(95, humObj + delta));
    setHumObj(next);
  };

  const handleSaveThresholds = () => {
    updateConfig({
      humedad_min: humMin,
      humedad_objetivo: humObj,
      perfil_activo: 'personalizado',
    });
    showNotice(`Rango guardado: aviso abrir < ${humMin}% y aviso cerrar >= ${humObj}%.`);
  };

  const handleSaveCalibration = () => {
    const seco = parseInt(valorSeco, 10);
    const mojado = parseInt(valorMojado, 10);
    if (Number.isNaN(seco) || Number.isNaN(mojado) || seco <= mojado) {
      showNotice('Error: VALOR_SECO debe ser mayor que VALOR_MOJADO.');
      return;
    }
    updateConfig({ valor_seco: seco, valor_mojado: mojado });
    showNotice(`Calibración enviada al ESP32 (Seco: ${seco} / Mojado: ${mojado}).`);
  };

  const handleCreateWorker = async () => {
    if (creatingUser) return;
    setUserFormError('');
    setCreatingUser(true);
    try {
      const { profile, demoList } = await createManagedUser({
        name: newName,
        email: newEmail,
        password: newPass,
        role: newRole,
      });
      if (Array.isArray(demoList)) setUsersList(demoList);
      setNewName('');
      setNewEmail('');
      setNewPass('');
      setNewRole(ROLES.TRABAJADOR);
      showNotice(`Usuario "${profile.name}" (${ROLE_META[profile.role].label}) creado.`);
    } catch (err) {
      setUserFormError(err.message || 'No se pudo crear el usuario.');
    } finally {
      setCreatingUser(false);
    }
  };

  const startEditing = (u) => {
    setConfirmDeleteUid(null);
    setEditingUid(u.uid);
    setEditName(u.name);
    setEditRole(u.role);
  };

  const handleSaveEdit = async (targetUser) => {
    try {
      const demoUpdated = await updateUserProfile(targetUser.uid, {
        name: editName,
        role: editRole,
      });
      if (Array.isArray(demoUpdated)) setUsersList(demoUpdated);
      setEditingUid(null);
      showNotice(`Usuario "${editName.trim()}" actualizado correctamente.`);
    } catch (e) {
      showNotice(`Error al actualizar: ${e.message}`);
    }
  };

  const handleConfirmDelete = async (targetUser) => {
    try {
      const demoUpdated = await deleteManagedUser(targetUser);
      if (Array.isArray(demoUpdated)) setUsersList(demoUpdated);
      setConfirmDeleteUid(null);
      showNotice(`Usuario "${targetUser.name}" eliminado del sistema.`);
    } catch (e) {
      showNotice(`No se pudo eliminar: ${e.message}`);
    }
  };

  const activeProfileObj =
    CAMPUS_PROFILES.find((p) => p.id === config.perfil_activo) || null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View>
        <Text style={styles.pageTitle}>
          {canEdit ? 'Configuración del Campus y Usuarios' : 'Parámetros de la Zona'}
        </Text>
        <Text style={styles.pageSub}>
          {canEdit
            ? `Ajusta el rango de avisos para la válvula de bola en ${activeZone.nombre} y administra cuentas.`
            : `Consulta el rango de humedad y tipo de área verde configurados para ${activeZone.nombre}.`}
        </Text>
      </View>

      {feedback ? (
        <View style={styles.feedbackBanner}>
          <Ionicons name="checkmark-circle-outline" size={18} color={colors.green} />
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}

      {/* Rango de Riego (Histéresis) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {isWorker ? 'Rango de Humedad para Avisos' : 'Rango de Riego (Histéresis)'}
        </Text>
        <Text style={styles.cardSub}>
          Define en qué porcentaje se avisa abrir la válvula de bola y en cuál se avisa cerrarla.
        </Text>

        <View style={styles.hysteresisBar}>
          <View style={[styles.zoneDry, { width: `${humMin}%` }]} />
          <View style={[styles.zoneBand, { left: `${humMin}%`, width: `${humObj - humMin}%` }]} />
          <View style={[styles.zoneWet, { left: `${humObj}%`, width: `${100 - humObj}%` }]} />
        </View>
        <View style={styles.barLabels}>
          <Text style={styles.barLabelText}>0% Seco</Text>
          <Text style={[styles.barLabelText, { color: colors.amber }]}>Abrir: {humMin}%</Text>
          <Text style={[styles.barLabelText, { color: colors.green }]}>Cerrar: {humObj}%</Text>
          <Text style={styles.barLabelText}>100%</Text>
        </View>

        {canEdit ? (
          <>
            <View style={isWide ? styles.twoColRow : styles.oneColStack}>
              <View style={[styles.stepperBox, isWide && styles.colFlex]}>
                <Text style={styles.stepperLabel}>Humedad Mínima (Aviso Abrir)</Text>
                <View style={styles.stepperRow}>
                  <Pressable style={styles.stepBtn} onPress={() => adjustMin(-5)}>
                    <Text style={styles.stepBtnText}>-5</Text>
                  </Pressable>
                  <Pressable style={styles.stepBtn} onPress={() => adjustMin(-1)}>
                    <Text style={styles.stepBtnText}>-1</Text>
                  </Pressable>
                  <Text style={[styles.stepValue, { color: colors.amber }]}>{humMin}%</Text>
                  <Pressable style={styles.stepBtn} onPress={() => adjustMin(1)}>
                    <Text style={styles.stepBtnText}>+1</Text>
                  </Pressable>
                  <Pressable style={styles.stepBtn} onPress={() => adjustMin(5)}>
                    <Text style={styles.stepBtnText}>+5</Text>
                  </Pressable>
                </View>
              </View>

              <View style={[styles.stepperBox, isWide && styles.colFlex]}>
                <Text style={styles.stepperLabel}>Humedad Objetivo (Aviso Cerrar)</Text>
                <View style={styles.stepperRow}>
                  <Pressable style={styles.stepBtn} onPress={() => adjustObj(-5)}>
                    <Text style={styles.stepBtnText}>-5</Text>
                  </Pressable>
                  <Pressable style={styles.stepBtn} onPress={() => adjustObj(-1)}>
                    <Text style={styles.stepBtnText}>-1</Text>
                  </Pressable>
                  <Text style={[styles.stepValue, { color: colors.green }]}>{humObj}%</Text>
                  <Pressable style={styles.stepBtn} onPress={() => adjustObj(1)}>
                    <Text style={styles.stepBtnText}>+1</Text>
                  </Pressable>
                  <Pressable style={styles.stepBtn} onPress={() => adjustObj(5)}>
                    <Text style={styles.stepBtnText}>+5</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            <Pressable style={styles.saveBtn} onPress={handleSaveThresholds}>
              <Ionicons name="save-outline" size={18} color={colors.textOnAccent} />
              <Text style={styles.saveBtnText}>Guardar Rango de Riego</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.readOnlyRow}>
            <View style={styles.readOnlyMetric}>
              <Text style={styles.stepperLabel}>Abrir válvula debajo de</Text>
              <Text style={[styles.stepValue, { color: colors.amber, textAlign: 'left' }]}>
                {humMin}%
              </Text>
            </View>
            <View style={styles.readOnlyMetric}>
              <Text style={styles.stepperLabel}>Cerrar válvula al llegar a</Text>
              <Text style={[styles.stepValue, { color: colors.green, textAlign: 'left' }]}>
                {humObj}%
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Perfiles de áreas verdes */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {canEdit ? 'Perfiles de Áreas Verdes — UNIAJC Sede Sur' : 'Tipo de Zona Verde Activa'}
        </Text>

        {canEdit ? (
          <View style={isWide ? styles.twoColRow : styles.oneColStack}>
            {CAMPUS_PROFILES.map((profile) => {
              const active = config.perfil_activo === profile.id;
              return (
                <Pressable
                  key={profile.id}
                  style={[
                    styles.profileCard,
                    isWide && styles.colFlex,
                    active && styles.profileCardActive,
                  ]}
                  onPress={() => {
                    applyCropProfile(profile);
                    showNotice(
                      `Perfil "${profile.nombre}" aplicado (${profile.humedad_min}% - ${profile.humedad_objetivo}%).`
                    );
                  }}
                >
                  <View style={styles.profileHeader}>
                    <Ionicons
                      name={profile.icon}
                      size={19}
                      color={active ? colors.cyan : colors.green}
                    />
                    <Text style={styles.profileName}>{profile.nombre}</Text>
                  </View>
                  <Text style={styles.profileRange}>
                    Abrir: {profile.humedad_min}% • Cerrar: {profile.humedad_objetivo}%
                  </Text>
                  <Text style={styles.profileDesc}>{profile.descripcion}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={[styles.profileCard, styles.profileCardActive]}>
            <View style={styles.profileHeader}>
              <Ionicons
                name={activeProfileObj?.icon || 'leaf-outline'}
                size={19}
                color={colors.cyan}
              />
              <Text style={styles.profileName}>{activeZone.cultivo}</Text>
            </View>
            <Text style={styles.profileRange}>
              Abrir: {config.humedad_min}% • Cerrar: {config.humedad_objetivo}%
            </Text>
            <Text style={styles.profileDesc}>
              {activeProfileObj?.descripcion || 'Configuración personalizada por el Administrador.'}
            </Text>
          </View>
        )}
      </View>

      {/* Calibración Técnica ADC: oculta para Trabajador, visible para Admin e Invitado */}
      {!isWorker && (
        <View style={styles.card}>
          <View style={styles.calHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Calibración del Sensor de Humedad (Pin 32)</Text>
              <Text style={styles.cardSub}>
                Referencia ADC cruda usada por el ESP32 para calcular el porcentaje de humedad.
              </Text>
            </View>
            <View style={styles.liveAdcPill}>
              <Text style={styles.liveAdcLabel}>ADC en vivo</Text>
              <Text style={styles.liveAdcValue}>{actual.humedad_adc_crudo}</Text>
            </View>
          </View>

          {canEdit ? (
            <>
              <View style={isWide ? styles.twoColRow : styles.oneColStack}>
                <View style={[styles.fieldGroup, isWide && styles.colFlex]}>
                  <Text style={styles.inputLabel}>VALOR_SECO (Aire / tierra seca)</Text>
                  <View style={styles.inputRow}>
                    <TextInput
                      style={styles.calInput}
                      keyboardType="numeric"
                      value={valorSeco}
                      onChangeText={setValorSeco}
                    />
                    <Pressable
                      style={styles.captureBtn}
                      onPress={() => setValorSeco(String(actual.humedad_adc_crudo))}
                    >
                      <Text style={styles.captureBtnText}>Usar ADC</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={[styles.fieldGroup, isWide && styles.colFlex]}>
                  <Text style={styles.inputLabel}>VALOR_MOJADO (Agua / saturado)</Text>
                  <View style={styles.inputRow}>
                    <TextInput
                      style={styles.calInput}
                      keyboardType="numeric"
                      value={valorMojado}
                      onChangeText={setValorMojado}
                    />
                    <Pressable
                      style={styles.captureBtn}
                      onPress={() => setValorMojado(String(actual.humedad_adc_crudo))}
                    >
                      <Text style={styles.captureBtnText}>Usar ADC</Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              <Pressable style={styles.secondarySaveBtn} onPress={handleSaveCalibration}>
                <Ionicons name="construct-outline" size={17} color={colors.cyan} />
                <Text style={styles.secondarySaveText}>Actualizar Calibración ADC</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.readOnlyRow}>
              <View style={styles.readOnlyMetric}>
                <Text style={styles.stepperLabel}>VALOR_SECO</Text>
                <Text style={[styles.stepValue, { color: colors.textPrimary, textAlign: 'left' }]}>
                  {config.valor_seco}
                </Text>
              </View>
              <View style={styles.readOnlyMetric}>
                <Text style={styles.stepperLabel}>VALOR_MOJADO</Text>
                <Text style={[styles.stepValue, { color: colors.textPrimary, textAlign: 'left' }]}>
                  {config.valor_mojado}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Gestor de Usuarios con Crear, Editar y Eliminar (solo Administrador) */}
      {permissions?.canManageUsers && (
        <View style={styles.card}>
          <View style={styles.calHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Gestor de Usuarios y Trabajadores</Text>
              <Text style={styles.cardSub}>
                Crea, edita roles/nombres o elimina accesos de trabajadores del campus.
              </Text>
            </View>
            <StatusBadge
              label={`${usersList.length} registrados`}
              color={colors.purple}
              bg={colors.purpleSoft}
              dot={false}
            />
          </View>

          <View style={styles.createUserBox}>
            <Text style={styles.createUserTitle}>Crear nueva cuenta</Text>

            {userFormError ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                <Text style={styles.errorText}>{userFormError}</Text>
              </View>
            ) : null}

            <View style={isWide ? styles.twoColRow : styles.oneColStack}>
              <View style={[styles.fieldGroup, isWide && styles.colFlex]}>
                <Text style={styles.inputLabel}>Nombre del trabajador</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Ej. Juan Operario"
                  placeholderTextColor={colors.textMuted}
                  value={newName}
                  onChangeText={setNewName}
                />
              </View>

              <View style={[styles.fieldGroup, isWide && styles.colFlex]}>
                <Text style={styles.inputLabel}>Correo electrónico</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="operario@sirod.app"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={newEmail}
                  onChangeText={setNewEmail}
                />
              </View>
            </View>

            <View style={isWide ? styles.twoColRow : styles.oneColStack}>
              <View style={[styles.fieldGroup, isWide && styles.colFlex]}>
                <Text style={styles.inputLabel}>Contraseña inicial (mín. 6 caracteres)</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Ej. sirod2026"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  value={newPass}
                  onChangeText={setNewPass}
                />
              </View>

              <View style={[styles.fieldGroup, isWide && styles.colFlex]}>
                <Text style={styles.inputLabel}>Rol asignado</Text>
                <View style={styles.roleRow}>
                  <Pressable
                    style={[styles.roleBtn, newRole === ROLES.TRABAJADOR && styles.roleBtnActive]}
                    onPress={() => setNewRole(ROLES.TRABAJADOR)}
                  >
                    <Text
                      style={[
                        styles.roleBtnText,
                        newRole === ROLES.TRABAJADOR && styles.roleBtnTextActive,
                      ]}
                    >
                      Trabajador
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.roleBtn, newRole === ROLES.ADMIN && styles.roleBtnActive]}
                    onPress={() => setNewRole(ROLES.ADMIN)}
                  >
                    <Text
                      style={[
                        styles.roleBtnText,
                        newRole === ROLES.ADMIN && styles.roleBtnTextActive,
                      ]}
                    >
                      Administrador
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>

            <Pressable
              style={[styles.saveBtn, creatingUser && { opacity: 0.7 }]}
              onPress={handleCreateWorker}
              disabled={creatingUser}
            >
              {creatingUser ? (
                <ActivityIndicator size="small" color={colors.textOnAccent} />
              ) : (
                <>
                  <Ionicons name="person-add-outline" size={18} color={colors.textOnAccent} />
                  <Text style={styles.saveBtnText}>Crear Cuenta en Firebase</Text>
                </>
              )}
            </Pressable>
          </View>

          {usersList.map((u) => {
            const isAdmin = u.role === ROLES.ADMIN;
            const isSelf = u.uid === currentUser?.uid;
            const isEditing = editingUid === u.uid;
            const isConfirmingDel = confirmDeleteUid === u.uid;

            return (
              <View key={u.uid} style={styles.userCardItem}>
                {isEditing ? (
                  <View style={styles.editUserBox}>
                    <Text style={styles.inputLabel}>Editar usuario ({u.email})</Text>
                    <TextInput
                      style={styles.formInput}
                      value={editName}
                      onChangeText={setEditName}
                      placeholder="Nombre completo"
                      placeholderTextColor={colors.textMuted}
                    />
                    {!isSelf && (
                      <View style={styles.roleRow}>
                        <Pressable
                          style={[
                            styles.roleBtn,
                            editRole === ROLES.TRABAJADOR && styles.roleBtnActive,
                          ]}
                          onPress={() => setEditRole(ROLES.TRABAJADOR)}
                        >
                          <Text
                            style={[
                              styles.roleBtnText,
                              editRole === ROLES.TRABAJADOR && styles.roleBtnTextActive,
                            ]}
                          >
                            Trabajador
                          </Text>
                        </Pressable>
                        <Pressable
                          style={[styles.roleBtn, editRole === ROLES.ADMIN && styles.roleBtnActive]}
                          onPress={() => setEditRole(ROLES.ADMIN)}
                        >
                          <Text
                            style={[
                              styles.roleBtnText,
                              editRole === ROLES.ADMIN && styles.roleBtnTextActive,
                            ]}
                          >
                            Administrador
                          </Text>
                        </Pressable>
                      </View>
                    )}
                    <View style={styles.inlineBtnRow}>
                      <Pressable
                        style={styles.cancelSmallBtn}
                        onPress={() => setEditingUid(null)}
                      >
                        <Text style={styles.cancelSmallText}>Cancelar</Text>
                      </Pressable>
                      <Pressable
                        style={styles.confirmSmallBtn}
                        onPress={() => handleSaveEdit(u)}
                      >
                        <Text style={styles.confirmSmallText}>Guardar cambios</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.userRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.userName}>
                          {u.name} {isSelf ? '(Tú)' : ''}
                        </Text>
                        <Text style={styles.userEmail}>{u.email}</Text>
                      </View>

                      <StatusBadge
                        label={isAdmin ? 'ADMIN' : 'TRABAJADOR'}
                        color={isAdmin ? colors.purple : colors.cyan}
                        bg={isAdmin ? colors.purpleSoft : colors.cyanSoft}
                        dot={false}
                      />

                      <View style={styles.userActionsRow}>
                        <Pressable
                          style={styles.smallIconBtn}
                          onPress={() => startEditing(u)}
                          accessibilityLabel="Editar usuario"
                        >
                          <Ionicons name="create-outline" size={16} color={colors.cyan} />
                        </Pressable>

                        {!isSelf && (
                          <Pressable
                            style={[styles.smallIconBtn, styles.deleteIconBtn]}
                            onPress={() => {
                              setEditingUid(null);
                              setConfirmDeleteUid(isConfirmingDel ? null : u.uid);
                            }}
                            accessibilityLabel="Eliminar usuario"
                          >
                            <Ionicons name="trash-outline" size={16} color={colors.red} />
                          </Pressable>
                        )}
                      </View>
                    </View>

                    {isConfirmingDel && (
                      <View style={styles.confirmDeleteBox}>
                        <Text style={styles.confirmDeleteText}>
                          ¿Eliminar a {u.name}? Ya no podrá iniciar sesión en SIROD.
                        </Text>
                        <View style={styles.inlineBtnRow}>
                          <Pressable
                            style={styles.cancelSmallBtn}
                            onPress={() => setConfirmDeleteUid(null)}
                          >
                            <Text style={styles.cancelSmallText}>Cancelar</Text>
                          </Pressable>
                          <Pressable
                            style={styles.dangerSmallBtn}
                            onPress={() => handleConfirmDelete(u)}
                          >
                            <Text style={styles.dangerSmallText}>Sí, eliminar</Text>
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    content: {
      padding: 16,
      gap: 16,
      paddingBottom: 32,
    },
    pageTitle: {
      color: colors.textPrimary,
      fontSize: 20,
      fontWeight: '700',
    },
    pageSub: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 4,
    },
    feedbackBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.greenSoft,
      borderWidth: 1,
      borderColor: colors.green,
      borderRadius: 12,
      padding: 12,
    },
    feedbackText: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
      flex: 1,
    },
    card: {
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 12,
    },
    cardTitle: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
    cardSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 2,
    },
    oneColStack: {
      gap: 12,
    },
    twoColRow: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'stretch',
    },
    colFlex: {
      flex: 1,
    },
    readOnlyRow: {
      flexDirection: 'row',
      gap: 12,
    },
    readOnlyMetric: {
      flex: 1,
      backgroundColor: colors.bgInput,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 4,
    },
    hysteresisBar: {
      height: 14,
      borderRadius: 8,
      backgroundColor: colors.bgInput,
      overflow: 'hidden',
      position: 'relative',
    },
    zoneDry: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      backgroundColor: 'rgba(245, 158, 11, 0.45)',
    },
    zoneBand: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      backgroundColor: 'rgba(2, 132, 199, 0.5)',
    },
    zoneWet: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      backgroundColor: 'rgba(16, 185, 129, 0.45)',
    },
    barLabels: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    barLabelText: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '600',
    },
    stepperBox: {
      backgroundColor: colors.bgInput,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 10,
    },
    stepperLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    stepperRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    stepBtn: {
      backgroundColor: colors.bgCardAlt,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    stepBtnText: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '700',
    },
    stepValue: {
      fontSize: 20,
      fontWeight: '800',
      minWidth: 52,
      textAlign: 'center',
    },
    saveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.cyan,
      borderRadius: 12,
      paddingVertical: 13,
    },
    saveBtnText: {
      color: colors.textOnAccent,
      fontSize: 14,
      fontWeight: '700',
    },
    profileCard: {
      backgroundColor: colors.bgInput,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 5,
    },
    profileCardActive: {
      borderColor: colors.cyan,
      backgroundColor: colors.cyanSoft,
    },
    profileHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    profileName: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
      flex: 1,
    },
    profileRange: {
      color: colors.cyan,
      fontSize: 12,
      fontWeight: '600',
    },
    profileDesc: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 17,
    },
    calHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },
    liveAdcPill: {
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 6,
      alignItems: 'center',
    },
    liveAdcLabel: {
      color: colors.textMuted,
      fontSize: 10,
      fontWeight: '700',
    },
    liveAdcValue: {
      color: colors.cyan,
      fontSize: 16,
      fontWeight: '800',
    },
    fieldGroup: {
      gap: 6,
    },
    inputLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    calInput: {
      flex: 1,
      height: 44,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '600',
    },
    formInput: {
      width: '100%',
      height: 46,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '500',
    },
    captureBtn: {
      height: 44,
      backgroundColor: colors.bgCardAlt,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 10,
      paddingHorizontal: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    captureBtnText: {
      color: colors.cyan,
      fontSize: 12,
      fontWeight: '700',
    },
    secondarySaveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.cyanSoft,
      borderWidth: 1,
      borderColor: colors.cyan,
      borderRadius: 12,
      paddingVertical: 12,
    },
    secondarySaveText: {
      color: colors.cyan,
      fontSize: 14,
      fontWeight: '700',
    },
    createUserBox: {
      backgroundColor: colors.bgCardAlt,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 12,
    },
    createUserTitle: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.redSoft,
      borderWidth: 1,
      borderColor: colors.red,
      borderRadius: 10,
      padding: 10,
    },
    errorText: {
      color: colors.red,
      fontSize: 12,
      fontWeight: '600',
      flex: 1,
    },
    roleRow: {
      flexDirection: 'row',
      gap: 8,
      height: 46,
    },
    roleBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
    },
    roleBtnActive: {
      borderColor: colors.cyan,
      backgroundColor: colors.cyanSoft,
    },
    roleBtnText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
    },
    roleBtnTextActive: {
      color: colors.cyan,
    },
    userCardItem: {
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 10,
    },
    userRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    userName: {
      color: colors.textPrimary,
      fontSize: 13.5,
      fontWeight: '700',
    },
    userEmail: {
      color: colors.textMuted,
      fontSize: 11.5,
    },
    userActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    smallIconBtn: {
      width: 34,
      height: 34,
      borderRadius: 9,
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteIconBtn: {
      borderColor: colors.red,
      backgroundColor: colors.redSoft,
    },
    editUserBox: {
      backgroundColor: colors.bgCardAlt,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.cyan,
      padding: 12,
      gap: 10,
    },
    confirmDeleteBox: {
      backgroundColor: colors.redSoft,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.red,
      padding: 12,
      gap: 10,
    },
    confirmDeleteText: {
      color: colors.textPrimary,
      fontSize: 12.5,
      fontWeight: '600',
    },
    inlineBtnRow: {
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'flex-end',
    },
    cancelSmallBtn: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.bgCard,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    cancelSmallText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    confirmSmallBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.cyan,
    },
    confirmSmallText: {
      color: colors.textOnAccent,
      fontSize: 12,
      fontWeight: '700',
    },
    dangerSmallBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.red,
    },
    dangerSmallText: {
      color: colors.white,
      fontSize: 12,
      fontWeight: '700',
    },
  });