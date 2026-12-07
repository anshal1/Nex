import http, { IncomingMessage, METHODS, ServerResponse } from "http";
import url from "url";

interface HandlerFnParameter {
  req: IncomingMessage;
  res: ServerResponse;
}

interface Handlers {
  path: string;
  fn: (data: HandlerFnParameter) => void | Promise<void>;
}
enum Methods {
  GET = "GET",
  POST = "POST",
  PUT = "PUT",
  DELETE = "DELETE",
  PATCH = "PATCH",
  OPTIONS = "OPTIONS",
}
export class Server {
  hostname: string;
  port = 3000;
  server: http.Server | null;
  globalReq: IncomingMessage | null;
  globalRes: ServerResponse | null;
  handlers: Map<Methods, Handlers[]>;
  queue: Map<Methods, Handlers[]>;
  constructor(hostname: string, port?: number) {
    this.hostname = hostname;
    this.port = port ?? this.port;
    this.server = null;
    this.globalRes = null;
    this.globalReq = null;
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
  async handleExecuter() {
    const keys = this.queue.keys();

    for (const key of keys) {
      setInterval(() => {
        const queue = this.queue.get(key)!;
        if (this.globalReq && this.globalRes && queue.length >= 1) {
          const first = queue.shift()!;
          const start = Date.now();
          first.fn({ req: this.globalReq, res: this.globalRes });
          const end = Date.now() - start;
          console.log(
            `${new Date().toLocaleTimeString()}: ${key} ${first.path} - took ${end}ms`,
          );
        }
      });
    }
  }
  run(cb?: (err: Error) => void) {
    for (const method in Methods) {
      this.queue.set(method as Methods, []);
    }
    this.handleExecuter();
    this.server = http.createServer((req, res) => {
      this.globalReq = req;
      this.globalRes = res;
      const { method, url: reqUrl } = req;
      if (!reqUrl) return;
      if (!method) return;
      if (method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }

      for (const key of this.handlers.keys()) {
        if (key.toString() === req.method) {
          let handlers = this.handlers.get(key as Methods) ?? [];
          for (const handler of handlers) {
            if (handler.path === reqUrl) {
              const get_method_que = this.queue.get(key)!;
              get_method_que.push(handler);
              break;
            }
          }
        }
      }
    });
    this.server.listen(this.port, this.hostname);
  }
}
