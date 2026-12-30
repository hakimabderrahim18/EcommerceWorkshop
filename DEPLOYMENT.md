# Guide de déploiement pas à pas — Boutique Atelier MERN

Ce guide explique comment déployer l'application complète en production :
- **Base de données :** MongoDB Atlas
- **Notifications :** Bot Telegram (pour recevoir les commandes sur le compte du `0797060052`)
- **Images :** Cloudinary
- **Backend :** Render
- **Frontend :** Vercel

---

## 1. MongoDB Atlas
1. Créez un compte gratuit sur [mongodb.com/atlas](https://www.mongodb.com/atlas) et déployez un cluster **M0 Free**.
2. Dans **Database Access**, créez un utilisateur (ex. `atelier_admin`) avec un mot de passe fort.
3. Dans **Network Access**, cliquez sur **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`) pour autoriser Render à se connecter.
4. Cliquez sur **Connect** → **Drivers** → copiez votre URI `MONGODB_URI` :
   `mongodb+srv://atelier_admin:<MOT_DE_PASSE>@cluster0.xxxxx.mongodb.net/atelier_dz?retryWrites=true&w=majority`

---

## 2. Bot Telegram (pour le compte du numéro `0797060052`)
Un bot Telegram ne peut pas initier une conversation vers un numéro de téléphone. Il envoie les notifications vers votre **Chat ID** après que vous ayez démarré le bot.

1. Sur le téléphone associé au **0797060052**, ouvrez Telegram et cherchez **`@BotFather`**.
2. Envoyez `/newbot`, choisissez un nom (ex. `Atelier Commandes`) puis un nom d'utilisateur finissant par `bot` (ex. `atelier_dz_cmd_bot`).
3. `@BotFather` vous donne votre **`TELEGRAM_BOT_TOKEN`** (ex. `1234567890:AAF...`).
4. Ouvrez le lien de votre nouveau bot (ex. `t.me/atelier_dz_cmd_bot`) depuis le compte Telegram du **0797060052** et cliquez sur **Démarrer** (`/start`).
5. Dans votre navigateur, ouvrez l'URL suivante (en remplaçant `<VOTRE_TOKEN>`) :
   `https://api.telegram.org/bot<VOTRE_TOKEN>/getUpdates`
6. Repérez `"chat":{"id": 123456789 ...}` dans la réponse JSON : ce nombre est votre **`TELEGRAM_CHAT_ID`**.

---

## 3. Cloudinary (Stockage permanent des images)
Le disque de Render étant éphémère, les images doivent être stockées sur Cloudinary.

1. Créez un compte gratuit sur [cloudinary.com](https://cloudinary.com).
2. Depuis le **Dashboard**, copiez :
   - **`CLOUDINARY_CLOUD_NAME`**
   - **`CLOUDINARY_API_KEY`**
   - **`CLOUDINARY_API_SECRET`**

---

## 4. Déploiement du Backend sur Render
1. Poussez le dossier `atelier-ecommerce/` sur un dépôt GitHub.
2. Sur [render.com](https://render.com), cliquez sur **New +** → **Web Service** et sélectionnez votre dépôt.
3. Configurez :
   - **Root Directory :** `server`
   - **Build Command :** `npm install`
   - **Start Command :** `npm start`
4. Dans **Environment Variables**, ajoutez toutes les variables de `server/.env.example` :
   - `MONGODB_URI`
   - `CLIENT_URL` *(mettez temporairement `http://localhost:5173`, puis remplacez par votre URL Vercel une fois déployée)*
   - `ADMIN_PASSWORD` *(votre mot de passe pour `/admin`)*
   - `JWT_SECRET` *(chaîne aléatoire longue)*
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
5. Déployez et notez l'URL Render (ex. `https://atelier-api.onrender.com`). Testez `https://atelier-api.onrender.com/api/health`.

---

## 5. Déploiement du Frontend sur Vercel
1. Sur [vercel.com](https://vercel.com), cliquez sur **Add New…** → **Project** et importez le même dépôt GitHub.
2. Configurez :
   - **Root Directory :** `client`
   - **Framework Preset :** `Vite`
   - **Build Command :** `npm run build`
   - **Output Directory :** `dist`
3. Dans **Environment Variables**, ajoutez :
   - `VITE_API_URL` = `https://atelier-api.onrender.com/api` *(sans slash final)*
4. Cliquez sur **Deploy**. Le fichier `client/vercel.json` gère automatiquement les redirections SPA pour `/admin`.
5. **Dernière étape importante :** Copiez l'URL finale Vercel (ex. `https://votre-atelier.vercel.app`), retournez sur **Render → Environment** et mettez à jour `CLIENT_URL=https://votre-atelier.vercel.app` (sans slash final) pour autoriser le CORS.

---

## 6. Données de démonstration (optionnel)
En local avec votre `server/.env` configuré, vous pouvez insérer 4 produits d'atelier :
```bash
cd server
npm install
npm run seed
```
