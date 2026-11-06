export async function loadInvoice(id: string) {
  const res = await fetch(`/api/invoices/${id}`);
  const invoice: unknown = await res.json();
  return { invoice, info: "loaded", data: res.status };
}

export const formatRows = (report: { rows: string[] }) => report.rows.join("\n");

export function readItems(store: { items: string[] }) {
  return store.items.length;
}
