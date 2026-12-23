---
title: Template to start with HTML
description: Template to start an HTML page with metatags and recommended values
date: "2022-05-19 16:45:29"
tags:
  - HTML
  - Cheatsheet
---

A simple template to copy and start an HTML page, I got tired of having to remember it every time :)

Replace the information in the tags:

**Page Title**: Title with a maximum of 60 characters, preferably more than 50 characters;
**Page Name**: Site name with a maximum of 65 characters;
**Page Description**: Description with a maximum of 160 characters, preferably more than 100 characters;
**url.page**: Permanent address for the content;
**/path/to/thumbnail**: Absolute path, including the URL, of the thumbnail image, with a maximum size of 300KB, dimensions of 1200px by 628px and an HTTPS link.

In the `og:type` property, set the content type as `website`, `article`, `book`, `profile` or the file types listed in the [OGP Type](https://ogp.me/#types)

Also change and set the colors in the list inside `:root`, adding other variables as needed, and do not forget to set the theme color in the `theme-color` tag

```html
<!doctype html>
<html lang="pt-br">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="index, follow" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="ie=edge" />
    <meta name="theme-color" content="#e0138c" />

    <title>Page Title</title>
    <meta name="name" content="Page Title" />
    <meta name="description" content="Page Description" />

    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://url.page" />
    <meta property="og:title" content="Page Title" />
    <meta property="og:description" content="Page Description" />
    <meta property="og:image" content="/path/to/thumbnail" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:url" content="https://url.page" />
    <meta name="twitter:title" content="Page Title" />
    <meta name="twitter:description" content="Page Description" />
    <meta name="twitter:image" content="/path/to/thumbnail" />

    <meta name="locale" property="og:locale" content="pt_BR" />

    <style>
      /* Reset CSS */
      *,
      *:before,
      *:after {
        margin: 0;
        padding: 0;
        outline: 0;
        box-sizing: border-box;
      }

      html {
        --14px: 0.875rem;
        --16px: 1rem;
        --18px: 1.125rem;
        --21px: 1.3125rem;
        --24px: 1.5rem;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
          Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif;
      }

      ol,
      ul {
        list-style: none;
      }

      a,
      a:hover,
      a:visited {
        text-decoration: none;
        color: inherit;
      }

      /* Content CSS */
      :root {
        --color-background: #282c35;
        --color-text: #e0138c;
      }

      body {
        background: var(--color-background);
        color: var(--color-text);
      }
    </style>
  </head>

  <body></body>

  <script type="text/javascript"></script>
</html>
```

## Additional metatags

Some meta tags that can be included

### Content author

Used to indicate who produced the content, very common in articles

```html
<meta name="author" content="Author Name" />
<meta name="twitter:creator" content="Author Twitter" />
```

### Content keywords

Set the list of keywords separated by commas, like `css, html, javascript`

```html
<meta name="keywords" content="List of the keywords" />
<meta name="news_keywords" content="List of the keywords" />
```

### Icon image

The example uses PNG, replace the type for other file extensions

```html
<link rel="icon" href="/path/to/icon.png" type="image/png" />
```

## Referencing files

We can reference external files such as

### External CSS

```html
<link rel="stylesheet" href="/path/to/styles.css" />
```

### External script

```html
<script src="/path/to/scripts.js"></script>
```

### Manifest

Link the manifest that describes how the site is presented to tools

```html
<link rel="manifest" href="manifest.json" />
```

Manifest template for the `manifest.json` file

```javascript
{
  "$schema": "https://json.schemastore.org/web-manifest-combined.json",
  "name": "Johny W. Alves | Web Developer",
  "short_name": "Johny W. Alves",
  "description": "Desenvolvedor Web, estudante de ciência de dados e quadrinista amador com vários projetos, alguns conteúdos e um pouco de humor, espero que gostem",
  "display": "fullscreen",
  "background_color": "#0e4266",
  "theme_color": "#e0138c",
  "start_url": "/",
  "icons": [
    {
      "src": "/img/icon-192.png",
      "type": "image/png",
      "sizes": "192x192"
    },
    {
      "src": "/img/icon-512.png",
      "type": "image/png",
      "sizes": "512x512"
    }
  ]
}
```

### Sitemap

Listing of the directories and paths available on the site

```html
<link rel="sitemap" type="application/xml" href="/sitemap.xml" />
```

Sitemap template

```xml
<urlset
    xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
    xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
    xmlns:xhtml="http://www.w3.org/1999/xhtml"
    xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
    xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"
>
    <url>
        <loc>https://url.page</loc>
        <changefreq>monthly</changefreq>
        <priority>0.5</priority>
    </url>
</urlset>
```

## References

[Metatags](https://metatags.io/)

[Josh W Comeau - The Surprising Truth About Pixels and Accessibility](https://www.joshwcomeau.com/css/surprising-truth-about-pixels-and-accessibility/)
