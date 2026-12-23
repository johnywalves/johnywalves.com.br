---
title: Box Shadow - CSS Property
description: A study on using box-shadow shadows with the CSS property
date: 2022-06-06 13:36:42 -0300
tags:
  - Designer
  - HTML
  - Animation
---

Interaction with light is how we see things, and in that interaction it's common for objects to cast shadows. Using shadows in Web interfaces brings a sense of volume and elevation

## Concept

The CSS `box-shadow` property casts a copy of the element in a single color

```css
box-shadow: <horizontal-offset> <vertical-offset> <blur-radius>
  <spread-radius> <color>;
```

Breaking down the attributes

- **horizontal offset**: The shadow is cast to the **right** when positive and to the left for negative values;
- **vertical offset**: The shadow is cast **downward** when positive and upward for negative values;
- **blur radius**: How blurry the shadow is, due to the diffusion of light and the irregularity of how it hits the object;
- **spread radius** (optional): Extra size for the shadow, growing it from the center or shrinking it from the edge when negative, a good hint of the angle of the light on the object;
- **color**: The shadow color, remember you can control opacity through the color.

## Light incidence

We can use it to cast a shadow and suggest light

<div style="padding:20px 0;display:flex;justify-content:space-evenly;" >
  <div style="display:flex;flex-direction:column;align-items:center;">
    <div class="card-box-shadow card-box-shadow-env"></div>
    <p style="text-align:center;margin-top:20px;">Ambient</p>
  </div>
  <div style="display:flex;flex-direction:column;align-items:center;">
    <div class="card-box-shadow card-box-shadow-key"></div>
    <p style="text-align:center;margin-top:20px;">Key</p>
  </div>
  <div style="display:flex;flex-direction:column;align-items:center;">
    <div class="card-box-shadow card-box-shadow-combined"></div>
    <p style="text-align:center;margin-top:20px;">Combined</p>
  </div>
</div>

### Ambient Light

It's light coming from all angles with no direction, creating a diffuse shadow. We get it by using no offset

```css
box-shadow: 0 0 8px 1px #000003f;
```

### Key Light

A key light is directional, with an offset in the direction opposite to the light. Here the light comes from the top and the right, so to make it we'll offset to the right (4px) and downward (4px)

```css
box-shadow: 4px 4px 8px 1px #000003f;
```

Examples of light directions

<div style="padding:20px 0;display:flex;justify-content:space-evenly;" >
  <div>
    <div style="width:80px;height:80px;margin:0 auto;border-radius:8px;box-shadow:-4px 4px 8px 2px var(--shadow-colors)"></div>
    <p style="text-align:center;margin-top:20px;">Top-Right</p>
  </div>
  <div>
    <div style="width:80px;height:80px;margin:0 auto;border-radius:8px;box-shadow:4px 4px 8px 2px var(--shadow-colors)"></div>
    <p style="text-align:center;margin-top:20px;">Top-Left</p>
  </div>
  <div>
    <div style="width:80px;height:80px;margin:0 auto;border-radius:8px;box-shadow:4px -4px 8px 2px var(--shadow-colors)"></div>
    <p style="text-align:center;margin-top:20px;">Bottom-Right</p>
  </div>
  <div>
    <div style="width:80px;height:80px;margin:0 auto;border-radius:8px;box-shadow:-4px -4px 8px 2px var(--shadow-colors)"></div>
    <p style="text-align:center;margin-top:20px;">Bottom-Left</p>
  </div>
</div>

Multiple light sources

<div style="padding:20px 0 0;display:flex;justify-content:center" >
  <div>
    <div style="width:80px;height:80px;margin:0 auto;border-radius:8px;border:2px var(--shadow-colors) solid;box-shadow: -45px -8px 4px 1px var(--shadow-colors), 45px -8px 4px 1px var(--shadow-colors);"></div>
    <p style="text-align:center;margin-top:20px;">Bottom-Right and Bottom-Left</p>
  </div>
