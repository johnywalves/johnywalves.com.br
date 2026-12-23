---
title: Home Server - Centralize your data and applications with ease
description: Discover the adventures and challenges of setting up a home server
date: 2025-05-01 11:37:32 -0300
tags:
  - Server
  - Games
  - Linux
---

One of my favorite movies is _Groundhog Day_ (O Feitiço do Tempo in Brazil). When I realized it wasn't available on any of the streaming services I subscribe to, I decided to look for alternatives to watch it on TV. That search led me down a rabbit hole with no way back — full of freedom and possibilities

**The solution: Home Server**

I found out I could create **my own local content provider**, accessing all the services I already know, but with **total control**

Following a few simple steps, I turned an old computer (13 years old!) into a complete media center. Now I can:

- Watch my favorite movies and series
- Listen to music
- Play Minecraft with my daughter
- Access all my files

All from any device on the local network

It was a game changer — and it all started with the wish to rewatch a classic.

## Ubuntu

I chose **Ubuntu Server 22.04 LTS** as the operating system, mainly because of:

- My previous familiarity with the distribution
- The vast documentation available for support
- Compatibility with my hardware requirements

<details>
  <summary>Installation and setup details</summary>

**Installation process**

I downloaded the ISO straight from the official website: ubuntu.com/download/alternative-downloads

- I created a bootable USB drive using **Rufus** (on Windows)
- I ran the standard installation

**Essential post-installation settings**

- Fixed IP: I assigned a static address to make permanent access on the local network easier
- DNS servers: I configured them manually to ensure proper name resolution

</details>

## JellyFin - My media center

After evaluating several tools, I chose **Jellyfin** as my media server solution for the following reasons:

- Intuitive and easy-to-use interface
- Excellent search and metadata organization (posters, synopses, cast)
- Cross-platform (accessible from many devices)

After the setup and library creation process, all you need to do is add a file to the configured folder to access it everywhere

<details>
  <summary>Installation and setup details</summary>

**Basic installation**

Following the official instructions available at: [jellyfin.org/downloads/server](https://jellyfin.org/downloads/server)

Accessible through the browser at:
`http://<ip-do-servidor>:8096/web/#/dashboard/libraries`

**Configuration**

To improve the experience, I adopted the following structure:

- **Movies**: Just put them in the folder with the original title
- **Series**: Folders named after the series and files with the episode indications. Example: `S<season number>E<episode number>`
- **Music**: Folders must follow the structure `<Artist name>\<Album name>\<files named after the song>`
- **Other files**: Free organization (no metadata needed)

**Device compatibility**

Tested and working on:

- ✅ Web browsers
- ✅ Android/iOS (official apps)
- ✅ Amazon FireTV
- ✅ LG SmartHub
- ✅ Samsung Tizen ([requires manual installation](https://github.com/Georift/install-jellyfin-tizen))

</details>

## Minecraft Bedrock - My Minecraft server

My daughter is very active, loves to play, swim and run, and when we're at home she always asks us to play Minecraft together. We used to create a new server every time we played

I decided to use the local server for this activity. When we play together we explore mines and forests, and when we're apart we focus on a few tasks: I take care of the farm and of expanding the roads to connect villages and interesting spots, while she manages the cows, chickens and bees, creating special rooms in our fortress

![Farm with cows, wheat and pumpkin](/figures/minecraft_farm.jpg "Minecraft game screen showing a plantation and some cows")

One memorable moment was when, busy with other tasks, I went to see what my daughter was doing in the game and found her with **36 chickens** – and the server still held up! It was a fun and unforgettable moment.

<details>
  <summary>Installation and setup details</summary>

The server files can be downloaded at: https://www.minecraft.net/en-us/download/server/bedrock

After unzipping, follow the steps below to set up the service with automatic restart:

1. Create the service file with the command:

```bash
sudo nano /etc/systemd/system/minecraft_server.service
```

1. Paste the following configuration into the file (adjust the paths as needed):

```bash
[Unit]
Description=Minecraft Bedrock Server
Wants=network.target

[Service]
KillMode=none
SuccessExitStatus=0 1
WorkingDirectory=<endereço pasta servidor>
ExecStart=<endereço pasta servidor>/bedrock_server LD_LIBRARY_PATH=. ./bedrock_server >/dev/null 2>&1 &
Restart=on-failure
RestartSec=10
KillMode=process

[Install]
WantedBy=multi-user.target
```

1. Enable and start the service with:

```bash
sudo systemctl enable minecraft_server.service
```

1. To connect to the server:

- **PC/Mobile**: Just type the local IP.
- **Consoles**: Follow the additional steps at [BedrockConnect](https://github.com/Pugmatt/BedrockConnect).

</details>

## Samba - My file storage

With the servers running, it got annoying to keep plugging and unplugging the external HD just to add videos to Jellyfin. I decided to make my life easier: **I shared the necessary folders using Samba!**

Now I just drop the files into the shared folder and, within **two minutes**, they're available on any screen, with metadata properly loaded. No cables, no waiting, no stress.

<details>
  <summary>Installation and setup details</summary>

1. Install Samba (if it isn't installed yet):

```bash
sudo apt install samba
```

1. Configure the share by editing the `/etc/samba/smb.conf` file:

```ini
[JellyfinMedia]
   path = /caminho/da/sua/pasta
   browseable = yes
   read only = no
   guest ok = no
   valid users = seu_usuario
```

1. Restart Samba to apply the changes:

```bash
sudo systemctl restart smbd
```

1. Allow Samba through the firewall:

```bash
ufw allow samba
```

1. Add your user to Samba:

```bash
sudo smbpasswd -a seu_usuario
```

Done! Now you can access the folder from any device on the network and add files directly, without having to transfer them manually.

**On Windows**

On Windows 10 or earlier versions you need to enable the Windows "SMB 1.0/CIFS" sharing feature. After that, it's easily accessible through Windows Explorer by typing `\\<server ip>` in the address bar and entering the user created in Samba!

</details>

## The future of the Home Server: Next steps

I'm exploring two interesting possibilities to expand my server's features:

**Cloud sync**

- Integrate services like Google Drive or OneDrive to access my files even when I'm away from home
- This would ensure automatic backup and remote availability without depending exclusively on local storage

**Custom AI for automation**

- Train a ChatGPT-style model to act as a personal assistant
- Goal: automate tasks in my routine (personal and professional), such as calendar organization, file management or even smart replies to emails

If the tests are promising, I may share the technical details and practical results of these implementations
