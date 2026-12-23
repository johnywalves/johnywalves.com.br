---
title: Screenshot automation with Puppeteer
description: Capturing web page screenshots with Puppeteer, JavaScript and NodeJS
date: 2023-03-28 17:50:32
tags:
  - Automation
  - Puppeteer
  - Tests
---

Automating is creating a robot to do repetitive tasks. From the dictionary:

> **Robot**
>
> from 1923, "mechanical person", "person who works or performs activities entirely mechanically", from the 1920 English translation of the play "R.U.R." ("Rossum's Universal Robots") by Karel Capek (1890-1938), from Czech _robotnik_ "forced worker,", from _robota_ "forced labor, compulsory service, drudgery," ...
>
> Source: [Etymology Online](https://www.etymonline.com/search?q=robot)

Let's create a little robot to do one specific job

## Installing packages

We can install `puppeteer` globally or start a project with it, answering the initializer's questions

```bash
npm init
# or
yarn init
```

And install `puppeteer` itself

```bash
npm install puppeteer
# or
yarn add puppeteer
```

## Going step by step

Writing the code for our little robot

### Opening the browser

Import the Puppeteer library

```javascript
const puppeteer = require("puppeteer")
```

Start the Google Chrome browser and open a new tab

```javascript
const browser = await puppeteer.launch({ headless: "new" })
const page = await browser.newPage()
```

### Navigating and waiting for the page to build

Navigate to `https://google.com` and wait for the browser to report that loading is finished

```javascript
await page.goto("https://google.com", { waitUntil: "networkidle0" })
```

### Resizing the browser window

```javascript
await page.setViewport({
  width: 1800,
  height: 1200,
  deviceScaleFactor: 1,
})
```

### Taking a picture

```javascript
await page.screenshot({
  path: `./open.jpg`,
  type: "jpeg",
  quality: 100,
})
```

### Typing text in the box

Find and focus the search text field

```javascript
const searchField = await page.$("[name=q]")
searchField.focus()
```

Enter the search term and start the search with `Enter`

```javascript
await page.keyboard.type("orange")
await page.keyboard.press("Enter")
```

### Clicking an element

```javascript
const imageTab = await page.$("#top_nav a")
await imageTab.click()
```

### Waiting for the page to load

Having a fixed-time wait in the loading process isn't ideal, but sometimes it's necessary

```javascript
function delay(time) {
  return new Promise(function (resolve) {
    setTimeout(resolve, time)
  })
}

// Wait for 10 seconds
await delay(10000)
```

Whenever possible, ask to wait until the page has loaded and the network response has finished

```javascript
await page.waitForNavigation({ waitUntil: "networkidle2" })
```

## Putting it all together

All together to run invisibly (headless) in Google Chrome

```javascript
const puppeteer = require("puppeteer")

function delay(time) {
  return new Promise(function (resolve) {
    setTimeout(resolve, time)
  })
}

async function main() {
  // Start Puppeteer, the browser and a new page
  const browser = await puppeteer.launch({ headless: "new" })
  const page = await browser.newPage()

  // Go to the address, waiting for the page to load
  await page.goto("https://google.com", { waitUntil: "networkidle0" })

  // Take a screenshot
  await page.screenshot({
    path: `./open.jpg`,
    type: "jpeg",
    quality: 100,
  })

  // Change the screen size
  await page.setViewport({
    width: 1800,
    height: 1200,
    deviceScaleFactor: 1,
  })

  // Take a screenshot of the enlarged screen
  await page.screenshot({
    path: `./max.jpg`,
    type: "jpeg",
    quality: 100,
  })

  // Find and focus the search field
  const searchField = await page.$("[name=q]")
  searchField.focus()

  // Type the word "orange" in the search box and press <Enter>
  await page.keyboard.type("orange")
  await page.keyboard.press("Enter")

  // Wait for 10 seconds
  await delay(10000)

  // Take a screenshot of the search result
  await page.screenshot({
    path: `./search.jpg`,
    type: "jpeg",
    quality: 100,
  })

  // Click on the Images tab
  const imageTab = await page.$("#top_nav a")
  await imageTab.click()

  // Wait for the page to load after the click
  await page.waitForNavigation({ waitUntil: "networkidle2" })

  // Take a screenshot of the images
  await page.screenshot({
    path: `./imagens.jpg`,
    type: "jpeg",
    quality: 100,
  })

  // Close the browser
  await browser.close()
}

main()
```

## Possible problems

On Linux, some packages are needed to run the Chrome Driver

If needed, run `sudo apt install libnss`

If you still have problems running it, try `sudo apt install libnss3-dev libgdk-pixbuf2.0-dev libgtk-3-dev libxss-dev`

If needed, add `sudo apt install libgconf-2-4 libatk1.0-0 libatk-bridge2.0-0 libgdk-pixbuf2.0-0 libgtk-3-0 libgbm-dev libnss3-dev libxss-dev`

To add libasound2 `sudo apt install libasound2`

## References

[Puppeteer - Docs](https://pptr.dev/)

<details>
  <summary>Library versions used</summary>

```text
puppeteer: "^19.8.0"
```

</details>
