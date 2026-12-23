---
title: World Population Growth Chart
description: World population growth by continent with the D3 library
date: 2022-10-07 12:34:02 -0300
tags:
  - Visualization
  - Charts
  - SVG
---

Scalable Vector Graphics, or **SVG** for short, is an image format widely used for charts, logos and other images that need to be delivered and viewed at different dimensions

> **Vector** is a directed line segment, in other words the line connecting two points with an indication of start and end

The "scalable" part of the name means there is no loss of quality at any size

The [D3.js - Data-Driven Documents](https://d3js.org/) library is a tool for data-driven document manipulation, using HTML, CSS and SVG, and it is great for generating charts

## Chart

Below is an example of a chart generated with D3, in this case a line chart

<p class="center bold">World population growth from 1975 to 2022 by continent (scale in billions)</p>

<div id="d3_wrapper" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

As we can see, Asians are the majority of the world's people and it looks like it will stay that way for a while

## Process

For this article I used version 7 of the library, which can be imported straight from the [D3](https://d3js.org/) site or downloaded from the same page

```html
<script src="https://d3js.org/d3.v7.min.js"></script>
```

To start, I imported the data from the [World Population Dataset](https://www.kaggle.com/datasets/iamsouravbanerjee/world-population-dataset) and, with some help from Excel, converted it to the format below (the continent names are in Portuguese: África, América, Ásia, Europa and Oceânia, i.e. Africa, America, Asia, Europe and Oceania)

```javascript
var data = [
  {
    continent: "África",
    growth: [
      { year: 2022, pop: 1426730932 },
      { year: 2020, pop: 1360671810 },
      { year: 2015, pop: 1201102442 },
      { year: 2010, pop: 1055228072 },
      { year: 2000, pop: 818946032 },
      { year: 1990, pop: 638150629 },
      { year: 1980, pop: 481536377 },
      { year: 1970, pop: 365444348 },
    ],
  },
  {
    continent: "América",
    growth: [
      { year: 2022, pop: 1037112744 },
      { year: 2020, pop: 1025766636 },
      { year: 2015, pop: 983518246 },
      { year: 2010, pop: 935798901 },
      { year: 2000, pop: 835703866 },
      { year: 1990, pop: 718412840 },
      { year: 1980, pop: 610082367 },
      { year: 1970, pop: 508381762 },
    ],
  },
  {
    continent: "Ásia",
    growth: [
      { year: 2022, pop: 4721383274 },
      { year: 2020, pop: 4663086535 },
      { year: 2015, pop: 4458250182 },
      { year: 2010, pop: 4220041327 },
      { year: 2000, pop: 3735089604 },
      { year: 1990, pop: 3210563577 },
      { year: 1980, pop: 2635334228 },
      { year: 1970, pop: 2144906290 },
    ],
  },
  {
    continent: "Europa",
    growth: [
      { year: 2022, pop: 743147538 },
      { year: 2020, pop: 745792196 },
      { year: 2015, pop: 741535608 },
      { year: 2010, pop: 735613934 },
      { year: 2000, pop: 726093423 },
      { year: 1990, pop: 720320797 },
      { year: 1980, pop: 692527159 },
      { year: 1970, pop: 655923991 },
    ],
  },
  {
    continent: "Oceânia",
    growth: [
      { year: 2022, pop: 45038554 },
      { year: 2020, pop: 43933426 },
      { year: 2015, pop: 40403283 },
      { year: 2010, pop: 37102764 },
      { year: 2000, pop: 31222778 },
      { year: 1990, pop: 26743822 },
      { year: 1980, pop: 22920240 },
      { year: 1970, pop: 19480270 },
    ],
  },
]
```

Defining the constants used for chart dimensions, colors, spacing and the selection of the div where the chart will be generated

```javascript
// Select the color scale
const color = d3.scaleOrdinal(d3.schemeSet1)

// Select the div to put the chart inside
const wrapper = d3.select("#d3_wrapper")

// Number scale definition
const factor = 1000 * 1000 * 1000,
  // Legend height
  legendHeight = 40,
  // Legend circle radius
  legendRadius = 12,
  // Chart margins
  margin = { top: 20, right: 20, bottom: 40 + legendHeight, left: 40 },
  // Chart dimensions (width and height)
  width =
    wrapper.node().getBoundingClientRect().width - margin.left - margin.right,
  height = 650 - margin.top - margin.bottom,
  // Wrapper dimensions (width and height)
  widthWrapper = width + margin.left + margin.right,
  heightWrapper = height + margin.top + margin.bottom,
  // Legend distribution
  legendSpace = width / data.length
```

Selecting the elements to be filled, to create the chart and the legends

```javascript
// Create and select the chart box
const svg = wrapper
  .append("svg")
  .attr("width", widthWrapper)
  .attr("height", heightWrapper)

// Create and position the chart
const graphics = svg
  .append("g")
  .attr("class", "graphics")
  .attr("transform", "translate(" + margin.left + "," + margin.top + ")")

// Create and position the legends
const legends = svg
  .append("g")
  .attr("class", "legends")
  .attr(
    "transform",
    "translate(" +
      margin.left +
      ", " +
      (heightWrapper - legendHeight - 20) +
      ")"
  )
```

Defining the domains, how the values are presented, and the axes, with their size in pixels and what each pixel should represent

```javascript
// Line scale definition
const x = d3.scaleLinear().range([0, width])
const y = d3.scaleLinear().range([height, 0])

// Data variation scale (smallest and largest number)
const years = data[0].growth.map(({ year }) => year)
x.domain([Math.min(...years), Math.max(...years)])
y.domain([0, 5])
```

Generating the grid lines as a guide to make the values easier to read

```javascript
// On the X axis, add grid lines
graphics
  .append("g")
  .attr("class", "grid")
  .attr("transform", "translate(0," + height + ")")
  // With -height the line starts at the bottom and goes up to the top
  .call(d3.axisBottom(x).ticks().tickSize(-height).tickFormat(""))

// On the Y axis, add grid lines
graphics
  .append("g")
  .attr("class", "grid")
  // With -width the line starts at the left and goes to the end
  .call(d3.axisLeft(y).ticks().tickSize(-width).tickFormat(""))
```

With `axisBottom` and `axisLeft` we generate the axes with the values, and `.tickFormat((d) => d)` removes the number formatting; we could have done this in the previous command, but let's keep it separate for didactic reasons

```javascript
// Add the X axis
graphics
  .append("g")
  .attr("class", "domains")
  .attr("transform", "translate(0," + height + ")")
  .call(d3.axisBottom(x).tickFormat((d) => d))

// Add the Y axis
graphics.append("g").attr("class", "domains").call(d3.axisLeft(y))
```

Generating the lines on the chart, using the `d3.line()` function to create the generator and the `d` attribute to set the drawing (_drawn_) made by the path (_path_)

```javascript
// Generate the lines
data.forEach(({ continent, growth }, index) => {
  // Generate the line paths
  graphics
    .append("path")
    .data([growth])
    .style("stroke", color(index))
    .attr("class", "line")
    .attr(
      "d",
      // Generate the path for the line
      d3
        .line()
        .x((d) => x(d.year))
        .y((d) => y(d.pop / factor))
    )
})
```

Lastly, generating the legend, positioned at the bottom

```javascript
// Generate the legend
data.forEach(({ continent, growth }, index) => {
  // Generate the circle showing the colors
  legends
    .append("circle")
    .attr("cx", index * legendSpace + legendRadius)
    .attr("cy", legendHeight - legendRadius)
    .attr("r", legendRadius)
    .style("fill", color(index))
    .attr("stroke-width", 2)
    .attr("stroke", "currentColor")

  // Generate the legend text
  legends
    .append("text")
    .attr("x", index * legendSpace + legendRadius + 20)
    .attr("y", legendHeight - legendRadius / 2)
    .attr("fill", "currentColor")
    .text(continent)
})
```

The generated chart is an SVG that can be exported and used elsewhere, and knowing SVG helps a lot in the creation process; D3 has extensive documentation online to help you build your charts, and I'll generate a few more charts of different types to study

## References

[World Population Dataset](https://www.kaggle.com/datasets/iamsouravbanerjee/world-population-dataset)

[Simple graph with grid lines in v7](https://bl.ocks.org/d3noob/28168079f22d7b5abf3a25d325874575)

<details>
  <summary>Library versions used</summary>

```text
d3: "7.8.4"
```

</details>
