import type { ResponseLike } from "../../src/types.js";

export interface FakeResponseInit {
  status?: number;
  type?: string;
}

/** A stand-in for Response. A response made with `new` is type "default", as in a browser. */
export class FakeResponse implements ResponseLike {
  readonly body: string;
  readonly status: number;
  readonly type: string;

  constructor(body: string = "", init: FakeResponseInit = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.type = init.type ?? "default";
  }

  clone(): FakeResponse {
    return new FakeResponse(this.body, { status: this.status, type: this.type });
  }
}

/** The key a fake uses for a request or an address: the path and the query. */
export function keyOf(request: string | { url: string }): string {
  const text = typeof request === "string" ? request : request.url;
  if (text.includes("://")) {
    const url = new URL(text);
    return url.pathname + url.search;
  }
  return text;
}
