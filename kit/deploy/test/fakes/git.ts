export interface FakeGitAnswer {
  code?: number;
  stdout?: string;
}

export interface FakeGit {
  (args: string[]): { code: number; stdout: string };
  calls: string[][];
}

/** Answers `git` calls from a table keyed by the arguments joined with a space. Unknown calls give code 1. */
export function fakeGit(table: Record<string, FakeGitAnswer | string> = {}): FakeGit {
  const fn = ((args: string[]) => {
    fn.calls.push(args);
    const answer = table[args.join(" ")];
    if (answer === undefined) return { code: 1, stdout: "" };
    if (typeof answer === "string") return { code: 0, stdout: answer };
    return { code: answer.code ?? 0, stdout: answer.stdout ?? "" };
  }) as FakeGit;
  fn.calls = [];
  return fn;
}
