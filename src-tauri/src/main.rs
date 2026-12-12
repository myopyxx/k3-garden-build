#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(any(test, windows))]
mod geometry;
#[cfg(any(test, windows))]
mod migration;
#[cfg(windows)]
mod native;

#[cfg(windows)]
fn main() {
    native::run();
}

#[cfg(not(windows))]
fn main() {
    eprintln!("Build the Windows port with --target x86_64-pc-windows-msvc");
}
