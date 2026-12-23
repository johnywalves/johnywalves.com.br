---
title: Marvel characters analysis
description: Exploring a data source of the characters in Marvel comics
date: 2022-11-29 12:34:02 -0300
tags:
  - Visualization
  - Charts
  - SVG
---

Continuing my research and documentation on version 7 of the D3 library

> The [D3.js - Data-Driven Documents](https://d3js.org/) library is a tool for data-driven document manipulation, using HTML, CSS and SVG

Looking for an interesting dataset on Kaggle, I found a small summary of the Marvel characters' appearances in the comics: [Kaggle - Marvel Chracters](https://www.kaggle.com/datasets/syedasimalishah/marvel-chracters)

## Data transformation

The file is in Comma Separated Value (CSV) format. D3 has tools to import data in this format, but since we're focusing on the visualization layer, let's keep the process lighter by structuring the data up front using data aggregation

To aggregate the data we use a Python snippet

```python
# Import the libraries
import json
import pandas as pd

# Declare function to extract and aggregate the count per unique column value
def get_data(field):
    # Aggregate and count
    counted = df_characters.groupby(field).name.nunique()
    # Convert to JSON
    converted = json.loads(counted.to_json())
    # Export by name and count
    return [{"name": k, "count": v} for k, v in converted.items()]

# Load the data straight from the CSV
df_characters = pd.read_csv('marvel_characters.csv')

# Build object with the aggregated information
output = {}
output['eye'] = get_data('EYE')
output['hair'] = get_data('HAIR')
output['sex'] = get_data('SEX')
output['id'] = get_data('ID')
output['alive'] = get_data('ALIVE')

# Convert to JSON and save the values
json_object = json.dumps(output)
with open("data.json", "w") as outfile:
    outfile.write(json_object)
```

Saving the aggregated values to the `data.json` file, ready for visualization

## Chart generation function

We'll generate five charts the same way: pie charts that show proportions

We create a function to do the job; in the snippet below each step is commented to make it easier to follow

```javascript
function drawPie(data, selector_wrapper) {
  // Sort the values by count
  const sorted = data.sort((a, b) => b.count - a.count)

  // Select the div to put the chart inside
  const wrapper = d3.select(selector_wrapper)

  // Legend width
  const legendWidth = 200,
    // Chart margins
    margin = { top: 40, right: 20, bottom: 40, left: 20 },
    // Chart dimensions (width and height)
    width =
      wrapper.node().getBoundingClientRect().width -
      margin.left -
      margin.right -
      legendWidth,
    height = 450 - margin.top - margin.bottom,
    // Chart radius calculation
    radius = Math.min(width, height) / 2,
    // Color scheme definition
    color = d3.scaleOrdinal(d3.schemeTableau10),
    // Legend circle radius
    legendRadius = 12,
    // Number of legend entries
    legendCount = 10,
    // Legend spacing
    legendSpace = height / legendCount,
    // Sum of the counts
    totalCount = sorted.reduce((p, c) => p + c.count, 0)

  // Create the chart box
  const svg = wrapper
    .append("svg")
    .attr("width", width + margin.left + margin.right + legendWidth)
    .attr("height", height + margin.top + margin.bottom)

  // Create the chart box
  const content = svg
    .append("g")
    .attr(
      "transform",
      "translate(" +
        (width / 2 + margin.left) +
        "," +
        (height / 2 + margin.top) +
        ")"
    )

  const pie = d3.pie().value((d) => d.count)

  // Generate the chart arcs
  const arc = d3.arc().innerRadius(0).outerRadius(radius)

  // Generate groups
  const arcs = content
    .selectAll("arc")
    .data(pie(sorted))
    .enter()
    .append("g")
    .attr("class", "arc")

  // Draw the arc paths
  arcs
    .append("path")
    .attr("fill", (_, i) => color(i))
    .attr("d", arc)
    .attr("stroke", "var(--background)")
    .style("stroke-width", 1)

  // Create and position the legends
  const legends = svg
    .append("g")
    .attr("class", "legends")
    .attr(
      "transform",
      "translate(" +
        (width + margin.left + margin.right) +
        ", " +
        margin.top +
        ")"
    )

  // Generate the legend
  sorted.slice(0, legendCount).forEach(({ name, count }, index) => {
    // Draw circle showing the colors
    legends
      .append("circle")
      .attr("cx", legendRadius)
      .attr("cy", index * legendSpace + legendRadius)
      .attr("r", legendRadius)
      .style("fill", color(index))
      .attr("stroke", "currentColor")
      .attr("stroke-width", 1)

    // Generate the legend text
    legends
      .append("text")
      .attr("x", legendRadius * 2 + 5)
      .attr("y", index * legendSpace + legendRadius + 5)
      .attr("fill", "currentColor")
      .text(
        name +
          " (" +
          count +
          " - " +
          Math.floor((count / totalCount) * 100) +
          "%)"
      )
  })
}
```

With the data grouped and the generation function ready, let's get to the charts

## Eye color

The first field I picked was eye color

```javascript
const data_eye = [
  { name: "Amber", count: 10 },
  { name: "Black Eyeballs", count: 3 },
  { name: "Black", count: 555 },
  { name: "Blue", count: 1962 },
  { name: "Brown", count: 1924 },
  { name: "Compound", count: 1 },
  { name: "Gold", count: 14 },
  { name: "Green", count: 613 },
  { name: "Grey", count: 95 },
  { name: "Hazel", count: 76 },
  { name: "Magenta", count: 2 },
  { name: "Multiple", count: 7 },
  { name: "No Eyes", count: 7 },
  { name: "One Eye", count: 21 },
  { name: "Orange", count: 25 },
  { name: "Pink", count: 21 },
  { name: "Purple", count: 31 },
  { name: "Red", count: 508 },
  { name: "Silver", count: 12 },
  { name: "Variable", count: 49 },
  { name: "Violet", count: 11 },
  { name: "White", count: 400 },
  { name: "Yellow Eyeballs", count: 6 },
  { name: "Yellow", count: 256 },
]

drawPie(data_eye, "#d3_wrapper_eye")
```

We can see that some characters have no eyes, while others have a single uniform color across the whole eyeball, like Remy LeBeau (Gambit), whose eyeballs are completely black

<p class="center bold">Eye color proportion</p>

<div id="d3_wrapper_eye" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

Blue and brown eyes are the vast majority, no big surprises so far

## Hair color

About hair color: the oldest characters were heavily limited by the colors and resolution the printers could handle, which restricted the choices a lot, and since we're talking about Western culture, unusual colors shouldn't be common

In the organized data there are some different entries, like _Auburn_, a reddish brown ("ruivo" in Portuguese), which is different from red

```javascript
const data_hair = [
  { name: "Auburn", count: 78 },
  { name: "Bald", count: 838 },
  { name: "Black", count: 3755 },
  { name: "Blond", count: 1582 },
  { name: "Blue", count: 56 },
  { name: "Bronze", count: 1 },
  { name: "Brown", count: 2339 },
  { name: "Dyed", count: 1 },
  { name: "Gold", count: 8 },
  { name: "Green", count: 117 },
  { name: "Grey", count: 531 },
  { name: "Light Brown", count: 6 },
  { name: "Magenta", count: 5 },
  { name: "No", count: 1176 },
  { name: "Orange", count: 43 },
  { name: "Orange-brown", count: 3 },
  { name: "Pink", count: 31 },
  { name: "Purple", count: 47 },
  { name: "Red", count: 620 },
  { name: "Reddish Blond", count: 6 },
  { name: "Silver", count: 16 },
  { name: "Strawberry Blond", count: 47 },
  { name: "Variable", count: 32 },
  { name: "White", count: 754 },
  { name: "Yellow", count: 20 },
]

drawPie(data_hair, "#d3_wrapper_hair")
```

In the chart we can see the proportion

<p class="center bold">Hair color proportion</p>

<div id="d3_wrapper_hair" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

No big surprise here: almost half have either black (Black) or brown (Brown) hair, with 13% blond (Blond) and 6% without hair (No)

## Characters' gender

Gender, worth pointing out, is different from orientation, and here is how they show up

```javascript
const data_sex = [
  { name: "Agender", count: 45 },
  { name: "Female", count: 3837 },
  { name: "Genderfluid", count: 2 },
  { name: "Male", count: 11638 },
]

drawPie(data_sex, "#d3_wrapper_sex")
```

As we can see, there are two genderfluid characters, [Xavin (in Portuguese)](https://pt.wikipedia.org/wiki/Xavin) (of the Skrull race) and [Loki (in Portuguese)](<https://pt.wikipedia.org/wiki/Loki_(Marvel_Comics)>), both tied to the ability to shapeshift, which I believe is no coincidence

<p class="center bold">Gender proportion</p>

<div id="d3_wrapper_sex" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

As we can see, 74% of the characters are male, the target audience of the publications

To better understand this distribution, we generate a visualization with the characters' first appearances by gender

<details>
  <summary>View how the chart of counts by gender and year is generated</summary>

Generating the data source by grouping with Python

```python
# Import the libraries
import json
import pandas as pd

# Load the data straight from the CSV
df_characters = pd.read_csv('marvel_characters.csv')

# Filter only binary genders
df_characters = df_characters[(df_characters.SEX == "Female Characters") | (df_characters.SEX == "Male Characters")]

# Define the counting point
df_characters['id'] = df_characters.index

# Count elements by year and gender
df_year_gender = df_characters.groupby(['Year', 'SEX']).id.count().rename("Count").reset_index(name='Count')
df_year_gender.Year = df_year_gender.Year.astype(int)

# Export by year, gender and count
output = {}
output["female_list"] = [{"year": r.Year, "count": r.Count} for i, r in df_year_gender[df_year_gender.SEX == "Female Characters"].iterrows()]
output["male_list"] = [{"year": r.Year, "count": r.Count} for i, r in df_year_gender[df_year_gender.SEX == "Male Characters"].iterrows()]

# Convert to JSON and save the values
json_object = json.dumps(output)
with open("year_genre.json", "w") as outfile:
    outfile.write(json_object)
```

Data source generated, split by gender

```javascript
const data_yearsex = {
  female_list: [
    { year: 1939, count: 10 },
    { year: 1940, count: 33 },
    { year: 1941, count: 15 },
    { year: 1942, count: 14 },
    { year: 1943, count: 13 },
    { year: 1944, count: 12 },
    { year: 1945, count: 12 },
    { year: 1946, count: 12 },
    { year: 1947, count: 13 },
    { year: 1948, count: 14 },
    { year: 1949, count: 6 },
    { year: 1950, count: 3 },
    { year: 1951, count: 9 },
    { year: 1952, count: 5 },
    { year: 1953, count: 10 },
    { year: 1954, count: 19 },
    { year: 1955, count: 4 },
    { year: 1956, count: 1 },
    { year: 1958, count: 1 },
    { year: 1960, count: 2 },
    { year: 1961, count: 5 },
    { year: 1962, count: 13 },
    { year: 1963, count: 25 },
    { year: 1964, count: 23 },
    { year: 1965, count: 21 },
    { year: 1966, count: 19 },
    { year: 1967, count: 10 },
    { year: 1968, count: 18 },
    { year: 1969, count: 17 },
    { year: 1970, count: 17 },
    { year: 1971, count: 16 },
    { year: 1972, count: 34 },
    { year: 1973, count: 50 },
    { year: 1974, count: 50 },
    { year: 1975, count: 66 },
    { year: 1976, count: 57 },
    { year: 1977, count: 54 },
    { year: 1978, count: 32 },
    { year: 1979, count: 61 },
    { year: 1980, count: 60 },
    { year: 1981, count: 58 },
    { year: 1982, count: 52 },
    { year: 1983, count: 65 },
    { year: 1984, count: 61 },
    { year: 1985, count: 69 },
    { year: 1986, count: 66 },
    { year: 1987, count: 45 },
    { year: 1988, count: 81 },
    { year: 1989, count: 71 },
    { year: 1990, count: 92 },
    { year: 1991, count: 92 },
    { year: 1992, count: 118 },
    { year: 1993, count: 125 },
    { year: 1994, count: 117 },
    { year: 1995, count: 79 },
    { year: 1996, count: 101 },
    { year: 1997, count: 91 },
    { year: 1998, count: 76 },
    { year: 1999, count: 72 },
    { year: 2000, count: 87 },
    { year: 2001, count: 73 },
    { year: 2002, count: 85 },
    { year: 2003, count: 84 },
    { year: 2004, count: 108 },
    { year: 2005, count: 112 },
    { year: 2006, count: 105 },
    { year: 2007, count: 82 },
    { year: 2008, count: 101 },
    { year: 2009, count: 85 },
    { year: 2010, count: 110 },
    { year: 2011, count: 99 },
    { year: 2012, count: 56 },
    { year: 2013, count: 54 },
  ],
  male_list: [
    { year: 1939, count: 56 },
    { year: 1940, count: 183 },
    { year: 1941, count: 180 },
    { year: 1942, count: 220 },
    { year: 1943, count: 178 },
    { year: 1944, count: 121 },
    { year: 1945, count: 85 },
    { year: 1946, count: 78 },
    { year: 1947, count: 58 },
    { year: 1948, count: 99 },
    { year: 1949, count: 53 },
    { year: 1950, count: 26 },
    { year: 1951, count: 43 },
    { year: 1952, count: 20 },
    { year: 1953, count: 26 },
    { year: 1954, count: 57 },
    { year: 1955, count: 38 },
    { year: 1956, count: 13 },
    { year: 1957, count: 7 },
    { year: 1958, count: 1 },
    { year: 1959, count: 4 },
    { year: 1960, count: 36 },
    { year: 1961, count: 71 },
    { year: 1962, count: 86 },
    { year: 1963, count: 149 },
    { year: 1964, count: 144 },
    { year: 1965, count: 132 },
    { year: 1966, count: 107 },
    { year: 1967, count: 102 },
    { year: 1968, count: 111 },
    { year: 1969, count: 92 },
    { year: 1970, count: 108 },
    { year: 1971, count: 93 },
    { year: 1972, count: 140 },
    { year: 1973, count: 181 },
    { year: 1974, count: 180 },
    { year: 1975, count: 209 },
    { year: 1976, count: 238 },
    { year: 1977, count: 214 },
    { year: 1978, count: 146 },
    { year: 1979, count: 149 },
    { year: 1980, count: 187 },
    { year: 1981, count: 156 },
    { year: 1982, count: 152 },
    { year: 1983, count: 122 },
    { year: 1984, count: 143 },
    { year: 1985, count: 171 },
    { year: 1986, count: 168 },
    { year: 1987, count: 129 },
    { year: 1988, count: 215 },
    { year: 1989, count: 237 },
    { year: 1990, count: 243 },
    { year: 1991, count: 232 },
    { year: 1992, count: 318 },
    { year: 1993, count: 401 },
    { year: 1994, count: 344 },
    { year: 1995, count: 210 },
    { year: 1996, count: 192 },
    { year: 1997, count: 194 },
    { year: 1998, count: 190 },
    { year: 1999, count: 147 },
    { year: 2000, count: 221 },
    { year: 2001, count: 148 },
    { year: 2002, count: 214 },
    { year: 2003, count: 170 },
    { year: 2004, count: 168 },
    { year: 2005, count: 211 },
    { year: 2006, count: 259 },
    { year: 2007, count: 209 },
    { year: 2008, count: 244 },
    { year: 2009, count: 199 },
    { year: 2010, count: 200 },
    { year: 2011, count: 235 },
    { year: 2012, count: 140 },
    { year: 2013, count: 97 },
  ],
}
```

Generating the chart lines

```javascript
function drawLines(data, selector_wrapper) {
  if (document.querySelector(selector_wrapper + " svg")) {
    return true
  }

  // Select the div to put the chart inside
  const wrapper = d3.select(selector_wrapper)

  const // Chart margins
    margin = { top: 20, right: 20, bottom: 20, left: 40 },
    // Chart dimensions (width and height)
    width =
      wrapper.node().getBoundingClientRect().width - margin.left - margin.right,
    height = 450 - margin.top - margin.bottom,
    // Color scheme definition
    color = d3.scaleOrdinal(d3.schemeTableau10)

  // Create the chart box
  const svg = wrapper
    .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)

  // Create and position the chart
  const graphics = svg
    .append("g")
    .attr("class", "graphics")
    .attr("transform", "translate(" + margin.left + "," + margin.top + ")")

  // Line scale definition
  const x = d3.scaleLinear().range([0, width])
  const y = d3.scaleLinear().range([height, 0])

  // Data range scale (smallest and largest number)
  const years = data.male_list.map(({ year }) => year),
    counts = data.male_list.map(({ count }) => count)
  x.domain([Math.min(...years), Math.max(...years)])
  y.domain([0, Math.max(...counts)])

  // Add the X axis
  graphics
    .append("g")
    .attr("class", "domains")
    .attr("transform", "translate(0," + height + ")")
    .call(d3.axisBottom(x).tickFormat((d) => d))

  // Add the Y axis
  graphics.append("g").attr("class", "domains").call(d3.axisLeft(y))

  // Generate the line path
  const genline = d3
    .line()
    .x((d) => x(d.year))
    .y((d) => y(d.count))

  // Generate the lines' paths
  graphics
    .append("path")
    .data([data.male_list])
    .style("stroke", color(0))
    .attr("class", "line")
    .attr("d", genline)

  graphics
    .append("path")
    .data([data.female_list])
    .style("stroke", color(1))
    .attr("class", "line")
    .attr("d", genline)

  document.querySelector(selector_wrapper + " > div").style.display = "none"
}

drawLines(data_yearsex, "#d3_wrapper_yearsex")
```

</details>

First appearances of women are always lower than those of men

<p class="center bold">First appearances by gender and year</p>

<div id="d3_wrapper_yearsex" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

## Identity

Peter Parker took off his mask in front of the cameras so everyone would know Spider-Man's identity, before Mephisto erased it all

```javascript
const data_id = [
  { name: "Known to Authorities Identity", count: 15 },
  { name: "No Dual Identity", count: 1788 },
  { name: "Public Identity", count: 4528 },
  { name: "Secret Identity", count: 6275 },
]

drawPie(data_id, "#d3_wrapper_id")
```

Does this story hold for all characters?

<p class="center bold">Identity type proportion</p>

<div id="d3_wrapper_id" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

Apparently not: not even half of the characters have a secret identity (49%)

## Comic book characters never die?

Let's check whether that claim holds up by looking at the ratio of living to dead heroes

```javascript
const data_alive = [
  { name: "Deceased Characters", count: 3765 },
  { name: "Living Characters", count: 12608 },
]

drawPie(data_alive, "#d3_wrapper_alive")
```

With the charts generated we can see that some of the figures didn't come back

<p class="center bold">Proportion of living characters</p>

<div id="d3_wrapper_alive" class="d3_graph">
  <div id="loading_graphic"></div>
</div>

Here we can show it's a lie that comic book characters never die: 22% of them are dead

Since everyone who appeared in the comics is listed as a character, historical figures like Winston Churchill and Adolf Hitler are on the list, and bringing those people back from the dead would be veeery weird

## References

[Kaggle - Marvel Chracters](https://www.kaggle.com/datasets/syedasimalishah/marvel-chracters)

<details>
  <summary>Versions of the libraries used</summary>

```text
d3: "7.8.4"
```

</details>
