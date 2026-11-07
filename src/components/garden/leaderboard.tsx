import { PrefetchLink } from "~/components/prefetch-link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { formatCount } from "./format-count";
import { VerifiedCheck } from "./verified-check";

type Row = { owner: string; repo: string; name: string; summary: string; verified: boolean; installs: number; week: number };

// The ranked rules. Each name links to its rule page; every number is a count the registry keeps.
export function Leaderboard({ rows, empty }: { rows: readonly Row[]; empty: string }) {
  if (rows.length === 0)
    return (
      <p role="status" className="border-t border-border px-2 py-7 text-center text-muted-foreground">
        {empty}
      </p>
    );
  return (
    <Table aria-label="Rules">
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">#</TableHead>
          <TableHead>Rule</TableHead>
          <TableHead className="hidden text-right sm:table-cell">This week</TableHead>
          <TableHead className="text-right">Installs</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={`${r.owner}/${r.repo}/${r.name}`}>
            <TableCell className="font-mono">
              <span className="text-muted-foreground">{i + 1}</span>
            </TableCell>
            <TableCell className="max-w-0 py-3">
              <PrefetchLink href={`/${r.owner}/${r.repo}/${r.name}`} className="block truncate font-mono text-sm font-semibold text-foreground no-underline hover:underline">
                {r.name}
              </PrefetchLink>
              <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <span className="truncate">
                  {r.owner}/{r.repo}
                </span>
                {r.verified ? <VerifiedCheck /> : null}
              </span>
            </TableCell>
            <TableCell className="hidden text-right tabular-nums sm:table-cell">
              <span className="text-muted-foreground">{formatCount(r.week)}</span>
            </TableCell>
            <TableCell className="text-right font-extrabold tabular-nums">{formatCount(r.installs)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
