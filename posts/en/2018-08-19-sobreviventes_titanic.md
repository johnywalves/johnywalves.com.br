---
title: Predicting Titanic Survivors
description: Data visualization and machine learning with the Kaggle Titanic challenge
date: 2018-08-19 15:00:00 -0300
tags:
  - Machine Learning
  - Visualization
---

Kaggle is a competition platform for data scientists, and its starter challenge is predicting the survivors of the maiden voyage of the RMS Titanic. [Titanic: Machine Learning from Disaster](https://www.kaggle.com/c/titanic)

### Environment

I set up the environment the way I usually do: setting the working directory, replacing the _"."_ with the path to the data files, and clearing the environment variables

```r
setwd('.')
rm(list = ls())
```

Loading the data by reading simple CSV files

```r
test <- read.csv("test.csv")
train <- read.csv("train.csv")
```

And merging the datasets so both are handled the same way, adding the Survived column to test so I can use the _rbind_ command

```r
test$Survived <- NA
combi <- rbind(train, test)
rm('train','test')
```

### Data preparation

The Survived, Embarked (port of embarkation) and Sex attributes have few variations and are already informative, which makes later manipulation easier, so I turned them into factors

```r
combi$Survived <- as.factor(combi$Survived)
combi$Embarked <- as.factor(combi$Embarked)
combi$Sex <- as.factor(combi$Sex)
```

Let's classify families by name

```r
combi$Familia <- combi$SibSp + combi$Parch + 1
combi$TipoFamilia[combi$Familia == 1] <- 'Solteiro/a'
combi$TipoFamilia[combi$Familia < 5 & combi$Familia > 1] <- 'Pequena'
combi$TipoFamilia[combi$Familia > 4] <- 'Grande'
combi$TipoFamilia <- as.factor(combi$TipoFamilia)
```

```r
combi$Name <- as.character(combi$Name)
combi$Title <- sapply(combi$Name, FUN=function(x) {trimws(strsplit(x, split = "[.,]")[[1]][2])})
# Organize titles
rareTitle <- c('Dona', 'Lady', 'the Countess', 'Capt', 'Col', 'Don', 'Dr', 'Major', 'Rev', 'Sir', 'Jonkheer')
combi$Title[combi$Title == 'Mlle'] <- 'Miss'
combi$Title[combi$Title == 'Ms'] <- 'Miss'
combi$Title[combi$Title == 'Mme'] <- 'Mrs'
combi$Title[combi$Title %in% rareTitle] <- 'Rare Title'
combi$Title <- as.factor(combi$Title)
rm(rareTitle)
```

```r
combi$Surname <- sapply(combi$Name, FUN=function(x) {trimws(strsplit(x, split = "[.,]")[[1]][1])})
```

## Handling missing values

```r
combi$Fare[is.na(combi$Fare)] <- median(combi$Fare[combi$Pclass == 3 & combi$Embarked == "S"], na.rm=TRUE)
```

```r
library("rpart")
modelo_idade <- rpart(Age ~ Pclass + Sex + SibSp + Parch + Fare + Embarked + Familia + TipoFamilia + Title, data=combi[!is.na(combi$Age),], method="anova")
combi$Age[is.na(combi$Age)] <- predict(modelo_idade, combi[is.na(combi$Age),])
rm(modelo_idade)
```

```r
combi$Embarked[combi$Embarked == ""] <- NA
combi$Embarked[is.na(combi$Embarked)] <- "C"
```

## Passenger segmentation

Passengers under 16 years old as **Kids**

```r
combi$Kid <- ifelse(combi$Age <= 16, 1, 0)
combi$Kid <- as.factor(combi$Kid)
```

Women over 18 traveling with someone and without the "Miss" title as **Mothers**

```r
combi$Mother <- ifelse(combi$Sex == 'female' & combi$Parch > 0 & combi$Age > 18 & combi$Title != 'Miss', 1, 0)
combi$Mother <- as.factor(combi$Mother)
```

```r
combi$Line <- ifelse(combi$Ticket == "LINE", 1, 0)
combi$Line <- as.factor(combi$Line)
```

```r
combi$Deck <- substr(combi$Cabin, 1, 1)
combi$Deck <- as.factor(combi$Deck)
```

```r
combi$NCabin <- sapply(as.character(combi$Cabin), FUN=function(x) {ifelse(x=="",0,length(strsplit(x, split = " ")[[1]]))})
combi$NCabin <- as.factor(combi$NCabin)
```

```r
ticketLimpo <- gsub("[./]", "", toupper(combi$Ticket))

combi$PC <- ifelse(substr(ticketLimpo, 1, 2) == "PC", 1, 0)
combi$PC <- as.factor(combi$PC)

combi$CA <- ifelse(substr(ticketLimpo, 1, 2) == "CA", 1, 0)
combi$CA <- as.factor(combi$CA)

combi$WC <- ifelse(substr(ticketLimpo, 1, 2) == "WC", 1, 0)
combi$WC <- as.factor(combi$WC)

rm(ticketLimpo)

# Find the crew
combi$Crew <- ifelse(combi$Fare == 0 & combi$Deck == "", 1, 0)
```

```r
names <- colnames(combi)
campos <- names[!names %in% c("Name", "TipoFamilia", "Ticket", "Cabin", "Surname")]
combi <- combi[campos]

formula <- Survived ~ Pclass + Sex + Age + SibSp + Parch + Fare + Embarked +
                      Familia + Title + Kid + Mother + Deck + NCabin + Line +
                      PC + CA + WC + Crew

train <- combi[!is.na(combi$Survived),]
test <- combi[is.na(combi$Survived),]
rm(combi)
```

### Random Forest

Applying a Random Forest

```r
library("randomForest")

modelo_rf <- randomForest(formula, data=train)

test$Survived <- predict(modelo_rf, test)
test$Survived <- as.numeric(test$Survived) - 1

write.csv(test[c("PassengerId", "Survived")], file="solution.csv", row.names=FALSE)
```

## Visualizing survival criteria

```r
library("tidyverse")

importance <- importance(modelo_rf)

varImportance <- data.frame(Variables = row.names(importance),
        Importance = round(importance[,'MeanDecreaseGini'],2))

rankImportance <- varImportance %>%
        mutate(Rank = paste0('#',dense_rank(desc(importance))))

ggplot(rankImportance, aes(x = reorder(Variables, Importance),
                           y = Importance, fill = Importance)) +
  geom_bar(stat='identity') +
  labs(x = 'Variables') +
  coord_flip() +
  theme_minimal()
```

![plot of chunk titanic_importancia](/figures/titanic_importancia-1.svg)

### Visualization

```r
# Reporting library
library("ggplot2")
# Survival description
train$Sub = ifelse(train$Survived == 1, "Sim" , "Não")
# Color palette
cbPalette <- c("#FF6A00", "#069B87")
```

Men without noble titles or military ranks were the most affected

```r
ggplot(train, aes(as.factor(Title), fill=Sub, colour=Sub)) +
  labs(title = "",
       x="Título", y="Quantidade",
       fill="Sobreviventes", colour="Sobreviventes") +
  geom_bar(position='dodge', alpha = 0.2) +
  theme_minimal() +
  scale_fill_manual(values=cbPalette) +
  scale_colour_manual(values=cbPalette)
```

![plot of chunk titanic_titulos](/figures/titanic_titulos-1.svg)

This chart shows the second most important feature: children up to 16 had better chances than adults from 16 to 35 years old

```r
ggplot(train, aes(Age, fill = Sub, colour = Sub)) +
  labs(x = "Idade", y = "Quantidade", fill = "Sobreviventes", colour = "Sobreviventes") +
  geom_density(position = "identity", alpha = 0.2) +
  xlim(0, max(train$Age)) +
  theme_minimal() +
  scale_fill_manual(values=cbPalette) +
  scale_colour_manual(values=cbPalette)
```

![plot of chunk titanic_idade](/figures/titanic_idade-1.svg)

Unfortunately, people who paid less for the ticket, whether because they were farther from the lifeboats or due to other factors, is the third criterion

```r
ggplot(train, aes(Fare, fill = Sub, colour = Sub)) +
  labs(x = "Passagem", y = "Quantidade", fill = "Sobreviventes", colour = "Sobreviventes") +
  geom_density(alpha = 0.3) +
  xlim(0, 150) +
  theme_minimal() +
  scale_fill_manual(values=cbPalette) +
  scale_colour_manual(values=cbPalette)
```

![plot of chunk titanic_preco](/figures/titanic_preco-1.svg)

Although it is only the seventh in importance, family size is an interesting data point: proportionally, people traveling alone had the lowest chance of survival

```r
ggplot(train, aes(as.numeric(Familia), fill=Sub, colour=Sub)) +
  labs(title = "",
       x="Tamanho da Família", y="Quantidade",
       fill="Sobreviventes", colour="Sobreviventes") +
  geom_bar(position='dodge', alpha = 0.3) +
  scale_x_continuous(breaks=c(1:11)) +
  theme_minimal() +
  scale_fill_manual(values=cbPalette) +
  scale_colour_manual(values=cbPalette)
```

![plot of chunk titanic_familia](/figures/titanic_familia-1.svg)
