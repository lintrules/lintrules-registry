export async function loadInvoice(id: string) {
  const res = await fetch(`/api/invoices/${id}`);
  const temp = await res.json(); // expect
  return temp;
}

export const formatRows = (info: { rows: string[] }) => info.rows.join("\n"); // expect

export function retry(run: () => void) {
  try {
    run();
  } catch (stuff) { // expect
    console.error(stuff);
  }
}

export const [helper] = [() => 1]; // expect
