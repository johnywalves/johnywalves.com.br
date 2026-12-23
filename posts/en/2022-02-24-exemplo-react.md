---
title: Step by step building an example in React
description: What you need to know about React to say you know something, even if just a little
date: 2022-02-24 07:34:26 -0300
tags:
  - Tutorial
  - Beginner
---

[React](https://reactjs.org/) is a library created to make it easier to build apps that run in the browser

## Prerequisites

To get started we need the following software

- Node, we can check the installation with the command `node -v`;
- NPM, we can check the installation with the command `npm -v`;
- Any IDE with JavaScript support, I recommend [VSCode](https://code.visualstudio.com/).

Install the helper tool that sets up the build tooling

```bash
yarn global add create-react-app
# or
npm -g i create-react-app
```

Start the project with the helper tool

```bash
npx create-react-app medals-olympic
cd medals-olympic
yarn start
```

The project will be available at [localhost:3000](http://localhost:3000)

## Routes

- Route simulation;
- Redrawing the DOM.

Install the `react-router-dom` library to handle routes

```bash
yarn add react-router-dom
# or
npm i react-router-dom
```

Create the file `src/routes/Medals.jsx` inside that folder, with the path for the medals route

```javascript
import React from "react"

const Medals = () => {
  return <h1>Medalhas</h1>
}

export default Medals
```

Create the file `src/routes/Teams.jsx` with the path for the teams route

```javascript
import React from "react"

const Teams = () => {
  return <h1>Time</h1>
}

export default Teams
```

Change the file `src/Apps.js` to accept the routes we created

```javascript
import { BrowserRouter as Router, Route, Routes } from "react-router-dom"

import Medals from "./routes/Medals"
import Teams from "./routes/Teams"

function App() {
  return (
    <Router>
      <div>
        <Routes>
          <Route path="/:team" element={<Teams />} />
          <Route path="/" element={<Medals />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000) showing the **medals** route and at [localhost:3000/sweden](http://localhost:3000/sweden) showing the **teams** route, and we can replace _sweden_ with any other value

## Components

- Separation of concerns;
- Component properties;
- Drawing in the DOM.

Create the file `src/components/Header/index.jsx` with the content that will appear at the top of every screen

```javascript
import React from "react"

const Header = () => {
  return (
    <header>
      <h1>Header</h1>
    </header>
  )
}

export default Header
```

Create the file `src/components/Footer/index.jsx` with the content that will appear at the bottom of every screen

```javascript
import React from "react"

const Footer = () => {
  return (
    <footer>
      <h1>Footer</h1>
    </footer>
  )
}

export default Footer
```

Create the file `src/components/Main/index.jsx`, which will wrap the route contents, note the `children`, which is everything inside the component tags

```javascript
import React from "react"

const Main = ({ children }) => {
  return <main>{children}</main>
}

export default Main
```

Change the file `src/Apps.js`, noting the import and the addition of `Header` and `Footer` inside the `Router` tag

```javascript
import { BrowserRouter as Router, Route, Routes } from "react-router-dom"

import Footer from "./components/Footer"
import Header from "./components/Header"
import Main from "./components/Main"

import Medals from "./routes/Medals"
import Teams from "./routes/Teams"

function App() {
  return (
    <Router>
      <Header />
      <Main>
        <Routes>
          <Route path="/:team" element={<Teams />} />
          <Route path="/" element={<Medals />} />
        </Routes>
      </Main>
      <Footer />
    </Router>
  )
}

export default App
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000) with the header and footer content on every path

## Styles

- Building the classes;
- Changing the `head`.

Install the `styled-components` library, which makes it easier to use CSS in the components

```bash
yarn add styled-components
# or
npm i styled-components
```

Create the file `src/globalStyles.js` with a CSS Reset, setting the default style configuration for the project

```javascript
import { createGlobalStyle } from "styled-components"

const GlobalStyle = createGlobalStyle`
    *,
    *:before,
    *:after {
      margin: 0;
      padding: 0;
      outline: 0;
      box-sizing: border-box;
    }

    html {
      font-size: 62.5%;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
        Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif;
    }

    a,
    a:hover,
    a:visited {
      text-decoration: none;
      color: inherit;
    }
`

export default GlobalStyle
```

Change the file `src/Apps.js` to add the import and the `GlobalStyle` component

```javascript
import { BrowserRouter as Router, Route, Routes } from "react-router-dom"

import Footer from "./components/Footer"
import Header from "./components/Header"
import Main from "./components/Main"

import Medals from "./routes/Medals"
import Teams from "./routes/Teams"

import GlobalStyle from "./globalStyles"

function App() {
  return (
    <Router>
      <GlobalStyle />
      <Header />
      <Main>
        <Routes>
          <Route path="/:team" element={<Teams />} />
          <Route path="/" element={<Medals />} />
        </Routes>
      </Main>
      <Footer />
    </Router>
  )
}

export default App
```

Create the file `src/components/Header/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.header`
  height: 8rem;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`

export const Content = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  padding-left: calc((100vw - 98rem) / 2);
`

export const Logo = styled.img`
  height: 6rem;
`

export const Title = styled.h1`
  margin-left: 2rem;
  color: #444;
  text-shadow: 0px 4px 4px rgba(0, 0, 0, 0.25);
`

export const Back = styled.img`
  height: 8rem;
`
```

Change the file `src/components/Header/index.jsx`

```javascript
import React from "react"

import { Wrapper, Content, Logo, Title, Back } from "./styles"

const Header = () => {
  return (
    <Wrapper>
      <Content>
        <Logo src="https://olympics.com/en/images/static/beijing-images/header/b2022-logo.svg" />
        <Title>Medalhas Olimpiadas de Inverno 2022</Title>
      </Content>
      <Back src="https://olympics.com/images/static/beijing-images/header/b2022-mountains-right-v2.svg" />
    </Wrapper>
  )
}

export default Header
```

Create the file `src/components/Footer/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.footer`
  height: 8rem;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  background: linear-gradient(90deg, #e8edf5 0, #fff 100%);
`

export const Credits = styled.h1`
  text-align: center;
  color: #444;

  & a {
    color: #1c50a1 !important;

    &:hover {
      text-decoration: underline;
    }
  }
`
```

Change the file `src/components/Footer/index.jsx`

```javascript
import React from "react"

import { Wrapper, Credits } from "./styles"

const Footer = () => {
  return (
    <Wrapper>
      <Credits>
        Desenvolvido com amor por{" "}
        <a href="https://johnywalves.com.br/">Johny W. Alves</a>
      </Credits>
    </Wrapper>
  )
}

export default Footer
```

Create the file `src/components/Main/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.main`
  min-height: calc(100vh - 16rem);
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: center;
`
```

Change the file `src/components/Main/index.jsx`

```javascript
import React from "react"

import { Wrapper } from "./styles"

const Main = ({ children }) => {
  return <Wrapper>{children}</Wrapper>
}

export default Main
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000)

## Listing information (Medals)

Rename `src/routes/Medals.jsx` to `src/routes/Medals/index.jsx`

```javascript
import React from "react"

import Header from "./Header"
import Row from "./Row"

import { Wrapper } from "./styles"

const teams = [
  {
    team: "norway",
    description: "Norway",
    gold: 14,
    silver: 7,
    bronze: 8,
  },
  {
    team: "germany",
    description: "Germany",
    gold: 10,
    silver: 7,
    bronze: 5,
  },
  {
    team: "united-states-of-america",
    description: "United States of America",
    gold: 8,
    silver: 8,
    bronze: 5,
  },
  {
    team: "sweden",
    description: "Sweden",
    gold: 7,
    silver: 4,
    bronze: 4,
  },
  {
    team: "china",
    description: "People`s Republic of China",
    gold: 7,
    silver: 4,
    bronze: 2,
  },
]

