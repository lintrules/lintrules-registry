const EXEMPT = /\.(query|test)\.tsx$/;

function check(matches, h) {
  if (EXEMPT.test(h.filePath())) return [];
  const calls = matches.filter((m) => m.kind === "call_expression");
  const importsFactory = matches.some((m) => m.kind === "import_statement");
  const usesTrpc = calls.some((m) => m.text.startsWith("useTRPC("));
  const hook = calls.find((m) => !m.text.startsWith("useTRPC("));
  return hook && usesTrpc && !importsFactory ? [hook] : [];
}
