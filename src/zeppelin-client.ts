import { SocksProxyAgent } from "socks-proxy-agent";

export class ZeppelinClient {
  private baseUrl: string;
  private proxyAgent: SocksProxyAgent | undefined;
  private sessionCookie: string | null = null;

  constructor(baseUrl: string, socksProxy?: string) {
    // Strip trailing slash
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    if (socksProxy) {
      this.proxyAgent = new SocksProxyAgent(socksProxy);
    }
  }

  private buildHeaders(contentType?: string): Record<string, string> {
    const headers: Record<string, string> = {};
    if (contentType) {
      headers["Content-Type"] = contentType;
    }
    if (this.sessionCookie) {
      headers["Cookie"] = this.sessionCookie;
    }
    return headers;
  }

  private extractSetCookie(response: Response): void {
    const setCookie = response.headers.getSetCookie?.();
    if (setCookie && setCookie.length > 0) {
      // Store all cookies, joining them for subsequent requests
      this.sessionCookie = setCookie
        .map((c) => c.split(";")[0])
        .join("; ");
    }
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    formEncoded?: boolean,
  ): Promise<T> {
    const url = this.baseUrl + path;

    const fetchOptions: RequestInit = { method };

    if (this.proxyAgent) {
      // Node.js fetch supports dispatcher for proxy
      (fetchOptions as any).dispatcher = this.proxyAgent;
    }

    if (body !== undefined) {
      if (formEncoded) {
        fetchOptions.headers = this.buildHeaders(
          "application/x-www-form-urlencoded",
        );
        fetchOptions.body = body as string;
      } else {
        fetchOptions.headers = this.buildHeaders("application/json");
        fetchOptions.body = JSON.stringify(body);
      }
    } else {
      fetchOptions.headers = this.buildHeaders();
    }

    const response = await fetch(url, fetchOptions);
    this.extractSetCookie(response);

    const text = await response.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON response from Zeppelin: ${text.slice(0, 200)}`);
    }

    if (data.status !== "OK") {
      throw new Error(data.message || `Zeppelin returned status: ${data.status}`);
    }

    return data.body as T;
  }

  async authenticate(username: string, password: string): Promise<any> {
    const formBody = `userName=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
    return this.request("POST", "/api/login", formBody, true);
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
