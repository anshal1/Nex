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
  res.writeHead(200, { "Content-Type": "application/json" });
  await new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, 2000);
  });
  res.end(JSON.stringify({ message: "A user was created" }));
});
server.run(() => {
  console.log("Server Is running");
});
