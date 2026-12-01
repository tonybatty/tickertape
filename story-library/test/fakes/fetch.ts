/** A fetch that serves a map of URL to text, records its calls, and fails for any other URL. */
export function fakeFetch(files: Record<string, string>): ((url: string) => Promise<string>) & { calls: string[] } {
  const calls: string[] = [];
  const fn = async (url: string): Promise<string> => {
    calls.push(url);
    const text = files[url];
    if (text === undefined) throw new Error(`no such URL: ${url}`);
    return text;
  };
  return Object.assign(fn, { calls });
}
