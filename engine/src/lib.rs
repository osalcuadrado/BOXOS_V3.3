//! Exact seven-slot balance search. No external crates, network, or account data.
use std::cell::RefCell;

const N: usize = 6;
const MAX_SLOTS: usize = 7;
const MAX_INPUT: usize = 100_000;
const EPS: f64 = 1e-10;
type Stats = [f64; N];

thread_local! {
    static INPUT: RefCell<Vec<f64>> = RefCell::new(Vec::new());
    static OUTPUT: RefCell<Vec<u32>> = RefCell::new(Vec::new());
}

#[no_mangle]
pub extern "C" fn pit_engine_version() -> u32 { 3 }

#[no_mangle]
pub extern "C" fn pit_prepare(len: u32) -> *mut f64 {
    if len as usize > MAX_INPUT { return std::ptr::null_mut(); }
    INPUT.with(|cell| {
        let mut buf = cell.borrow_mut();
        buf.resize(len as usize, 0.0);
        buf.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn pit_solve(slots: u32) -> u32 {
    let result = INPUT.with(|cell| solve_input(&cell.borrow(), slots as usize));
    OUTPUT.with(|cell| {
        let mut output = cell.borrow_mut();
        *output = result.unwrap_or_default();
        output.len() as u32
    })
}

#[no_mangle]
pub extern "C" fn pit_result() -> *const u32 {
    OUTPUT.with(|cell| cell.borrow().as_ptr())
}

// Input: targets[6], weights[6], followed by count and 6 stats per
// candidate, for each slot. All metrics increase with performance (pit
// seconds are negated by the caller). Result: one local index per slot.
fn solve_input(input: &[f64], slots: usize) -> Option<Vec<u32>> {
    if slots == 0 || slots > MAX_SLOTS || input.len() < 2 * N
        || input.iter().any(|x| !x.is_finite()) { return None; }
    let target: Stats = input[..N].try_into().ok()?;
    let weight: Stats = input[N..2*N].try_into().ok()?;
    if weight.iter().any(|w| *w <= 0.0) { return None; }
    let mut cursor = 2*N;
    let mut groups: Vec<Vec<Stats>> = Vec::with_capacity(slots);
    for _ in 0..slots {
        let count = *input.get(cursor)?;
        if count < 1.0 || count.fract() != 0.0 || count > MAX_INPUT as f64 { return None; }
        cursor += 1;
        let end = cursor.checked_add((count as usize).checked_mul(N)?)?;
        let slice = input.get(cursor..end)?;
        groups.push(slice.chunks_exact(N).map(|v| v.try_into().unwrap()).collect());
        cursor = end;
    }
    if cursor != input.len() { return None; }
    Some(search(&groups, target, weight))
}

struct Search<'a> {
    groups: &'a [Vec<Stats>],
    target: Stats,
    weight: Stats,
    scale: Stats,
    remaining: Vec<Stats>,
    current: Vec<u32>,
    result: Vec<u32>,
    best_loss: f64,
    best_margin: f64,
}
impl Search<'_> {
    fn visit(&mut self, depth: usize, total: Stats) {
        let (mut loss, mut margin) = (0.0, 0.0);
        for k in 0..N {
            let delta = (total[k] + self.remaining[depth][k] - self.target[k]) * self.scale[k];
            if delta < 0.0 { loss += self.weight[k] * delta * delta; }
            margin += self.weight[k] * delta;
        }
        if loss > self.best_loss + EPS ||
            ((loss - self.best_loss).abs() <= EPS && margin <= self.best_margin + EPS) { return; }
        if depth == self.groups.len() {
            self.best_loss = loss;
            self.best_margin = margin;
            self.result.clone_from(&self.current);
            return;
        }
        for i in 0..self.groups[depth].len() {
            let values = self.groups[depth][i];
            let mut next = total;
            for k in 0..N { next[k] += values[k]; }
            self.current[depth] = i as u32;
            self.visit(depth + 1, next);
        }
    }
}
fn search(groups: &[Vec<Stats>], target: Stats, weight: Stats) -> Vec<u32> {
    let n = groups.len();
    let mut remaining = vec![[0.0; N]; n+1];
    for i in (0..n).rev() {
        for k in 0..N {
            remaining[i][k] = remaining[i+1][k] +
                groups[i].iter().map(|v| v[k]).fold(f64::NEG_INFINITY, f64::max);
        }
    }
    let mut s = Search { groups, target, weight,
        scale: target.map(|v| 1.0 / v.abs().max(0.01)), remaining,
        current: vec![0; n], result: Vec::new(),
        best_loss: f64::INFINITY, best_margin: f64::NEG_INFINITY };
    s.visit(0, [0.0; N]);
    s.result
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn balance_beats_one_sided_speed() {
        let groups = vec![vec![[100., 0., 0., 0., -0.1, 0.],
                              [49., 49., 0., 0., -0.1, 0.]]];
        assert_eq!(search(&groups, [50.,50.,0.,0.,-0.1,0.], [1.; N]), vec![1]);
    }
    #[test]
    fn faster_pits_break_tie() {
        let groups = vec![vec![[20.,20.,20.,20.,-0.5,10.],
                              [20.,20.,20.,20.,-0.2,10.]]];
        assert_eq!(search(&groups, [20.,20.,20.,20.,-0.5,10.], [1.; N]), vec![1]);
    }
    #[test]
    fn malformed_input_rejected() {
        assert!(solve_input(&[1.; 12], 7).is_none());
        assert!(solve_input(&[f64::NAN; 14], 1).is_none());
        assert!(solve_input(&[1.; 14], 8).is_none());
    }
}
