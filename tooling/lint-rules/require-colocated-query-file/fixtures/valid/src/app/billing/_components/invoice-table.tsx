"use client";

import { useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";
import { invoiceTableQuery } from "./invoice-table.query";

export function InvoiceTable({ accountId }: { accountId: string }) {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(invoiceTableQuery(trpc, accountId));
  return (
    <table>
      <tbody>
        {data.map((inv) => (
          <tr key={inv.id}>
            <td>{inv.number}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
