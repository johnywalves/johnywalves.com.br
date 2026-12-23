---
title: Linux - Cheatsheet
description: Basic Linux Commands for Quick Reference
date: 2018-09-24 22:17:00 -0300
tags:
  - Linux
  - Bash
  - Shell
  - Cheatsheet
---

## Files and Directories

List folder contents

```bash
ls
```

Move or rename a file

```bash
mv <caminho de origem> <caminho de destino>
```

Delete a file

```bash
rm <nome do arquivo>
```

Delete a directory with its contents

```bash
rm -rf <nome do diretório>
```

Read the contents of a file

```bash
cat <nome do arquivo>
```

## Networks

Show the machine's IP

```bash
ip addr show
```

Show the system name on the network

```bash
hostname
```

Show the machine's own IP, usually **127.0.0.1**

```bash
hostname -i
```

Network connection information (Wi-fi, name, password...)

```bash
# List the connection files
cd /etc/NetworkManager/system-connections
# Show the contents of a connection file
cat  /etc/NetworkManager/system-connections/<nome da rede>.nmconnection
```

Clear the DNS cache

```bash
sudo systemd-resolve --flush-caches
```

## Understanding the Environment

Show the current folder

```bash
echo $PWD
```

Show where a command is installed

```bash
which <nome no comando>
```

List all installed programs

```bash
dpkg -l
```

## CRON

View the CRON contents

```bash
crontab -l
```

Edit the CRON contents

```bash
crontab -e
```

Run the @reload tasks

```bash
service cron reload
```

## Users and Access

List all users

```bash
getent passwd | cut -d \: -f1
```

Change the owner of a file

```bash
chown -R <usuário> <nome do diretório / nome do arquivo / * para todos os arquivos>
```

Grant access to a user

```bash
chmod <código do acesso> <usuário> <nome do diretório / nome do arquivo / * para todos os arquivos>
```

Grant access to a user recursively

```bash
chmod -R <código do acesso> <usuário> <nome do diretório / nome do arquivo / * para todos os arquivos>
```

Check the owner and access of files and directories

```bash
namei -l <nome do arquivo pu diretório>
```

## Processes

List running processes

```bash
ps -ef
```

## Services

List all services

```bash
systemctl
```

List all enabled services

```bash
systemctl list-unit-files | grep enable
```

Check the status of a service

```bash
systemctl status <application.service>
```

Restart a service

```bash
systemctl restart <application.service>
```
