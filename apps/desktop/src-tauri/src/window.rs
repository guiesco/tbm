use tauri::{LogicalSize, PhysicalPosition, Size, WebviewWindow};

pub fn ensure_on_top(window: &WebviewWindow) -> Result<(), String> {
    window
        .set_always_on_top(true)
        .map_err(|e| e.to_string())
}

/// Ancora janela no canto inferior direito da área útil (acima da taskbar / dock).
pub fn position_taskbar_corner(window: &WebviewWindow) -> Result<(), String> {
    let monitor = window
        .current_monitor()
        .map_err(|e| e.to_string())?
        .ok_or("no monitor")?;
    let size = monitor.size();
    let scale = monitor.scale_factor();
    let win_size = window.outer_size().map_err(|e| e.to_string())?;

    let margin = (8.0 * scale) as i32;
    let x = size.width as i32 - win_size.width as i32 - margin;
    let y = size.height as i32 - win_size.height as i32 - margin;

    window
        .set_position(PhysicalPosition::new(x, y))
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn ensure_always_on_top(window: WebviewWindow) -> Result<(), String> {
    ensure_on_top(&window)
}

#[tauri::command]
pub fn dock_to_taskbar(window: WebviewWindow) -> Result<(), String> {
    ensure_on_top(&window)?;
    position_taskbar_corner(&window)
}

#[tauri::command]
pub fn set_window_size(window: WebviewWindow, width: u32, height: u32) -> Result<(), String> {
    ensure_on_top(&window)?;
    window
        .set_size(Size::Logical(LogicalSize::new(width as f64, height as f64)))
        .map_err(|e| e.to_string())?;
    position_taskbar_corner(&window)
}
