---
title: Analyzing world happiness
description: A data analysis of what influences the overall happiness of a nation
date: 2020-06-03 23:32:15 -0300
tags:
  - Pandas
  - Charts
---

Among the many data sources on Kaggle, one of them relates happiness to a few statistics of a country, the [World Happiness Report](https://www.kaggle.com/unsdsn/world-happiness). Let's generate some visualizations

## Correlation

Installing the libraries used

```bash
pip install pandas matplotlib
```

Importing the libraries with aliases

```python
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.pyplot import figure
```

Downloading the dataset from [World Happiness Report](https://www.kaggle.com/unsdsn/world-happiness), loading it into memory and looking at the first records

```python
df = pd.read_csv("./datasets_894_813759_2019.csv")
df.head()
```

| Overall rank | Country or region | Score | GDP per capita | Social support | Healthy life expectancy | Freedom to make life choices | Generosity | Perceptions of corruption |
| -----------: | :---------------- | ----: | -------------: | -------------: | ----------------------: | ---------------------------: | ---------: | ------------------------: |
|            1 | Finland           | 7.769 |          1.340 |          1.587 |                   0.986 |                        0.596 |      0.153 |                     0.393 |
|            2 | Denmark           | 7.600 |          1.383 |          1.573 |                   0.996 |                        0.592 |       .252 |                     0.410 |
|            3 | Norway            | 7.554 |          1.488 |          1.582 |                   1.028 |                        0.603 |      0.271 |                     0.341 |
|            4 | Iceland           | 7.494 |          1.380 |          1.624 |                   1.026 |                        0.591 |      0.354 |                     0.118 |
|            5 | Netherlands       | 7.488 |          1.396 |          1.522 |                   0.999 |                        0.557 |      0.322 |                     0.298 |

Working with these names is really annoying, so let's simplify a bit by renaming the columns

```python
df = df.rename(columns={"Overall rank": "Rank", "Country or region": "Region",
                   "GDP per capita": "GDP", "Social support": "Social",
                   "Healthy life expectancy": "Healthy",
                   "Freedom to make life choices": "Freedom", "Perceptions of corruption": "Corruption"})
```

Looking at the correlations between the attributes

```python
values_columns = ["Score", "GDP", "Social", "Healthy", "Freedom", "Generosity", "Corruption"]
corr = df[values_columns].corr()
corr
```

The idea of the correlation matrix is to find the values farthest from zero, that is, closest to 1 or -1

|                |    **Score** |      **GDP** | **Social** |  **Healthy** | **Freedom** | **Generosity** | **Corruption** |
| -------------: | -----------: | -----------: | ---------: | -----------: | ----------: | -------------: | -------------: |
|      **Score** |     1.000000 | **0.793883** |   0.777058 | **0.779883** |    0.566742 |       0.075824 |       0.385613 |
|        **GDP** | **0.793883** |     1.000000 |   0.754906 |     0.835462 |    0.379079 |      -0.079662 |       0.298920 |
|     **Social** |     0.777058 |     0.754906 |   1.000000 |     0.719009 |    0.447333 |      -0.048126 |       0.181899 |
|    **Healthy** | **0.779883** |     0.835462 |   0.719009 |     1.000000 |    0.390395 |      -0.029511 |       0.295283 |
|    **Freedom** |     0.566742 |     0.379079 |   0.447333 |     0.390395 |    1.000000 |       0.269742 |       0.438843 |
| **Generosity** |     0.075824 |    -0.079662 |  -0.048126 |    -0.029511 |    0.269742 |       1.000000 |       0.326538 |
| **Corruption** |     0.385613 |     0.298920 |   0.181899 |     0.295283 |    0.438843 |       0.326538 |       1.000000 |

The values closest to **Score** are **Gross Domestic Product (GDP) per capita** and **Healthy life expectancy**, but we can see this in a chart

```python
pd.plotting.scatter_matrix(df[values_columns], figsize=(18, 18))
plt.savefig("radar_scatter_matrix_correlation.svg", formatstr="svg")
plt.show()
```

![Scatter Happiness Correlation](/figures/radar_scatter_matrix_correlation.svg)

## Geographic information

For the next visualization we need more information, in this case the continents. I chose the dataset from the [Geonames list of countries](https://www.geonames.org/countries/)

Since the information is on the web, we need to read it with Web Scraping. To start, let's install the BeautifulSoup libraries, the functions to handle HTTP requests and the package that lets pandas read tags

```bash
pip install beautifulsoup4 requests lxml
```

Reading the table from the website and converting it

```python
# Import the libraries for Web Scraping and HTTP requests
from bs4 import BeautifulSoup
from requests import get

# Get the content from geonames
html = get("https://www.geonames.org/countries/").text
# Convert the text into Beautiful Soup tag elements
soup = BeautifulSoup(html)
# To view it in a structured way: print(soup.prettify())

# Find the <table> tag with the id "countries"
table = soup.find("table", attrs={"id": "countries"})
# To view it in a structured way: print(table.prettify())

# Convert the content to a pandas DataFrame
# Changing the NA value to NT, to avoid conversion to null values
table_countries = pd.read_html(str(table).replace("<td>NA</td>", "<td>NT</td>"))[0]

# Select the fields that will be used
countries = table_countries[["Country", "Area in km²", "Population", "Continent"]]
countries.head()
```

| **Country**          | **Area in km²** | **Population** | **Continent** |
| -------------------- | --------------: | -------------: | ------------- |
| Andorra              |           468.0 |          77006 | EU            |
| United Arab Emirates |         82880.0 |        9630959 | AS            |
| Afghanistan          |        647500.0 |       37172386 | AS            |
| Antigua and Barbuda  |           443.0 |          96286 | NT            |
| Anguilla             |           102.0 |          13254 | NT            |

When working with several datasets, it's common for the information not to match up, and in the case of countries, each source has a different view of the world

```python
set(df["Region"]) - set(countries["Country"])
```

As we can see, some countries differ, either because they're missing or because of naming conventions

> {'Congo (Brazzaville)', 'Congo (Kinshasa)', 'Czech Republic', 'Northern Cyprus', 'Palestinian Territories', 'Swaziland', 'Trinidad & Tobago'}

Let's merge the countries that exist in both datasets

```python
data = pd.merge(df, countries, left_on="Region", right_on="Country").drop("Country", axis=1)
data = data.rename(columns={"Area in km²": "Area"})
data.head()
```

| **Rank** |  **Region** | **Score** | **GDP** | **Social** | **Healthy** | **Freedom** | **Generosity** | **Corruption** | **Area** | **Population** | **Continent** |
| -------: | ----------: | --------: | ------: | ---------: | ----------: | ----------: | -------------: | -------------: | -------: | -------------: | ------------- |
|        1 |     Finland |     7.769 |   1.340 |      1.587 |       0.986 |       0.596 |          0.153 |          0.393 | 337030.0 |        5518050 | EU            |
|        2 |     Denmark |     7.600 |   1.383 |      1.573 |       0.996 |       0.592 |          0.252 |          0.410 |  43094.0 |        5797446 | EU            |
|        3 |      Norway |     7.554 |   1.488 |      1.582 |       1.028 |       0.603 |          0.271 |          0.341 | 324220.0 |        5314336 | EU            |
|        4 |     Iceland |     7.494 |   1.380 |      1.624 |       1.026 |       0.591 |          0.354 |          0.118 | 103000.0 |         353574 | EU            |
|        5 | Netherlands |     7.488 |   1.396 |      1.522 |       0.999 |       0.557 |          0.322 |          0.298 |  41526.0 |       17231017 | EU            |

And finally, let's generate a chart with the happiness Score and the most correlated attributes, with circle size set by the life expectancy score and colors separated by continent

```python
# Set the chart size
plt.figure(figsize=(18, 18))

# Get the distinct continents from the dataset
continents = data["Continent"].unique()

# Generate the circles
for continent in continents:
    dc = data[data["Continent"] == continent]
    plt.scatter(dc["Score"], dc["GDP"], s=dc["Healthy"] * 500, alpha=0.4, label=continent)

# Add a title
plt.title("Scatter Happiness Radar")
# Add axis labels
plt.xlabel("Score")
plt.ylabel("GDP per capita")
# Add a legend for the continents
plt.legend(scatterpoints=1, frameon=False, labelspacing=1, title="Continents")
# Save the chart to a file
plt.savefig("radar_scatter_happiness_radar.svg", formatstr="svg")
# Display the chart on screen
plt.show()
```

![Scatter Happiness](/figures/radar_scatter_happiness_radar.svg)

## Coordinates

Now let's add the coordinates for the countries. There's another dataset on Kaggle for that, [Counties geographic coordinates](https://www.kaggle.com/eidanch/counties-geographic-coordinates). Let's import it and take a look

```python
coods = pd.read_csv("./datasets_2312_3908_countries.csv")
coods.head()
```

| **country** | **latitude** | **longitude** | **name**             |
| ----------- | -----------: | ------------: | -------------------- |
| AD          |    42.546245 |      1.601554 | Andorra              |
| AE          |    23.424076 |     53.847818 | United Arab Emirates |
| AF          |    33.939110 |     67.709953 | Afghanistan          |
| AG          |    17.060816 |    -61.796428 | Antigua and Barbuda  |
| AI          |    18.220554 |    -63.068615 | Anguilla             |

Once again, let's check the mismatches

```python
set(data["Region"]) - set(coods["name"])
```

> {'Ivory Coast', 'Myanmar', 'North Macedonia', 'South Sudan'}

Once again, let's merge them and see how it looks afterwards

```python
cc = pd.merge(data, coods, left_on="Region", right_on="name").drop(["name", "country"], axis=1)
cc.head()
```

| **Rank** | **Region**  | **Score** | **GDP** | **Social** | **Healthy** | **Freedom** | **Generosity** | **Corruption** | **Area** | **Population** | **Continent** | **latitude** | **longitude** |
| -------- | ----------- | --------: | ------: | ---------: | ----------: | ----------: | -------------: | -------------: | -------: | -------------: | ------------- | -----------: | ------------: |
| 1        | Finland     |     7.769 |   1.340 |      1.587 |       0.986 |       0.596 |          0.153 |          0.393 | 337030.0 |        5518050 | EU            |    61.924110 |     25.748151 |
| 2        | Denmark     |     7.600 |   1.383 |      1.573 |       0.996 |       0.592 |          0.252 |          0.410 |  43094.0 |        5797446 | EU            |    56.263920 |      9.501785 |
| 3        | Norway      |     7.554 |   1.488 |      1.582 |       1.028 |       0.603 |          0.271 |          0.341 | 324220.0 |        5314336 | EU            |    60.472024 |      8.468946 |
| 4        | Iceland     |     7.494 |   1.380 |      1.624 |       1.026 |       0.591 |          0.354 |          0.118 | 103000.0 |         353574 | EU            |    64.963051 |    -19.020835 |
| 5        | Netherlands |     7.488 |   1.396 |      1.522 |       0.999 |       0.557 |          0.322 |          0.298 |  41526.0 |       17231017 | EU            |    52.132633 |      5.291266 |

Generating the scatter chart with geographic positioning

```python
plt.figure(figsize=(18, 9))

continents = cc["Continent"].unique()
for continent in continents:
    dc = cc[cc["Continent"] == continent]
    plt.scatter(dc["longitude"], dc["latitude"], s=dc["Score"] * 50, alpha=0.4)

plt.savefig("radar_coods.svg", formatstr="svg")
plt.show()
```

![World Map Coords](/figures/radar_coods.svg)

Now adding the world map as a background image, from [Clip Art Free - World Map](https://clipart.me/objects/world-map-vector-free-28675)

```python
import matplotlib.image as mpimg
world_img = mpimg.imread("./world-map.png") # 2000 x 1202

plt.figure(figsize=(18, 9))

continents = cc["Continent"].unique()
for continent in continents:
    dc = cc[cc["Continent"] == continent]
    plt.scatter(dc["longitude"], dc["latitude"], s=dc["Score"].pow(3), alpha=0.6) #

plt.imshow(world_img, extent=[-149, 190, -75, 105], alpha=0.25) # left, right, bottom, top
plt.savefig("radar_world_map.svg", formatstr="svg")
plt.show()
```

![World Map](/figures/radar_world_map.svg)

Saving the processed dataset for future use

```python
cc.to_csv("./countries.csv", index = False, header=True)
```

You can download it here: [Countries with Coordenates](/data/countries.csv)

## References

[Python Data Science Handbook - Customizing Plot Legends](https://jakevdp.github.io/PythonDataScienceHandbook/04.06-customizing-legends.html)
