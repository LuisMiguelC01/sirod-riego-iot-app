import { ref, onValue, update, set } from 'firebase/database';
import { database, isFirebaseConfigured } from '../config/firebaseConfig';

export const USE_FIREBASE = isFirebaseConfigured;

export function subscribeToAllZones(onZonesUpdate, onError) {
  if (!USE_FIREBASE || !database) {
    return () => {};
  }

  const zonasRef = ref(database, 'sirod/zonas');
  const unsubscribe = onValue(
    zonasRef,
    (snapshot) => {
      const data = snapshot.val();
      if (data) {
        onZonesUpdate(data);
      }
    },
    (error) => {
      console.warn('Error leyendo Firebase RTDB:', error.message);
      if (onError) onError(error);
    }
  );

  return unsubscribe;
}

export async function pushZoneConfig(zoneId, newConfig) {
  if (!USE_FIREBASE || !database) {
    return { ok: true, mode: 'simulado' };
  }
  const configRef = ref(database, `sirod/zonas/${zoneId}/config`);
  await update(configRef, newConfig);
  return { ok: true, mode: 'firebase' };
}

export async function pushZoneMetadata(zoneId, metadata) {
  if (!USE_FIREBASE || !database) return;
  const zoneRef = ref(database, `sirod/zonas/${zoneId}`);
  await update(zoneRef, metadata);
}

export async function pushZoneBitacora(zoneId, bitacoraList) {
  if (!USE_FIREBASE || !database) return;
  const bitacoraRef = ref(database, `sirod/zonas/${zoneId}/bitacora`);
  await set(bitacoraRef, bitacoraList.slice(0, 30));
}

export async function createZoneInFirebase(zoneId, zonePayload) {
  if (!USE_FIREBASE || !database) return;
  const zoneRef = ref(database, `sirod/zonas/${zoneId}`);
  await set(zoneRef, zonePayload);
}