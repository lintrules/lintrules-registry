export function DividerList({ items }: { items: string[] }) {
  return (
    <ul className="divide-y border-t">
      {items.map((item) => (
        <li key={item} className="px-4 py-2">
          <span className="rounded-full border px-2 text-xs">{item}</span>
          <div className="rounded-md bg-muted p-2" />
        </li>
      ))}
    </ul>
  );
}
