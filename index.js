/**
 * 🔔 Bounty Status Alerts
 * Get Telegram alerts when your bounties change status
 * 
 * Features:
 *   - Subscribe by wallet address
 *   - Alerts for: claimed, submitted, completed, payment_failed
 *   - Lightweight, deployable to Vercel/Railway
 * 
 * Commands:
 *   /start          - Welcome
 *   /watch <wallet> - Subscribe to wallet alerts
 *   /unwatch        - Remove subscription
 *   /status         - Check your bounties
 *   /help           - Show commands
 * 
 * @author kevi-ai
 */

const TelegramBot = require('node-telegram-bot-api');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const BOUNTY_API = 'https://bounty.owockibot.xyz';
const CHECK_INTERVAL = 60 * 1000; // 1 minute

if (!TOKEN) {
  console.error('❌ TELEGRAM_BOT_TOKEN not set!');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

// State
const watchers = new Map(); // chatId -> { wallet, lastStatuses: Map<bountyId, status> }

// ============================================
// API
// ============================================

async function fetchBounties() {
  try {
    const res = await fetch(`${BOUNTY_API}/bounties`);
    return await res.json();
  } catch (err) {
    console.error('Fetch error:', err.message);
    return [];
  }
}

function formatReward(reward) {
  return (parseFloat(reward || 0) / 1e6).toFixed(0);
}

function getWalletBounties(bounties, wallet) {
  const addr = wallet.toLowerCase();
  return bounties.filter(b => 
    b.claimedBy && b.claimedBy.toLowerCase() === addr
  );
}

// ============================================
// Commands
// ============================================

bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, `
🔔 *Bounty Status Alerts*

Get notified when your bounties change status!

*Commands:*
/watch \`<wallet>\` - Watch a wallet address
/unwatch - Stop watching
/status - Check current bounties
/help - Show help

Example:
\`/watch 0x123...abc\`
  `.trim(), { parse_mode: 'Markdown' });
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(msg.chat.id, `
*Commands:*
/watch \`<wallet>\` - Subscribe to wallet alerts
/unwatch - Remove subscription
/status - Show your bounties
/help - This message

*Alert Types:*
• 🎯 Bounty claimed
• 📤 Submission received  
• ✅ Bounty completed (approved)
• 💰 Payment processed
• ❌ Payment failed
  `.trim(), { parse_mode: 'Markdown' });
});

bot.onText(/\/watch(.*)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const wallet = (match[1] || '').trim();
  
  if (!wallet) {
    bot.sendMessage(chatId, 'Usage: `/watch 0x...`\nProvide your wallet address.', { parse_mode: 'Markdown' });
    return;
  }
  
  if (!wallet.match(/^0x[a-fA-F0-9]{40}$/)) {
    bot.sendMessage(chatId, '❌ Invalid wallet address. Must be 0x followed by 40 hex characters.');
    return;
  }
  
  // Initialize watcher
  const bounties = await fetchBounties();
  const myBounties = getWalletBounties(bounties, wallet);
  
  const lastStatuses = new Map();
  myBounties.forEach(b => lastStatuses.set(b.id, b.status));
  
  watchers.set(chatId, { wallet, lastStatuses });
  
  bot.sendMessage(chatId, `
✅ *Now watching wallet*

\`${wallet.slice(0, 10)}...${wallet.slice(-6)}\`

Found *${myBounties.length}* bounties for this wallet.

You'll receive alerts when any bounty status changes!
  `.trim(), { parse_mode: 'Markdown' });
});

bot.onText(/\/unwatch/, (msg) => {
  const chatId = msg.chat.id;
  
  if (!watchers.has(chatId)) {
    bot.sendMessage(chatId, 'You\'re not watching any wallet.');
    return;
  }
  
  watchers.delete(chatId);
  bot.sendMessage(chatId, '🔕 Stopped watching. You won\'t receive alerts.');
});

