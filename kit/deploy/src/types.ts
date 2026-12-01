/** What the shared code needs from a response. The browser's Response fits. */
export interface ResponseLike {
  status: number;
  type: string;
  clone(): ResponseLike;
}

/** A request, or the address of one. */
export type RequestLike = string | { url: string; method?: string; mode?: string };

export interface CacheLike {
  match(request: RequestLike): Promise<ResponseLike | undefined>;
  put(request: RequestLike, response: ResponseLike): Promise<void>;
  addAll(requests: string[]): Promise<void>;
}

/** The part of `caches` this package uses. The browser's own object fits. */
export interface CacheStorageLike {
  keys(): Promise<string[]>;
  open(name: string): Promise<CacheLike>;
  delete(name: string): Promise<boolean>;
}

/** The part of `localStorage` this package uses. The browser's own object fits. */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The part of `navigator.serviceWorker` this package uses. */
export interface ServiceWorkerContainerLike {
  register(url: string, options: { scope: string }): Promise<unknown>;
}

/** A failure in the shape the kit uses. */
export interface Failure {
  ok: false;
  field: string;
  message: string;
}

export type Result<T> = { ok: true; value: T } | Failure;

/** A map of file path to text or bytes. */
export type FileMap = Record<string, string | Uint8Array>;
