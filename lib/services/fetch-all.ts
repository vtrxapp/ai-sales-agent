type Page<Row> = { data: Row[] | null; error: { message: string } | null; count: number | null }

/**
 * Every row of a query, however many there are. The database hands out at
 * most a set number at a time and doesn't say when it held some back, so the
 * query must ask for `{ count: "exact" }` and a fixed order.
 */
export async function fetchAllRows<Row>(
  what: string,
  page: (from: number, to: number) => PromiseLike<Page<Row>>,
  size = 1000
): Promise<Row[]> {
  const rows: Row[] = []
  while (true) {
    const { data, error, count } = await page(rows.length, rows.length + size - 1)
    if (error) throw new Error(`Failed to load ${what}: ${error.message}`)
    rows.push(...(data ?? []))
    if (!data?.length || (count !== null && rows.length >= count)) return rows
  }
}
