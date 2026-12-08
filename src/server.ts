import http, { IncomingMessage, METHODS, ServerResponse } from "http";
import type { Socket } from "net";

interface HandlerFnParameter {
  req: Request;
  res: Response;
}

interface Handlers {
  path: string;
  fn: (data: HandlerFnParameter) => void | Promise<void>;
}

interface QueRequest {
  handler: Handlers;
  reqInfo: HandlerFnParameter;
}

enum Methods {
  GET = "GET",
  POST = "POST",
  PUT = "PUT",
  DELETE = "DELETE",
  PATCH = "PATCH",
  OPTIONS = "OPTIONS",
}

export class NexErr extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

class Request extends IncomingMessage {
  body: string;
  handlerPath: string;
  constructor(socket: Socket) {
    super(socket);
    this.body = "";
    this.handlerPath = "";
  }
  json() {
    if (this.headers["content-type"] !== "application/json")
      throw new NexErr(
        "Content-type in not application/json, cannot user .json method on the body",
        500,
      );
    return JSON.parse(this.body);
  }
  query() {
    const url = new URL(this.url!, `http://${this.headers.host}`);
    return Object.fromEntries(url.searchParams);
  }
  params() {
    const url = new URL(this.url!, `http://${this.headers.host}`);
    const handlerPath = new URL(
      this.handlerPath,
      `http://${this.headers.host}`,
    );
    const hostPathName = url.pathname.split("/");
    const handlerPathName = handlerPath.pathname.split("/");
    const params: Record<string, string> = {};
    for (let i = 0; i < handlerPath.pathname.length; i++) {
      const pName = handlerPathName[i] ?? "";
      if (!pName.startsWith(":")) continue;
      if (pName) {
        params[pName.replaceAll(":", "")] = hostPathName[i] ?? "";
      }
    }
    return params;
  }
}

class Response extends ServerResponse<Request> {
  constructor(req: Request) {
    super(req);
  }
  json(data: Record<any, unknown>, status?: number) {
    this.writeHead(status ?? 200, { "Content-Type": "application/json" });
    this.end(JSON.stringify(data));
  }
  error(err: unknown) {
    if (err instanceof NexErr) {
      this.json({ error: err.message }, err.status);
    } else {
      this.json({ error: (err as Error).message }, 500);
    }
  }
}

export class Server {
  hostname: string;
  port = 3000;
  server: http.Server | null;
  handlers: Map<Methods, Handlers[]>;
  queue: Map<Methods, QueRequest[]>;
  paths: Set<String>;

  constructor(hostname: string, port?: number) {
    this.hostname = hostname;
    this.port = port ?? this.port;
    this.server = null;
    this.handlers = new Map();
    this.queue = new Map();
    this.paths = new Set();
  }
  get(path: string, fn: (data: HandlerFnParameter) => void | Promise<void>) {
    this.paths.add(path);
    const exists = this.handlers.get(Methods.GET);
    if (!exists) {
      this.handlers.set(Methods.GET, [{ path, fn }]);
    } else {
      const fnAlreadyExists = exists.find((handler) => {
        return handler.path === path;
      });
      if (!fnAlreadyExists) {
        exists.push({ path, fn });
      }
    }
  }
  post(path: string, fn: (data: HandlerFnParameter) => void | Promise<void>) {
    this.paths.add(path);
    const exists = this.handlers.get(Methods.POST);
    if (!exists) {
      this.handlers.set(Methods.POST, [{ path, fn }]);
    } else {
      const fnAlreadyExists = exists.find((handler) => {
        return handler.path === path;
      });
      if (!fnAlreadyExists) {
        exists.push({ path, fn });
      }
    }
  }

  put(path: string, fn: (data: HandlerFnParameter) => void | Promise<void>) {
    this.paths.add(path);
    const exists = this.handlers.get(Methods.PUT);
    if (!exists) {
      this.handlers.set(Methods.PUT, [{ path, fn }]);
    } else {
      const fnAlreadyExists = exists.find((handler) => {
        return handler.path === path;
      });
      if (!fnAlreadyExists) {
        exists.push({ path, fn });
      }
    }
  }

  delete(path: string, fn: (data: HandlerFnParameter) => void | Promise<void>) {
    this.paths.add(path);
    const exists = this.handlers.get(Methods.DELETE);
    if (!exists) {
      this.handlers.set(Methods.DELETE, [{ path, fn }]);
    } else {
      const fnAlreadyExists = exists.find((handler) => {
        return handler.path === path;
      });
      if (!fnAlreadyExists) {
        exists.push({ path, fn });
      }
    }
  }

