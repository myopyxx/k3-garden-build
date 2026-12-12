// The portable Electron build set userData to %APPDATA%/AlisaDiaries and
// registered alisa://game as a standard origin. Never open its database in place:
// even a read via LevelDB can recover a log, rotate a manifest or compact tables.
use rusty_leveldb::{Options, DB};
use serde_json::{json, Value};
use std::fs::{self, File};
use std::io::{self, Read};
use std::path::Path;

pub const MAX_CODE: usize = 16 * 1024 * 1024;
const MAX_PROFILE: u64 = 128 * 1024 * 1024;
const KEYS: [&str; 3] = ["alisa-diaries-v3", "alisa-diaries-snaps", "night-arena-v1"];
const INVALID: &str = "Копия профиля повреждена или имеет неизвестный формат";
const BUSY: &str = "Закройте старую версию игры и повторите поиск";
const MISSING: &str = "Профиль Electron не найден. Можно вставить код AD1 или AD2";

fn regular(path: &Path, directory: bool) -> Result<u64, String> {
    let m = path.symlink_metadata().map_err(|_| MISSING)?;
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        // Reject NTFS junctions and all other reparse points, not just symlinks.
        if m.file_attributes() & 0x400 != 0 {
            return Err(INVALID.into());
        }
    }
    if if directory { !m.is_dir() } else { !m.is_file() } {
        return Err(INVALID.into());
    }
    Ok(m.len())
}

fn number(name: &str) -> bool {
    !name.is_empty() && name.len() <= 16 && name.bytes().all(|c| c.is_ascii_digit())
}

fn database_file(name: &str) -> bool {
    name == "CURRENT"
        || name.strip_prefix("MANIFEST-").is_some_and(number)
        || name
            .split_once('.')
            .is_some_and(|(stem, ext)| number(stem) && matches!(ext, "log" | "ldb" | "sst"))
}

fn copy_database(source: &Path, dest: &Path) -> Result<(), String> {
    let lock = source.join("LOCK");
    regular(&lock, false)?;
    let guard = File::open(lock).map_err(|_| BUSY)?;
    fs2::FileExt::try_lock_exclusive(&guard).map_err(|_| BUSY)?;
    let mut remaining = MAX_PROFILE;
    for (index, entry) in fs::read_dir(source).map_err(|_| MISSING)?.enumerate() {
        if index >= 1024 {
            return Err(INVALID.into());
        }
        let entry = entry.map_err(|_| INVALID)?;
        let name = entry.file_name();
        let Some(name) = name.to_str().filter(|n| database_file(n)) else {
            continue;
        };
        let size = regular(&entry.path(), false)?;
        remaining = remaining
            .checked_sub(size)
            .ok_or("Слишком большой профиль")?;
        if name == "CURRENT" && size > 64 {
            return Err(INVALID.into());
        }
        let mut input = File::open(entry.path()).map_err(|_| BUSY)?.take(size + 1);
        let mut output =
            File::create(dest.join(name)).map_err(|_| "Нельзя создать временную копию")?;
        if io::copy(&mut input, &mut output).map_err(|_| INVALID)? != size {
            return Err(BUSY.into());
        }
    }
    // CURRENT is a path used by LevelDB. Only a copied MANIFEST number is valid.
    let current = fs::read_to_string(dest.join("CURRENT")).map_err(|_| INVALID)?;
    let manifest = current.strip_suffix('\n').ok_or(INVALID)?;
    if !manifest.strip_prefix("MANIFEST-").is_some_and(number) || !dest.join(manifest).is_file() {
        return Err(INVALID.into());
    }
    Ok(())
}

fn key(name: &str) -> Vec<u8> {
    format!("_alisa://game\0\x01{name}").into_bytes()
}

