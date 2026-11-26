import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { ref, get, set, update, remove, onValue } from 'firebase/database';
import {
  database,
  isFirebaseConfigured,
  firebaseConfig,
} from '../config/firebaseConfig';

export const ROLES = {
  ADMIN: 'admin',
  TRABAJADOR: 'trabajador',
  INVITADO: 'invitado',
};

export const ROLE_META = {
  admin: {
    label: 'Administrador',
    shortLabel: 'ADMIN',
    description: 'Control total: configuración de umbrales, calibración, zonas, bitácoras y usuarios.',
  },
  trabajador: {
    label: 'Trabajador (Operario)',
    shortLabel: 'OPERARIO',
    description: 'Operación en campo: recibe avisos de válvula, registra sus bitácoras y resuelve alertas.',
  },
  invitado: {
    label: 'Invitado (Solo lectura)',
    shortLabel: 'INVITADO',
    description: 'Visualización completa y pruebas de IA sin permisos para modificar el sistema.',
  },
};

export function getPermissions(role) {
  const r = role || ROLES.INVITADO;
  return {
    canView: true,
    canUseAI: true,
    canExportCSV: true,
    canOperateField: r === ROLES.ADMIN || r === ROLES.TRABAJADOR,
    canResolveAlerts: r === ROLES.ADMIN || r === ROLES.TRABAJADOR,
    canEditConfig: r === ROLES.ADMIN,
    canCalibrate: r === ROLES.ADMIN,
    canManageZones: r === ROLES.ADMIN,
    canManageUsers: r === ROLES.ADMIN,
    canViewAllBitacoras: r === ROLES.ADMIN,
    isReadOnly: r === ROLES.INVITADO,
  };
}

let localDemoUsers = {
  demo_admin: {
    uid: 'demo_admin',
    name: 'Admin SIROD',
    email: 'admin@sirod.app',
    role: ROLES.ADMIN,
    createdAt: Date.now() - 86400000,
  },
  demo_operario: {
    uid: 'demo_operario',
    name: 'Operario Campus',
    email: 'operario@sirod.app',
    role: ROLES.TRABAJADOR,
    createdAt: Date.now() - 43200000,
  },
};

export async function ensureUserProfile(fbUser) {
  const email = (fbUser.email || '').toLowerCase();
  const displayName = fbUser.displayName || email.split('@')[0] || 'Usuario SIROD';

  if (!isFirebaseConfigured || !database) {
    const inferredRole = email.includes('admin') ? ROLES.ADMIN : ROLES.TRABAJADOR;
    const profile = {
      uid: fbUser.uid,
      name: displayName,
      email,
      role: inferredRole,
      createdAt: Date.now(),
    };
    localDemoUsers[fbUser.uid] = profile;
    return profile;
  }

  // Verificar si el usuario fue revocado/eliminado por el Administrador
  const deletedSnap = await get(ref(database, `sirod/usuarios_eliminados/${fbUser.uid}`));
  if (deletedSnap.exists()) {
    throw new Error('USER_REVOKED');
  }

  const userRef = ref(database, `sirod/usuarios/${fbUser.uid}`);
  const snap = await get(userRef);

  if (snap.exists()) {
    const existing = snap.val();
    return {
      uid: fbUser.uid,
      name: existing.name || displayName,
      email: existing.email || email,
      role: existing.role || ROLES.TRABAJADOR,
    };
  }

  let assignedRole = ROLES.TRABAJADOR;
  if (email === 'admin@sirod.app') {
    assignedRole = ROLES.ADMIN;
  } else {
    const allSnap = await get(ref(database, 'sirod/usuarios'));
    if (!allSnap.exists()) {
      assignedRole = ROLES.ADMIN;
    }
  }

  const newProfile = {
    uid: fbUser.uid,
    name: displayName,
    email,
    role: assignedRole,
    createdAt: Date.now(),
  };

  await set(userRef, newProfile);
  return newProfile;
}

