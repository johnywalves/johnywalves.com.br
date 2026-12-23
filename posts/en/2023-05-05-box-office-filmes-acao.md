---
title: Box office relationship in action movies
description: Data visualization with D3.js and a scatter plot of blockbuster movies
date: 2023-05-05 14:29:02 -0300
tags:
  - Visualization
  - Charts
  - SVG
---

While digging through data sources I found a list of the highest-grossing action movies, [this link](https://www.kaggle.com/datasets/bilalwaseer/all-time-worldwide-box-office-for-action-movies)

I picked the top 200 entries and saved them in the file `box_office_action_movies.csv` to be imported, and using D3.js v7 I generated the following chart

<p class="center bold">Relationship between domestic and international box office of the top 200 action movies</p>

<div id="d3_wrapper" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

<p class="center">Movie filtering</p>

<div class="d3_commands">
  <button id="top_10">Top 10</button>
  <button id="top_50">Top 50</button>
  <button id="top_100">Top 100</button>
  <button id="reset_data" class="disabled">All</button>
  <button id="bottom_100">Bottom 100</button>
  <button id="bottom_50">Bottom 50</button>
  <button id="bottom_10">Bottom 10</button>
</div>

Hovering the pointer over a circle shows the movie name

## Generating the chart

To render the chart, we create a box that will contain it, with a loading animation

```html
<div id="d3_wrapper" class="d3_graph">
  <div id="loading_graphic"></div>
</div>
```

Using the `getElement` function to find or create the elements, updating the values without recreating them

```javascript
function getElement(parent, tag, selector = "") {
  return parent.select(selector || tag).node()
    ? parent.select(selector || tag)
    : parent.append(tag)
}
```

Draw the chart with the update and removal movements, with comments for each part

```javascript
function drawGraphic(data) {
  // Select the div to place the chart inside
  const wrapper = d3.select("#d3_wrapper")

  // If the box is not available, skip drawing
  if (!wrapper.node()) {
    return
  }

  // Chart margins
  const margin = { top: 10, right: 10, bottom: 60, left: 60 }

  // Chart dimensions (width and height)
  const width =
    wrapper.node().getBoundingClientRect().width - margin.left - margin.right
  const height = 600 - margin.top - margin.bottom

  // SVG element dimensions (width and height)
  const widthWrapper = width + margin.left + margin.right
  const heightWrapper = height + margin.top + margin.bottom

  // Create the SVG box that contains the chart
  const svg = getElement(wrapper, "svg")
    .attr("width", widthWrapper)
    .attr("height", heightWrapper)

  // Create and position the chart
  const graph = getElement(svg, "g")
    .attr("class", "graph")
    .attr("transform", "translate(" + margin.left + "," + margin.top + ")")

  // Maximum values of the domains
  const maxDomestic = d3.max(data, (d) => d.domestic)
  const maxInternational = d3.max(data, (d) => d.international)

  // X axis definition
  const xScale = d3.scaleLinear().range([0, width]).domain([0, maxDomestic])

  // Y axis definition
  const yScale = d3
    .scaleLinear()
    .range([height, 0])
    .domain([0, maxInternational])

  // Add grid lines on the X axis
  getElement(graph, "g", "g.grid.x")
    .attr("class", "grid x")
    .call(
      d3
        .axisBottom(xScale)
        .ticks(10)
        .tickSize(height)
        .tickFormat((d) => +d / Math.pow(10, 9) + "B")
    )

  // Add grid lines on the Y axis
  getElement(graph, "g", "g.grid.y")
    .attr("class", "grid y")
    .call(
      d3
        .axisLeft(yScale)
        .ticks(10)
        .tickSize(-width)
        .tickFormat((d) => +d / Math.pow(10, 9) + "B")
    )

  // Generate the X axis label
  getElement(graph, "text", "text.bottom")
    .attr("class", "bottom")
    .style("fill", "var(--texts)")
    .style("font-size", "1rem")
    .style("text-anchor", "end")
    .attr("x", xScale(maxDomestic))
    .attr("y", height + margin.bottom / 1.5)
    .text("Arrecadação doméstica")

  // Generate the Y axis label
  getElement(graph, "text", "text.left")
    .attr("class", "left")
    .style("fill", "var(--texts)")
    .style("font-size", "1rem")
    .attr("text-anchor", "end")
    .attr("transform", "rotate(-90)")
    .attr("y", -margin.left + 20)
    .attr("x", 0)
    .text("Arrecadação internacional")

  // Container for the scatter circles
  const content = getElement(graph, "g", "g.circles").attr("class", "circles")

  // Create the text box for the mouse interaction
  const tooltip = getElement(graph, "text", "text.tooltip")
    .attr("class", "tooltip")
    .style("text-anchor", "start")
    .style("fill", "var(--texts)")
    .style("font-size", "1.25rem")
    .style("visibility", "hidden")

  // Mouse interactions for the circles
  // Note: redeclared outside the join to update values
  function takeAction(element) {
    element
      // Show the text and update its content
      .on("mouseover", function (_, d) {
        d3.select(this).transition().duration("50").attr("opacity", "1")

        tooltip.style("visibility", "visible").text(d.name)
      })
      // Position the text near the circle
      // Adjusting down and left to fit on the screen
      .on("mousemove", function (_, d) {
        const xPos = xScale(d.domestic)
        const yPos =
          yScale(d.international) +
          (d.international < maxInternational * 0.6 ? -20 : 30)

        tooltip
          .style(
            "text-anchor",
            d.domestic < maxDomestic * 0.6 ? "start" : "end"
          )
          .attr("transform", "translate(" + xPos + "," + yPos + ")")
      })
      // Hide the text
      .on("mouseout", function () {
        d3.select(this).transition().duration("50").attr("opacity", "0.5")

        tooltip.style("visibility", "hidden")
      })
  }

  // Draw the scatter circles
  content
    .selectAll("circle")
    .data(data)
    .join(
      // Initial values for the circles
      (enter) =>
        enter
          .append("circle")
          .call(takeAction)
          .attr("cx", (d) => xScale(d.domestic))
          .attr("cy", (d) => yScale(d.international))
          .attr("fill", "var(--highlight)")
          .attr("stroke", "var(--texts)")
          .attr("opacity", "0.5")
          .attr("r", 0)
          .transition()
          .duration(500)
          .attr("r", 10),
      // Move position when records are updated
      (update) =>
        update
          .call(takeAction)
          .transition()
          .duration(500)
          .attr("cx", (d) => xScale(d.domestic))
          .attr("cy", (d) => yScale(d.international)),
      // Shrink the circle before it is removed
      (exit) => exit.transition().duration(500).attr("r", 0).remove()
    )

  // Hide the loading icon
  d3.select("#loading_graphic").style("display", "none")
}
```

## Data selection

We load only the first 200 records from the original data source, with buttons to filter the values

```html
<div class="d3_commands">
  <button id="top_10">Top 10</button>
  <button id="top_50">Top 50</button>
  <button id="top_100">Top 100</button>
  <button id="reset_data" class="disabled">All</button>
  <button id="bottom_100">Bottom 100</button>
  <button id="bottom_50">Bottom 50</button>
  <button id="bottom_10">Bottom 10</button>
</div>
```

For each button, select a slice of the raw data `raw` and update the data used by the chart, drawing it again

```javascript
async function onLoad() {
  // Fetch the movie information from the CSV
  const raw = await d3.csv(
    "/extras/box_office_action_movies.csv",
    // Convert the data to numbers
    // and put the year in the name text
    (d) => ({
      name: `${d.Movie} (${d.Released})`,
      domestic: +d["Domestic Box Office"].replace("$", "").split(",").join(""),
      international: +d["International Box Office"]
        .replace("$", "")
        .split(",")
        .join(""),
    })
  )

  function enable_button(element) {
    d3.select("#top_10").attr("class", "")
    d3.select("#top_50").attr("class", "")
    d3.select("#top_100").attr("class", "")
    d3.select("#reset_data").attr("class", "")
    d3.select("#bottom_100").attr("class", "")
    d3.select("#bottom_50").attr("class", "")
    d3.select("#bottom_10").attr("class", "")

    d3.select(element).attr("class", "disabled")
  }

  function filterData(start, end) {
    return function () {
      enable_button(this)
      // Apply the data filters
      drawGraphic(raw.slice(start, end))
    }
  }

  // Select the first 10
  d3.select("#top_10").on("click", filterData(0, 10))
  // Select the first 50
  d3.select("#top_50").on("click", filterData(0, 50))
  // Select the first 100
  d3.select("#top_100").on("click", filterData(0, 100))
  // Show all records
  d3.select("#reset_data").on("click", filterData(0, 200))
  // Select the last 100
  d3.select("#bottom_100").on("click", filterData(100, 200))
  // Select the last 50
  d3.select("#bottom_50").on("click", filterData(150, 200))
  // Select the last 10
  d3.select("#bottom_10").on("click", filterData(190, 200))

  // Draw the chart when loading
  drawGraphic(raw)
}
```

## First draw

Run the first draw on the [page load](https://developer.mozilla.org/en-US/docs/Web/API/Window/load_event); in case the document doesn't finish loading, we make sure it is drawn after 2 seconds

```javascript
// Call the function to draw the chart
window.addEventListener("load", onLoad)
// If the load event isn't triggered, run after 2 seconds
setTimeout(() => document.querySelector("#d3_wrapper svg") || onLoad(), 2000)
```

And there's our scatter plot on screen

## References

[Kaggle - All Time Worldwide Box Office for Action Movies](https://www.kaggle.com/datasets/bilalwaseer/all-time-worldwide-box-office-for-action-movies)

<details>
  <summary>Library versions used</summary>

```text
d3: "7.8.4"
```

</details>
