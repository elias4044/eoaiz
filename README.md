<br>
<div align="center">
<img src="/server/public/assets/icon.svg" alt="Logo" width="100px"/>

# EOAIZ - Dynamic Discord Bot
[https://eoaiz.elias4044.com](https://eoaiz.elias4044.com)
</div>

  

<div  align="center">

  

![Discord.js](https://img.shields.io/badge/discord.js-v14.25-7289da?style=flat-square&logo=discord) ![Node.js](https://img.shields.io/badge/Node.js-≥18.0-339933?style=flat-square&logo=node.js) ![Firebase](https://img.shields.io/badge/Firebase-latest-FFCA28?style=flat-square&logo=firebase) ![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square) ![Status](https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square) ![Version](https://img.shields.io/badge/Version-0.5.0-blue?style=flat-square)

  

**A powerful, feature-rich Discord bot built during the Buildathon 2025 event** 🚀

  

[Features](#-features) • [Installation](#-installation) • [Usage](#-usage) • [Configuration](#%EF%B8%8F-configuration) • [Contributing](#-contributing)

  

</div>

  

---

## Get Started

1. Install the bot to your server: [Install](http://localhost:3000/add)

2. Start creating commands with the /create-command!

3. Login with your Discord account to access the dashboard for easier management: [Login](http://localhost:3000/login)


  

## ✨ Features

  

### 🎮 Dynamic Command System

- **Create Custom Commands** - Build server-specific custom commands with an intuitive modal interface

- **Advanced Conditions** - Set multiple conditions for commands including:

- Role requirements and restrictions

- Account age validation

- Server join time verification

- User cooldowns

- Reaction checks

- Time window restrictions

- Weekday limitations

- Bot restrictions

- Username filters

- Booster requirements

- And more!

- **Reward System** - Automatically award roles when commands are executed

  

### 🖱️ Interactive Command Runner

- **`/quickrun`** - Traditional text-based command execution - fast and simple

- **`/run`** - Dropdown menu for user friendly command execution

- **`/list`** - View all available custom commands on your server

  

### 🌐 Web Dashboard

- Full docker support

- Beautiful, responsive web interface

- User authentication with OAuth2

- Command management interface

- Server dashboard with statistics

- Real-time command creation and configuration

- Privacy policy and terms of service pages

  

### 🔐 Security Features

- JWT-based authentication

- Role-based access control

- Rate limiting on API and auth endpoints

- Input validation and sanitization

- Firebase integration for data persistence

- Secure token refresh mechanism

  

### 📊 Monitoring & Logging

- Structured logging with Pino

- HTTP request logging

- Error tracking and reporting

- Performance monitoring


---

  

## 🚀 Installation

  

### Prerequisites

- **Node.js** v18.0 or higher

- **npm** or **yarn**

- Discord bot token

- Firebase project credentials

- Web server configuration (optional)

  

### Setup Steps

  

1. **Clone the repository**

```bash

git clone https://github.com/elias4044/eoaiz.git

cd eoaiz

```

  

2. **Install dependencies**

```bash

npm install

```

  

3. **Create `.env` file**

```env

# Discord Bot Configuration

DISCORD_TOKEN=your_discord_bot_token_here

DISCORD_CLIENT_ID=your_discord_client_id_here

DISCORD_GUILD_ID=your_discord_guild_id_here

  

# Firebase Configuration

FIREBASE_API_KEY=your_firebase_api_key

FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com

FIREBASE_PROJECT_ID=your_project_id

FIREBASE_STORAGE_BUCKET=your_project.appspot.com

FIREBASE_MESSAGING_SENDER_ID=your_sender_id

FIREBASE_APP_ID=your_app_id

  

# Web Server Configuration

ENABLE_BOT=true

ENABLE_WEB_SERVER=true

PORT=3000

ORIGIN=http://localhost:3000

  

# Feature Flags

ENABLE_LOGGING=true

NODE_ENV=development

```

  

4. **Start the application**

```bash

npm start

```

  

The bot will connect to Discord and the web server will start on the configured port (default 5170).

  

---

  

## 💡 Usage

  

### Creating Custom Commands

  

Admins can create custom commands with:

  

```

/create-command

```

  

This opens an interactive modal where you can:

1. Set the command name

2. Add a description

3. Configure conditions

4. Set reward roles

5. Publish the command

  

### Running Commands

  

Users can execute custom commands in two ways:

  

**Option 1: Traditional Text Input**

```

/run [command_name]

```

  

**Option 2: Interactive Dropdown (Recommended)**

```

/quickrun

```

Then select from a beautiful dropdown menu!

  

### Viewing Available Commands

  

```

/list

```

  

---

  

## ⚙️ Configuration

  

### Environment Variables

  

| Variable | Required | Description |

|----------|----------|-------------|

|  `DISCORD_TOKEN`  | ✅ | Your Discord bot token |

|  `DISCORD_CLIENT_ID`  | ✅ | Discord application ID |

|  `DISCORD_GUILD_ID`  | ✅ | Default guild/server ID |

|  `FIREBASE_*`  | ✅ | Firebase project credentials |

|  `ENABLE_BOT`  | ❌ | Enable Discord bot (default: true) |

|  `ENABLE_WEB_SERVER`  | ❌ | Enable web dashboard (default: true) |

|  `PORT`  | ❌ | Web server port (default: 5170) |

|  `ORIGIN`  | ❌ | CORS origin for web requests |

  

### Rate Limiting

  

The application includes configurable rate limiting:

- **Global Limiter** - 500 requests per 2 minutes

- **API Limiter** - 250 requests per 2 minutes

- **Auth Limiter** - 5 login attempts per 1 minutes

- **Commands Limiter** - 30 commands per 2 minutes

  

---

  

## 📁 Project Structure

  

```

eoaiz/

├── bot/ # Discord bot code

│ ├── commands/ # Slash commands

│ │ ├── createCommand.js # Command creation interface

│ │ ├── listCommands.js # List all commands

│ │ ├── ping.js # Ping command

│ │ ├── run.js # Execute custom command

│ │ └── quickrun.js # Dropdown menu runner

│ ├── components/ # UI component library

│ │ └── components.js # Reusable embeds, buttons, menus

│ ├── conditions/ # Command condition system

│ │ └── evaluator.js # Condition evaluation logic

│ ├── functions/ # Bot utilities

│ │ └── commands.js # Command database functions

│ ├── commandHandler.js # Main command handler

│ └── commandRegistrar.js # Command registration

├── server/ # Express web server

│ ├── main.js # Server setup

│ ├── middleware/ # Express middleware

│ │ ├── authServer.js # Server authentication

│ │ ├── authUser.js # User authentication

│ │ ├── rateLimiter.js # Rate limiting

│ │ ├── refreshToken.js # JWT refresh logic

│ │ └── validation.js # Input validation

│ ├── routes/ # API endpoints

│ │ ├── auth.js # Auth routes

│ │ ├── commands.js # Command API routes

│ │ ├── servers.js # Server data routes

│ │ ├── user.js # User profile routes

│ │ └── index.js # Route aggregation

│ └── public/ # Web dashboard

│ ├── index.html # Main dashboard

│ ├── login/ # Login page

│ ├── add/ # Command creation page

│ ├── dashboard/ # Server dashboard

│ ├── css/ # Stylesheets

│ ├── js/ # Client-side scripts

│ └── assets/ # Icons and images

├── lib/ # Shared utilities

│ ├── config.js # Configuration loader

│ ├── firebase.js # Firebase initialization

│ ├── jwt.js # JWT utilities

│ └── logger.js # Logging setup

├── index.js # Application entry point

├── package.json # Dependencies

└── README.md # This file

```

  

---

  

## 🛠️ Development

  

### Debugging

  

The application uses Pino for structured logging. View logs with:

```bash

npm start

```

  

For pretty-printed logs in development:

```bash

NODE_ENV=development npm start

```

  

### Command Conditions Schema

  

View the condition schema at `/server/public/conditions/schema.json`

  

### Testing

  

```bash

npm test

```

  

---

  

## 📦 Dependencies

  

### Core

- **discord.js** v14.25 - Discord API wrapper

- **express** v5.2 - Web framework

- **firebase** v12.6 - Database and auth

- **firebase-admin** v13.6 - Firebase admin SDK

  

### Utilities

- **jsonwebtoken** v9.0 - JWT authentication

- **cors** v2.8 - Cross-origin requests

- **cookie-parser** v1.4 - Cookie handling

- **express-rate-limit** v8.2 - Rate limiting

- **express-validator** v7.3 - Input validation

- **pino** v10.1 - Logging

- **dotenv** v17.2 - Environment variables

  

---

  

## 🔐 Security

  

- ✅ JWT token-based authentication

- ✅ CORS protection

- ✅ Rate limiting on all endpoints

- ✅ Input validation and sanitization

- ✅ Environment-based configuration

- ✅ Role-based access control

- ✅ Secure token refresh mechanism

- ✅ Admin-only command creation

  

---

  

## 📝 License

  

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

  

---

  

## 👥 Authors

  

- **Elias** - Bot architecture and command system, web based interface, backend, server architecture & legal.

- **Faiz**

- **OG** - Invented the name for the bot.

  

Built for the **Buildathon 2025 December** event 🎉


---

  

## 🤝 Contributing

  

Contributions are welcome! Please feel free to submit a Pull Request.

  

### Development Workflow

  

1. Fork the repository

2. Create your feature branch (`git checkout -b feature/AmazingFeature`)

3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)

4. Push to the branch (`git push origin feature/AmazingFeature`)

5. Open a Pull Request

  

---

  

## ❓ Support

  

For issues and feature requests, please use the [GitHub Issues](https://github.com/elias4044/eoaiz/issues) page

For support or questions, please use the [GitHub Issues](https://github.com/elias4044/eoaiz/issues) page or contact us at: [elias4044@pm.me](mailto:elias4044@pm.me) or [support@elias4044.com](mailto:support@elias4044.com)

  



  

---

  

<div  align="center">

  

Made with ❤️ during Buildathon December 2025

  

⭐ If you found this helpful, please consider giving it a star!

  

</div>
