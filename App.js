import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { useSirod } from './src/hooks/useSirod';
import { createGuestUser, logoutUser } from './src/services/authService';
import { subscribeToUserRole } from './src/services/userService';
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import AppShell from './src/components/layout/AppShell';
import DashboardScreen from './src/screens/DashboardScreen';
import ControlScreen from './src/screens/ControlScreen';
import AlertasScreen from './src/screens/AlertasScreen';
import HistorialScreen from './src/screens/HistorialScreen';
import AsistenteIAScreen from './src/screens/AsistenteIAScreen';
import ConfiguracionScreen from './src/screens/ConfiguracionScreen';

function createWelcomeMessage(zone) {
  return {
    id: 'welcome',
    role: 'assistant',
    text: `Hola, soy el **Agente IA de SIROD** (UNIAJC Sede Sur). Estoy monitoreando **${zone.nombre}** (${zone.actual.humedad_suelo}% humedad, ${zone.actual.temp_c.toFixed(1)}°C, ${zone.actual.tds_ppm} ppm). ¿Qué deseas consultar sobre el riego o la válvula de bola?`,
  };
}

function MainApp() {
  const [user, setUser] = useState(null);
  const [authView, setAuthView] = useState('welcome');
  const [activeTab, setActiveTab] = useState('dashboard');

  const sirod = useSirod(user);
  const { isDark } = useTheme();

  const [aiMessages, setAiMessages] = useState(() => [
    createWelcomeMessage(sirod.activeZone),
  ]);

  // Sincroniza en tiempo real si un Administrador cambia el rol de este usuario en Firebase
  useEffect(() => {
    if (!user || user.isGuest) return;
    const unsub = subscribeToUserRole(user.uid, (newRole) => {
      setUser((prev) => (prev && prev.role !== newRole ? { ...prev, role: newRole } : prev));
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [user?.uid, user?.isGuest]);

  const handleResetChat = () => {
    setAiMessages([createWelcomeMessage(sirod.activeZone)]);
  };

  const handleEnterApp = (loggedUser) => {
    setUser(loggedUser);
    setActiveTab('dashboard');
  };

  const handleEnterGuest = () => {
    handleEnterApp(createGuestUser());
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setAuthView('welcome');
    handleResetChat();
  };

  const renderScreen = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardScreen sirod={sirod} onNavigate={setActiveTab} />;
      case 'control':
        return <ControlScreen sirod={sirod} />;
      case 'alertas':
        return <AlertasScreen sirod={sirod} />;
      case 'historial':
        return <HistorialScreen sirod={sirod} currentUser={user} />;
      case 'ia':
        return (
          <AsistenteIAScreen
            sirod={sirod}
            messages={aiMessages}
            setMessages={setAiMessages}
            onResetChat={handleResetChat}
          />
        );
      case 'config':
        return <ConfiguracionScreen sirod={sirod} currentUser={user} />;
      default:
        return <DashboardScreen sirod={sirod} onNavigate={setActiveTab} />;
    }
  };

  if (!user) {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {authView === 'login' ? (
          <LoginScreen
            onBack={() => setAuthView('welcome')}
            onAuthSuccess={handleEnterApp}
            onEnterGuest={handleEnterGuest}
          />
        ) : (
          <WelcomeScreen
            onGoToLogin={() => setAuthView('login')}
            onEnterGuest={handleEnterGuest}
          />
        )}
      </>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        sirod={sirod}
        user={user}
        onLogout={handleLogout}
      >
        {renderScreen()}
      </AppShell>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <MainApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}