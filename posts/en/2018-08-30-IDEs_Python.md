---
title: Python IDEs (Jupyter and Spyder)
description: Installing Jupyter and Spyder for Python development
date: 2018-08-30 13:32:48 -0300
tags:
  - Environment
  - Jupyter
  - Spyder
---

Development environments, or IDEs (Integrated Development Environment), are tools that help with development through syntax checking, command autocompletion, and automation to run and publish the project you're building
Remember that the mark of a true programmer is their IDE theme, always dark to avoid eye strain
A great option is [Microsoft Visual Code](https://code.visualstudio.com/), which has an integrated terminal and lots of plugins, but a dedicated environment is always a good choice, like **Jupyter** and **Spyder**, both with [IPython](https://ipython.org/) built in

### Jupyter Notebook

A notebook interface running right in the browser, easily installed with `pip` from **PyPI**

```bash
pip install jupyter
```

To run Jupyter and open the browser right away, the command must be run in your working folder

```bash
jupyter notebook
```

### Spyder

Another good option is Spyder, with a simple, dedicated interface that makes running code through IPython easier

```bash
pip install spyder
```

To open Spyder, just run the command

```bash
spyder3
```

To change the theme, go to `Tools > Preferences > Syntax coloring` and select in `Scheme` whichever one you like best; I recommend **Zenburn**

### Scripts

To run the `jupyter notebook` and `spyder 3` commands straight from the shell, Python's **Scripts** folder must be mapped in the system; if you don't remember the installation folder, you can look it up with this code in the Python shell

```python
import os
import sys
os.path.dirname(sys.executable)
```
