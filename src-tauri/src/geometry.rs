type Rect = (i32, i32, u32, u32);

pub fn fit(window: Rect, work: Rect, scale: f64) -> Rect {
    let (x, y, w, h) = window;
    let (left, top, width, height) = work;
    let w = w.min(width).max((800.0 * scale).round() as u32);
    let h = h.min(height).max((600.0 * scale).round() as u32);
    let x = x.clamp(left, left.saturating_add_unsigned(width.saturating_sub(w)));
    let y = y.clamp(top, top.saturating_add_unsigned(height.saturating_sub(h)));
    (x, y, w, h)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn unplugged_and_smaller_display() {
        assert_eq!(
            fit((-2250, -80, 1920, 1080), (0, 40, 1366, 728), 1.0),
            (0, 40, 1366, 728)
        );
        assert_eq!(
            fit((1880, 850, 900, 650), (-1920, 0, 1920, 1040), 1.5),
            (-1200, 140, 1200, 900)
        );
    }
    #[test]
    fn logical_minimum_on_each_dpi() {
        for d in [1.0, 1.25, 1.5, 2.0] {
            assert_eq!(
                fit((27, 31, 640, 480), (0, 0, 3840, 2100), d),
                (27, 31, (800.0 * d) as u32, (600.0 * d) as u32)
            );
        }
    }
}
