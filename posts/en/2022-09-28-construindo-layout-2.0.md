---
title: Building layout 2.0, rebuilding this page
description: Documenting the process and discoveries while rebuilding the layout of this beautiful page
date: 2022-09-28 21:07:54 -0300
tags:
  - Designer
  - Colors
  - Environment
---

A developer with a full-time job doesn't need a portfolio. Recruiters usually use LinkedIn to find professionals, a good profile there is more practical, and companies tend to have their own internal process

I love development, I really enjoy learning and trying new things, and to document part of that process for future reference and share what I learn, I have a personal page

## Context

I was tired of the old interface, generated in the Gatsby course by [William Justen](https://willianjusten.com.br/) (in Portuguese)

![Website interface with listings of three articles and three projects](/figures/layout_old.jpg "Old interface")

I decided it was time to embrace something more exotic, less restrained and concise. Following some advice from [Josh Comeau](https://www.joshwcomeau.com/) described in the ebook "Building an effective dev portfolio", I started my process

## Getting started

To begin, I recognized my limitation in creating an attractive design, so I hired a designer through Workana to give me some ideas and make up for it. The designer, [Rodrigo Fialho](https://www.workana.com/freelancer/17653ac19b78d52f0e33c7950cab1bbb), with the guideline of keeping the color <span style="background-color: var(--highlight);" class="text-color">#e0138c</span>, came up with the following interface:

![Solution of the challenge with the word "pagos"](/figures/layout_design.png "Freelancer's interface")

He also recommended using Parallax for the shapes, which I solved with the [React Scroll Parallax](https://www.npmjs.com/package/react-scroll-parallax) library

As recommended by Josh, to bring something creative to the profile, I worked with the screen _scroll_ and made an animation reacting to the bar going down

![Man in shades of gray looking up](/figures/layout_react.jpg "Reacting to the scrollbar going down")

To produce the graphics I used prior knowledge of Inkscape, gained while producing the comic strips, and several tutorials from [Logos By Nick on YouTube](https://www.youtube.com/c/LogosByNick)

![Inkscape software with an open triangle vector](/figures/layout_inkscape.png "Creating in Inkscape")

I got carried away with the triangles, changing the more rounded shapes into compositions of triangles

![Skills area with a background of many triangles](/figures/layout_triangles.jpg "Portfolio decorated with triangles")

In love with the triangles and the recommended colors <span style="background-color: #e0138c;" class="text-color">#e0138c</span>, <span style="background-color: #8857c3;" class="text-color">#8857c3</span> and <span style="background-color: #44b5ef;" class="text-color light">#44b5ef</span>, the neon effect showed up during the experimentation, opening the possibility of going a bit wilder in the projects area

## Projects

Looking for references, I found on [Achraf El Gassab's Behance](https://www.behance.net/gallery/109550375/foodly-food-web-page) a design for a food service page, with a delicious layout (pun intended):

![Image with several dishes over a semi-transparent glass-effect background](/figures/layout_food.jpg "Recipe website layout")

Inspired by it, I organized the projects in a similar way. Unfortunately pages make more sense represented as rectangles, unlike dishes. The blur effect simulating glass is gorgeous, noted for future use 😉

Exploring shapes and colors, I remembered a game that parodies this theme, [Far Cry 3 - Blood Dragon](https://store.steampowered.com/app/233270/Far_Cry_3__Blood_Dragon/), which has a beautiful background, this beauty here:

![Skills area with a background of many triangles](/figures/layout_blood_dragon.jpg "Far Cry 3 Blood Dragon background")

Considering that the page must work well in both light and dark themes, I added blur and transparency to the background image, with this result:

![Neon horizon with mountains in the background](/figures/layout_horizont.jpg "Page background in light and dark themes")

Bringing back the [Neon Letters](/web/neonletters.html) experiment, to create a neon sign with white text and several shadows, I made the page description. The background felt a bit empty, so going back to [Logos By Nick](https://www.youtube.com/c/LogosByNick) I found tutorials on how to make a series of lines to get a fluid effect, using the wavy pencil with high smoothing and path interpolation (_paths_), which went really well with the sign

![Lamp with several lines in the background with fluid effects](/figures/layout_letters.jpg "Neon sign with fluid background")

## Updating Gatsby

_This part is more technical, if you are only interested in design you can skip to **Articles and Comic Strips Listing** without missing anything_

Using the [yarn upgrade-interactive](https://classic.yarnpkg.com/lang/en/docs/cli/upgrade-interactive/) tool I selected all the newest versions. This can cause a lot of problems, so only do it when you're ready to deal with them

The old version of the site used `3.1.2` and I decided to update to `4.22.0`, the newest version. Among the new features is a tool to build the `<head>` without needing a library like `gastby-helmet`, previously used

### Gatsby Head

In the previous version I used the [react-helmet](https://github.com/nfl/react-helmet) library. The novelty is that the `link`, `meta`, `style`, `title`, `base`, `script`, and `noscript` tags, when used, are inserted into the `<head>` as described in the [Gatsby Head](https://www.gatsbyjs.com/docs/reference/built-in-components/gatsby-head/) documentation

I incorporated the SEO settings guided by the [Adding an SEO Component](https://www.gatsbyjs.com/docs/how-to/adding-common-features/adding-seo-component/) documentation, to improve search results on Google Search and generate cards with a _thumbnail_ and description when the link is shared

![Man in shades of gray crouching looking forward](/figures/layout_thumbnail.jpg "Reacting to the scrollbar going down")

It worked for all the social networks I tested, except WhatsApp. I'll sort that out in the future, or if you know what's missing, please comment or get in touch through some social network

### React Version

After some problems generating the production build, I found a conflict with the latest version of `react` and `react-dom`, solved by downgrading from the latest `18.2.0` to the previous major, `17.0.2`

## Google Lighthouse

The Google Lighthouse report pointed out some accessibility problems, solved with these adjustments:

- Increased font size and contrast between the letters and the background;
- Added a description to the `alt` attribute of the images;
- Added the `arial-label` attribute with a description to the links that only contain images.

For best practices these adjustments were needed:

- Respect the order of the `h1`, `h2`, `h3`, `h4` and `h5` headings;
- In `ul` lists the children must be `li` items, some links were wrapping the items.

For SEO, some more metadata was applied, based on the article [HTML Started](/html-started/)

After these changes I got the expected result, 100 points in every category

![Lamp with several lines in the background with fluid effects](/figures/layout_lighthouse.png "Neon sign with fluid background")

Seeing these confetti warms my heart

## Articles and Comic Strips Listing

The old version of the articles listing had a certain charm for being simple, the article images and the list of tags send a clear message

![List of articles with a sidebar with a small photo and links](/figures/layout_old_list.jpg "Old articles list")

Keeping the listing simple and bringing in the gray and magenta overlay that characterizes this new interface, I added a grayscale filter to the images, so they get saturated colors when the mouse hovers over them. To give the tags more of a label experience, I put a hole and a metal ring in them to thread the string through

I also added a picture of me with a serious-then-smiling animation, on a triangle background to get the modern effect of the home page

But the best part was adding the category links, to help when exploring the articles on the right side

![List of articles with a top bar with links and a big photo inside a triangle](/figures/layout_new_list.jpg "New articles list")

For me, it didn't make sense to use a picture of myself alongside the characters on the comic strips page, so I created a version of myself in the same style as theirs

![Comic strip character smiling with a beard and a wine-colored t-shirt](/figures/layout_character.png "Comic strip character smiling")

## Footer

The old version had two sidebars, which on mobile turned into a header and a footer. They were very simple, with links to the pages and social networks. For the new version I used the lessons learned about GIMP, the neon effect and some filters to create this lovely image. Wearing a leather jacket would have made more sense for the image...

![Photo of someone in half profile with a raised collar and sunglasses](/figures/layout_rodape.jpg "Footer image")

To finish, I added the social network links and the RSS links

## Conclusion

The exercise was a lot of fun, except for making the pages responsive and running many tests. I exercised my HTML and CSS skills a lot, along with image editing software (GIMP) and vector software (Inkscape), and gained more experience with Gatsby and GraphQL.
