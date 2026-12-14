// Separate CI executable. Uses the real builder, bundled resources and AppKit
// controls. No test hooks, eval commands or screenshot permissions in the game.
#[cfg(target_os = "macos")]
const MAX_CODE: usize = 16 * 1024 * 1024;
#[cfg(target_os = "macos")]
#[path = "../src/geometry.rs"]
mod geometry;
#[cfg(target_os = "macos")]
#[path = "../src/legacy.rs"]
mod legacy;
#[cfg(target_os = "macos")]
#[path = "../src/macos.rs"]
mod macos;
#[cfg(target_os = "macos")]
#[path = "../src/native.rs"]
mod native;

#[cfg(not(target_os = "macos"))]
fn main() {}

#[cfg(target_os = "macos")]
fn main() {
    use tauri::Manager;
    native::builder()
        .build(tauri::generate_context!())
        .expect("Build native test app")
        .run(|app, event| {
            if let tauri::RunEvent::Ready = event {
                let app = app.clone();
                std::thread::spawn(move || {
                    let game = app.get_webview_window("main").expect("main window");
                    let result =
                        std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| checks(game)));
                    app.exit(if result.is_ok() { 0 } else { 1 });
                });
            }
        });
}

#[cfg(target_os = "macos")]
fn checks(game: tauri::WebviewWindow) {
    use objc2_app_kit::{NSWindow, NSWindowButton};
    use std::{
        process::Command,
        sync::mpsc::channel,
        thread::sleep,
        time::{Duration, Instant},
    };
    let eval = |script: &str| {
        let (tx, rx) = channel();
        game.eval_with_callback(script, move |v| {
            let _ = tx.send(v);
        })
        .unwrap();
        rx.recv_timeout(Duration::from_secs(8))
            .expect("WebKit callback")
    };
    let wait = |test: &str| {
        let start = Instant::now();
        loop {
            let state = eval(test);
            if state == "true" {
                break;
            }
            assert!(
                start.elapsed() < Duration::from_secs(20),
                "WKWebView: {test} returned {state}"
            );
            sleep(Duration::from_millis(200));
        }
    };
    for _ in 0..100 {
        if game.is_visible().unwrap() {
            break;
        }
        sleep(Duration::from_millis(200));
    }
    if !game.is_visible().unwrap() {
        panic!("No first frame: {}",eval("[location.href,document.readyState,document.title,typeof window.alisaDesktop,typeof renderAll,document.body.innerText.slice(0,120)]"));
    }
    let (tx, rx) = channel();
    game.with_webview(move |webview| {
        // SAFETY: Wry invokes this on the owning AppKit thread.
        let window = unsafe { &*webview.ns_window().cast::<NSWindow>() };
        let native = [
            NSWindowButton::CloseButton,
            NSWindowButton::MiniaturizeButton,
            NSWindowButton::ZoomButton,
        ]
        .iter()
        .all(|&b| window.standardWindowButton(b).is_some());
        tx.send((window.windowNumber(), native)).unwrap();
    })
    .unwrap();
    let (number, native) = rx.recv_timeout(Duration::from_secs(8)).unwrap();
    assert!(native, "Missing AppKit window buttons");
    let capture = |name: &str| {
        sleep(Duration::from_millis(800));
        let result = Command::new("/usr/sbin/screencapture")
            .args([
                "-x",
                "-o",
                "-l",
                &number.to_string(),
                &format!("../dist/screens/{name}.png"),
            ])
            .status();
        if !matches!(result, Ok(status) if status.success()) {
            eprintln!("Window capture unavailable");
        }
    };
    println!(
        "AppKit traffic lights present, WKWebView ready: {}",
        eval("[innerWidth,innerHeight,devicePixelRatio,document.documentElement.className]")
    );
    wait("!!document.querySelector('.macos #btnStart') && !document.querySelector('#windowControls')");
    game.eval("S.music=false; S.sound=false; S.teamPicked=1; S.giftDay=new Date().toDateString(); sessionStorage.setItem('alisa-enc',String(Date.now())); document.querySelector('#btnStart').click()").unwrap();
    wait("!document.querySelector('#splash') && document.querySelector('.hudcap').getBoundingClientRect().left>=82");
    capture("garden");
    game.set_size(tauri::LogicalSize::new(800, 600)).unwrap();
    wait("innerWidth===800 && document.querySelector('.hudcap').getBoundingClientRect().left>=82");
    capture("minimum");
    game.set_fullscreen(true).unwrap();
    wait("document.documentElement.classList.contains('mac-full') && document.querySelector('.hudcap').getBoundingClientRect().left<82");
    capture("fullscreen");
    game.set_fullscreen(false).unwrap();
    wait("!document.documentElement.classList.contains('mac-full') && document.querySelector('.hudcap').getBoundingClientRect().left>=82");
    println!("PASS native startup, safe area, 800×600, enter and exit fullscreen");
}
