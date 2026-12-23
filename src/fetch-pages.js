// Downloads a whole table in pages of `page` rows, several pages at a time instead of one after another.
// `build(from, to, withCount)` must return a fresh PostgREST query for rows from..to (inclusive) in a stable
// order; with `withCount` it must ask for `count: 'exact'`. The first page brings the total, the rest are
// fetched with at most `concurrency` requests in flight, and the rows come back in the same order as the
// sequential version. Any error rejects (the caller decides whether that means demo mode).
export async function fetchAllPages(build, { page = 1000, concurrency = 6 } = {}) {
  const first = await build(0, page - 1, true);
  if (first.error) throw first.error;
  const rows = first.data || [];
  const total = first.count == null ? NaN : Number(first.count);
  // Without a usable count, fall back to reading until a short page, as before.
  if (!Number.isFinite(total)) {
    if (rows.length < page) return rows;
    const all = rows.slice();
    for (let from = page; ; from += page) {
      const { data, error } = await build(from, from + page - 1, false);
      if (error) throw error;
      all.push(...data);
      if (data.length < page) return all;
    }
  }
  const starts = [];
  for (let from = page; from < total; from += page) starts.push(from);
  if (!starts.length) return rows;
  const chunks = new Array(starts.length);
  let next = 0;
  async function worker() {
    while (next < starts.length) {
      const i = next++;
      const from = starts[i];
      const { data, error } = await build(from, from + page - 1, false);
      if (error) throw error;
      chunks[i] = data || [];
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, starts.length) }, worker));
  const all = rows.slice();
  chunks.forEach((c) => all.push(...c));
  // Rows inserted while downloading can push the tail past `total`: read on until a short page.
  let from = starts[starts.length - 1] + page;
  let lastLength = chunks[chunks.length - 1].length;
  while (lastLength === page) {
    const { data, error } = await build(from, from + page - 1, false);
    if (error) throw error;
    all.push(...data);
    lastLength = data.length;
    from += page;
  }
  return all;
}
