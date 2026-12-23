---
title: Loading animation with pure CSS
description: Styling a spinning loader using only HTML and CSS
date: 2020-08-04 18:50:32 -0300
tags:
  - Animation
  - Interface
  - Loading
---

It may not look like it, but this is a simple div spinning with CSS

<div class="content-box">
  <div class="spinner"></div>
</div>

You can also see it working at [Loading Spinner](/web/loadingspinner.html)

## How to do it

Add a div with the `spinner` class

```html
<div class="spinner"></div>
```

Apply the style, in an HTML page with the [basics](/html-started)

```css
body {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
}

.spinner {
  border: 12px solid #ffffff29;
  border-left-color: #e0138c;
  height: 120px;
  width: 120px;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
```

<style>
  .content-box {
    display: block;
    width: 100%;
    padding: 3rem 0 4rem;
  }

  .spinner {
    border: 0.75rem solid var(--color-line);
    border-left-color: var(--highlight);
    height: 5rem;
    width: 5rem;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
