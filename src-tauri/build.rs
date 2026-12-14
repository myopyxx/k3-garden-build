fn main() {
    if matches!(
        std::env::var("CARGO_CFG_TARGET_OS").as_deref(),
        Ok("windows" | "macos")
    ) {
        let manifest = tauri_build::AppManifest::new().commands(&[
            "scene_ready",
            "open_track",
            "save_package",
            "preview_electron",
            "titlebar_action",
            "decode_ad2",
        ]);
        tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
            .expect("Desktop application manifest");
    }
}
