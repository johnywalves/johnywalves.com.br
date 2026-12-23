---
title: Requests Python
description: Making HTTP requests with Python
date: 2020-06-10 20:30:23 -0300
tags:
  - Requests
  - HTTP
---

We can make HTTP requests to automate testing processes

## Installation

Install the **requests** package from PyPi with the command

```bash
pip install requests
```

## Making requests

We can import the HTTP methods

```python
from requests import put, get, post, delete
```

Using the verbs

```python
r = get("https://www.google.com/")
```

We can read the content as text

```python
r.text
```

Or convert it to JSON, when possible

```python
r.json()
```

## References

[Requests: HTTP for Humans](https://requests.readthedocs.io/en/master/)
