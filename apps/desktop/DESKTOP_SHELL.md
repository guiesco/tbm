# Desktop Shell — Decisão Tauri 2

## Tauri vs Electron

| Critério | Tauri 2 | Electron |
|----------|---------|----------|
| Tamanho binário | ~5–15 MB | ~150 MB+ |
| RAM idle | Baixo (WebView OS) | Chromium completo |
| Always-on-top | Suportado | Suportado |
| Win + macOS | Sim | Sim |
| Steamworks nativo | Rust FFI | node-native-addon |

**Decisão: Tauri 2** — menor footprint para janela taskbar 24/7; Rust sidecar futuro para Steamworks SDK.

## POC incluído

- Janela 320×180, `alwaysOnTop`, sem decorações opcionais
- Posição inicial: canto inferior direito (taskbar-safe)
- Comando Tauri exposto: `dock_to_taskbar` (chamado pelo `App.tsx` no boot)

## Desenvolvimento

Requisitos: Rust stable, Node 20+.

```bash
cd apps/desktop
npm install
npm run tauri dev
```

Build release:

```bash
npm run tauri build
```

## macOS vs Windows

| OS | Comportamento |
|----|----------------|
| Windows | Ancorar acima da taskbar (work area - height) |
| macOS | `visibleOnAllWorkspaces` + margem safe area menu bar |

Implementado em `src-tauri/src/window.rs`.
