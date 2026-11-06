export const formatCurrency = (cents: number) => // expect
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
