import http from "http";
import { test } from "./test/index.js";

const server = http.createServer(async (req, res) => {
  await new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, 1000);
    res.writeHead(200, "Content-type: application/json");
    res.end(JSON.stringify({ message: "Hello World" }));
  });
});

server.listen(4000, () => {
  test("http://localhost:4000", "GET");
});
