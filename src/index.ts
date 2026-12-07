import { Server } from "./server.js";

const server = new Server("localhost");

server.get("/", ({ req, res }) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`You made a ${req.method} request to ${req.url}`);
});

server.get("/test", ({ req, res }) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`You made a ${req.method} request to ${req.url}`);
});

server.post("/", ({ req, res }) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`You made a ${req.method} request to ${req.url}`);
});
server.run();
