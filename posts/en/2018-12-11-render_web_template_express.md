---
title: Render Web Template with Node.js Express
description: HTML template generation with Node.js Express
date: 2018-12-11 16:22:15 -0200
tags:
  - Web
  - Node
  - Express
---

Delivering Web pages as if they were static reduces the processing load on the client, running instead on the server, where the database and other resources may live, possibly available only in that environment

## Building the Template

Using [Jinja](http://jinja.pocoo.org/docs/2.10/templates/), a template syntax and semantics, we build an HTML document using delimiters for expressions `{{` and `}}` and flow controls `{%` and `%}`
That way we insert a value directly in the body of the file, using the **twig** extension and saving it in the **view** folder to be interpreted

```html
<!doctype html>
<h1>Hello {{ nome }}</h1>
```

With **if** we change the flow of code snippets

```html
<!doctype html>
{% if nome %}
<h1>Hello {{ nome }}!</h1>
{% else %}
<h1>Hello, World!</h1>
{% endif %}
```

or using a ternary if, following the **JavaScript** pattern

```html
<!doctype html>
<h1>Hello, {{ (nome ? nome : 'World') }}!</h1>
```

By iterating over a list of objects we build a sequence of tags with several links, saving it in the **view** folder with the name **lista.twig**

```html
<!doctype html>
<ul id="navigation">
  {% for item in navigation %}
  <li><a href="{{ item.href }}">{{ item.caption }}</a></li>
  {% endfor %}
</ul>
```

Using a base template, saved in the **view** folder with the name **base.twig**

```html
<!doctype html>
<h1>{% block titulo %}{% endblock %}</h1>

<div class="wrapper">{% block corpo %}{% endblock %}</div>
```

The block definitions **{% block titulo %}** and **{% block corpo %}** can be filled in by any page that extends the base document, let's do that in **lista.twig**

```html
{% extends 'base.twig' %} {% block titulo %} Página Teste {% endblock %} {%
block corpo %}
<ul id="navigation">
  {% for item in navigation %}
  <li><a href="{{ item.href }}">{{ item.caption }}</a></li>
  {% endfor %}
</ul>
{% endblock %}
```

The file structure should look like this:

```html
/view /hello.twig /lista.twig /base.twig
```

## Setup

Install the packages **express**, **twig**, **path** and **serve-favicon** with the package manager

```bash
npm i express twig path serve-favicon
```

Starting the **server.js** file with the Express and Twig declarations

```javascript
var Twig = require("twig"),
  express = require("express"),
  app = express()
```

## Rendering

Adding the routes option to the **server.js** file to listen on the **/hello/** path with and without parameters

```javascript
app.get("/hello/:param", function (req, res) {
  res.render("hello.twig", { name: req.params.param })
})
```

Also adding **/lista/** to the **server.js** file, passing the listing in navigation as a fixed value for illustration

```javascript
app.get("/lista/", function (req, res) {
  list = [
    { href: "#1", caption: "primeiro" },
    { href: "#2", caption: "segundo" },
  ]
  res.render("lista.twig", { navigation: list })
})
```

## Static Files

Stylesheets don't usually change while the system is running, so they don't need to be interpreted
To deliver them we must add them to the **static** folder at the project root, and this name can be changed

```html
/server.js /view /static /style.css
```

Serving every file available in the folder

```javascript
var path = require("path")
app.use(express.static(path.join(__dirname, "./static")))
```

And add the reference without the _/static_ folder

```html
<link rel="stylesheet" href="/style.css" />
```

## Favicon

To add the _favicon.ico_ to the page, just put the file in the **static** folder and add this snippet to **server.js**

```javascript
var favicon = require("serve-favicon")
app.use(favicon(path.join(__dirname, "static", "favicon.ico")))
```

## Running

With the packages installed and the file named **server.js**

```bash
node server.js
```

A message in the shell shows that the site is available at [localhost:3000](localhost:3000), open the addresses to see the results

- [localhost:3000/hello](localhost:3000/hello)
- [localhost:3000/hello/Teste](localhost:3000/hello/Teste)
- [localhost:3000/lista](localhost:3000/lista)

### References

[Express - API 4.x (in Portuguese)](http://expressjs.com/pt-br/api.html)

[NPM - Twig](https://www.npmjs.com/package/twig)
