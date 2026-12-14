// Monterey lacks DecompressionStream. Enforce the same limit on compressed
// bytes and decoded UTF-8 before the Web Core checks the AD2 record schema.
use crate::MAX_CODE;
use flate2::bufread::GzDecoder;
use std::io::Read;

pub fn inflate(bytes: &[u8]) -> Result<String, &'static str> {
    let bad = "Код AD2 повреждён или слишком велик";
    if bytes.len() > MAX_CODE {
        return Err(bad);
    }
    let mut decoder = GzDecoder::new(bytes);
    let mut text = String::new();
    decoder
        .by_ref()
        .take(MAX_CODE as u64 + 1)
        .read_to_string(&mut text)
        .map_err(|_| bad)?;
    if text.len() > MAX_CODE || !decoder.into_inner().is_empty() {
        return Err(bad);
    }
    Ok(text)
}

#[cfg(test)]
mod tests {
    use super::*;
    use flate2::{write::GzEncoder, Compression};
    use std::io::Write;

    fn gzip(bytes: &[u8]) -> Vec<u8> {
        let mut writer = GzEncoder::new(Vec::new(), Compression::fast());
        writer.write_all(bytes).unwrap();
        writer.finish().unwrap()
    }

    #[test]
    fn ad2_utf8_and_validation() {
        let code = r#"{"drops":17,"stars":{},"name":"Алиса"}"#;
        let mut input = gzip(code.as_bytes());
        assert_eq!(inflate(&input).unwrap(), code);
        input.push(0);
        assert!(inflate(&input).is_err());
        input.truncate(input.len() - 3);
        assert!(inflate(&input).is_err());
        assert!(inflate(&gzip(&[0xff])).is_err());
        assert!(inflate(&gzip(&vec![b'a'; MAX_CODE + 1])).is_err());
    }
}
