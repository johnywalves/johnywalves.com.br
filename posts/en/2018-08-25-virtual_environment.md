---
title: PipEnv and Virtual Environment
description: Creating a virtual environment to isolate dependencies in Python
date: 2018-08-25 15:00:00 -0300
tags:
  - Environment
  - Dependencies
---

To make it easier to manage the dependencies of a Python project, we can isolate an environment to run with a controlled version of Python and its packages
With a [Python Environment](../Ambiente_Python) set up, we can install the pipenv package, our virtual environment manager, and with it we can:

- Control the packages
- Isolate the execution
- Know the project's dependencies
- Make it easier to replicate the environment for production and development

Installing with **pip** from the [PyPi](https://pypi.org/) repository

```bash
pip install pipenv
```

## Managing the Virtual Environment

To create a virtual environment, using the installed version configured as the default Python

```bash
pipenv install
```

Or we can set a version with the `--python` option

```bash
pipenv --python 3.6
```

After installing, we can enter the virtual environment

```bash
pipenv shell
```

Now we can install a package in a way very similar to **pip**

```bash
pipenv install <nome do pacote>
```

With the previous command the system creates the **Pipfile** file in the current folder, which holds all the environment's settings, such as the Python version and the packages installed in it
We can "freeze" the package versions

```bash
pipenv lock
```

This generates the **Pipfile.lock** file with the package versions
To install an environment from one that is already configured, just run the command again in a folder containing the **Pipfile** and **Pipfile.lock**
In the following example we will use the flask package, which, even if installed in the machine's environment, needs to be in the _Virtual_ one, or only in the virtual one

```bash
pipenv install flask
```

## Program

With the _Flask_ library installed, just create an **app.py** file like this

```python
import os
from flask import Flask
app = Flask(__name__)

@app.route('/')
def hello_world():
    return 'Aeeee!!! Funciona'

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app.run(host='0.0.0.0', port=port)
```

## Running

To run the application in the virtual environment, we can call `flask run` from the shell

```bash
pipenv shell
```

Or run the application directly

```bash
pipenv run python app.py
```

## References

[Flask - Quickstart](http://flask.pocoo.org/docs/1.0/quickstart/)

[How to manage your Python projects with Pipenv](https://robots.thoughtbot.com/how-to-manage-your-python-projects-with-pipenv)
