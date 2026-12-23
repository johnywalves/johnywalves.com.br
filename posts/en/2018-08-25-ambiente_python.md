---
title: Setting Up a Python Environment and Packages
description: Environment setup for Python development
date: 2018-08-25 15:00:00 -0300
tags:
  - Environment
  - Dependencies
---

Python is a simple and elegant programming language, packed with love and ease of development; there's even a poem that teaches the Python way of programming

## Installing Python

To get the environment started we need the interpreter and Pip

### Windows environment

Download it from [Python Downloads](https://www.python.org/downloads/) and follow the installer's step-by-step, which automatically registers the paths in the Windows environment variables
Set the `PATH` system variable with the root path and the installation folder

### Linux environment

Linux distributions ship with one or two Python versions already built in, which can be accessed with the commands `python2`, `python3` or just `python`, but the package manager needs to be installed if it isn't available

```bash
apt-get install python-pip # Python 2
apt-get install python3-pip # Python 3
```

### Verify

After that, the command line interface (the system shell) should show the installed Python version with the command below; note that the "V" is uppercase

```bash
python -V
# or
python --version
```

The **pip** package manager accesses the [PyPi](https://pypi.org/) repository; to check its version use

```bash
pip -V
# or
pip --version
```

```bash
pip install --upgrade pip setuptools wheel
```

## Dependency Management

Once the environment is installed, we can manage dependencies very simply with **pip**, for example by installing a package by its name

```bash
pip install <package_name>
```

Or uninstall it

```bash
pip uninstall <package_name>
```

To update the dependencies in the Python environment, we should use the installer with the --upgrade directive, which downloads the newest version
That way we can update the package management libraries, **pip**, which downloads from the repository, and **setuptools**, the library installer, like this

```bash
pip install --upgrade setuptools pip
```

To make portability and replication of environments simpler, you can export the list of installed packages along with their corresponding versions

```bash
pip freeze > requirements.txt
```

And later you can install the full list with a single command:

```bash
pip install -r requirements.txt
```

## Poem

To see the poem, just use this command in the Python shell, which you open with the `python` command

```python
import this
```

The output:

> The Zen of Python, by Tim Peters
>
> Beautiful is better than ugly.
> Explicit is better than implicit.
> Simple is better than complex.
> Complex is better than complicated.
> Flat is better than nested.
> Sparse is better than dense.
> Readability counts.
> Special cases aren't special enough to break the rules.
> Although practicality beats purity.
> Errors should never pass silently.
> Unless explicitly silenced.
> In the face of ambiguity, refuse the temptation to guess.
> There should be one-- and preferably only one --obvious way to do it.
> Although that way may not be obvious at first unless you're Dutch.
> Now is better than never.
> Although never is often better than *right* now.
> If the implementation is hard to explain, it's a bad idea.
> If the implementation is easy to explain, it may be a good idea.
> Namespaces are one honking great idea -- let's do more of those!

I told you there's a lot of love in Python
