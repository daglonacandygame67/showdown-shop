# Showdown SMP Shop

A small page that sells digital extras (signed notes, city signs, character cards and so on).
Nobody pays on the site. When someone presses **I'm interested** and sends the form, a post
opens in your Discord orders channel and pings you. You then message them with how to pay.

```
public/index.html    the page
public/styles.css    the look
public/app.js        product cards and the order form
public/products.js   THE ITEM LIST - edit this to change items and prices
api/order.js         Vercel function: checks the form and posts it to Discord
dev/server.js        local preview (npm run dev)
dev/test-order.js    tests the function against a fake Discord (npm test)
```

## Change the items

Open `public/products.js`. Each item has a name, price, short text, "What you get" lines and
an optional extra question. Change, add or remove entries, then commit and push. Vercel
redeploys by itself. To pause an item without deleting it, add `hidden: true`.

## Setup (about 10 minutes)

### 1. Make the orders channel and webhook in Discord

1. In your server, create a **Forum** channel, for example `#merch-orders`.
   Make it private (only you and staff can see it), since orders include usernames.
2. Open the channel's settings (gear icon) > **Integrations** > **Webhooks** > **New Webhook**.
3. Name it `Showdown Shop`, then press **Copy Webhook URL**. Keep this secret: anyone with
   it can post in that channel.

A normal text channel also works. In that case leave `DISCORD_FORUM` out (step 3), and all
orders go into the one channel instead of one post each.

### 2. Get your Discord user ID (so it can ping you)

1. Discord > User Settings > **Advanced** > turn on **Developer Mode**.
2. Right-click your own name (in a member list or on a message) > **Copy User ID**.
   It is a long number like `123456789012345678`.

### 3. Put it on Vercel

1. Push this folder to a new GitHub repository.
2. Go to [vercel.com](https://vercel.com) > **Add New** > **Project** > import that repository.
   Framework preset: **Other**. Leave the build settings empty.
3. Before pressing Deploy, open **Environment Variables** and add:

   | Name                  | Value                                   |
   |-----------------------|-----------------------------------------|
   | `DISCORD_WEBHOOK_URL` | the webhook URL from step 1             |
   | `DISCORD_OWNER_ID`    | your user ID from step 2                |
   | `DISCORD_FORUM`       | `1` (only if the channel is a Forum)    |

4. Press **Deploy**. If you add or change variables later, go to **Deployments** and
   **Redeploy** so they take effect.

### 4. Try it

Open the site, press **I'm interested** on any item, fill in the form and send it.
A new post should appear in `#merch-orders` that pings you, with the order details.
Delete the test post afterwards.

## What happens with an order

- The form sends the Minecraft name, Discord name, item, the item's extra answer, an optional
  message, and whether the buyer is under 18 (under 18 must tick that a parent or guardian knows).
- `api/order.js` checks the names and lengths, drops anything from the hidden spam-trap field,
  and allows 3 orders per person per 10 minutes (60 per hour in total).
- The Discord post pings only you. Text from buyers cannot ping `@everyone` or anyone else.
- The webhook URL stays on Vercel. It is never sent to the browser.
- The site never asks for or shows payment details. You send those yourself on Discord.

## Run it on your computer (optional)

Needs Node.js 18 or newer. No packages to install.

```
npm test        # checks the order function against a fake Discord
npm run dev     # preview at http://localhost:3000
```

For `npm run dev` to send real test orders, copy `.env.example` to `.env` and fill it in.
`.env` is ignored by git, so it will not be pushed.
