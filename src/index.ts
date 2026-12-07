import { Server } from "./server.js";

const server = new Server("localhost");

server.get("/", async ({ req, res }) => {
  const random = Math.random() * 10;
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ res: "Response from normal operation" }));
});

server.get("/test", ({ req, res }) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`You made a ${req.method} request to ${req.url}`);
});

server.post("/", async ({ req, res }) => {
  const query = req.query();
  console.log(query);
  const body = req.json();
  console.log(body);
  res.json(body);
});
server.post("/:id", async ({ req, res }) => {
  const query = req.query();
  const body = req.json();
  console.log(body);
  res.json({ message: "Message from /:id" });
});
server.post("/test/:id/:name", async ({ req, res }) => {
  const query = req.query();
  const params = req.params();
  console.log({ query, params });
  const body = req.json();
  console.log(body);
  res.json({ message: "/test/:id/:name" });
});
server.post("/test/rand/:id/:name", async ({ req, res }) => {
  const query = req.query();
  const params = req.params();
  console.log({ query, params });
  const body = req.json();
  console.log(body);
  res.json({ message: "/test/rand/:id/:name" });
});
server.run(() => {
  console.log("Server Is running");
});
