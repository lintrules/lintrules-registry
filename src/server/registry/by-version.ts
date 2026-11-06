// Orders versions oldest first by their numeric major, minor and patch.
export const byVersion = (a: { version: string }, b: { version: string }) => {
  const [x, y] = [a, b].map((v) => v.version.split(/[.-]/).slice(0, 3).map(Number));
  return x![0]! - y![0]! || x![1]! - y![1]! || x![2]! - y![2]!;
};
