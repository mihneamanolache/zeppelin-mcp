import { execFile } from "node:child_process";

export class ZeppelinClient {
  private baseUrl: string;
  private socksProxy: string | undefined;
  private cookieFile: string;

  constructor(baseUrl: string, socksProxy?: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.socksProxy = socksProxy;
    // Store cookies in a temp file, same pattern as zeppelin.nvim
    this.cookieFile = `/tmp/zeppelin-mcp-cookies-${process.pid}.txt`;
  }

  private curl(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile("curl", ["-s", ...args], { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err) {
          reject(new Error(`curl error: ${stderr || err.message}`));
          return;
        }
        resolve(stdout);
      });
    });
  }

  private buildArgs(
    method: string,
    url: string,
    opts?: { body?: string; writeCookies?: boolean; form?: boolean },
  ): string[] {
    const args: string[] = [];

    // SOCKS5 proxy with remote DNS resolution (--socks5-hostname)
    if (this.socksProxy) {
      const proxyAddr = this.socksProxy
        .replace(/^socks5h?:\/\//, "")
        .replace(/^socks:\/\//, "");
      args.push("--socks5-hostname", proxyAddr);
    }

    args.push("-X", method);

    // Cookie handling
    if (opts?.writeCookies) {
      args.push("-c", this.cookieFile);
    } else {
      args.push("-b", this.cookieFile);
    }

    // Body + content type
    if (opts?.form) {
      args.push("-H", "Content-Type: application/x-www-form-urlencoded");
      if (opts.body) {
        args.push("--data", opts.body);
      }
    } else if (opts?.body) {
      args.push("-H", "Content-Type: application/json");
      args.push("--data-binary", opts.body);
    }

    args.push(url);
    return args;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    formEncoded?: boolean,
  ): Promise<T> {
    const url = this.baseUrl + path;
    let encodedBody: string | undefined;

    if (body !== undefined) {
      if (typeof body === "string") {
        encodedBody = body;
      } else if (typeof body === "object" && body !== null && Object.keys(body).length === 0) {
        encodedBody = "{}";
      } else {
        encodedBody = JSON.stringify(body);
      }
    }

    const args = this.buildArgs(method, url, {
      body: encodedBody,
      form: formEncoded,
    });

    const response = await this.curl(args);

    let data: any;
    try {
      data = JSON.parse(response);
    } catch {
      throw new Error(
        `Invalid JSON response from Zeppelin: ${response.slice(0, 200)}`,
      );
    }

    if (data.status !== "OK") {
      throw new Error(
        data.message || `Zeppelin returned status: ${data.status}`,
      );
    }

    return data.body as T;
  }

  async authenticate(username: string, password: string): Promise<any> {
    const url = this.baseUrl + "/api/login";
    const formBody = `userName=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
    const args = this.buildArgs("POST", url, {
      body: formBody,
      writeCookies: true,
      form: true,
    });

    const response = await this.curl(args);

    let data: any;
    try {
      data = JSON.parse(response);
    } catch {
      throw new Error(
        `Authentication failed (invalid JSON): ${response.slice(0, 200)}`,
      );
    }

    if (data.status !== "OK") {
      throw new Error(
        `Authentication failed: ${data.message || "Unknown error"}`,
      );
    }

    return data.body;
  }

  async get<T = any>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }

  async post<T = any>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body ?? {});
  }

  async put<T = any>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PUT", path, body ?? {});
  }

  async del<T = any>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }
}
