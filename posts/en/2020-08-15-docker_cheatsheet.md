---
title: Docker - Cheatsheet
description: Basic Docker Commands for Quick Reference
date: 2020-08-15 14:18:35 -0300
tags:
  - Docker
  - Container
  - Cheatsheet
---

Docker is a great tool for guaranteeing a uniform environment that handles platform dependencies for development, without needing to have lots of software installed. With Docker Compose we can manage several containers, always with the same definitions

## Docker

List the running containers

```bash
docker ps
```

Build a container from the `Dockerfile` in the current folder

```bash
docker build .
```

Run a command inside the container, in this case `ls` to list files or `bash` to get direct access to the container's terminal

```bash
docker exec -it <container_id_or_name> ls
```

Prevent a container from restarting even after it was stopped

```bash
docker update --restart=no <container_id_or_name>
```

Kill a container

```bash
docker kill <container_id_or_name>
```

Find out the local IP for the containers

```bash
ip addr show docker0
```

## Docker Compose

Pull the images from the internet, using the default `docker-compose.yml` file

```bash
docker-compose pull
```

Bring up/start the containers, running them in the background

```bash
docker-compose up -d
```

Bring down/stop the containers

```bash
docker-compose stop
```

Remove the containers

```bash
docker-compose down
```

Bring up/start the containers, using the `name-file.yml` file found in the directory where the command is run

```bash
docker-compose -f name-file.yml up -d
```
