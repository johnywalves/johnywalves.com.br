---
title: Pie chart in D3.js
description: Data visualization with a pie / donut chart using D3.js
date: 2024-09-11 10:48:12 -0300
tags:
  - Visualization
  - Charts
  - SVG
---

This is a pie chart... or a donut chart when it has a hole in the middle

<div id="d3_wrapper_presentation" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

It has several problems for data visualization, some related to how we perceive areas and to communication

Even with those problems it is widely used because it is simple and pretty, so let's build one with [D3.js](https://d3js.org/), a beautiful JavaScript library for data visualization in SVG

## Data

To make the process easier I picked a source of information that is easy to understand and look up, the number of inhabitants per continent:

- **name**: Name of the continent, Antarctica was removed because it has only a thousand inhabitants, and not a permanent population;
- **count**: Number of people, approximate values from 2008, in millions.

```javascript
const data = [
  { name: "Ásia", count: 3879 },
  { name: "América", count: 924 },
  { name: "África", count: 922 },
  { name: "Europa", count: 731 },
  { name: "Oceania", count: 32 },
]
```

## Drawing a simple chart

Using a color collection from D3.js called [schemeSet1](https://github.com/d3/d3-scale-chromatic/blob/v3.0.0/README.md#schemeSet1)

```javascript
const colors = d3.scaleOrdinal(d3.schemeSet1)
```

With a [CSS Selector](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_selectors) we find the HTML element that will host our chart, using pixel measures `px`, we get the width on screen and pick a height of `512px` for the box

With those measures we create an SVG element with the selected dimensions

```javascript
const wrapper = d3.select("Texto CSS Selector")
const widthRect = wrapper.node().getBoundingClientRect().width
const heightRect = 512

const svg = wrapper
  .append("svg")
  .attr("width", widthRect)
  .attr("height", heightRect)
```

Adding the margins and positioning the chart in the center of the canvas

```javascript
const margin = { top: 20, right: 20, bottom: 20, left: 20 }
const width = widthRect - margin.left - margin.right
const height = heightRect - margin.top - margin.bottom

const posX = width / 2 + margin.left
const posY = height / 2 + margin.top
const content = svg
  .append("g")
  .attr("transform", "translate(" + posX + "," + posY + ")")
```

Next we create a function that builds the arc, which will be the `d` attribute of the SVG `path` tag. For that we use the radius of the outer circle and of the inner circle, which can be 0 for a chart without a hole

```javascript
const radius = Math.min(width, height) / 2

const arc = d3
  .arc()
  .innerRadius(radius / 2.5)
  .outerRadius(radius)
```

With the arc function in hand and a `pie` function to convert the data, we get the chart drawing

```javascript
const pie = d3.pie().value((d) => d.count)

content
  .selectAll("arc")
  .data(pie(data))
  .enter()
  .append("path")
  .attr("fill", colors)
  .attr("d", arc)
```

That gives us the following chart

<div id="d3_wrapper_simple" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

<details>
  <summary>Full source code</summary>

```javascript
// Color scheme definition
// https://github.com/d3/d3-scale-chromatic/blob/v3.0.0/README.md#schemeSet1
const colors = d3.scaleOrdinal(d3.schemeSet1)

// Select the div that will hold the chart
const wrapper = d3.select(selector_wrapper)
// Get the width of the div with 100% width
const widthRect = wrapper.node().getBoundingClientRect().width
// Set a height for the chart
const heightRect = 512

// Create the chart box
const svg = wrapper
  .append("svg")
  .attr("width", widthRect)
  .attr("height", heightRect)

// Chart margins
const margin = { top: 20, right: 20, bottom: 20, left: 20 }
// Chart dimension (width)
const width = widthRect - margin.left - margin.right
// Chart dimension (height)
const height = heightRect - margin.top - margin.bottom

// Create the chart box
const posX = width / 2 + margin.left
const posY = height / 2 + margin.top
const content = svg
  .append("g")
  .attr("transform", "translate(" + posX + "," + posY + ")")

// Generate the angles for each slice
const pie = d3.pie().value((d) => d.count)

// Calculate the chart radius
const radius = Math.min(width, height) / 2
// Generate the arc function
const arc = d3.arc().innerRadius(0).outerRadius(radius)

// Draw the arc paths
content
  .selectAll("arc")
  .data(pie(data))
  .enter()
  .append("path")
  .attr("fill", colors)
  .attr("d", arc)
```

</details>

## Adding a legend

First let's define the width of the legend container

```javascript
const legendWidth = 180
```

Updating the margin and width values to add a reserved space on the right side

```javascript
const margin = { top: 40, right: 20, bottom: 40, left: 20 }
const width = widthRect - margin.left - margin.right - legendWidth
const height = heightRect - margin.top - margin.bottom
```

In the legend we place a small circle with the matching colors, with a `12px` radius and room for an estimated 10 elements (we have fewer, and we don't want an even distribution, which could be achieved with `data.length`), plus the total of the counts

```javascript
const legendRadius = 12
const legendCount = 10
const legendSpace = height / legendCount
const totalCount = data.reduce((p, c) => p + c.count, 0)
```

Iterating over the values we draw the legend for each one

```javascript
data.forEach(({ name, count }, i) => {
  legends
    .append("circle")
    .attr("cx", legendRadius)
    .attr("cy", i * legendSpace + legendRadius)
    .attr("r", legendRadius)
    .attr("fill", colors(i))
    .attr("stroke-width", 1)

  const percent = (count / totalCount) * 100
  const percentFormatted = (Math.round(percent * 100) / 100).toFixed(2)
  const counter = count.toLocaleString("pt-BR")
  legends
    .append("text")
    .attr("x", legendRadius * 2 + 5)
    .attr("y", i * legendSpace + legendRadius + 5)
    .attr("fill", "currentColor")
    .text(name + " (" + counter + " - " + percentFormatted + "%)")
})
```

## Adding animation

We can add an attribute with an initial value and define a `transition()`, which can have `delay` and `duration` properties, or both, with preset values or the result of a function with the signature `(data: any, index: number) => string | number` where `data` is the record's data, and then add the final value of the property

```javascript
  .attr("opacity", "0")
  .transition()
  .delay((_, i) => i * 500)
  .duration("250")
  .attr("opacity", "1")
```

Another way to add an animation is to replace the final `attr` value with a function that varies over time `(time: number) => string | number` using the `attrTween` function

```javascript
content
  .selectAll("arc")
  .data(pie(data))
  .enter()
  .append("path")
  .attr("fill", colors)
  .transition()
  .delay((_, i) => i * 500)
  .attrTween("d", (d) => {
    const inter = d3.interpolate(d.startAngle + 0.1, d.endAngle)
    return (t) => {
      d.endAngle = inter(t)
      return arc(d)
    }
  })
```

## Adding mouse and touch screen effects

Interactivity can be used to filter data, show additional information or just highlight elements. With the `on` directive we can subscribe to an event, for example `mouseover` when the mouse is over the element and `mouseout` when it leaves

```javascript
content
  .selectAll("arc")
  .data(pie(data))
  .enter()
  .append("path")
  .attr("cursor", "pointer")
  .attr("transform", "scale(1)")
  .on("touchstart mouseover", function () {
    d3.select(this).transition().duration("250").attr("transform", "scale(1.1)")
  })
  .on("touchend mouseout", function () {
    d3.select(this).transition().duration("250").attr("transform", "scale(1)")
  })
```

## Complete chart

Putting all these steps together we get the following chart

<div id="d3_wrapper_legend" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

<details>
  <summary>Full source code</summary>

```javascript
// Color scheme definition
// https://github.com/d3/d3-scale-chromatic/blob/v3.0.0/README.md#schemeCategory10
const colors = d3.scaleOrdinal(d3.schemeSet1)

// Select the div that will hold the chart
const wrapper = d3.select(selector_wrapper)
// Get the width of the div with 100% width
const widthRect = wrapper.node().getBoundingClientRect().width
// Set the height for the chart
const heightRect = 512
// Set the width for the legend box
const legendWidth = 180

// Create the chart box
const svg = wrapper
  .append("svg")
  .attr("width", widthRect)
  .attr("height", heightRect)

// Chart margins
const margin = { top: 40, right: 20, bottom: 40, left: 20 }
// Chart dimension (width)
const width = widthRect - margin.left - margin.right - legendWidth
// Chart dimension (height)
const height = heightRect - margin.top - margin.bottom

// Create the chart box
const posX = width / 2 + margin.left
const posY = height / 2 + margin.top
const content = svg
  .append("g")
  .attr("transform", "translate(" + posX + "," + posY + ")")

// Generate the angles for each slice
const pie = d3.pie().value((d) => d.count)

// Calculate the chart radius
const radius = Math.min(width, height) / 2
// Generate the arc function
const arc = d3
  .arc()
  .innerRadius(radius / 2.5)
  .outerRadius(radius)

// Draw the arc paths
content
  .selectAll("arc")
  .data(pie(data))
  .enter()
  .append("path")
  .attr("cursor", "pointer")
  .attr("transform", "scale(1)")
  .on("touchstart mouseover", function (d) {
    d3.select(this).transition().duration("250").attr("transform", "scale(1.1)")
  })
  .on("touchend mouseout", function () {
    d3.select(this).transition().duration("250").attr("transform", "scale(1)")
  })
  .attr("fill", colors)
  .transition()
  .delay((_, i) => i * 500)
  .attrTween("d", (d) => {
    const inter = d3.interpolate(d.startAngle + 0.1, d.endAngle)
    return (t) => {
      d.endAngle = inter(t)
      return arc(d)
    }
  })

// Radius of the legend circle
const legendRadius = 12
// Number of elements in the legend
const legendCount = 10
// Spacing between legend entries
const legendSpace = height / legendCount
// Sum of the counts
const totalCount = data.reduce((p, c) => p + c.count, 0)

// Create and position the legends
const legendsX = width + margin.left + margin.right
const legendsY = margin.top
const legends = svg
  .append("g")
  .attr("transform", "translate(" + legendsX + ", " + legendsY + ")")

// Reset the color values
const colorsLegends = d3.scaleOrdinal(d3.schemeSet1)

// Generate the legend
data.forEach(({ name, count }, i) => {
  // Generate the circle showing the color
  legends
    .append("circle")
    .attr("cx", legendRadius)
    .attr("cy", i * legendSpace + legendRadius)
    .attr("r", legendRadius)
    .attr("fill", colors(i))
    .attr("stroke-width", 1)

  // Generate the legend text
  const percent = (count / totalCount) * 100
  const percentFormatted = (Math.round(percent * 100) / 100).toFixed(2)
  const counter = count.toLocaleString("pt-BR")
  legends
    .append("text")
    .attr("x", legendRadius * 2 + 5)
    .attr("y", i * legendSpace + legendRadius + 5)
    .attr("fill", "currentColor")
    .text(name + " (" + counter + " - " + percentFormatted + "%)")
})
```

</details>

Some details could still be added, like the value or percentage on top of each arc. If it is part of a dashboard, a click could filter values or perform a _drill down_ into the data

Over time I'll add those details to this article and later write articles about other chart types

## References

[Wikipedia - Continent (in Portuguese)](https://pt.wikipedia.org/wiki/Continente)

[Fil - Multitouch done right](https://observablehq.com/@d3/multitouch)

<details>
  <summary>Versions of the libraries used</summary>

```text
d3: "7.8.4"
```

</details>
