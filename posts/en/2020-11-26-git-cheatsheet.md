---
title: Git - Cheatsheet
description: Commands for quick reference on the Git versioning tool
date: 2020-11-26 14:18:35 -0300
tags:
  - Cheatsheet
  - Versioning
---

Check that Git is installed, and which version, with `git --version`, and use `q` to exit routines like the change listing

## Basics

Start a new repository: run it in the project folder to generate the structure

```bash
git init
```

Clone a remote repository

```bash
git clone <remote repository URL>
```

List branches

```bash
git branch
```

Switch to a local branch

```bash
git checkout <branch name>
```

Create a branch from the current one and switch to it

```bash
git checkout <branch name> -b
```

Add files for a future commit

```bash
git add <file name or "." for all>
```

Commit: finalize the changes and record them in the Git database

```bash
git commit -m "<commit description>"
```

Update (Pull) the current branch from the linked remote; if there is no linked remote, or you want a different one, add the remote's alias

```bash
git pull
```

Send (Push) the current branch to the linked remote; if there is no linked remote, or you want a different one, add the remote's alias

```bash
git push
```

List available remote repositories

```bash
git remote -v
```

Add a remote repository

```bash
git remote add <repository alias> <repository URL>
```

Remove a remote

```bash
git remote rm <repository alias>
```

List the changes

```bash
git log
```
