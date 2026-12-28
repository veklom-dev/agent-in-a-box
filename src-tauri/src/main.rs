// Prevents additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::sync::atomic::{AtomicU64, Ordering};
use sysinfo::System;

static SYSTEM_EPOCH: AtomicU64 = AtomicU64::new(2);

#[derive(Serialize)]
struct NativeHostInfo {
    os: String,
    arch: String,
    total_memory_mb: u64,
    used_memory_mb: u64,
    cpu_cores: usize,
    system_epoch: u64,
    runtime: &'static str,
}

#[derive(Serialize)]
struct EpochVerdict {
    allowed: bool,
    http_status: u16,
    epoch: u64,
    reason: String,
}

#[tauri::command]
fn veklom_host_info() -> NativeHostInfo {
    let mut sys = System::new_all();
    sys.refresh_memory();
    NativeHostInfo {
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        total_memory_mb: sys.total_memory() / (1024 * 1024),
        used_memory_mb: sys.used_memory() / (1024 * 1024),
        cpu_cores: sys.cpus().len(),
        system_epoch: SYSTEM_EPOCH.load(Ordering::SeqCst),
        runtime: "tauri-v2-webview2",
    }
}

#[tauri::command]
fn veklom_verify_epoch_monotonic(e_cmd: u64) -> EpochVerdict {
    let current = SYSTEM_EPOCH.load(Ordering::SeqCst);
    if e_cmd <= current {
        return EpochVerdict {
            allowed: false,
            http_status: 423,
            epoch: current,
            reason: format!(
                "Stale epoch rejected fail-closed (HTTP 423): E_cmd={} <= E_sys={}",
                e_cmd, current
            ),
        };
    }
    SYSTEM_EPOCH.store(e_cmd, Ordering::SeqCst);
    EpochVerdict {
        allowed: true,
        http_status: 200,
        epoch: e_cmd,
        reason: format!("Monotonic epoch committed natively: E_sys={}", e_cmd),
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            veklom_host_info,
            veklom_verify_epoch_monotonic
        ])
        .run(tauri::generate_context!())
        .expect("error while running VEKLOM Agent In A Box native shell");
}
