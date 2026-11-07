const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

// 41200 reads as 41.2K. The locale is fixed so the server and the browser print the same text.
export const formatCount = (n: number) => compact.format(n);
