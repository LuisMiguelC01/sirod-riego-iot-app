import { useState, useEffect, useCallback, useMemo } from 'react';
import { INITIAL_SIROD_DATA } from '../data/mockData';
import { evaluateSystemAlerts } from '../services/alertEngine';
import { getPermissions } from '../services/userService';
import {
  USE_FIREBASE,
  subscribeToAllZones,
  pushZoneConfig,
  pushZoneMetadata,
  pushZoneBitacora,
  createZoneInFirebase,
} from '../services/sirodService';

function normalizeRemoteZone(id, remote, fallback) {
  const base =
    fallback || INITIAL_SIROD_DATA.zonas[id] || INITIAL_SIROD_DATA.zonas.zona_1;
  return {
    ...base,
    ...remote,
    id,
    nombre: remote.nombre || base.nombre,
    cultivo: remote.cultivo || base.cultivo,
    actual: {
      ...base.actual,
      ...(remote.actual || {}),
    },
    config: {
      ...base.config,
      ...(remote.config || {}),
    },
    resumen_consumo: {
      ...base.resumen_consumo,
      ...(remote.resumen_consumo || {}),
    },
    historial: remote.historial || base.historial,
    bitacora: Array.isArray(remote.bitacora) ? remote.bitacora : base.bitacora,
    alertas: Array.isArray(remote.alertas) ? remote.alertas : base.alertas,
  };
}

