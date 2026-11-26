import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebaseConfig';
import { ensureUserProfile, ROLES } from './userService';

export const USE_FIREBASE_AUTH = isFirebaseConfigured;

function mapFirebaseError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera un momento e intenta de nuevo.';
    case 'auth/network-request-failed':
      return 'Error de conexión. Verifica tu acceso a internet.';
    default:
      return 'No se pudo iniciar sesión. Verifica tus credenciales.';
  }
}

export function createGuestUser() {
  return {
    uid: 'guest_demo',
    name: 'Invitado',
    email: 'Visualización • Solo lectura',
    role: ROLES.INVITADO,
    provider: 'guest',
    isGuest: true,
  };
}

export async function loginWithEmail(email, password) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password.trim()) {
    throw new Error('Ingresa tu correo y contraseña.');
  }

  if (!USE_FIREBASE_AUTH || !auth) {
    await new Promise((r) => setTimeout(r, 350));
    const isAdmin = cleanEmail === 'admin@sirod.app' || cleanEmail.includes('admin');
    return {
      uid: isAdmin ? 'demo_admin' : 'demo_operario',
      name: isAdmin ? 'Admin SIROD' : 'Operario Campus',
      email: cleanEmail,
      role: isAdmin ? ROLES.ADMIN : ROLES.TRABAJADOR,
      provider: 'password',
      isGuest: false,
    };
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const profile = await ensureUserProfile(cred.user);
    return {
      ...profile,
      provider: 'password',
      isGuest: false,
    };
  } catch (error) {
    if (error.message === 'USER_REVOKED') {
      try {
        await signOut(auth);
      } catch (_) {}
      throw new Error('Esta cuenta fue eliminada por el Administrador.');
    }
    throw new Error(mapFirebaseError(error.code));
  }
}

export async function logoutUser() {
  if (USE_FIREBASE_AUTH && auth) {
    try {
      await signOut(auth);
    } catch (error) {
      console.warn('Error cerrando sesión:', error.message);
    }
  }
}