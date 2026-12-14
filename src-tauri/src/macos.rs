use block2::RcBlock;
use objc2_app_kit::{NSImage, NSWindow};
use objc2_foundation::{NSError, NSString, NSUserDefaults};
use objc2_web_kit::WKWebView;
use std::cell::RefCell;
use std::time::Duration;
use tauri::{
    menu::{Menu, MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder},
    AppHandle, Manager, WebviewWindow, Wry,
};
use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};

pub fn menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let settings = MenuItemBuilder::with_id("settings", "Настройки…")
        .accelerator("Cmd+Comma")
        .build(app)?;
    let mute = MenuItemBuilder::with_id("sound", "Включить или выключить звук")
        .accelerator("Cmd+Shift+M")
        .build(app)?;
    let application = SubmenuBuilder::new(app, "Дневники Алисы")
        .about_with_text("О Дневниках Алисы", None)
        .separator()
        .item(&settings)
        .separator()
        .services_with_text("Службы")
        .separator()
        .hide_with_text("Скрыть Дневники Алисы")
        .hide_others_with_text("Скрыть остальные")
        .show_all_with_text("Показать все")
        .separator()
        .quit_with_text("Завершить Дневники Алисы")
        .build()?;
    // Predefined items target the first responder, including WKWebView's
    // field editor. Do not intercept Cmd+C/V/Z/A as JavaScript shortcuts.
    let edit = SubmenuBuilder::new(app, "Правка")
        .undo_with_text("Отменить")
        .redo_with_text("Повторить")
        .separator()
        .cut_with_text("Вырезать")
        .copy_with_text("Скопировать")
        .paste_with_text("Вставить")
        .select_all_with_text("Выбрать всё")
        .build()?;
    let view = SubmenuBuilder::new(app, "Вид")
        .item(&mute)
        .separator()
        .fullscreen_with_text("Полный экран")
        .build()?;
    let window = SubmenuBuilder::new(app, "Окно")
        .minimize_with_text("Свернуть")
        .item(&PredefinedMenuItem::zoom(app, Some("Масштаб"))?)
        .close_window_with_text("Закрыть окно")
        .separator()
        .bring_all_to_front_with_text("Все окна на передний план")
        .build()?;
    let menu = MenuBuilder::new(app)
        .items(&[&application, &edit, &view, &window])
        .build()?;
    window.set_as_windows_menu_for_nsapp()?;
    Ok(menu)
}

pub fn menu_event(app: &AppHandle, event: tauri::menu::MenuEvent) {
    let script = match event.id().as_ref() {
        "settings" => "window.dispatchEvent(new Event('alisa:settings'))",
        "sound" => "window.dispatchEvent(new Event('alisa:mute'))",
        _ => return,
    };
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.eval(script);
    }
}

pub fn configure(window: &WebviewWindow) -> tauri::Result<bool> {
    let glass = apply_vibrancy(window, NSVisualEffectMaterial::HeaderView, None, None).is_ok();
    window.with_webview(move |webview| {
        // SAFETY: Wry owns both objects for this main-thread callback. No
        // AppKit pointer or borrowed reference leaves the closure.
        unsafe {
            let view = &*webview.inner().cast::<WKWebView>();
            view.setAllowsBackForwardNavigationGestures(false);
            view.setAllowsMagnification(false);
            let host = &*webview.ns_window().cast::<NSWindow>();
            host.setTitlebarAppearsTransparent(true);
            if glass {
                host.setOpaque(false);
            }
        }
    })?;
    // Keep the NSWindow's dark background under the native material. Only
    // the webview and a masked strip in window.css expose the effect.
    Ok(glass
        && window
            .as_ref()
            .set_background_color(Some(tauri::window::Color(0, 0, 0, 0)))
            .is_ok())
}

// WebKit can suspend requestAnimationFrame while the NSWindow is ordered out.
// Force a compositing pass after fonts and layout, before showing the window.
// No pixels leave WebKit, get written to disk or travel over IPC.
pub async fn first_frame(window: &WebviewWindow) -> tauri::Result<()> {
    let (tx, rx) = tokio::sync::oneshot::channel();
    window.with_webview(move |webview| {
        let tx = RefCell::new(Some(tx));
        let finished = RcBlock::new(move |image: *mut NSImage, _: *mut NSError| {
            if let Some(sender) = tx.take() {
                let _ = sender.send(!image.is_null());
            }
        });
        // SAFETY: main-thread callback, WKWebView copies the completion block.
        unsafe {
            let view = &*webview.inner().cast::<WKWebView>();
            view.takeSnapshotWithConfiguration_completionHandler(None, &finished);
        }
    })?;
    if !matches!(
        tokio::time::timeout(Duration::from_secs(4), rx).await,
        Ok(Ok(true))
    ) {
        // The layout is complete and the dark underlay remains in place even
        // if WebKit can't allocate a snapshot on a memory-constrained device.
        eprintln!("WebKit snapshot unavailable, using prepared scene");
    }
    Ok(())
}

#[tauri::command]
pub fn titlebar_action(window: WebviewWindow) -> Result<(), String> {
    window
        .with_webview(|webview| {
            let action = NSUserDefaults::standardUserDefaults()
                .stringForKey(&NSString::from_str("AppleActionOnDoubleClick"))
                .map(|s| s.to_string());
            // SAFETY: AppKit window borrowed on its owner thread only.
            let host = unsafe { &*webview.ns_window().cast::<NSWindow>() };
            match action.as_deref() {
                Some("Minimize") => host.performMiniaturize(None),
                Some("None") => (),
                _ => host.performZoom(None),
            }
        })
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn decode_ad2(request: tauri::ipc::Request<'_>) -> Result<String, &'static str> {
    match request.body() {
        tauri::ipc::InvokeBody::Raw(bytes) => crate::legacy::inflate(bytes),
        _ => Err("Неверный формат AD2"),
    }
}
