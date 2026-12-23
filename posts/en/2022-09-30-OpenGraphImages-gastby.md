---
title: Gastby - Generating thumbnails by context
description: Optimizing the thumbnail images of the posts
date: 2022-09-30 12:00:25 -0300
tags:
  - SEO
  - Automation
  - Image
---

When structuring my articles I usually use an illustrative image, with permitted usage rights, found on Google Images or WikiCommons. When the article is shared on social media, the image shows up together with the title and description, like in this Twitter example

![Creamy coffee in a cup with the name "Construindo Layout 2.0" from the article below](/figures/og_gastby_before.jpg "Post shared on Twitter")

We can do better, the image is not the goal. Unlike Instagram or other social networks, here we should give more prominence to the title, the description and other things that make more sense

I generated this image to replace the previous one

![Creamy coffee in a cup with the name "Construindo Layout 2.0" and the description of the article below](/figures/og_gastby_after.jpg "Image with the article summary")

## Solution

There are plugins like [Gatsby Plugin: Open Graph Images](https://www.gatsbyjs.com/plugins/gatsby-plugin-open-graph-images/) that have problems and are breaking on some Gatsby versions. Later I'll investigate why and open a Pull Request with a fix

In the meantime I decided to create my own solution based on the plugin, also to understand how it should work

## Generating the page

I created a template named `open-graph-image`, where I added the attribute `div="ogimage"` to the element holding the content. Inside `gatsby-node.js` I generated the pages under the `/__generated` path with the page `slug`

```javascript
createPage({
  path: `/__generated${node.fields.slug}`,
  component: path.resolve(`src/templates/open-graph-image.jsx`),
  context: {
    slug: node.fields.slug,
  },
})
```

Along with the other pages, it should be accessible when built for production or in development mode at the address `/__generated/<article slug>/index.html`

## Turning it into an image

Once that was ready, I created an automation to take a screenshot. For that I also needed to make the service work with the `puppeteer` and `express` libraries

```bash
npm install puppeteer express --save-dev
# or
yarn add puppeteer express -D
```

And generating the file `get-open-graphic-images.js` with the content below, changing the `build` script to `gatsby build && node get-open-graphic-images.js`

```javascript
const puppeteer = require("puppeteer")
const express = require("express")
const fs = require("fs")
const http = require("http")

async function getImage(servingUrl, page, slug) {
  await page.goto(`${servingUrl}__generated/${slug}/index.html`, {
    waitUntil: "networkidle0",
  })

  const elementThumbnail = await page.$("#ogimage")
  await elementThumbnail.screenshot({
    path: `./public/ogimages/${slug}.jpg`,
  })

  console.log(`get OpenGraphImage ${slug}`)
}

// Generate the Open Graph Images
async function navigateOpenGraphic() {
  // Create the output folders for the images
  if (!fs.existsSync("./public/ogimages")) {
    fs.mkdirSync("./public/ogimages")
  }

  // Get the generated paths
  const slugs = []
  fs.readdir("./public/__generated", (_, files) => {
    files.forEach((file) => slugs.push(file))
  })

  // Serve the index.html files
  const app = express()
  app.use(express.static("public"))
  const server = http.createServer(app)
  await server.listen(0)
  const servingUrl = `http://0.0.0.0:${server.address().port}/`

  // Image crawler
  const browser = await puppeteer.launch({ headless: "new" })
  const page = await browser.newPage()

  for (const slug of slugs) {
    await getImage(servingUrl, page, slug)
  }

  // Close the browser and the server
  await browser.close()
  await server.close((err) => {
    console.log("OpenGraph server closed")
    process.exit(err ? 1 : 0)
  })
}

navigateOpenGraphic()
```

After that it was just a matter of updating the meta tags with the new paths, like in the example

```html
<meta
  name="image"
  property="og:image"
  itemprop="image"
  content="<url do sitem>/ogimages/<slug do artigo>.jpg"
/>
```

## References

[Gatsby Plugin Open Graph - Images Public](https://github.com/squer-solutions/gatsby-plugin-open-graph-images)