export function useSirod(user = null) {
  const [zonas, setZonas] = useState(INITIAL_SIROD_DATA.zonas);
  const [activeZoneId, setActiveZoneId] = useState('zona_1');
  const [dismissedSysAlerts, setDismissedSysAlerts] = useState([]);

  const permissions = useMemo(() => getPermissions(user?.role), [user?.role]);
  const activeZone = zonas[activeZoneId] || Object.values(zonas)[0];

  // 1. Suscripción a Firebase preservando SIEMPRE las 3 zonas base + cualquier zona extra
  useEffect(() => {
    if (!USE_FIREBASE) return;

    const unsubscribe = subscribeToAllZones((remoteZones) => {
      setZonas((prev) => {
        const merged = { ...INITIAL_SIROD_DATA.zonas };

        // Conservar cambios locales de zonas base si aún no están en la nube
        Object.keys(prev).forEach((k) => {
          if (merged[k]) merged[k] = prev[k];
        });

        // Superponer datos reales de Firebase sin borrar las 3 zonas base
        Object.entries(remoteZones || {}).forEach(([id, zData]) => {
          merged[id] = normalizeRemoteZone(id, zData, merged[id] || prev[id]);
        });

        return merged;
      });
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // 2. Simulación local SOLO cuando Firebase no está configurado
  useEffect(() => {
    if (USE_FIREBASE) return;

    const interval = setInterval(() => {
      setZonas((prev) => {
        const z = prev[activeZoneId];
        if (!z || !z.actual.online) return prev;

        const flujoActivo = z.actual.valvula_abierta && z.actual.caudal_lpm > 0.05;
        let nuevaHumedad = z.actual.humedad_suelo;
        let nuevoVolumen = z.actual.volumen_ml;
        let nuevoEstado = z.actual.codigo_estado;

        if (flujoActivo) {
          nuevaHumedad = Math.min(100, +(nuevaHumedad + 0.8).toFixed(1));
          nuevoVolumen = Math.round(nuevoVolumen + (z.actual.caudal_lpm / 60) * 4000);
          if (nuevoEstado !== 0) {
            nuevoEstado = nuevaHumedad >= z.config.humedad_objetivo ? 3 : 1;
          }
        } else {
          nuevaHumedad = Math.max(10, +(nuevaHumedad - 0.2).toFixed(1));
          nuevoEstado = nuevaHumedad < z.config.humedad_min ? 2 : 0;
        }

        const rango = z.config.valor_seco - z.config.valor_mojado;
        const adcEstimado = Math.round(z.config.valor_seco - (nuevaHumedad / 100) * rango);

        return {
          ...prev,
          [activeZoneId]: {
            ...z,
            actual: {
              ...z.actual,
              humedad_suelo: Math.round(nuevaHumedad),
              humedad_adc_crudo: adcEstimado,
              volumen_ml: nuevoVolumen,
              codigo_estado: nuevoEstado,
              ultima_actualizacion: Date.now(),
            },
          },
        };
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [activeZoneId]);

  const updateConfig = useCallback(
    (partialConfig) => {
      if (!permissions.canEditConfig) return false;

      setZonas((prev) => {
        const z = prev[activeZoneId];
        const nextConfig = { ...z.config, ...partialConfig };
        pushZoneConfig(activeZoneId, nextConfig).catch((e) =>
          console.warn('Error guardando config:', e.message)
        );
        return {
          ...prev,
          [activeZoneId]: { ...z, config: nextConfig },
        };
      });
      return true;
    },
    [activeZoneId, permissions.canEditConfig]
  );

  const applyCropProfile = useCallback(
    (profile) => {
      if (!permissions.canEditConfig) return false;

      setZonas((prev) => {
        const z = prev[activeZoneId];
        const nextConfig = {
          ...z.config,
          humedad_min: profile.humedad_min,
          humedad_objetivo: profile.humedad_objetivo,
          perfil_activo: profile.id,
        };
        pushZoneConfig(activeZoneId, nextConfig).catch(() => {});
        pushZoneMetadata(activeZoneId, { cultivo: profile.nombre }).catch(() => {});
        return {
          ...prev,
          [activeZoneId]: {
            ...z,
            cultivo: profile.nombre,
            config: nextConfig,
          },
        };
      });
      return true;
    },
    [activeZoneId, permissions.canEditConfig]
  );

  // Registro en bitácora con trazabilidad completa del autor y zona
  const registerFieldAction = useCallback(
    (tituloEvento, nota = '') => {
      if (!permissions.canOperateField) return false;

      const now = Date.now();
      const nowStr = `Hoy • ${new Date(now).toTimeString().slice(0, 5)}`;
      const responsable = user?.name || 'Operario Campus';

      setZonas((prev) => {
        const z = prev[activeZoneId];
        const detalle = nota.trim() ? `${tituloEvento} — ${nota.trim()}` : tituloEvento;
        const nuevoEvento = {
          id: `evt_${now}`,
          timestamp: now,
          fecha: nowStr,
          evento: detalle,
          responsable,
          authorUid: user?.uid || 'unknown',
          authorEmail: user?.email || '',
          zonaId: z.id,
          zonaNombre: z.nombre,
          duracion: z.actual.valvula_abierta ? 'Flujo activo' : 'Verificado',
          litros: `${(z.actual.volumen_ml / 1000).toFixed(2)} L`,
          humedad_inicio: z.actual.humedad_suelo,
          humedad_fin: z.actual.humedad_suelo,
        };
        const nuevaBitacora = [nuevoEvento, ...(z.bitacora || [])];
        pushZoneBitacora(activeZoneId, nuevaBitacora).catch(() => {});

        return {
          ...prev,
          [activeZoneId]: {
            ...z,
            bitacora: nuevaBitacora,
          },
        };
      });
      return true;
    },
    [activeZoneId, permissions.canOperateField, user?.uid, user?.name, user?.email]
  );

  const addZone = useCallback(
    (nombre, cultivo = 'Zona Verde — Alameda / Bloque A') => {
      if (!permissions.canManageZones) return false;

      const newId = `zona_${Date.now()}`;
      const base = INITIAL_SIROD_DATA.zonas.zona_1;
      const newZone = {
        ...base,
        id: newId,
        nombre: nombre.trim() || `Zona ${Date.now()}`,
        cultivo,
        actual: {
          ...base.actual,
          humedad_suelo: 55,
          caudal_lpm: 0,
          volumen_ml: 0,
          codigo_estado: 0,
          valvula_abierta: false,
          ultima_actualizacion: Date.now(),
        },
        bitacora: [],
        alertas: [],
      };

      createZoneInFirebase(newId, newZone).catch(() => {});
      setZonas((prev) => ({ ...prev, [newId]: newZone }));
      setActiveZoneId(newId);
      return true;
    },
    [permissions.canManageZones]
  );

  // Bitácora consolidada de TODAS las zonas (para Administrador y filtro de Trabajador)
  const allBitacora = useMemo(() => {
    const items = [];
    Object.values(zonas).forEach((z) => {
      (z.bitacora || []).forEach((b) => {
        items.push({
          ...b,
          zonaId: b.zonaId || z.id,
          zonaNombre: b.zonaNombre || z.nombre,
        });
      });
    });
    return items.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [zonas]);

  const allAlerts = useMemo(() => {
    const liveAlerts = evaluateSystemAlerts(activeZone.actual, activeZone.config).filter(
      (a) => !dismissedSysAlerts.includes(a.id)
    );
    const saved = activeZone.alertas || [];
    return [...liveAlerts, ...saved];
  }, [activeZone, dismissedSysAlerts]);

  const activeAlertsCount = useMemo(
    () => allAlerts.filter((a) => a.activa).length,
    [allAlerts]
  );

  const resolveAlert = useCallback(
    (alertId) => {
      if (!permissions.canResolveAlerts) return false;

      if (alertId.startsWith('sys_')) {
        setDismissedSysAlerts((prev) => [...prev, alertId]);
        return true;
      }
      setZonas((prev) => {
        const z = prev[activeZoneId];
        return {
          ...prev,
          [activeZoneId]: {
            ...z,
            alertas: z.alertas.map((a) =>
              a.id === alertId ? { ...a, activa: false } : a
            ),
          },
        };
      });
      return true;
    },
    [activeZoneId, permissions.canResolveAlerts]
  );

  const simulateScenario = useCallback(
    (tipo) => {
      setDismissedSysAlerts([]);
      setZonas((prev) => {
        const z = prev[activeZoneId];
        let patch = {};

        if (tipo === 'abrir') {
          patch = {
            online: true,
            humedad_suelo: Math.max(20, z.config.humedad_min - 9),
            caudal_lpm: 0,
            valvula_abierta: false,
            codigo_estado: 2,
            ultima_actualizacion: Date.now(),
          };
        } else if (tipo === 'regando') {
          patch = {
            online: true,
            humedad_suelo: Math.round((z.config.humedad_min + z.config.humedad_objetivo) / 2),
            caudal_lpm: 2.15,
            valvula_abierta: true,
            codigo_estado: 1,
            ultima_actualizacion: Date.now(),
          };
        } else if (tipo === 'cerrar') {
          patch = {
            online: true,
            humedad_suelo: Math.min(95, z.config.humedad_objetivo + 5),
            caudal_lpm: 1.95,
            valvula_abierta: true,
            codigo_estado: 3,
            ultima_actualizacion: Date.now(),
          };
        } else if (tipo === 'fuga') {
          patch = {
            online: true,
            humedad_suelo: 58,
            caudal_lpm: 2.4,
            valvula_abierta: true,
            codigo_estado: 0,
            ultima_actualizacion: Date.now(),
          };
        } else if (tipo === 'tds') {
          patch = {
            online: true,
            tds_ppm: 920,
            ultima_actualizacion: Date.now(),
          };
        } else if (tipo === 'offline') {
          patch = { online: false };
        } else {
          patch = {
            online: true,
            humedad_suelo: 56,
            caudal_lpm: 0,
            volumen_ml: 0,
            tds_ppm: 285,
            valvula_abierta: false,
            codigo_estado: 0,
            ultima_actualizacion: Date.now(),
          };
        }

        return {
          ...prev,
          [activeZoneId]: {
            ...z,
            actual: { ...z.actual, ...patch },
          },
        };
      });
    },
    [activeZoneId]
  );

  return {
    zonasList: Object.values(zonas),
    activeZone,
    activeZoneId,
    setActiveZoneId,
    addZone,
    updateConfig,
    applyCropProfile,
    registerFieldAction,
    allBitacora,
    allAlerts,
    activeAlertsCount,
    resolveAlert,
    simulateScenario,
    permissions,
    isFirebaseMode: USE_FIREBASE,
  };
}