const Medals = () => {
  return (
    <Wrapper>
      <Header />
      {teams.map((team) => (
        <Row key={team.team} {...team} />
      ))}
    </Wrapper>
  )
}

export default Medals
```

Create the file `src/routes/Medal/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.div`
  min-height: calc(100vh - 16rem);
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: center;
`
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000)

### Medal table header

Create the file `src/routes/Medal/Header/index.jsx`

```javascript
import React from "react"

import { Wrapper, Team, Medals, Gold, Silver, Bronze, Total } from "./styles"

const MedalsHeader = () => {
  return (
    <Wrapper>
      <Team>Time</Team>
      <Medals>
        <Gold />
        <Silver />
        <Bronze />
        <Total />
      </Medals>
    </Wrapper>
  )
}

export default MedalsHeader
```

Create the file `src/routes/Medal/Header/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.div`
  font-size: 2rem;
  font-weight: bold;
  display: flex;
  flex-direction: row;
  color: #fff;
  background-color: #444;
  height: 5rem;
  width: 100%;
  margin: 0 0 0.5rem;
  padding: 0 calc((100% - 88rem) / 2);
`

export const Team = styled.p`
  display: flex;
  align-items: center;
  height: 5rem;
  width: 50rem;
  margin-left: 18rem;
`

export const Medals = styled.div`
  display: flex;
  flex-direction: row;
