# 🎛️ ClawModelSwitch v1.0

> **Switch models with a click.**  
> The professional model status dashboard for OpenClaw / Moltbot users.

---

## ✨ Features in v1.0

### 🔍 Live Model Status
- **Echtzeit-Übersicht** aller konfigurierten Modelle (Anthropic, OpenAI, xAI, Google, Moonshot, etc.)
- **Status-Indikatoren**: Online 🟢 / Cooldown 🟡 / Offline 🔴
- **Response-Time Monitoring**: Zeigt Latenz pro Modell in ms
- **Auto-Refresh**: Alle 30 Sekunden automatische Aktualisierung

### 🎚️ One-Click Model Switching
- **Dropdown-Menü** zum direkten Umschalten des aktiven Modells
- **Sofortige Aktivierung** ohne Neustart des Gateways
- **Visuelle Bestätigung**: Aktives Modell wird grün hervorgehoben
- **Switch-Animation**: Loader während des Wechsels

### 📊 Dashboard-Übersicht
- **Statistik-Karten**: Gesamtmodelle, Online, Cooldown, Offline
- **Detaillierte Modell-Info**:
  - Input/Output Kosten pro 1K Tokens
  - Context Window Größe
  - Reasoning-Fähigkeit (ja/nein)
  - Provider-Information
  - Letzte Prüfzeit

### 🎨 Dark Mode Support
- **Automatische Erkennung** des System-Themes
- **Manueller Toggle** über Sonne/Mond-Icon
- **Persistent** über Sessions

### ⚙️ Fallback-Konfiguration
- **Anzeige der Fallback-Reihenfolge**
- **Primary Model** markiert
- **Direkter Zugriff** über Einstellungen-Button

---

## 🚀 Installation

### Für OpenClaw / Moltbot User

**Geben Sie Ihrem Bot einfach diese GitHub-Adresse:**

```
https://github.com/YOUR_USERNAME/claw-model-switch
```

Der Bot erledigt den Rest automatisch!

### Manuelle Installation

```bash
# Repository klonen
git clone https://github.com/YOUR_USERNAME/claw-model-switch.git

# In Ordner wechseln
cd claw-model-switch

# Dependencies installieren
npm install

# Development-Server starten
npm run dev

# Dashboard öffnen: http://localhost:3002
```

### One-Liner Installation

```bash
curl -fsSL https://clawmodelswitch.dev/install | bash
```

---

## 📋 Voraussetzungen

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **Moltbot** / OpenClaw Gateway läuft auf Port 18789
- **macOS**, **Linux**, oder **Windows** (WSL)

---

## 🖥️ Nutzung

1. **Dashboard starten**: `npm run dev`
2. **Browser öffnen**: http://localhost:3002
3. **Modelle prüfen**: Alle verfügbaren Modelle werden automatisch geladen
4. **Modell wechseln**: Dropdown oben links → Modell auswählen → Fertig!
5. **Status prüfen**: Grün = Online, Gelb = Cooldown, Rot = Offline

---

## 🔧 Konfiguration

Das Dashboard liest automatisch Ihre Moltbot-Konfiguration aus:

```
~/.moltbot/moltbot.json
```

Keine manuelle Konfiguration nötig!

---

## 🛠️ Technische Details

- **Framework**: Next.js 15
- **Styling**: Tailwind CSS 3.4
- **Icons**: Lucide React
- **Sprache**: TypeScript
- **Port**: 3002 (konfigurierbar)

---

## 📱 Screenshots

*(Screenshots hier einfügen)*

---

## 🤝 Mitwirken

Pull Requests willkommen! Für Bugs oder Feature-Requests bitte ein Issue öffnen.

---

## 📜 Lizenz

MIT License © 2026

---

**Gebaut mit ❤️ für die OpenClaw Community**
