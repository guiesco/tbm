mod window;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            window::ensure_always_on_top,
            window::dock_to_taskbar,
            window::set_window_size,
        ])
        .setup(|app| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = window::ensure_on_top(&win);
                let _ = window::position_taskbar_corner(&win);
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
