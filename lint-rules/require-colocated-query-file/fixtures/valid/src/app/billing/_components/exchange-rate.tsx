"use client";

import { useQuery } from "@tanstack/react-query";

export function ExchangeRate({ currency }: { currency: string }) {
  const rate = useQuery({
    queryKey: ["rate", currency],
    queryFn: () => fetch(`/api/rates/${currency}`).then((r) => r.json() as Promise<{ rate: number }>),
  });
  return <span>{rate.data?.rate}</span>;
}
