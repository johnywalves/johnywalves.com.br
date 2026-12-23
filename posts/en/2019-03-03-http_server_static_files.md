---
title: Http Server for static files (Python and JavaScript)
description: Share files or quickly test a website
date: 2019-03-03 10:13:13 -0300
tags:
  - Python
  - JavaScript
---

Serve static files for projects under development. Don't use it in production; it's only for handing out files in a simple way, when index.html isn't available

## JavaScript

Using Node, NPM and the [Serve](https://www.npmjs.com/package/serve) library, installed simply with the `-g` flag to make it available system-wide

```shell
npm i serve -g
```

With the shell located in the folder

```shell
serve
```

Or in a parent folder, to serve a child folder with:

```shell
serve -s <folder name>
```

Making it available at [127.0.0.1:5050](127.0.0.1:5050)

## Python

Using the HTTP library that is part of Python's core, with the environment set up and the shell located in the folder

```shell
python -m http.server
```

Making it available at [127.0.0.1:8000](127.0.0.1:8000)
