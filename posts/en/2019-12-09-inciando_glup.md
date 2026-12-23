---
title: Getting Started with Gulp
description: Automating the Web development process with hot reloading and minify
date: 2019-12-09 11:03:00 -0300
tags:
  - HTML
  - CSS
  - Automation
---

Web development is simple to get started with. HTML + CSS are easy to pick up and can scale as if there were no end. To make the process easier there are several tools, and one of the easiest to start with is Gulp

## Installation

Install [NodeJS](https://nodejs.org/), then we can continue with npm or [Yarn](https://yarnpkg.com/), setting up an environment for Node development
To start a project and create the `package.json` with the wizard

```bash
yarn init
# or
npm init
```

Install the packages

```bash
yarn add gulp gulp-clean-css gulp-json-minify gulp-rename gulp-uglify browser-sync
# or
npm install gulp gulp-clean-css gulp-json-minify gulp-rename gulp-uglify browser-sync
```

## Gulpfile

Simple code to get started with `gulpfile.js`

```javascript
const gulp = require("gulp")
const cleanCSS = require("gulp-clean-css")
const jsonMinify = require("gulp-json-minify")
const rename = require("gulp-rename")
const uglify = require("gulp-uglify")

const browserSync = require("browser-sync").create()

// Minify JSON
function json() {
  return gulp
    .src(["./*.json", "!./*.min.json", "!./package*.json"])
    .pipe(jsonMinify())
    .pipe(
      rename({
        suffix: ".min",
      })
    )
    .pipe(gulp.dest("."))
    .pipe(browserSync.stream())
}

// Minify CSS
function css() {
  return gulp
    .src(["./*.css", "!./*.min.css"])
    .pipe(cleanCSS())
    .pipe(
      rename({
        suffix: ".min",
      })
    )
    .pipe(gulp.dest("."))
    .pipe(browserSync.stream())
}

// Minify JavaScript
function js() {
  return gulp
    .src(["./*.js", "!./*.min.js", "!./gulpfile.js"])
    .pipe(uglify())
    .pipe(
      rename({
        suffix: ".min",
      })
    )
    .pipe(gulp.dest("."))
    .pipe(browserSync.stream())
}

// Browser Sync
function dev() {
  browserSync.init({
    server: {
      baseDir: "./",
    },
  })

  gulp
    .watch(["./*.json", "!./*.min.json", "!./package*.json"])
    .on("change", json)
  gulp.watch(["./*.css", "!./*.min.css"]).on("change", css)
  gulp.watch(["./*.js", "!./*.min.js", "!./gulpfile.js"]).on("change", js)
  gulp.watch("./*.html").on("change", browserSync.reload)
}

exports.json = json
exports.css = css
exports.js = js
exports.default = gulp.parallel(json, css, js)
exports.dev = dev
```

## References

[Package Gulp - NPM](https://www.npmjs.com/package/gulp)