`

export const Gold = styled.div`
  background-color: #fcc861;
  border-radius: 50%;
  height: 3rem;
  width: 3rem;
  margin: 1rem;
`

export const Silver = styled.div`
  background-color: #e5e5e5;
  border-radius: 50%;
  height: 3rem;
  width: 3rem;
  margin: 1rem;
`

export const Bronze = styled.div`
  background-color: #dcb386;
  border-radius: 50%;
  height: 3rem;
  width: 3rem;
  margin: 1rem;
`

export const Total = styled.div`
  background-color: #fff;
  border-radius: 50%;
  height: 3rem;
  width: 3rem;
  margin: 1rem;
`
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000)

### Medal table items

Create the file `src/routes/Medal/Row/index.jsx`

```javascript
import React from "react"
import { Link } from "react-router-dom"

import { Wrapper, Flag, Description, Medal } from "./styles"

const MedalsRow = ({ team, description, gold, silver, bronze }) => {
  return (
    <Wrapper>
      <Flag team={team} />
      <Description>
        <Link to={"/" + team}>{description}</Link>
      </Description>
      <Medal>{gold}</Medal>
      <Medal>{silver}</Medal>
      <Medal>{bronze}</Medal>
      <Medal>{gold + silver + bronze}</Medal>
    </Wrapper>
  )
}

export default MedalsRow
```

Create the file `src/routes/Medal/Row/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.div`
  height: 5rem;
  font-size: 2rem;
  display: flex;
  flex-direction: row;
  margin: 0.5rem 0;
`

export const Flag = styled.div`
  background-image: url(${({ team }) =>
    "https://www.countryflags.com/wp-content/uploads/" +
    team +
    "-flag-png-large.png"});
  background-position: center;
  background-size: contain;
  background-repeat: no-repeat;
  height: 5rem;
  width: 18rem;
`

export const Description = styled.p`
  display: flex;
  align-items: center;
  text-align: left;
  height: 5rem;
  width: 50rem;

  &:hover {
    text-decoration: underline;
  }
`

export const Medal = styled.p`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 5rem;
  width: 5rem;
`
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000)

### Links in the page header

Create the file `src/components/Header/index.js`

```javascript
import React from "react"
import { Link } from "react-router-dom"

import { Wrapper, Content, Logo, Title, Back } from "./styles"

const Header = () => {
  return (
    <Link to="/">
      <Wrapper>
        <Content>
          <Logo src="https://olympics.com/en/images/static/beijing-images/header/b2022-logo.svg" />
          <Title>Medalhas Olimpíadas de Inverno 2022</Title>
        </Content>
        <Back src="https://olympics.com/images/static/beijing-images/header/b2022-mountains-right-v2.svg" />
      </Wrapper>
    </Link>
  )
}

export default Header
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000)

## Listing information (Teams)

Let's list the details of each country according to the path provided

Rename `src/routes/Teams.jsx` to `src/routes/Teams/index.jsx` and change its content to add the list of countries, read the route and show the information accordingly

```javascript
import React, { useMemo } from "react"
import { useParams } from "react-router-dom"

