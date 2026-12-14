#[cfg(windows)]
use crate::migration;
use std::io::Write;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{Manager, PhysicalPosition, PhysicalSize, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_window_state::{StateFlags, WindowExt};
#[cfg(windows)]
use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Controller;

const TRACK: &str = "https://music.yandex.ru/album/2963838/track/25184183";
struct Startup {
    shown: AtomicBool,
    backdrop: bool,
}

// The plugin ignores disconnected displays. Also handle a new taskbar, reduced
// resolution or a saved rectangle with just one edge on a connected display.
fn fit_work_area(window: &WebviewWindow) -> tauri::Result<()> {
    let Some(monitor) = window.current_monitor()?.or(window.primary_monitor()?) else {
        return window.center();
    };
    let work = monitor.work_area();
    let outer = window.outer_size()?;
    let inner = window.inner_size()?;
    let frame_x = outer.width.saturating_sub(inner.width);
    let frame_y = outer.height.saturating_sub(inner.height);
    let pos = window.outer_position()?;
    let bounded = crate::geometry::fit(
        (pos.x, pos.y, inner.width, inner.height),
        (
            work.position.x,
            work.position.y,
            work.size.width.saturating_sub(frame_x),
            work.size.height.saturating_sub(frame_y),
        ),
        monitor.scale_factor(),
    );
    if (bounded.2, bounded.3) != (inner.width, inner.height) {
        window.set_size(PhysicalSize::new(bounded.2, bounded.3))?;
    }
    if (pos.x, pos.y) != (bounded.0, bounded.1) {
        window.set_position(PhysicalPosition::new(bounded.0, bounded.1))?;
    }
    Ok(())
}

// The first page may be followed by arena navigation or a progress restore.
// Never restore the old geometry again on a navigation.
#[tauri::command]
async fn scene_ready(
    window: WebviewWindow,
    startup: tauri::State<'_, Startup>,
) -> Result<bool, String> {
    if !startup.shown.load(Ordering::Acquire) {
        #[cfg(target_os = "macos")]
        crate::macos::first_frame(&window)
            .await
            .map_err(|e| e.to_string())?;
        window
            .restore_state(StateFlags::MAXIMIZED | StateFlags::FULLSCREEN)
            .map_err(|e| e.to_string())?;
        window.show().map_err(|e| e.to_string())?;
        startup.shown.store(true, Ordering::Release);
        let _ = window.set_focus();
    }
    Ok(startup.backdrop)
}

#[tauri::command]
fn open_track(app: tauri::AppHandle) -> Result<(), String> {
    app.opener()
        .open_url(TRACK, None::<&str>)
        .map_err(|e| e.to_string())
}

#[cfg(windows)]
#[tauri::command]
async fn preview_electron() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let root = std::env::var_os("APPDATA").ok_or("Профиль Windows недоступен")?;
        migration::preview(std::path::Path::new(&root))
    })
    .await
    .map_err(|_| "Не удалось прочитать профиль".to_string())?
}

// No renderer-supplied path. A cancelled Save As never touches the filesystem.
#[tauri::command]
async fn save_package(window: WebviewWindow, code: String) -> Result<bool, String> {
    if !code.starts_with("AD3:") || code.len() > crate::MAX_CODE || !code.is_ascii() {
        return Err("Некорректный пакет".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let Some(file) = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title("Сохранить прогресс")
            .add_filter("Дневники Алисы", &["alisa"])
            .set_file_name("AlisaDiaries.alisa")
            .blocking_save_file()
        else {
            return Ok(false);
        };
        let path = file.into_path().map_err(|_| "Выберите локальный файл")?;
        if !path
            .extension()
            .is_some_and(|ext| ext.eq_ignore_ascii_case("alisa"))
        {
            return Err("Выберите расширение .alisa".into());
        }
        let mut staging = tempfile::NamedTempFile::new_in(path.parent().ok_or("Папка недоступна")?)
            .map_err(|_| "Не удалось создать файл")?;
        staging
            .write_all(code.as_bytes())
            .and_then(|_| staging.as_file().sync_all())
            .map_err(|_| "Не удалось записать копию")?;
        staging
            .persist(path)
            .map_err(|_| "Не удалось сохранить файл")?;
        Ok(true)
    })
    .await
    .map_err(|_| "Не удалось открыть окно сохранения".to_string())?
}

pub fn builder() -> tauri::Builder<tauri::Wry> {
    let flags =
        StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED | StateFlags::FULLSCREEN;
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder
        .menu(crate::macos::menu)
        .on_menu_event(crate::macos::menu_event);
    #[cfg(windows)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _, _| {
        if app
            .try_state::<Startup>()
            .is_some_and(|s| s.shown.load(Ordering::Acquire))
        {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }
    }));
    builder
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(flags)
                .skip_initial_state("main")
                .build(),
        )
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            scene_ready,
            open_track,
            save_package,
            #[cfg(windows)]
            preview_electron,
            #[cfg(target_os = "macos")]
            crate::macos::titlebar_action,
            #[cfg(target_os = "macos")]
            crate::macos::decode_ad2
        ])
        .setup(|app| {
            let config = &app.config().app.windows[0];
            let builder = WebviewWindowBuilder::from_config(app, config)?;
            #[cfg(windows)]
            let builder = builder.on_navigation(|url| {
                url.scheme() == "https" && url.host_str() == Some("tauri.localhost")
            });
            #[cfg(target_os = "macos")]
            let builder = builder
                .initialization_script("window.__ALISA_MACOS__ = true;")
                .on_navigation(|url| {
                    // WKNavigationDelegate also checks iframe navigations.
                    (url.scheme() == "tauri" && url.host_str() == Some("localhost"))
                        || url.as_str()
                            == "https://music.yandex.ru/iframe/album/2963838/track/25184183"
                });
            let win = builder.build()?;
            win.restore_state(StateFlags::POSITION | StateFlags::SIZE)?;
            fit_work_area(&win)?;
            #[cfg(windows)]
            let backdrop = configure_windows(&win)?;
            #[cfg(target_os = "macos")]
            let backdrop = crate::macos::configure(&win)?;
            app.manage(Startup {
                shown: AtomicBool::new(false),
                backdrop,
            });
            Ok(())
        })
}

#[cfg(windows)]
fn configure_windows(win: &WebviewWindow) -> tauri::Result<bool> {
    // Keep the HWND hidden. Only the child renderer needs to be active
    // to produce the first frame and run requestAnimationFrame.
    win.with_webview(|webview| {
        let controller: ICoreWebView2Controller = webview.controller();
        // SAFETY: Wry runs this callback on the WebView2 STA. Neither
        // the controller nor its settings leave the callback.
        unsafe {
            let _ = controller.SetIsVisible(true);
            if let Ok(settings) = controller.CoreWebView2().and_then(|view| view.Settings()) {
                let _ = settings.SetAreDefaultContextMenusEnabled(false);
            }
        }
    })?;
    let mica = window_vibrancy::apply_mica(win, Some(true)).is_ok()
        && win
            .as_ref()
            .set_background_color(Some(tauri::window::Color(0, 0, 0, 0)))
            .is_ok();
    Ok(mica)
}
