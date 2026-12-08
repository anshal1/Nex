# Nex – Lightweight HTTP Server

Nex is a lightweight HTTP server library built using Node.js's native `http` module and TypeScript.

The goal is to build a minimal server abstraction while understanding how HTTP servers, request handling, routing, and asynchronous execution work internally, without relying on existing frameworks.

## Features

- **Native HTTP:** Built directly on Node.js's `http` module.
- **TypeScript:** Type-safe request and response abstractions.
- **HTTP Routing:** Register handlers for GET, POST, PUT, DELETE, and PATCH requests.
- **Dynamic Route Parameters:** Support for parameterized paths such as `/users/:id`.
- **Query Parameters:** Access URL query parameters through the request object.
- **JSON Handling:** Parse incoming JSON request bodies.
- **JSON Responses:** Send JSON responses with customizable HTTP status codes.
- **Error Handling:** Custom `NexErr` class for handling HTTP errors.
- **Execution Logging:** Track and log handler execution time.

## Example

```ts
import { Server } from "./server";

const app = new Server("localhost", 3000);

app.get("/", ({ req, res }) => {
  res.json({ message: "Hello from Nex!" });
});

app.get("/users/:id", ({ req, res }) => {
  const params = req.params();

  res.json({
    userId: params.id,
  });
});

app.post("/users", ({ req, res }) => {
  const body = req.json();

  res.json(
    {
      message: "User created",
      data: body,
    },
    201,
  );
});

app.run(() => {
  console.log("Nex server running on port 3000");
});
```

## Real-World Example: Todo API

Here's an example of building a Todo REST API using Nex, Supabase, and JWT-based authentication.

The application demonstrates:

- User registration and login.
- Password hashing and verification.
- JWT-based authentication.
- Creating todos associated with authenticated users.
- Deleting todos with user ownership validation.
- Asynchronous database operations.

### Register

```ts
server.post("/user/register", async ({ req, res }) => {
  try {
    const body = req.json();

    if (!body.username || !body.password) {
      throw new NexErr("Username and password are required", 400);
    }

    const hash = hashPass(body.password);

    const user = await db
      .from("users")
      .insert({
        username: body.username,
        password: hash,
      })
      .select("id")
      .single();

    if (!user.data) {
      throw new NexErr("Unable to save the user", 500);
    }

    const token = signToken({ id: user.data.id.toString() }, secret, {
      expiresIn: "7d",
    });

    res.json({ token });
  } catch (err) {
    res.error(err);
  }
});
```

### Login

```ts
server.put("/user/login", async ({ req, res }) => {
  try {
    const body = req.json();

    const user = await db
      .from("users")
      .select("password, id")
      .eq("username", body.username)
      .single();

    if (!user.data) {
      throw new NexErr("User not found", 404);
    }

    if (!comparePass(body.password, user.data.password)) {
      throw new NexErr("Invalid username or password", 401);
    }

    const token = signToken({ id: user.data.id }, secret, { expiresIn: "7d" });

    res.json({ token });
  } catch (err) {
    res.error(err);
  }
});
```

### Create a Todo

```ts
server.post("/add-todo", async ({ req, res }) => {
  try {
    const body = req.json();

    if (!body.todo) {
      throw new NexErr("Todo is required", 400);
    }

    const user = await getCurrentUser(req.headers.authorization);

    const savedTodo = await db
      .from("todo")
      .insert({
        todo: body.todo,
        user: user.id,
      })
      .select("id")
      .single();

    if (!savedTodo.data) {
      throw new NexErr("Unable to save the todo", 500);
    }

    res.json({ id: savedTodo.data.id });
  } catch (err) {
    res.error(err);
  }
});
```

### Delete a Todo

```ts
server.delete("/todo-delete/:deleteId", async ({ req, res }) => {
  try {
    const { deleteId } = req.params();

    const user = await getCurrentUser(req.headers.authorization);

    const deletedTodo = await db
      .from("todo")
      .delete()
      .eq("id", Number(deleteId))
      .eq("user", user.id)
      .select("id")
      .single();

    if (!deletedTodo.data) {
      throw new NexErr("Todo not found", 404);
    }

    res.json({ id: deletedTodo.data.id });
  } catch (err) {
    res.error(err);
  }
});
```

### Start the Server

```ts
server.run(() => {
  console.log("Server Running");
});
```

This example demonstrates how Nex can be used to build an asynchronous REST API with authentication, dynamic routing, request parsing, database integration, and custom error handling.

## API Reference

### Creating a server

```ts
const app = new Server(hostname, port);
```

| Parameter  | Description                              |
| ---------- | ---------------------------------------- |
| `hostname` | Hostname or network interface to bind to |
| `port`     | Port to listen on (defaults to 3000)     |

### HTTP Methods

Register request handlers using the supported HTTP methods.

```ts
app.get(path, handler);
app.post(path, handler);
app.put(path, handler);
app.delete(path, handler);
app.patch(path, handler);
```

Each handler receives an object containing `req` and `res`.

Handlers can be synchronous or asynchronous.

### Request API

| Method / Property | Description                    |
| ----------------- | ------------------------------ |
| `req.body`        | Raw request body as a string   |
| `req.json()`      | Parse the request body as JSON |
| `req.query()`     | Get URL query parameters       |
| `req.params()`    | Get dynamic route parameters   |
| `req.method`      | HTTP request method            |
| `req.url`         | Request URL                    |
| `req.headers`     | Request headers                |

### Response API

```ts
res.json(data, status);
```

Sends a JSON response with an optional HTTP status code. The default status code is `200`.

### Error Handling

Use `NexErr` to throw errors with custom HTTP status codes.

```ts
throw new NexErr("User not found", 404);
```

The server's handler execution layer catches errors and sends an error response.

## Current Limitations

Nex is an experimental project under active development.

Some areas that need further development include:

- More comprehensive route matching and validation.
- Improved request body parsing and validation.
- Middleware support.
- More robust error handling.
- Request queue and execution management.
- Additional HTTP method support.

## Motivation

This project is part of my exploration of low-level systems programming and backend development.

Rather than depending on an existing HTTP framework, I wanted to understand how a server can be built from the underlying Node.js HTTP primitives and gradually develop the abstractions that frameworks provide.
