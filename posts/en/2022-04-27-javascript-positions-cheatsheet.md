---
title: JavaScript Positions - Cheatsheet
description: Cheatsheet for handling positions in browsers with JavaScript
date: 2022-04-27 12:45:17 -0300
tags:
  - Position
  - Cheatsheet
---

Information about screen size and positioning

```javascript
element.getBoundingClientRect()
```

Position of an object relative to the page scroll

```javascript
function getCoords() {
  const body = document.body
  const docEl = document.documentElement

  const scrollTop = window.pageYOffset || docEl.scrollTop || body.scrollTop
  const scrollLeft = window.pageXOffset || docEl.scrollLeft || body.scrollLeft

  const clientTop = docEl.clientTop || body.clientTop || 0
  const clientLeft = docEl.clientLeft || body.clientLeft || 0

  const top = scrollTop - clientTop
  const left = scrollLeft - clientLeft

  return { top: Math.round(top), left: Math.round(left) }
}
```

Slowly scroll the browser to a position

```javascript
window.scroll({
  top: 0,
  left: 0,
  behavior: "smooth",
})
```

Check whether an element is on screen

```javascript
function isElementInViewport(el) {
  const rect = el.getBoundingClientRect()
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <=
      (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  )
}
```