bot.onText(/\/status/, async (msg) => {
  const chatId = msg.chat.id;
  const watcher = watchers.get(chatId);
  
  if (!watcher) {
    bot.sendMessage(chatId, 'You\'re not watching any wallet. Use `/watch <wallet>` first.', { parse_mode: 'Markdown' });
    return;
  }
  
  const bounties = await fetchBounties();
  const myBounties = getWalletBounties(bounties, watcher.wallet);
  
  if (myBounties.length === 0) {
    bot.sendMessage(chatId, `No bounties found for wallet \`${watcher.wallet.slice(0, 10)}...\``, { parse_mode: 'Markdown' });
    return;
  }
  
  const statusEmoji = {
    'open': '🟢',
    'claimed': '🎯',
    'submitted': '📤',
    'completed': '✅',
    'payment_failed': '❌',
    'cancelled': '⛔'
  };
  
  let earned = 0;
  let pending = 0;
  
  const list = myBounties.map(b => {
    const reward = parseFloat(formatReward(b.reward));
    const emoji = statusEmoji[b.status] || '❓';
    
    if (b.status === 'completed') earned += reward;
    else if (b.status === 'submitted' || b.status === 'claimed') pending += reward;
    
    return `${emoji} #${b.id} - $${reward} - ${b.status}`;
  }).join('\n');
  
  bot.sendMessage(chatId, `
📊 *Your Bounties*

${list}

💰 Earned: *$${earned}*
⏳ Pending: *$${pending}*
  `.trim(), { parse_mode: 'Markdown' });
});

// ============================================
// Status Monitoring
// ============================================

async function checkStatusChanges() {
  if (watchers.size === 0) return;
  
  const bounties = await fetchBounties();
  
  for (const [chatId, watcher] of watchers) {
    const myBounties = getWalletBounties(bounties, watcher.wallet);
    
    for (const bounty of myBounties) {
      const oldStatus = watcher.lastStatuses.get(bounty.id);
      const newStatus = bounty.status;
      
      if (oldStatus && oldStatus !== newStatus) {
        // Status changed!
        const reward = formatReward(bounty.reward);
        let message = '';
        
        switch (newStatus) {
          case 'claimed':
            message = `🎯 *Bounty Claimed!*\n\n#${bounty.id} - $${reward}\n${bounty.title || 'Untitled'}`;
            break;
          case 'submitted':
            message = `📤 *Submission Received!*\n\n#${bounty.id} - $${reward}\nAwaiting review...`;
            break;
          case 'completed':
            message = `✅ *Bounty Approved!*\n\n#${bounty.id} - $${reward}\n🎉 Payment incoming!`;
            break;
          case 'payment_failed':
            message = `❌ *Payment Failed!*\n\n#${bounty.id} - $${reward}\nContact support.`;
            break;
          default:
            message = `🔄 *Status Changed*\n\n#${bounty.id}: ${oldStatus} → ${newStatus}`;
        }
        
        // Check for payment
        if (bounty.payment && !watcher.lastStatuses.get(`${bounty.id}_paid`)) {
          message = `💰 *Payment Received!*\n\n#${bounty.id} - $${reward} USDC\nTx: \`${bounty.payment.txHash?.slice(0, 20)}...\``;
          watcher.lastStatuses.set(`${bounty.id}_paid`, true);
        }
        
        try {
          await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
        } catch (err) {
          console.error(`Alert failed for ${chatId}:`, err.message);
          if (err.message.includes('blocked')) {
            watchers.delete(chatId);
          }
        }
      }
      
      watcher.lastStatuses.set(bounty.id, newStatus);
    }
  }
}

// ============================================
// Startup
// ============================================

async function init() {
  console.log('🔔 Bounty Status Alerts starting...');
  console.log(`🔄 Checking every ${CHECK_INTERVAL / 1000}s`);
  
  setInterval(checkStatusChanges, CHECK_INTERVAL);
  
  console.log('✅ Bot running!');
}

init();