</div>

### Combined Light

Joining the ambient light and the key light, by adding both shadows as a comma-separated list

```css
box-shadow:
  0 0 8px 1px #000003f,
  4px 4px 8px 1px #000003f;
```

## Backlight

An object with a uniform light source coming from behind, like a cove light on the ceiling

<div style="padding:20px;display:flex;justify-content:center;" >
    <div style="width:160px;height:160px;border-radius:8px;box-shadow: 0 0 8px 4px var(--highlight)"></div>
</div>

We use a shadow with no offsets, with blur and spread

```css
box-shadow: 0 0 8px 4px #e0138c;
```

## Inner lighting

With light coming evenly from the inside of the edges

<div style="padding:20px;display:flex;justify-content:center;" >
    <div style="width:160px;height:160px;border-radius:8px;box-shadow: inset 0 0 8px 4px var(--highlight)"></div>
</div>

Just add `inset` in front of the attributes

```css
box-shadow: inset 0 0 8px 4px #e0138c;
```

## Mirror objects

Shadows can be used to draw new objects with the same shape

<div style="padding:20px;display:flex;justify-content:center;" >
    <div style="width:80px;height:80px;border:2px var(--shadow-colors) solid;border-radius:8px;box-shadow: -120px 0 0 10px var(--highlight), 100px 0 0 -10px var(--highlight)"></div>
</div>

<div style="padding:20px;display:flex;justify-content:center;" >
    <div style="width:80px;height:80px;border:2px var(--shadow-colors) solid;border-radius:50%;box-shadow: -120px 0 0 10px var(--highlight), 100px 0 0 -10px var(--highlight)"></div>
</div>

We can use a positive spread on one to enlarge it and a negative one on the other to shrink the shadow

```css
box-shadow:
  -120px 0 0 10px #e0138c,
  100px 0 0 -10px #e0138c;
```

## Elevation effect on mouse hover

To change the elevation we can increase the blur of the ambient light, and the offset and blur of the key light, as in this example when hovering the mouse

<div style="padding:20px;display:flex;flex-direction:column;justify-content:center;">
  <div class="card-box-shadow card-box-shadow-interactive"></div>
  <p style="text-align:center;margin-top:40px;">Hover over it</p>
</div>

HTML element with the `card-box-shadow` class

```html
<div class="card-box-shadow"></div>
```

Style with a 300ms `transition` and `hover` for a smooth effect that gives the impression it's rising

```css
.card-box-shadow {
  width: 160px;
  height: 160px;
  border-radius: 8px;
  box-shadow:
    0 0 8px 1px #000003f,
    8px 8px 16px 2px #000003f;
  transition: box-shadow 0.3s;
}

.card-box-shadow:hover {
  box-shadow:
    0 0 16px 2px #000003f,
    16px 16px 32px 4px #000003f;
}
```

## Small example

A little flame made of shadows, or lights :)

<div style="padding:120px 0 20px;display:flex;flex-direction:column;justify-content:center;align-items:center;">
  <div style="width:50px;height:50px;border-radius:15% 75% 50% 75%;background:#ffb726;transform:rotate(45deg);box-shadow:-10px -10px 0 15px #ff7d17, -20px -20px 0 30px #ff6236, -30px -30px 10px 45px #ff62343f;"></div>
</div>

Here's the CSS

```css
.fire {
  width: 50px;
  height: 50px;
  background: #ffb726;
  border-radius: 15% 75% 50% 75%;
  transform: rotate(45deg);
  box-shadow:
    -10px -10px 0 15px #ff7d17,
    -20px -20px 0 30px #ff6236,
    -30px -30px 10px 45px #ff62343f;
}
```

## References

[W3Schools - Box Shadow](https://www.w3schools.com/cssref/css3_pr_box-shadow.asp)

[Material Designer - Light and shadows](https://material.io/design/environment/light-shadows.html)
