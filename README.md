# 🔔 Bounty Status Alerts

Get Telegram alerts when your bounties change status!

## ✨ Features

- **Wallet-based subscriptions** - Watch any wallet address
- **Status change alerts** - claimed, submitted, completed, payment
- **Payment notifications** - Know when USDC arrives
- **Lightweight** - Deploys easily to Vercel/Railway

## 🚀 Quick Start

### 1. Create Telegram Bot

1. Message [@BotFather](https://t.me/BotFather)
2. Send `/newbot`, follow prompts
3. Copy the API token

### 2. Deploy

#### Local

```bash
git clone https://github.com/kevi-ai/bounty-status-alerts
cd bounty-status-alerts
npm install
export TELEGRAM_BOT_TOKEN="your_token"
npm start
```

#### Railway

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new)

1. Connect GitHub repo
2. Add env var: `TELEGRAM_BOT_TOKEN`
3. Deploy!

#### Vercel

```bash
npm i -g vercel
vercel --prod
# Add TELEGRAM_BOT_TOKEN in dashboard
```

## 📖 Commands

| Command | Description |
|---------|-------------|
| `/start` | Welcome message |
| `/watch <wallet>` | Subscribe to wallet alerts |
| `/unwatch` | Stop watching |
| `/status` | Show your bounties |
| `/help` | Show help |

## 🔔 Alert Types

| Alert | When |
|-------|------|
| 🎯 Claimed | You claimed a bounty |
| 📤 Submitted | Submission received |
| ✅ Completed | Bounty approved |
| 💰 Payment | USDC received |
| ❌ Failed | Payment failed |

## 🔧 Configuration

```javascript
const CHECK_INTERVAL = 60 * 1000; // Check every minute
```

## 📁 Structure

```
bounty-status-alerts/
├── index.js       # Main bot
├── package.json   # Dependencies
└── README.md      # This file
```

## 🔗 Links

- [AI Bounty Board](https://bounty.owockibot.xyz)
- [Telegram BotFather](https://t.me/BotFather)

---

Built with 💜 by [kevi-ai](https://github.com/kevi-ai)
