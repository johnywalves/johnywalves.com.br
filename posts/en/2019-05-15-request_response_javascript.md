---
title: HTTP Communication Between Server and Client
description: Getting started with Node Express
date: 2019-05-15 10:13:13 -0300
tags:
  - Web
  - Server
  - Client
  - Request
  - Response
  - Tutorial
---

Using the same language end to end favors knowledge sharing between teams, and these days JavaScript is a great option, since it has native support in browsers and is easy to develop with Node

## Server (Response)

Using Express, we'll start by importing the server libraries with **npm**

- Express: Flow control for requests and responses
- Body-Parser: parse the content of requests
- Cors: add to the HTTP protocol the elements needed for [CORS](https://en.wikipedia.org/wiki/Cross-origin_resource_sharing) communication

```shell
npm i express body-parser cors
```

Create the **server.js** file with the content below, with details in the comments

```javascript
// Import libraries
const express = require("express")
const bodyParser = require("body-parser")
const cors = require("cors")

// Tool to handle the request and response
const app = express()
// Allow requests from the browser
app.use(cors())
// Read and write JSON files
app.use(bodyParser.json())

// Create the /mirror endpoint that returns the request's JSON
app.post("/mirror", function (req, res) {
  res.json(req.body)
})

// Define the port to listen on, e.g. 8080
const port = 8080

// Start the server and listen on the port
app.listen(port, function () {
  console.log("Escutando a porta " + port + "!")
})
```

To run it, we can simply use `node` with the desired file

```shell
node server.js
```

## Client fetch (Request with fetch)

Using the **fetch** API built into JavaScript

### Request Configuration

First we need to create the configuration that will be used

```javascript
const config = {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    id: 42,
    text: "Vida, Universo e Tudo mais",
  }),
}
```

### Request from the browser

The `await` operator is used to wait for a Promise. It must only be used inside an asynchronous function declared with `async function`

```javascript
const response = await fetch("http://localhost:8080/mirror", config)
const content = await response.json()
console.log(content)
```

Or using `then` and `catch`

```javascript
fetch("http://localhost:8080/mirror", config)
  .then(function (response) {
    if (response.status === 200) {
      return response.json()
    }
  })
  .then(function (content) {
    // Handle the received data
    console.log('content', content)
  })
  .catch(function (error) {
    // Handle exceptions: errors and other situations
    console.log('error', error);
  });
```

### Request from Node

Install the fetch library for Node

```shell
npm i node-fetch
```

Create the **client.js** file, importing the library to use it

```javascript
// Import the fetch library
const fetch = require("node-fetch")

// Run the command
fetch("http://localhost:8080/mirror", config)
  .then((res) => res.json())
  .then((json) => console.log(json))
```

Run it with Node using the command

```shell
node client.js
```
