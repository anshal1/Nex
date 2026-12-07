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

class Request extends IncomingMessage {
  body: string;
  constructor(socket: Socket) {
    super(socket);
    this.body = "";
  }
  json() {
    return JSON.parse(this.body);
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
}

export class Server {
  hostname: string;
  port = 3000;
  server: http.Server | null;
  handlers: Map<Methods, Handlers[]>;
  queue: Map<Methods, QueRequest[]>;

  constructor(hostname: string, port?: number) {
    this.hostname = hostname;
    this.port = port ?? this.port;
    this.server = null;
    this.handlers = new Map();
    this.queue = new Map();
  }
  get(path: string, fn: (data: HandlerFnParameter) => void | Promise<void>) {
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
        res.writeHead(500, {
          "Content-Type": "application/json",
        });
      }

      if (!res.writableEnded) {
        res.end(
          JSON.stringify({
            error: "Internal Server Error",
          }),
        );
      }
    }
  }

  run(cb?: () => void) {
    for (const met in Methods) {
      this.queue.set(met as Methods, []);
    }
    // this.queueExec();
    this.server = http.createServer(
      { IncomingMessage: Request, ServerResponse: Response },
      async (req, res) => {
        const buffer: unknown[] = [];
        const { method, url: reqUrl } = req;
        if (!reqUrl) return;
        if (!method) return;
        if (method === "OPTIONS") {
          res.writeHead(204);
          res.end(JSON.stringify({}));
          return;
        }
        const getMethodHandlers = this.handlers.get(method as Methods) ?? [];
        if (getMethodHandlers.length <= 0) {
          res.writeHead(204);
          res.end("");
          return;
        }
        const getPathHandler = getMethodHandlers.find((handler) => {
          return handler.path == reqUrl;
        });
        if (!getPathHandler) {
          res.writeHead(404);
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
        if (method != Methods.GET) {
          req.on("data", (chunk) => {
            buffer.push(chunk);
          });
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
