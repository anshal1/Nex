import "dotenv/config";
import { NexErr, Server } from "../../server.js";
import type { Database } from "./types/supabase.js";
import {
  comparePass,
  hashPass,
  signToken,
  verifyToken,
} from "../utils/jwtUtils.js";
import { db } from "./db/index.js";

const server = new Server("localhost", 4000);
const secret = process.env.SECRET;
if (!secret) throw new Error("No secret provided");
async function getCurrentUser(token?: string) {
  if (!token) throw new NexErr("Please login to continue", 401);
  const id = verifyToken(token, secret!) as {
    id: number;
    iat: number;
    exp: number;
  };
  const user = await db
    .from("users")
    .select("id, username")
    .eq("id", id.id)
    .single();
  if (!user.data) throw new NexErr("User not found", 404);
  return user.data;
}

server.post("/user/register", async ({ req, res }) => {
  try {
    const body = req.json() as Database["public"]["Tables"]["users"]["Insert"];
    if (!body.username || !body.password) {
      throw new NexErr("Username and password are required", 400);
    }
    const userExists = await db
      .from("users")
      .select("id")
      .eq("username", body.username)
      .single();
    if (userExists.data) {
      throw new NexErr("User already exists", 400);
    }
    const hash = hashPass(body.password);
    const saveUser = await db
      .from("users")
      .insert({ username: body.username, password: hash })
      .select("id")
      .single();
    if (!saveUser.data) throw new NexErr("Unable to save the user", 500);
    const token = signToken({ id: saveUser.data.id.toString() }, secret!, {
      expiresIn: "7d",
    });
    res.json({ token });
  } catch (err) {
    res.error(err);
  }
});

server.put("/user/login", async ({ req, res }) => {
  try {
    const body = req.json() as Database["public"]["Tables"]["users"]["Insert"];
    if (!body.username || !body.password) {
      throw new NexErr("Username and password are required", 400);
    }
    const userExists = await db
      .from("users")
      .select("password,id")
      .eq("username", body.username)
      .single();
    if (!userExists.data) {
      throw new NexErr("User not found", 404);
    }
    if (!comparePass(body.password, userExists.data.password)) {
      throw new NexErr("Invalid username or password", 401);
    }
    res.json({
      token: signToken({ id: userExists.data.id }, secret, { expiresIn: "7d" }),
    });
  } catch (err) {
    res.error(err);
  }
});

server.post("/add-todo", async ({ req, res }) => {
  try {
    const body = req.json() as Database["public"]["Tables"]["todo"]["Insert"];
    if (!body.todo) {
      throw new NexErr("Todo is required", 400);
    }
    const user = await getCurrentUser(req.headers.authorization);
    const saveTodo = await db
      .from("todo")
      .insert({ todo: body.todo, user: user.id })
      .select("id")
      .single();
    if (!saveTodo.data) {
      throw new NexErr("Unable to save the todod", 500);
    }
    res.json({ id: saveTodo.data.id });
  } catch (err) {
    res.error(err);
  }
});

server.delete("/todo-delete/:deleteId", async ({ req, res }) => {
  try {
    const param = req.params() as { deleteId: string };
    const user = await getCurrentUser(req.headers.authorization);
    const todo_exists = await db
      .from("todo")
      .select("id")
      .eq("user", user.id)
      .eq("id", Number(param.deleteId))
      .single();
    if (!todo_exists.data) {
      throw new NexErr("Todo not found", 404);
    }
    const delete_ = await db
      .from("todo")
      .delete()
      .select("id")
      .eq("id", Number(param.deleteId))
      .eq("user", user.id)
      .single();
    if (!delete_.data) throw new NexErr("Unable to delete the todo", 500);
    res.json({ id: delete_.data.id });
  } catch (err) {
    res.error(err);
  }
});

server.run(() => {
  console.log("Server Running");
});