import { Wrapper, Flag, Name, Description } from "./styles"

const teams = [
  {
    id: "norway",
    name: "Norway",
    description:
      "The Norwegian flag is a white-fimbriated blue Nordic cross on a red field. The used colors in the flag are blue, red, white. The proportion of the Norwegian flag is 8:11. The Flag of Norway was adopted in 1821. The first use of the current flag design was in 1821. The last change to the current Norwegian flag design was in 1899.",
  },
  {
    id: "germany",
    name: "Germany",
    description:
      "The German flag is a horizontal triband. The used colors in the flag are red, yellow, black. The proportion of the German flag is 3:5. The Flag of Germany was adopted in 1918. The first use of the current flag design was in 1848. The last change to the current German flag design was in 1949.",
  },
  {
    id: "united-states-of-america",
    name: "United States of America",
    description:
      "The United States flag – USA flag – American flag is a flag with thirteen horizontal stripes with 50 white stars in a blue field. The used colors in the flag are blue, red, white. The proportion of the United States flag – USA flag – American flag is 10:19. The Flag of the United States was adopted in 1960. The first use of the current flag design was in 1818. The last change to the current United States flag design was in 1960.",
  },
  {
    id: "sweden",
    name: "Sweden",
    description:
      "The Swedish flag is a one coloured field with a cross. The used colors in the flag are blue, yellow. The proportion of the Swedish flag is 5:8. The Flag of Sweden was adopted in 1906. The first use of the current flag design was in 1562. The last change to the current Swedish flag design was in 1906.",
  },
  {
    id: "china",
    name: "People`s Republic of China",
    description:
      "The Chinese flag is a solid flag with four small stars and one bigger star in the upper left corner. The used colors in the flag are red, yellow. The proportion of the Chinese flag is 2:3. The Flag of China was adopted in 1949. The first use of the current flag design was in 1949.",
  },
]

const Teams = () => {
  const { team } = useParams()

  const { id, name, description } = useMemo(() => {
    const current = teams.find(({ id: id_team }) => id_team === team)

    if (current) {
      return current
    }

    return { id: "", name: "", description: "" }
  }, [team])

  return (
    <Wrapper>
      <Name>{name}</Name>
      <Flag id={id} />
      <Description>{description}</Description>
    </Wrapper>
  )
}

export default Teams
```

Create the style file `src/routes/Teams/styles.js`

```javascript
import styled from "styled-components"

export const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 88rem;
  padding-top: 2rem;
`

export const Name = styled.h1`
  font-size: 3rem;
  margin: 1rem 0;
`

export const Flag = styled.div`
  background-image: url(${({ id }) =>
    "https://www.countryflags.com/wp-content/uploads/" +
    id +
    "-flag-png-large.png"});
  background-position: center;
  background-size: contain;
  background-repeat: no-repeat;
  height: 18rem;
  width: 30rem;
  margin: 1rem 0;
`

export const Description = styled.p`
  font-size: 2rem;
  margin: 2rem 0 0;
`
```

