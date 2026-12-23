---
title: Understanding tags and generating shapes in SVG
description: Generating simple drawings and shapes in SVG (Vector Graphics)
date: 2023-07-17 10:39:02 -0300
tags:
  - Drawing
  - Charts
  - SVG
---

I have a real passion for SVG, for its simplicity and for how it applies mathematical concepts. To study and practice these techniques, I built a complete project called ["Criador de Personagens e Tirinhas"](https://comics.johnywalves.com.br/) (Character and Comic Strip Creator, in Portuguese)

Let me share a bit more about this passion for applying simple concepts in SVG

## Size, Aspect Ratio and Scale

The `svg` tag has three important attributes to control size and scale:

- `viewBox` is the position and dimension of the drawing canvas, representing the minimum `x` and `y` values and the `width` and `height` dimensions, forming the pattern `min-x min-y width height`
- `width` and `height`: respectively width and height, both used to represent the dimensions of the image on the page, the scale is controlled by the ratio between the dimensions of the **viewBox** and of the element on the page

Example SVG with a 4x scale, starting at (0, 0), canvas (100, 100) and element dimension (400, 400):

```xml
<svg width="400" height="400" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
</svg>
```

All elements are scaled to fit the new proportion

## Positioning

Positioning is a pair of values `(x, y)` with **x** going left to right and **y** top to bottom, starting at the top-left corner represented by the `min-x min-y` of the **viewBox**, in the example below `(0, 0)`, with other points of interest

<p class="center bold">100 by 100 positioning grid (at 400x400 pixels)</p>

<div id="d3_grid" class="d3_graph" style="margin:0 auto 2rem;">
  <div id="loading_graphic"></div>
</div>

Note that the end position is also defined by the size of the **viewBox**

## Fill and Stroke

Rectangle, circle and ellipse shapes have an inner area, and polylines and paths, depending on the shape, can include an inner area; this area is filled with the color defined in `fill`, and with the value `none` we can force transparency

In the drawing, outlines are defined by:

- **stroke**: Outline color;
- **stroke-width**: Measure of the outline's "thickness", note that the center of the outline is always the edge of the shape;

<div id="d3_fill_stroke" class="d3_graph" style="margin:0 auto 2rem;">
  <div id="loading_graphic"></div>
</div>

The first image has fill and no stroke, the second has stroke and no fill, and the third has both configured

## Shapes

The `<svg>` tag has, among others, child tags to draw some simple shapes

### Rectangle

With the `<rect>` tag, to draw a rectangle we must provide the starting position in `x` and `y` and the size `width` and `height`, defining the width and height respectively, along the **x** and **y** axes also respectively

```xml
<rect x="5" y="5" width="95" height="85" fill="f6f6f640" />
```

<p class="center bold">Rectangle of size 95x85 pixels at position (5, 5)</p>

<div id="d3_rect" class="d3_graph" style="margin:0 auto;">
  <div id="loading_graphic"></div>
</div>

### Circle

In the `circle` tag we choose a center position with the attributes `cx` and `cy`, for the `x` and `y` position, and a radius with the attribute `r`, defining a complete circle drawing

```xml
<circle cx="50" cy="50" r="45" fill="f6f6f640" />
```

<p class="center bold">Circle with center (50, 50) and radius 45 pixels</p>

<div id="d3_circle" class="d3_graph" style="margin:0 auto;">
  <div id="loading_graphic"></div>
</div>

### Ellipse

Unlike the circle, the `ellipse` tag has two radii; besides the center `cx` and `cy`, we also have `rx` and `ry`, which are measured along the **x** and **y** axes respectively

```xml
<ellipse cx="50" cy="50" rx="45" ry="30" fill="f6f6f640" />
```

<p class="center bold">Ellipse with center (50, 50), horizontal radius 45 pixels and vertical radius 30 pixels</p>

<div id="d3_ellipse" class="d3_graph" style="margin:0 auto;">
  <div id="loading_graphic"></div>
</div>

### Line

As the second axiom of plane Euclidean geometry says, "two distinct points determine a unique line"; in the `line` tag we provide the coordinates of these two points, the first as `x1` and `y1` and the second as `x2` and `y2`; a line has no fill, so its characteristics are defined by the stroke

```xml
<line x1="5" y1="5" x2="90" y2="90" stroke="#e0138c" stroke-width="3" />
```

<p class="center bold">Line starting at (5, 5) and ending at (90, 90)</p>

<div id="d3_line" class="d3_graph" style="margin:0 auto;">
  <div id="loading_graphic"></div>
</div>

### Polyline

With the `polyline` tag we form a sequential series of lines, where the fill is the inner area formed by the lines and a straight line between the first and last points

```xml
<polyline points="0,0 40,20 40,75 75,40 100,100" stroke="#e0138c" fill="f6f6f640"  stroke-width="3" />
```

<p class="center bold">Polyline with positions (0, 0), (40, 20), (40, 75), (75, 40) and (100, 100)</p>

<div id="d3_polyline" class="d3_graph" style="margin:0 auto;">
  <div id="loading_graphic"></div>
</div>

### Path

Ah! Last but not least, the `path` tag, whose `d` attribute, a set of definition commands, can technically draw anything

The commands work with a letter and a set of numbers; for example, with the command `M 50,0` we ask the brush to "move to" position (50, 0) and with the command `L 62,40` we give the instruction "line to" position (62, 40); continuing the sequence we can generate the code

```xml
<path
  d="M 50,0
    L 62,40
    L 100,40
    L 66,62
    L 80,100
    L 50,76
    L 20,100
    L 32,62
    L 0,40
    L 40,40
    Z"
  fill="f6f6f640"
/>
```

<p class="center bold">Path forming a 5-pointed star</p>

<div id="d3_path" class="d3_graph" style="margin:0 auto 2rem;">
  <div id="loading_graphic"></div>
</div>

Details on other commands can be found at [mdn web docs - Paths](https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorial/Paths); tools like [Inkscape](https://inkscape.org/pt-br) (in Portuguese) are great for manipulating these attributes
