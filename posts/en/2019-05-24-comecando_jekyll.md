---
title: Installing and Getting Started with Jekyll
description: Generating static pages with Jekyll and Markdown
date: 2019-05-24 19:52:13 -0300
tags:
  - Web
  - CMS
---

The Internet, as Isaac Asimov described it before it was created, is a great library where everyone can access and contribute, with a CMS (Content Management System)

## Installation

Install Ruby + DevKit
Check the Ruby installation with `ruby -v` and the Gem installation with `gem -v`
Use Gem to install the Ruby libraries

```bash
gem install jekyll bundler
```

## Project initialization

Generate the Gemfile, with the Ruby execution information

```bash
bundle init
```

Added at the end of the Gemfile

```bash
gem "jekyll"

# Windows does not include zoneinfo files, so bundle the tzinfo-data gem
gem "tzinfo-data", platforms: [:mingw, :mswin, :x64_mingw, :jruby]
# Performance-booster for watching directories on Windows
gem "wdm", "~> 0.1.0" if Gem.win_platform?
```

## Running and publishing

Run the command below to serve the site at [http://localhost:4000](http://localhost:4000)

```shell
bundle exec jekyll serve
```

To generate the static files to publish the project to production

```shell
bundle exec jekyll build
```

## Structure

The `_config.yml` file must be created in the project root. It holds the project settings, as in the example:

```yml
title: Project Title
permalink: ":slug"
exclude: ["node_modules", "gulpfile.js", "package.json", "yarn.lock"]
```

It has `title`, the project title, `permalink`, the address of the projects, and `exclude`, a list of the files that will be ignored when building the project
Any variable can be declared in this section and accessed

- **\_posts**: Markdown (MD) files with the posts' content
- **\_layouts**: HTML files with the structure of the layout views, with the content in the `{{ content }}` or `{{ content | markdownify }}` snippet
- **\_includes**: HTML files that can be used to add code snippets to pages, as in the example of adding footer.html: `{% include footer.html %}`

## Variables

Values must be declared in `_config.yml` or in the pages' **Front Matter**

### Front Matter

Pages must have the front matter at the top with the page information, which can be used to compose the pages

```yml
---
nome_variavel: valor_variavel
---
```

With the default variables `layout`, which layout will be used, from the **\_layouts** folder, `permalink`, the address to access the page, and `published`, whether the file will be made available in the project build

### Using variables

Variables can be used by writing the root + dot + variable name

- `site` Values contained in the `_config.yml` file
- `page` Values located in the front matter of the current page
- `layout` Values located in the front matter of the layout

Example to get and print the title value declared in the front matter as `title: Title` with `{% page.title %}`, which can be used in tags and directives

### Listing posts

Using foreach in the Liquid language, to get the front matter values of the files in the **\_posts** folder

```html
{% for post in site.posts %}
    <a href="{% post.slug %}">{% post.title %}</p>
{% endfor %}
```

The foreach can be used with any list, maybe to list the tags in the example: `tags: ["Fruits", "Pies", "Sweets"]`

### Conditional structure

```html
{%' if post.tipo == "ingredientes" %} {% elsif post.tipo == "receitas" %} {%
endif %}
```

## References

[Jekyll - Setup](https://jekyllrb.com/docs/step-by-step/01-setup/)

[Jekyll - Variables](https://jekyllrb.com/docs/variables/)
