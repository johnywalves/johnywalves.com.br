---
title: IMDb Series Ratings
description: Visualizing data from the IMDb database with the R language
date: 2018-08-19 15:00:00 -0300
tags:
  - Visualization
  - ggplot
---

IMDb is the biggest reference for movies, series, actors, directors... In its database we can understand and visualize the whole history of the film industry, from _Passage de Venus_ in 1874 by _Pierre Jules César Janssen_ to the unreleased titles still in pre-production.
The [Dataset](https://datasets.imdbws.com/) is updated daily and has an [Easy-to-understand structure](https://www.imdb.com/interfaces/)

This article uses the following files

- **title.ratings.tsv.gz**: Ratings of the **titles** given by users
- **title.episode.tsv.gz**: Ratings of the **episodes** of the series given by users
- **title.basics.tsv.gz\*`**: Names of the titles

### Environment

To prepare the environment I set the working directory, indicated by the **'.'**, and cleared all the environment variables after listing them all.

```r
setwd('.')
rm(list=ls())
```

### Episode Ratings

Load the ratings and episodes data sources

```r
ratings = read.table(gzfile("title.ratings.tsv.gz"), header = TRUE)
episode = read.table(gzfile("title.episode.tsv.gz"), header = TRUE)
```

After loading, some manipulation was needed to prepare the data.frame

```r
# Join the episodes and ratings data.frames
episodeRating <- cbind(episode[match(ratings$tconst, episode$tconst),], ratings)
# Remove episodes without a title reference
episodeRating <- episodeRating[!is.na(episodeRating$parentTconst),]
# Remove episodes without a season number
episodeRating <- episodeRating[(episodeRating$seasonNumber != '\\N'),]
# Remove episodes with 50 or fewer ratings
episodeRating <- episodeRating[(episodeRating$numVotes > 50),]
# Sort by episodes
episodeRating <- episodeRating[order(episodeRating$seasonNumber, episodeRating$episodeNumber),]
# Convert episodes and seasons to numbers
episodeRating$seasonNumber <- as.integer(as.character(episodeRating$seasonNumber))
episodeRating$episodeNumber <- as.integer(as.character(episodeRating$episodeNumber))
```

Selecting only the columns needed for manipulation

```r
# Only the title identification and average rating columns
meanRating <- episodeRating[,c('parentTconst', 'averageRating')]
# Aggregate the ratings by title using the mean
meanRating <- aggregate(averageRating ~ parentTconst, meanRating, mean)
# Sort the ratings in descending order
meanRating <- meanRating[order(-meanRating$averageRating),]
```

Splitting the series by rating using the [ABC Curve (in Portuguese)](https://pt.wikipedia.org/wiki/Curva_ABC) (Pareto-style classification), with a proportion of 20%, 30%, 50% from the best

```r
nrow <- nrow(meanRating)
limitA <- nrow*0.2
limitB <- nrow*0.5
mediaCurvaA <- mean(meanRating[1:limitA,]$averageRating)
mediaCurvaB <- mean(meanRating[limitA:limitB,]$averageRating)
mediaCurvaC <- mean(meanRating[limitB:nrow,]$averageRating)
```

As an example I chose [My Little Poney: Friendship is Magic](https://www.imdb.com/title/tt1751105/) with the code **tt1751105**, why? It seemed fun to me

```r
# My Little Poney: Friendship is Magic
codSerie <- 'tt1751105'
# Calculate the series mean
mediaSerie <- meanRating[meanRating$parentTconst == codSerie,]$averageRating
# Filter the series episodes and remove duplicated attributes
episodeRatingSerie = episodeRating[episodeRating$parentTconst == codSerie, -5]
```

Process the data by generating a sequential episode number (e.g. "0102" is the second episode of the first season, "0312" is the twelfth episode of the third season) and sorting by that sequence

```r
# Organize and sort episodes by sequence
library(stringr)
episodeRatingSerie$episodeNumber <- str_pad(episodeRatingSerie$episodeNumber, 2, pad = "0")
episodeRatingSerie$seasonNumber <- str_pad(episodeRatingSerie$seasonNumber, 2, pad = "0")
episodeRatingSerie$episode <- paste(episodeRatingSerie$seasonNumber,
                                    episodeRatingSerie$episodeNumber, sep = "")
# Sort
episodeRatingSerie <- episodeRatingSerie[order(episodeRatingSerie$episode),]
episodeRatingSerie$ordemEpisode <- seq(1,nrow(episodeRatingSerie))
```

Generate and visualize the resulting ratings

```r
# Define the line colors
rainbow <- rainbow(3)
# Generate the chart by episodes
library(ggplot2)
ggplot(episodeRatingSerie, aes(x = ordemEpisode, y = averageRating)) +
  labs(x = "Episódio", y = "Média de pontuação") +
  geom_line(color=rainbow[1]) +
  geom_segment(color=rainbow[2], size=0.8,
               aes(x=1, xend=nrow(episodeRatingSerie), y=mediaSerie, yend=mediaSerie), alpha = 0.5) +
  theme_minimal()
```

![plot of chunk serie](/figures/serie-1.svg)

#### Adding comparisons

Generate a _data frame_ with the mean per season of the series

```r
mediaTemporada = aggregate(episodeRatingSerie$averageRating,
                           by=list(Category=episodeRatingSerie$seasonNumber), mean)
mediaTemporada$Category = as.integer(mediaTemporada$Category)
colnames(mediaTemporada) <- c('seasonNumber', 'averageRating')
```

Generate and visualize the resulting comparisons

```r
# Define the line colors
rainbow <- rainbow(5)
# Generate the season comparison chart for the series
ggplot(mediaTemporada, aes(x=seasonNumber, y=averageRating)) +
    labs(x = "Temporada", y = "Média de pontuação") +
    geom_line(color=rainbow[1]) +

    geom_segment(color=rainbow[2], size=1,
                 aes(x=1, xend=nrow(mediaTemporada), y=mediaSerie, yend=mediaSerie), alpha = 0.5) +
    geom_segment(color=rainbow[3], size=1,
                 aes(x=1, xend=nrow(mediaTemporada), y=mediaCurvaA, yend=mediaCurvaA), alpha=0.5) +
    geom_segment(color=rainbow[4], size=1,
                 aes(x=1, xend=nrow(mediaTemporada), y=mediaCurvaB, yend=mediaCurvaB), alpha=0.5) +
    geom_segment(color=rainbow[5], size=1,
                 aes(x=1, xend=nrow(mediaTemporada), y=mediaCurvaC, yend=mediaCurvaC), alpha=0.5) +

    geom_text(aes(x=1.1, y=mediaSerie, label='Série'),
              hjust=0, vjust=0.55, size=4, colour='red') +
    geom_text(aes(x=1.1, y=mediaCurvaA, label='A'),
              hjust=0, vjust=0.55, size=4, colour='red') +
    geom_text(aes(x=1.1, y=mediaCurvaB, label='B'),
              hjust=0, vjust=0.55, size=4, colour='red') +
    geom_text(aes(x=1.1, y=mediaCurvaC, label='C'),
              hjust=0, vjust=0.55, size=4, colour='red') +

    theme_minimal()
```

![plot of chunk temporadas](/figures/temporadas-1.svg)

### Comparing Series

To continue, I selected my favorite series

Series to be compared:

- [tt0407362](https://www.imdb.com/title/tt0407362/) : Battlestar Galactica
- [tt0903747](https://www.imdb.com/title/tt0903747/) : Breaking Bad
- [tt0944947](https://www.imdb.com/title/tt0944947/) : Game of Thrones
- [tt0411008](https://www.imdb.com/title/tt0411008/) : Lost
- [tt0141842](https://www.imdb.com/title/tt0141842/) : The Sopranos

To do the reading we have to change a few things: _quote_, the text delimiter, is "'" by default, and _comment.char_, the comment recognizer, is "#", but some names contain them, so we need to configure it to ignore these entries

```r
# Import the series titles
titles = read.table(gzfile("title.basics.tsv.gz"), sep="\t", quote="", comment.char="", header=TRUE)
# List of series
codSeries <- c('tt0407362', 'tt0903747', 'tt0944947', 'tt0411008', 'tt0141842')
```

```r
# Load the series ratings
grupoSeries <- episodeRating[episodeRating$parentTconst %in% codSeries,]
grupoSeries <- aggregate(grupoSeries$averageRating,
                         by=list(seasonNumber=grupoSeries$seasonNumber,
                                 parentTconst=grupoSeries$parentTconst), mean)
colnames(grupoSeries)[3] <- 'averageRating'

# Capture only the series title columns
titlesSeries <- titles[titles$tconst %in% as.factor(codSeries), c('tconst', 'primaryTitle')]
grupoSeries <- cbind(titlesSeries[match(grupoSeries$parentTconst, titlesSeries$tconst),], grupoSeries)
```

```r
ggplot(grupoSeries, aes(x=seasonNumber, y=averageRating)) +
    labs(x = "Temporada", y = "Média de pontuação", colour = "Séries") +
    geom_line(aes(group = primaryTitle, colour = primaryTitle)) +
    theme_minimal()
```

![plot of chunk comparacao](/figures/comparacao-1.svg)

```r
# Which are the best of all time
melhoresSeries <- head(meanRating)
melhoresTitles <- titles[titles$tconst %in% as.factor(melhoresSeries$parentTconst),
                         c('tconst', 'primaryTitle')]
melhoresSeries <- cbind(melhoresTitles[match(melhoresSeries$parentTconst, melhoresTitles$tconst),],
                        melhoresSeries)

print(melhoresSeries)
```

```text
##            tconst             primaryTitle parentTconst averageRating
## 381214  tt0396991                 LazyTown    tt0396991     10.000000
## 2535133 tt2973110         BK Comedy Series    tt2973110     10.000000
## 386084  tt0401969      Playing It Straight    tt0401969      9.975000
## 3213875 tt4517806            Furusato-Time    tt4517806      9.950000
## 2332879 tt2487370 Whose Line Is It Anyway?    tt2487370      9.947059
## 183451  tt0190196  Romper Room and Friends    tt0190196      9.900000
```

But all of this might mean nothing, by these ratings this is the best series ever produced