With the command `yarn start` we can see the result at [localhost:3000](http://localhost:3000)

## API

- Explanation of the `json-server` library;
- Explanation of the `concurrently` library;

```bash
yarn add json-server concurrently
# or
npm i json-server concurrently
```

Add the following to `package.json` under `scripts`

```javascript
// ...
  "scripts": {
    // ...
    "server": "npx json-server --watch db.json --port 8000",
    "dev": "concurrently \"yarn start\" \"yarn server\""
  }
// ...
```

Create the file `db.json` in the root, which will serve as our initial database

```javascript
{
    "medals": [
        {
            "team": "norway",
            "description": "Norway",
            "gold": 14,
            "silver": 7,
            "bronze": 8
        },
        {
            "team": "germany",
            "description": "Germany",
            "gold": 10,
            "silver": 7,
            "bronze": 5
        },
        {
            "team": "united-states-of-america",
            "description": "United States of America",
            "gold": 8,
            "silver": 8,
            "bronze": 5
        },
        {
            "team": "sweden",
            "description": "Sweden",
            "gold": 7,
            "silver": 4,
            "bronze": 4
        },
        {
            "team": "china",
            "description": "People`s Republic of China",
            "gold": 7,
            "silver": 4,
            "bronze": 2
        }
    ],
    "teams": [
        {
            "id": "norway",
            "name": "Norway",
            "description": "The Norwegian flag is a white-fimbriated blue Nordic cross on a red field. The used colors in the flag are blue, red, white. The proportion of the Norwegian flag is 8:11. The Flag of Norway was adopted in 1821. The first use of the current flag design was in 1821. The last change to the current Norwegian flag design was in 1899."
        },
        {
            "id": "germany",
            "name": "Germany",
            "description": "The German flag is a horizontal triband. The used colors in the flag are red, yellow, black. The proportion of the German flag is 3:5. The Flag of Germany was adopted in 1918. The first use of the current flag design was in 1848. The last change to the current German flag design was in 1949."
        },
        {
            "id": "united-states-of-america",
            "name": "United States of America",
            "description": "The United States flag – USA flag – American flag is a flag with thirteen horizontal stripes with 50 white stars in a blue field. The used colors in the flag are blue, red, white. The proportion of the United States flag – USA flag – American flag is 10:19. The Flag of the United States was adopted in 1960. The first use of the current flag design was in 1818. The last change to the current United States flag design was in 1960."
        },
        {
            "id": "sweden",
            "name": "Sweden",
            "description": "The Swedish flag is a one coloured field with a cross. The used colors in the flag are blue, yellow. The proportion of the Swedish flag is 5:8. The Flag of Sweden was adopted in 1906. The first use of the current flag design was in 1562. The last change to the current Swedish flag design was in 1906."
        },
        {
            "id": "china",
            "name": "People`s Republic of China",
            "description": "The Chinese flag is a solid flag with four small stars and one bigger star in the upper left corner. The used colors in the flag are red, yellow. The proportion of the Chinese flag is 2:3. The Flag of China was adopted in 1949. The first use of the current flag design was in 1949."
        }
    ]
}
```

Change `src/routes/Medals/index.jsx` to call the API and manage the states with the response

```javascript
import React, { useState, useEffect } from "react"

import Header from "./Header"
import Row from "./Row"

import { Wrapper } from "./styles"

const Medals = () => {
  const [medals, setMedals] = useState([])

  useEffect(() => {
    fetch("http://localhost:8000/medals")
      .then((response) => response.json())
      .then((data) => setMedals(data))
  }, [])

  return (
    <Wrapper>
      <Header />
      {medals.map((team) => (
        <Row key={team.team} {...team} />
      ))}
    </Wrapper>
  )
}

export default Medals
```

Change `routes/Teams/index.jsx` to call the API and manage the states with the response

```javascript
import React, { useState, useEffect } from "react"
import { useParams } from "react-router-dom"

import { Wrapper, Flag, Name, Description } from "./styles"

const Teams = () => {
  const { team } = useParams()

  const [current, setCurrent] = useState()

  useEffect(() => {
    fetch(`http://localhost:8000/teams?id=${team}`)
      .then((response) => response.json())
      .then((data) => data && data.length > 0 && setCurrent(data[0]))
  }, [team])

  if (!current) {
    return (
      <Wrapper>
        <Name>Time não encontrado</Name>
      </Wrapper>
    )
  }

  return (
    <Wrapper>
      <Name>{current.name}</Name>
      <Flag id={current.id} />
      <Description>{current.description}</Description>
    </Wrapper>
  )
}

export default Teams
```

With the command `yarn dev` we can see the result at [localhost:3000](http://localhost:3000)