// Chromium DOMStorage stores strings as tagged Latin-1 or UTF-16LE.
fn decode(raw: &[u8]) -> Result<Value, String> {
    if raw.len() > MAX_CODE {
        return Err(INVALID.into());
    }
    let text = match raw.split_first() {
        Some((1, bytes)) => bytes.iter().copied().map(char::from).collect(),
        Some((0, bytes)) if bytes.len() % 2 == 0 => char::decode_utf16(
            bytes
                .as_chunks::<2>()
                .0
                .iter()
                .map(|p| u16::from_le_bytes([p[0], p[1]])),
        )
        .collect::<Result<String, _>>()
        .map_err(|_| INVALID)?,
        _ => return Err(INVALID.into()),
    };
    serde_json::from_str(&text).map_err(|_| INVALID.into())
}

pub fn preview(appdata: &Path) -> Result<Value, String> {
    let mut dir = appdata.to_path_buf();
    for component in ["AlisaDiaries", "Local Storage", "leveldb"] {
        dir.push(component);
        regular(&dir, true)?;
    }
    let copy = tempfile::tempdir().map_err(|_| "Временная папка недоступна")?;
    copy_database(&dir, copy.path())?;
    let opts = Options {
        create_if_missing: false,
        paranoid_checks: true,
        ..Options::default()
    };
    let mut db = DB::open(copy.path(), opts).map_err(|_| INVALID)?;
    let snapshot = db.get_snapshot();
    let mut records = json!({});
    for name in KEYS {
        let value = db.get_at(&snapshot, &key(name)).map_err(|_| INVALID)?;
        records[name] = match value {
            Some(bytes) => decode(&bytes)?,
            None if name == KEYS[0] => return Err(MISSING.into()),
            None => Value::Null,
        };
    }
    Ok(records)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn fixture() -> (tempfile::TempDir, std::path::PathBuf) {
        let root = tempfile::tempdir().unwrap();
        let dir = root.path().join("AlisaDiaries/Local Storage/leveldb");
        fs::create_dir_all(&dir).unwrap();
        let mut db = DB::open(&dir, Options::default()).unwrap();
        db.put(&key(KEYS[0]), b"\x01{}").unwrap();
        let main = r#"{"drops":28,"stars":{"1":3},"note":"Лапуля 🐈"}"#;
        let mut record = vec![0];
        record.extend(main.encode_utf16().flat_map(u16::to_le_bytes));
        db.put(&key(KEYS[0]), &record).unwrap();
        db.put(&key(KEYS[1]), b"\x01[]").unwrap();
        db.put(&key(KEYS[2]), b"\x01{\"cups\":14}").unwrap();
        db.put(b"_https://other.invalid\0\x01alisa-diaries-v3", b"\x01{}")
            .unwrap();
        db.flush().unwrap();
        (root, dir)
    }
    fn fingerprint(dir: &Path) -> std::collections::BTreeMap<std::ffi::OsString, Vec<u8>> {
        fs::read_dir(dir)
            .unwrap()
            .map(|e| {
                let item = e.unwrap();
                (item.file_name(), fs::read(item.path()).unwrap())
            })
            .collect()
    }
    #[test]
    fn exact_origin_latest_values_no_source_writes() {
        let (root, dir) = fixture();
        let before = fingerprint(&dir);
        let data = preview(root.path()).unwrap();
        assert_eq!(data[KEYS[0]]["note"], "Лапуля 🐈");
        assert_eq!(data[KEYS[1]], json!([]));
        assert_eq!(data[KEYS[2]]["cups"], 14);
        assert_eq!(fingerprint(&dir), before);
    }
    #[test]
    fn reject_live_and_malformed_profiles() {
        let (root, dir) = fixture();
        let lock = File::open(dir.join("LOCK")).unwrap();
        fs2::FileExt::try_lock_exclusive(&lock).unwrap();
        assert_eq!(preview(root.path()).unwrap_err(), BUSY);
        drop(lock);
        fs::write(dir.join("CURRENT"), b"../outside\n").unwrap();
        assert_eq!(preview(root.path()).unwrap_err(), INVALID);
        assert!(decode(&[0, 1]).is_err());
        assert!(decode(&[2, 0]).is_err());
    }
    #[cfg(unix)]
    #[test]
    fn reject_linked_profiles() {
        let (root, dir) = fixture();
        std::os::unix::fs::symlink("/dev/null", dir.join("999999.ldb")).unwrap();
        assert_eq!(preview(root.path()).unwrap_err(), INVALID);
    }
}
