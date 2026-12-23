---
title: Render Web Template with Python Flask
description: HTML template generation with Python Flask
date: 2018-12-11 16:22:15 -0200
tags:
  - Web
  - Flask
---

Delivering Web pages by rendering them as if they were static reduces the processing load on the client. The work runs on the server, where the database and other resources may live, and these may be available only in that environment

## Building the Template

Using [Jinja](http://jinja.pocoo.org/docs/2.10/templates/), a syntax and semantics template engine, we build an HTML document using delimiters for expressions `{{` and `}}` and flow control `{%` and `%}`
Inserting a value directly in the body of the file

```html
<!DOCTYPE html>
<h1>Hello {{ nome }}</h1>
```

With **if** we change the flow of pieces of code

```html
<!DOCTYPE html>
{% if nome %}
<h1>Hello {{ nome }}!</h1>
{% else %}
<h1>Hello, World!</h1>
{% endif %}
```

or with a ternary if, following the **Python** pattern

```html
<!DOCTYPE html>
<h1>Hello, {{ nome if nome else 'World'}}!</h1>
```

By iterating over a list of objects, saving it in the **template** folder with the name **lista.html**

```html
<!DOCTYPE html>
<ul id="navigation">
  {% for item in navigation %}
  <li><a href="{{ item.href }}">{{ item.caption }}</a></li>
  {% endfor %}
</ul>
```

Using a base template, saving it in the **template** folder with the name **base.html**

```html
<!doctype html>
  <h1>{% block titulo %}{% endblock %}</h1>

  <div class="wrapper">
    {% block corpo %}{% endblock %}
  </div
```

The block definitions `{% block titulo %}` and `{% block corpo %}` can be filled in by any page that extends the base document, let's do that in **lista.html**

```html
{% extends 'base.html' %} {% block titulo %} Página Teste {% endblock %} {%
block corpo %}
<ul id="navigation">
  {% for item in navigation %}
  <li><a href="{{ item.href }}">{{ item.caption }}</a></li>
  {% endfor %}
</ul>
{% endblock %}
```

The file structure should look like this:

```html
/app.py /templates /hello.html /lista.html /base.html
```

## Setup

Install it with the package manager, I recommend using a [Virtual Environment](/Virtual_Environment)

```bash
pip install flask
```

Starting the **app.py** file with the flask declaration

```python
from flask import Flask
app = Flask(__name__)
```

## Rendering

Adding to the **app.py** file the route option to listen to the **/hello/** path with and without parameters

```python
from flask import render_template

@app.route('/hello/')
@app.route('/hello/<param>')
def hello(param=None):
    return render_template('hello.html', nome=param)
```

Also adding to the **app.py** file the **/lista/** route, passing the navigation list as a fixed value for illustration

```python
from flask import render_template

@app.route('/lista/')
def lista():
    list = [
        {"href":"#1", "caption":"primeiro"},
        {"href":"#2", "caption":"segundo"}
    ]
    return render_template('lista.html', navigation=list)
```

## Static Files

Style sheets don't usually vary while the system runs, so there is no need to render them
To serve them we must add them to the **static** folder at the root of the project

```html
/app.py /templates /static /style.css
```

And add the snippet to the HTML page

```html
<link rel="stylesheet" href="{{ url_for('static', filename='style.css') }}" />
```

or directly in the interpreter, which gives the path _/static/style.css_, but this way it is necessary to define a context as in the example below

```python
from flask import url_for
app.config['SERVER_NAME'] = "127.0.0.1:5000"

with app.app_context():
  url_for('static', filename='style.css')
```

## Favicon

To add the _favicon.ico_ to the page, just put the file in the **static** folder and add the snippet to the HTML text

```html
<link
  rel="shortcut icon"
  href="{{ url_for('static', filename='favicon.ico') }}"
/>
```

## Running

If the flask package is installed and the file is named **app.py**, just run the command below, or run `python <file name>` for another file name

```bash
flask run
```

A message in the shell shows that the site is available at [localhost:5000](localhost:5000), open these addresses to see the results

- [localhost:5000/hello](localhost:5000/hello)
- [localhost:5000/hello/Teste](localhost:5000/hello/Teste)
- [localhost:5000/lista](localhost:5000/lista)

### References

[Flask - Quickstart](http://flask.pocoo.org/docs/1.0/quickstart/)

[Flask - Templates](http://flask.pocoo.org/docs/1.0/tutorial/templates/)

[Flask - Static Files](http://flask.pocoo.org/docs/1.0/tutorial/static/)

[Jinja - Template Designer Documentation](http://jinja.pocoo.org/docs/2.10/templates/)