export async function createManagedUser({ name, email, password, role = ROLES.TRABAJADOR }) {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = password.trim();

  if (!cleanName || !cleanEmail || !cleanPass) {
    throw new Error('Completa nombre, correo y contraseña.');
  }
  if (!cleanEmail.includes('@')) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (cleanPass.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }

  if (!isFirebaseConfigured || !database) {
    const uid = `local_${Date.now()}`;
    localDemoUsers[uid] = {
      uid,
      name: cleanName,
      email: cleanEmail,
      role,
      createdAt: Date.now(),
    };
    return { profile: localDemoUsers[uid], demoList: Object.values(localDemoUsers) };
  }

  const tempAppName = `sirod_creator_${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, tempAppName);

  try {
    const secondaryAuth = getAuth(secondaryApp);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, cleanPass);
    await updateProfile(cred.user, { displayName: cleanName });

    const newProfile = {
      uid: cred.user.uid,
      name: cleanName,
      email: cleanEmail,
      role: role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.TRABAJADOR,
      createdAt: Date.now(),
    };

    await set(ref(database, `sirod/usuarios/${cred.user.uid}`), newProfile);
    await remove(ref(database, `sirod/usuarios_eliminados/${cred.user.uid}`));
    await signOut(secondaryAuth);

    return { profile: newProfile, demoList: null };
  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      throw new Error('Ese correo ya está registrado en Firebase.');
    }
    if (error.code === 'auth/invalid-email') {
      throw new Error('El formato del correo no es válido.');
    }
    if (error.code === 'auth/weak-password') {
      throw new Error('La contraseña es muy débil (mínimo 6 caracteres).');
    }
    throw new Error(error.message || 'No se pudo crear el usuario.');
  } finally {
    try {
      await deleteApp(secondaryApp);
    } catch (_) {}
  }
}

export async function updateUserProfile(uid, { name, role }) {
  const cleanName = (name || '').trim();
  if (!cleanName) {
    throw new Error('El nombre no puede quedar vacío.');
  }
  if (![ROLES.ADMIN, ROLES.TRABAJADOR].includes(role)) {
    throw new Error('Rol no válido.');
  }

  if (!isFirebaseConfigured || !database) {
    if (localDemoUsers[uid]) {
      localDemoUsers[uid] = { ...localDemoUsers[uid], name: cleanName, role };
    }
    return Object.values(localDemoUsers);
  }

  await update(ref(database, `sirod/usuarios/${uid}`), {
    name: cleanName,
    role,
  });
  return null;
}

export async function deleteManagedUser(targetUser) {
  if (!targetUser?.uid) throw new Error('Usuario no válido.');

  if (!isFirebaseConfigured || !database) {
    delete localDemoUsers[targetUser.uid];
    return Object.values(localDemoUsers);
  }

  await remove(ref(database, `sirod/usuarios/${targetUser.uid}`));
  await set(ref(database, `sirod/usuarios_eliminados/${targetUser.uid}`), {
    email: targetUser.email || '',
    name: targetUser.name || '',
    deletedAt: Date.now(),
  });
  return null;
}

export function subscribeToUsers(onUpdate) {
  if (!isFirebaseConfigured || !database) {
    onUpdate(Object.values(localDemoUsers));
    return () => {};
  }

  const usersRef = ref(database, 'sirod/usuarios');
  return onValue(usersRef, (snapshot) => {
    const val = snapshot.val();
    if (!val) {
      onUpdate([]);
      return;
    }
    const list = Object.entries(val).map(([uid, data]) => ({
      uid,
      name: data.name || 'Usuario',
      email: data.email || '',
      role: data.role || ROLES.TRABAJADOR,
      createdAt: data.createdAt || 0,
    }));
    onUpdate(list);
  });
}

export function subscribeToUserRole(uid, onRoleChange) {
  if (!uid || uid === 'guest_demo' || !isFirebaseConfigured || !database) {
    return () => {};
  }
  const roleRef = ref(database, `sirod/usuarios/${uid}/role`);
  return onValue(roleRef, (snapshot) => {
    const role = snapshot.val();
    if (role) onRoleChange(role);
  });
}