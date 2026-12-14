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
    let mut context = tauri::generate_context!();
    context.config_mut().identifier.push_str(".smoke");
    native::builder()
        .build(context)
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
    // Send key equivalents only to this app's main menu. This needs no
    // Accessibility permission and exercises the actual WebKit responder chain.
    let command = |key: &'static str, code: u16| {
        let (tx, rx) = channel();
        game.run_on_main_thread(move || {
            use objc2_app_kit::{NSApplication, NSEvent, NSEventModifierFlags, NSEventType};
            use objc2_foundation::{MainThreadMarker, NSPoint, NSString};
            let app = NSApplication::sharedApplication(MainThreadMarker::new().unwrap());
            let menu = app.mainMenu().unwrap();
            let text = NSString::from_str(key);
            let event = NSEvent::keyEventWithType_location_modifierFlags_timestamp_windowNumber_context_characters_charactersIgnoringModifiers_isARepeat_keyCode(
                NSEventType::KeyDown, NSPoint::new(0.0,0.0), NSEventModifierFlags::Command,
                0.0, number, None, &text, &text, false, code
            ).unwrap();
            tx.send(menu.performKeyEquivalent(&event)).unwrap();
        }).unwrap();
        assert!(
            rx.recv_timeout(Duration::from_secs(8)).unwrap(),
            "AppKit rejected Cmd+{key}"
        );
    };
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
    game.eval(
        r#"
      S.music=false; S.sound=false; S.teamPicked=1;
      S.giftDay=S.lastDay=new Date().toDateString(); S.lastSeen=Date.now();
      sessionStorage.setItem('alisa-enc',String(Date.now()));
      document.querySelector('#btnStart').click();
    "#,
    )
    .unwrap();
    wait("!document.querySelector('#splash') && document.querySelector('.hudcap').getBoundingClientRect().left>=82");
    sleep(Duration::from_millis(650));
    println!("AppKit scene state: {}",eval("[document.documentElement.className,idle.sleeping,Array.from(document.querySelectorAll('#duo .cat')).map(el=>el.className)]"));
    if eval("idle.sleeping") == "true" {
        capture("sleep");
        game.eval("wakeCats('alisa')").unwrap();
        sleep(Duration::from_millis(850));
    }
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
    if std::env::var("GITHUB_ACTIONS").as_deref() == Ok("true") {
        sleep(Duration::from_millis(800));
        command(",", 43);
        wait("!!document.querySelector('#sheet.on #exportProgress') && !document.querySelector('#findElectron')");
        game.eval("document.querySelector('#exportProgress').click()")
            .unwrap();
        wait("!!document.querySelector('.codein')?.value.startsWith('AD3:')");
        game.eval("window.testCode=document.querySelector('.codein').value; document.querySelector('.codein').focus(); document.querySelector('.codein').select()").unwrap();
        wait("document.activeElement.selectionEnd===window.testCode.length");
        sleep(Duration::from_millis(400));
        command("c", 8);
        sleep(Duration::from_millis(400));
        game.eval("openRestore()").unwrap();
        wait("!!document.querySelector('#checkCode')");
        game.eval("document.querySelector('.codein').focus()")
            .unwrap();
        wait("document.activeElement.classList.contains('codein')");
        sleep(Duration::from_millis(400));
        command("v", 9);
        wait("document.querySelector('.codein').value===window.testCode");
        game.eval("document.querySelector('#checkCode').click()")
            .unwrap();
        wait("document.querySelector('#confirmProgress').hidden===false");
        println!("PASS AppKit Cmd+, Cmd+C and Cmd+V round-trip with AD3 and preview");
        game.eval(r#"
          (async () => {
            const input = JSON.parse(await alisaDesktop.decodeAD2(new Uint8Array([31,139,8,0,0,0,0,0,0,3,171,174,5,0,67,191,166,163,2,0,0,0])));
            const records = await progress.parse(window.testCode);
            const before = records[KEY].drops;
            records[KEY].drops = before + 1;
            sessionStorage.setItem("beforeTransfer", String(before));
            if (Object.keys(input).length === 0) await progress.replace(records);
          })().catch(error => { window.transferError = String(error); });
        "#).unwrap();
        sleep(Duration::from_secs(2));
        assert_eq!(
            eval("!window.transferError"),
            "true",
            "{}",
            eval("window.transferError")
        );
        wait("typeof S==='object' && S.drops===Number(sessionStorage.getItem('beforeTransfer'))+1");
        game.eval("progress.previous().then(p=>window.priorDrops=p[KEY].drops)")
            .unwrap();
        wait("window.priorDrops===Number(sessionStorage.getItem('beforeTransfer'))");
        println!("PASS native gzip IPC, AD3 import, reload and IndexedDB backup");
    }
}