  patch(path: string, fn: (data: HandlerFnParameter) => void | Promise<void>) {
    this.paths.add(path);
    const exists = this.handlers.get(Methods.PATCH);
    if (!exists) {
      this.handlers.set(Methods.PATCH, [{ path, fn }]);
    } else {
      const fnAlreadyExists = exists.find((handler) => {
        return handler.path === path;
      });
      if (!fnAlreadyExists) {
        exists.push({ path, fn });
      }
    }
  }

  queueExec() {
    const keys = this.queue.keys();
    keys.forEach((key) => {
      setInterval(async () => {
        const queue = this.queue.get(key) ?? [];
        if (queue.length >= 1) {
          let handler = queue.shift()!;
          await this.execute_handler(handler.handler, handler.reqInfo);
        }
      });
    });
  }

  private async execute_handler(
    handler: Handlers,
    reqInfo: HandlerFnParameter,
  ) {
    try {
      const start = Date.now();
      await handler.fn(reqInfo);
      const end = Date.now() - start;
      console.log(
        `${new Date().toLocaleTimeString()} ${reqInfo.req.method} ${reqInfo.req.url} took ${end}ms`,
      );
    } catch (err) {
      console.error(err);
      const { res } = reqInfo;
      if (!res.headersSent) {
        res.json({ error: "Internal server error" });
      }
    }
  }
  private urlParser(url: URL) {
    const pathName: string[] = [];
    url.pathname.split("/").forEach((p) => {
      if (p) pathName.push(p);
    });
    const query = Object.fromEntries(url.searchParams);
    return { pathname: pathName, query };
  }

  private comparePaths(handlerUrl: URL, url: URL): boolean {
    const host = this.urlParser(url);
    const handler = this.urlParser(handlerUrl);
    if (
      handler.pathname.length < host.pathname.length ||
      handler.pathname.length > host.pathname.length
    )
      return false;

    let pathMatch = true;
    for (let i = 1; i < handler.pathname.length; i++) {
      const curr = handler.pathname[i];
      if (curr?.startsWith(":")) {
        continue;
      }
      if (curr != host.pathname[i]) {
        pathMatch = false;
      } else {
        pathMatch = true;
      }
    }
    return pathMatch;
  }

  run(cb?: () => void) {
    for (const met in Methods) {
      this.queue.set(met as Methods, []);
    }
    // this.queueExec();
    this.server = http.createServer(
      { IncomingMessage: Request, ServerResponse: Response },
      async (req, res) => {
        req.on("data", (chunk) => {
          buffer.push(chunk);
        });
        const url = new URL(req.url!, `http://${req.headers.origin}`);
        const buffer: unknown[] = [];
        const { method, url: reqUrl } = req;
        if (!reqUrl) return;
        if (!method) return;
        if (method === "OPTIONS") {
          res.json({}, 204);
          return;
        }
        const getMethodHandlers = this.handlers.get(method as Methods) ?? [];
        if (getMethodHandlers.length <= 0) {
          res.json({}, 204);
          return;
        }

        const getPathHandler = getMethodHandlers.find((handler) => {
          const parsedMethodpath = new URL(
            handler.path,
            `http://${req.headers.origin}`,
          );
          return this.comparePaths(parsedMethodpath, url);
        });

        if (!getPathHandler) {
          res.json({ error: "Not found" }, 404);
          return;
        }
        req.handlerPath = getPathHandler.path;
        if (method != Methods.GET) {
          req.on("end", () => {
            req.body = buffer.concat().toString();
            this.execute_handler(getPathHandler, { req, res });
          });
        } else {
          this.execute_handler(getPathHandler, { req, res });
        }
        // this.queue
        //   .get(method as Methods)
        //   ?.push({ handler: getPathHandler, reqInfo: { req, res } });
      },
    );
    this.server.on("listening", () => {
      cb?.();
    });
    this.server.on("error", (err) => {
      console.error("Server error:", err);
    });

    this.server.on("clientError", (err, socket) => {
      console.error("Client error:", err.message);

      if (socket.writable) {
        socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
      }
    });
    this.server.listen(this.port, this.hostname);
  }
}
