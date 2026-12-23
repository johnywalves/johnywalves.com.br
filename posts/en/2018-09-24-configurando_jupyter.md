---
title: Configuring Jupyter for a Server
description: A few details on Jupyter for teamwork
date: 2018-09-24 22:17:00 -0300
tags:
  - Jupyter
  - Environment
---

To use the notebook on a server you need to change the configuration file, which can be generated with the command

```bash
jupyter notebook --generate-config
```

### External access

Uncomment and set the external IP, which can be a `*` for all access paths to the server

```python
c.NotebookApp.ip = '<External IP>'
```

### References

[Running a notebook server - Jupyter Notebook](https://jupyter-notebook.readthedocs.io/en/stable/public_server.html)
