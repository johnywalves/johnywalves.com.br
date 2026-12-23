---
title: Deaths in Kill Bill
description: Visualizing Tarantino movie data with the R language
date: 2018-08-19 15:00:00 -0300
tags:
  - Visualization
  - tidyverse
  - ggplot
---

When I was learning the basics of the **R Language** and **R Studio** in a workshop by Igor Alcântara, he shared some datasets, among them one with profanity and deaths in Quentin Tarantino movies.
Playing around with the dataset, I found a list of deaths in both volumes of Kill Bill, and there are some piles of them

### Environment and Data

To prepare the environment I set the working directory, indicated by _"."_, and cleared all the environment variables after listing them all with _list = ls()_

```r
setwd(".")
rm(list = ls())
```

I loaded the `tidyverse` library because it contains `ggplot2`, for chart generation, and _dplyr_, for querying and manipulating data

```r
# Install if needed with the command: install.packages('tidyverse')
library('tidyverse')
```

Loading the data from the _csv_ in the folder and viewing it gave me an exploratory analysis

```r
# Load the data from the csv file
tarantino <- read.csv('tarantino.csv')
head(tarantino)
```

```text
##            movie type     word minutes_in
## 1 Reservoir Dogs word     dick       0.40
## 2 Reservoir Dogs word    dicks       0.43
## 3 Reservoir Dogs word   fucked       0.55
## 4 Reservoir Dogs word  fucking       0.61
## 5 Reservoir Dogs word bullshit       0.61
## 6 Reservoir Dogs word     fuck       0.66
```

The data is organized with the movie names and the time of each event in minutes

### Organizing

I'm only interested in the death data from volumes 1 and 2 of Kill Bill, so for the query I used a filter from the _dplyr_ library, which is part of _tidyverse_, applying a filter by movie name and event type

```r
mortes <-
  tarantino %>%
  filter(type == 'death' & (movie == 'Kill Bill: Vol. 1' | movie == 'Kill Bill: Vol. 2'))
```

To have a column with an increasing count of deaths, to make generating the chart easier

```r
qtdMortes <- nrow(as.data.frame(mortes$minutes_in))
mortes$qtd <- seq(1, qtdMortes)
```

I added 112 minutes to the second volume, the duration of the first volume plus one minute.
Source of the duration: [IMDb page for Kill Bill: Volume 1](https://www.imdb.com/title/tt0266697/)

```r
mortes[(mortes$movie == 'Kill Bill: Vol. 2'),]$minutes_in <-
    mortes[(mortes$movie == 'Kill Bill: Vol. 2'),]$minutes_in + 112
```

### Visualization

With the data organized, using _ggplot2_ with the commands:

- **labs** Chart labels
- **geom_point** Visualizing the data as points
- **geom_segment** Red line to separate the moment between the two movies
- **theme_minimal** Interface with minimal features

Storing it in the `graph` variable to use later and displaying it

```r
graph <- ggplot(mortes, aes(x=qtd, y=minutes_in)) +
  labs(title = "Mortes por tempo em Kill Bill (Vol. 1 & 2)",
       x = "Número de mortes",
       y = "Tempo de filme (minutos)") +
  geom_point(color='#db0d0d', size = 1.5, alpha = 0.5) +
  geom_segment(color='#0d74db', size = 1,
               aes(x = 0, xend = qtdMortes, y = 112, yend = 112), alpha = 0.5) +
  theme_minimal()

graph
```

![plot of chunk killbill_mortes](/figures/killbill_mortes-1.svg)

Finally, I generated a file with the information in the `graph` variable for later viewing and sharing on the site

```r
ggsave(filename = 'KillBillDeath.jpg', graph,
       width = 9.38, height = 5.47, dpi = 95, units = 'in', device = 'jpg')
```
