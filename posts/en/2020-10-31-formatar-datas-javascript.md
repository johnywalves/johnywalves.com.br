---
title: Date formatting
description: Snippets for date formatting in JavaScript
date: 2020-10-31 10:20:35 -0300
tags:
  - Dates
  - Formatting
---

I was recently thinking about which snippet I use the most in JavaScript, and I believe it is date formatting

With the current date

```javascript
const getCurrentFormatDate = () => {
  const date = new Date(),
    day = date.getDate().toString().padStart(2, "0"),
    month = (date.getMonth() + 1).toString().padStart(2, "0"),
    year = date.getFullYear()
  return day + "/" + month + "/" + year
}
```

the high-compatibility version

```javascript
function getCurrentFormatDate() {
  var date = new Date(),
    day = date.getDate().toString().padStart(2, "0"),
    month = (date.getMonth() + 1).toString().padStart(2, "0"),
    year = date.getFullYear()
  return day + "/" + month + "/" + year
}
```

or the version for dates without time

```javascript
const getFormatDate = (text) => {
  const date = new Date(text + " 00:00:00"),
    day = date.getDate().toString().padStart(2, "0"),
    month = (date.getMonth() + 1).toString().padStart(2, "0"),
    year = date.getFullYear()
  return day + "/" + month + "/" + year
}
```
