import type { ServiceWorkerContainerLike } from "../../src/types.js";

export class FakeServiceWorkerContainer implements ServiceWorkerContainerLike {
  readonly calls: Array<{ url: string; options: { scope: string } }> = [];

  async register(url: string, options: { scope: string }): Promise<unknown> {
    this.calls.push({ url, options });
    return { scope: options.scope };
  }
}
