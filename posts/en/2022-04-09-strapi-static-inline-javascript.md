---
title: Strapi - Static with Inline JavaScript
description: Serving files from the Strapi root with embedded JavaScript
date: 2022-04-09 12:18:34 -0300
tags:
  - Strapi
  - Static
---

Strapi is a headless CMS built on NodeJS with Koa. It's very easy to customize, which makes it simple to get a tool up and running and adapt it to your needs as the project evolves

Although using the **public** folder to serve content is not recommended, it can be a big help early in a project

## Problem

Using Strapi version `4.1.7`, we can put static files in the **public** folder and they will be served by the system, just remember not to use paths that are already taken, like **admin** and **api**

Because of the security restrictions set by the `Content-Security-Policy` property in the GET response header, we can't use some features

To include JavaScript commands inside it with the `<script>` tag, we can add this to the security directives to allow that option

## Procedure

In **config/middlewares.js**, change the `strapi::security` declaration to

```javascript
{
  name: 'strapi::security',
  config: {
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", "'unsafe-inline'"],
      },
    }
  },
},
```

Note that `self` ensures the admin system keeps working, since it relies on React scripts or others that make the call, and `unsafe-inline` allows executing scripts inside the `<script>` tag
