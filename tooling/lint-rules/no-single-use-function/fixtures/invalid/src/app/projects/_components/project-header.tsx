const toTitle = (name: string) => name.trim().toUpperCase(); // expect

function memberLabel(count: number) { // expect
  return count === 1 ? "1 member" : `${count} members`;
}

export function ProjectHeader({ name, memberCount }: { name: string; memberCount: number }) {
  return (
    <header>
      <h1>{toTitle(name)}</h1>
      <span>{memberLabel(memberCount)}</span>
    </header>
  );
}
