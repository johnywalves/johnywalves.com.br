---
date: 2024-05-28 20:50:23 -0300
title: Styled checkbox with pure HTML and CSS
description: Styled checkbox with customizable colors and size
tags:
  - Web
  - Style
---

The original HTML `<input type="checkbox">` tag, or checkbox, is kind of... small and ugly

<div class="custom-checkout-wrapper">
  <div>
    <input id="banana-org" type="checkbox" />
    <label for="banana-org">Banana (unchecked)</label>
  </div>
  <div>
    <input id="kiwi-org" type="checkbox" checked />
    <label for="kiwi-org">Kiwi (checked)</label>
  </div>
  <div>
    <input id="morango-org" type="checkbox" disabled />
    <label for="morango-org" class="disabled">Strawberry (disabled)</label>
  </div>
  <div>
    <input id="maca-org" type="checkbox" checked disabled />
    <label for="maca-org" class="disabled">Apple (checked and disabled)</label>
  </div>
</div>

We can customize all the checkboxes on our page to get a look closer to the other components

<div class="custom-checkout-wrapper">
  <div>
    <input id="banana" type="checkbox" class="custom-checkout" />
    <label for="banana">Banana (unchecked)</label>
  </div>
  <div>
    <input id="kiwi" type="checkbox" class="custom-checkout" checked />
    <label for="kiwi">Kiwi (checked)</label>
  </div>
  <div>
    <input id="morango" type="checkbox" class="custom-checkout" disabled />
    <label for="morango" class="disabled">Strawberry (disabled)</label>
  </div>
  <div>
    <input id="maca" type="checkbox" class="custom-checkout" checked disabled />
    <label for="maca" class="disabled">Apple (checked and disabled)</label>
  </div>
</div>

Remember that we can provide a `<label>` for the checkbox `<input type="checkbox">` to give context to the data being received, just by writing

```html
<input id="banana" type="checkbox" /><label for="banana">Banana</label>
```

Applying the following style to all the checkboxes on the page

```css
/* Box for the marker */
input[type="checkbox"] {
  appearance: none;
  position: relative;
  /* Size */
  width: 1.125rem;
  height: 1.125rem;
  /* Background and border color */
  background-color: #fff;
  border: 0.125rem solid #ccc;
  border-radius: 0.25rem;
}

/* Marker characteristics */
input[type="checkbox"]::before {
  content: "";
  /* Position in the middle */
  position: absolute;
  top: 50%;
  left: 50%;
  /* Marker size */
  width: 0.75rem;
  height: 0.75rem;
  /* Marker shape */
  clip-path: polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0%, 43% 62%);
  /* Position in the middle */
  transform: translate(-50%, -50%) scale(0);
  transform-origin: center;
  transition: 0.125s transform ease-in-out;
  /* Marker color */
  box-shadow: inset 1rem 1rem #fff;
}

/* Color of the box for the marker */
input[type="checkbox"]:checked {
  background-color: #e0138c;
  border-color: #e0138c;
}

/* Marker characteristics when selected */
input[type="checkbox"]:checked::before {
  transform: translate(-50%, -50%) scale(1);
}

/* Marker characteristics when selected */
input[type="checkbox"]:disabled {
  opacity: 0.25;
}

input[type="checkbox"]:focus {
  border-color: #e0138c;
}

input[type="checkbox"]:focus + label {
  color: #e0138c;
}
```

Applying [CSS Nesting](https://caniuse.com/?search=css%20nest), which is widely supported by browsers

```css
input[type="checkbox"] {
  appearance: none;
  position: relative;
  width: 1.125rem;
  height: 1.125rem;
  background-color: #fff;
  border: 0.125rem solid #ccc;
  border-radius: 0.25rem;

  &::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0.75rem;
    height: 0.75rem;
    clip-path: polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0%, 43% 62%);
    transform: translate(-50%, -50%) scale(0);
    transform-origin: center;
    transition: 0.125s transform ease-in-out;
    box-shadow: inset 1rem 1rem #fff;
  }

  &:checked {
    background-color: #e0138c;
    border-color: #e0138c;

    &::before {
      transform: translate(-50%, -50%) scale(1);
    }
  }

  &:disabled {
    opacity: 0.25;
  }

  &:focus {
    border-color: #e0138c;

    & + label {
      color: #e0138c;
    }
  }
}
```

Or replace `[type="checkbox"]` with a class selector, like `input.custom-checkout`, and set it in the `class` attribute of the tag
