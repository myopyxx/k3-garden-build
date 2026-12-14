#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

#[cfg(any(test, windows, target_os = "macos"))]
const MAX_CODE: usize = 16 * 1024 * 1024;

#[cfg(any(test, windows, target_os = "macos"))]
mod geometry;
#[cfg(all(not(windows), any(test, target_os = "macos")))]
mod legacy;
#[cfg(target_os = "macos")]
mod macos;
#[cfg(all(not(target_os = "macos"), any(test, windows)))]
mod migration;
#[cfg(any(windows, target_os = "macos"))]
mod native;

#[cfg(any(windows, target_os = "macos"))]
fn main() {
    native::builder()
        .run(tauri::generate_context!())
        .expect("Не удалось запустить Дневники Алисы");
}

#[cfg(not(any(windows, target_os = "macos")))]
fn main() {
    eprintln!("Select a Windows x64 or macOS target to build the desktop game");
}
