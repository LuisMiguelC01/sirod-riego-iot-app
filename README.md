<div align="center">

# 💧 SIROD — Sistema Inteligente de Riego Orientado a la Demanda Hídrica

**Plataforma IoT multiplataforma (Android, iOS y Web) con telemetría en tiempo real desde ESP32, agente autónomo de alertas, control de acceso por roles (DCU/RBAC) y diagnóstico asistido por Google Gemini.**

### 🌐 [Abrir Demo en Vivo — Modo Invitado (Firebase Hosting)](https://sirod-iot.web.app/)

![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![React Native](https://img.shields.io/badge/React_Native-Cross--Platform-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-Go_%26_Web-000020?style=for-the-badge&logo=expo&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%7C_RTDB_%7C_Hosting-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![ESP32](https://img.shields.io/badge/ESP32-MicroPython-E7352C?style=for-the-badge&logo=espressif&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-Agente_Cognitivo-4285F4?style=for-the-badge&logo=google&logoColor=white)

</div>

---

## 📌 Sobre el Proyecto

**SIROD** aborda un problema real de gestión hídrica en la **Institución Universitaria Antonio José Camacho (UNIAJC — Sede Sur, Cali)**: un campus de **38.755,88 m²** abastecido por dos aljibes subterráneos de la cuenca del río Pance donde el riego de zonas verdes y cancha deportiva supera los **13.000 L/día** sin medición directa, sin detección de fugas ni trazabilidad operativa.

En lugar de exigir costosas electroválvulas o reemplazar la infraestructura hidráulica, SIROD aplica **retrofitting no invasivo** sobre válvulas de bola manuales existentes. Un nodo **ESP32 en MicroPython** adquiere humedad del suelo, caudal, temperatura y calidad del agua (TDS) y sincroniza todo con **Firebase Realtime Database**, permitiendo a operarios, administradores y comunidad universitaria monitorear y operar el riego en tiempo real desde **Web (Firebase Hosting)** o **móvil (Expo Go)**.

---

## 📸 Capturas de Pantalla y Prototipo

### Vista Web / Escritorio (Modo Claro y Modo Oscuro)
| Dashboard en Tiempo Real (Modo Claro) | Historial, KPIs y Exportación CSV (Modo Oscuro) |
| :---: | :---: |
| <img src="docs/screenshots/web-dashboard.png" width="420" alt="Dashboard Web de SIROD en tiempo real" /> | <img src="docs/screenshots/web-historial-bitacoras.png" width="420" alt="Historial, KPIs y Bitácoras CSV en modo oscuro" /> |

### Experiencia Móvil (Expo Go) — Diseño Centrado en el Usuario (DCU)
| Dashboard Móvil | Operación Válvula (Trabajador) | Agente Autónomo de Alertas | Asistente IA (Gemini) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/movil-dashboard.png" width="200" alt="Dashboard móvil con espejo OLED" /> | <img src="docs/screenshots/movil-valvula-trabajador.png" width="200" alt="Vista simplificada de válvula manual" /> | <img src="docs/screenshots/movil-alertas.png" width="200" alt="Centro de alertas autónomas" /> | <img src="docs/screenshots/movil-ia-gemini.png" width="200" alt="Asistente hídrico con Google Gemini" /> |

### Prototipo Físico IoT
<div align="center">
  <img src="docs/screenshots/hardware-prototipo.jpg" width="520" alt="Prototipo físico ESP32 con pantalla OLED y sensores" />
</div>

### Arquitectura en 3 Capas
<div align="center">
  <img src="docs/screenshots/arquitectura-3-capas.png" width="100%" alt="Diagrama horizontal de arquitectura en 3 capas de SIROD" />
</div>

---

## ✨ Funcionalidades Principales

- **📡 Telemetría IoT Bidireccional en Tiempo Real (`≤ 5 s`):**
  - El ESP32 publica humedad capacitiva (%), caudal (`L/min`), volumen acumulado (`mL`), temperatura (`°C`) y sólidos disueltos (`TDS en ppm`) cada **4 segundos** (`PUT`) y consulta cambios de configuración o calibración desde la nube cada **5 segundos** (`GET`).
  - Espejo digital en la app de la pantalla local **OLED 1.3" SH1106** instalada en campo.
- **🤖 Agente Autónomo de Alertas (`alertEngine.js`):**
  - Evalúa continuamente 6 condiciones críticas/preventivas sin intervención humana: **cierre urgente al alcanzar meta**, **posible fuga o apertura sin orden** (flujo en `YF-S201` en Estado 0 sin relés), **orden de apertura pendiente**, **estrés hídrico crítico**, **calidad de agua deficiente (`TDS > 800 ppm`)** y **desconexión del nodo (`> 2 min`)**.
- **🔐 Control de Acceso por Roles (RBAC) + DCU con Filtrado Semántico:**
  - **Administrador:** Gestión multizona, ajuste de umbrales de histéresis, calibración ADC remota, administración completa de cuentas (sin registro público abierto) y **Bitácora General de Operaciones**.
  - **Trabajador (Operario de campo):** Interfaz de alto contraste para exteriores sin jerga técnica (oculta pines, ADC crudo y fórmulas), semáforo cromático claro, registro de maniobras (apertura, cierre, inspección) y consulta de **Mis Bitácoras**.
  - **Invitado (Solo lectura / QR):** Acceso público inmediato desde la web para jurados, docentes y comunidad universitaria con visibilidad total de métricas, exportación CSV y pruebas de IA sin riesgo de escritura en Firebase.
- **🎛️ Calibración ADC Remota en Caliente (`Usar ADC`):**
  - Permite capturar y actualizar `VALOR_SECO` y `VALOR_MOJADO` del sensor capacitivo desde el celular o navegador; el ESP32 adopta los nuevos extremos en `≤ 5 s` sin reconectar cables ni recompilar firmware.
- **🧠 Agente Cognitivo Hídrico (Google Gemini API + Respaldo Local):**
  - Inyecta la telemetría viva de los 4 sensores, alertas activas y la línea base del campus (`>13.000 L/día`) para generar diagnósticos proactivos y recomendaciones operativas, con respaldo lógico local ante ausencia de API/red.
- **📊 Analítica Hídrica, Bitácoras y Exportación CSV:**
  - Gráficas SVG interactivas (`24H / 7D / 30D`), seguimiento de ahorro proyectado en litros/m³ y exportación de bitácoras a `.csv` compatible con Excel.

---

## 🏗️ Decisiones de Arquitectura

### 1. Arquitectura Desacoplada en 3 Capas (Campo → Nube → Cliente)

```text
┌──────────────────────────────────────────────────────────┐
│ CAPA 1: FÍSICA Y DE SENSADO (Campo — ESP32 MicroPython)  │
│ • Capacitivo (GPIO 32)  • TDS V1.0 (GPIO 33)             │
│ • DS18B20 (GPIO 4 + 4.7kΩ) • YF-S201 (GPIO 27 + 10k/20kΩ)│
│ • Histéresis local (Estados 0–3) + OLED 1.3" (I2C 21/22) │
└────────────────────────────┬─────────────────────────────┘
                             │ Wi-Fi 802.11 b/g/n
                             ▼ HTTPS REST (PUT 4s / GET 5s)
┌──────────────────────────────────────────────────────────┐
│ CAPA 2 & 3: NUBE, TIEMPO REAL E INTELIGENCIA (Firebase)  │
│ • Firebase RTDB (/sirod/zonas y /sirod/usuarios)         │
│ • Firebase Auth (RBAC) + Firebase Hosting (Web + QR)     │
│ • WebSockets TLS <──► App React Native / Expo            │
│ • Agente Autónomo (alertEngine.js) + Google Gemini API   │
└──────────────────────────────────────────────────────────┘
```

### 2. Detección de Fugas sin Relés ni Electroválvulas
En lugar de depender de actuadores solenoides costosos, el firmware y `alertEngine.js` cruzan la **máquina de estados de histéresis** (`0: Óptimo`, `1: Regando`, `2: Abrir`, `3: Cerrar`) con las interrupciones de caudal del sensor **YF-S201 (`450 pulsos/L`)**. Si el flujo supera `0.05 L/min` mientras el sistema está en `Estado 0` o ya superó `humedad_objetivo`, se dispara una alerta crítica inmediata. Esto reduce el costo del prototipo a **$244.300 COP** (~70% más económico que soluciones comerciales equivalentes).

---

## 🛠️ Stack Tecnológico y Hardware

| Capa | Tecnología / Componente | Rol en el sistema |
| :--- | :--- | :--- |
| **Frontend Multiplataforma** | React Native + Expo (JavaScript ES6+) | App responsiva para Android, iOS y Web con modo claro/oscuro. |
| **Backend & Nube** | Firebase (Realtime Database, Auth, Hosting) | Sincronización real-time vía WebSockets, seguridad RBAC y despliegue web HTTPS. |
| **Inteligencia Artificial** | Google Gemini REST API (`fetch`) + Motor Local | Diagnósticos contextualizados en lenguaje natural con fallback local. |
| **Microcontrolador** | ESP32 DevKit V1 (MicroPython) | Adquisición ADC 12-bit/IRQ, histéresis embebida y cliente HTTPS REST. |
| **Sensórica y Display** | YF-S201, Capacitivo v1.2, DS18B20, TDS V1.0, OLED SH1106 | Medición de flujo, humedad, temperatura, calidad de agua y guía visual en campo. |

---

## 📂 Estructura del Proyecto

```text
sirod-riego-iot-app/
├── App.js                             # Orquestador global, navegación y control de sesión
├── index.js                           # Punto de entrada de Expo
├── app.json                           # Configuración multiplataforma (Android, iOS y Web)
├── metro.config.js                    # Configuración del bundler Metro
├── firebase.json                      # Configuración de despliegue en Firebase Hosting
├── .firebaserc                        # Proyecto vinculado de Firebase
├── .env.example                       # Plantilla segura de variables de entorno
├── LICENSE                            # Licencia del proyecto
├── assets/                            # Íconos y splash screens de la aplicación
├── docs/screenshots/                  # Capturas Web, Móvil, prototipo físico y arquitectura
└── src/
    ├── components/
    │   ├── charts/TelemetryChart.js   # Gráficas SVG interactivas de telemetría (24H/7D/30D)
    │   ├── common/                    # FormattedText, KpiCard y StatusBadge
    │   └── layout/                    # AppShell y HeaderBar responsivos
    ├── config/
    │   └── firebaseConfig.js          # Inicialización de Firebase Auth y Realtime Database
    ├── data/
    │   ├── cropProfiles.js            # Perfiles de humedad para zonas de la UNIAJC Sede Sur
    │   └── mockData.js                # Datos de respaldo y pruebas locales
    ├── hooks/
    │   ├── useResponsive.js           # Adaptación de interfaz para móvil y escritorio
    │   └── useSirod.js                # Suscripción en vivo a Firebase RTDB y estados del ESP32
    ├── screens/
    │   ├── WelcomeScreen.js           # Bienvenida, selector de tema y acceso Invitado
    │   ├── LoginScreen.js             # Inicio de sesión institucional con Firebase Auth
    │   ├── DashboardScreen.js         # Semáforo, espejo OLED, 4 KPIs y gráficas
    │   ├── ControlScreen.js           # Operación de válvula manual y confirmaciones en campo
    │   ├── AlertasScreen.js           # Alertas activas e historial del agente autónomo
    │   ├── HistorialScreen.js         # KPIs hídricos, bitácoras por rol y exportación CSV
    │   ├── AsistenteIAScreen.js       # Chat cognitivo con Google Gemini API
    │   └── ConfiguracionScreen.js     # Gestión multizona, calibración ADC remota y usuarios RBAC
    ├── services/
    │   ├── alertEngine.js             # Motor autónomo reactivo (6 reglas de anomalía)
    │   ├── authService.js             # Autenticación y control de sesión
    │   ├── geminiService.js           # Cliente REST de Google Gemini + respaldo local
    │   ├── sirodService.js            # Operaciones CRUD, telemetría y bitácoras en RTDB
    │   └── userService.js             # Administración de cuentas y roles (RBAC)
    └── theme/
        ├── ThemeContext.js            # Motor global de Modo Claro y Modo Oscuro
        └── colors.js                  # Paletas de alto contraste para exteriores
```

---

## 🚀 Instalación, Ejecución y Despliegue

### 1. Clonar el repositorio e instalar dependencias
```bash
git clone [https://github.com/LuisMiguelC01/sirod-riego-iot-app.git](https://github.com/LuisMiguelC01/sirod-riego-iot-app.git)
cd sirod-riego-iot-app
npm install
```

### 2. Configurar variables de entorno
Duplica `.env.example`, renómbralo a `.env` y completa tus credenciales de Firebase y Google AI Studio:
```bash
cp .env.example .env
```

### 3. Ejecutar en entorno local
```bash
npx expo start -c
```
- Presiona **`w`** para abrir en navegador Web.
- Escanea el QR con **Expo Go** en Android/iOS para probar la experiencia móvil.

### 4. Compilar y desplegar en Firebase Hosting
```bash
npx expo export --platform web -c
firebase deploy --only hosting
```

### 🔑 Acceso Rápido de Evaluación
| Rol | Acceso | Alcance |
| :--- | :--- | :--- |
| 👀 **Invitado (Demo Pública)** | Botón **Ingresar como Invitado** en la web | Navegación completa en solo lectura, telemetría en vivo, exportación CSV y Asistente IA |
| 👷 **Trabajador / 👑 Admin** | Credenciales gestionadas por Firebase Auth | Operación de válvula, registro de bitácoras, gestión multizona y calibración ADC remota |

---

## 👥 Equipo Multidisciplinario (Hackathon UNIAJC 1-2026)

| Integrante | Programa Académico | Responsabilidades Principales |
| :--- | :--- | :--- |
| **Luis Miguel Canchimbo Gómez** | Ingeniería de Sistemas | Arquitectura de software, desarrollo full-stack multiplataforma (React Native/Expo), Firebase (RTDB/Auth/Hosting), agente autónomo (`alertEngine.js`), integración con Gemini API y despliegue web. |
| **Jorge Isaac Segura Salazar** | Ingeniería de Sistemas | Levantamiento de requerimientos funcionales, apoyo en arquitectura de software, pruebas funcionales y documentación técnica. |
| **Juan Manuel Segura Possu** | Ingeniería Electrónica | Diseño del circuito ESP32, acondicionamiento de señal (pull-up y divisor resistivo), firmware de sensado y montaje del prototipo hidráulico. |
| **Juan Estiven Murillo Bravo** | Ingeniería Industrial | Mapa de procesos, análisis económico/presupuestal, plan de mantenimiento y modelado de impacto ODS 6. |
| **Paola Isabel Caicedo Yépez** | Ingeniería Industrial | Levantamiento de problemática institucional, diseño de KPIs operativos, estrategia de despliegue por fases y validación de valor potencial. |

---

## 📬 Contacto

[![GitHub](https://img.shields.io/badge/GitHub-LuisMiguelC01-181717?style=flat-square&logo=github)](https://github.com/LuisMiguelC01)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Conectar-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/luis-miguel-canchimbo/)
