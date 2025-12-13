# 🚀 REMO AI - Render Deployment Guide

## **Step-by-Step Deployment Instructions**

### **Phase 1: Prepare Your GitHub Repository**

#### 1. **Commit Your Code to GitHub**
```bash
cd "/Users/namanmidiga/Repo AI 2.0/remo-ai"
git add .
git commit -m "Prepare for Render deployment"
git push origin main
```

#### 2. **Verify Your Repository**
- Go to your GitHub repository
- Make sure all files are pushed (especially `render.yaml`)
- Confirm the main branch contains your latest code

---

### **Phase 2: Set Up Render Account**

#### 1. **Create/Login to Render Account**
- Go to https://render.com
- Sign up with GitHub account (easiest option)
- Authorize Render to access your GitHub repositories

#### 2. **Connect GitHub Repository**
- In Render dashboard, click "New" → "Web Service"
- Select "Build and deploy from a Git repository"
- Choose "Connect account" next to GitHub
- Select your `remo-ai` repository

---

### **Phase 3: Configure Render Deployment**

#### 1. **Basic Settings**
| Setting | Value |
|---------|-------|
| Name | `remo-ai` (or any unique name) |
| Environment | `Node` |
| Region | Choose closest to you (e.g., `Oregon`, `Frankfurt`) |
| Branch | `main` |
| Build Command | `npm run build` |
| Start Command | `npm run start` |
| Plan | `Free` (or Starter if you want better performance) |

#### 2. **Environment Variables**
In Render dashboard, scroll down to "Environment Variables" and add:

```
GROQ_API_KEY = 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

SPOTIFY_CLIENT_ID = d42859460cb24983b9fed23c226058d3

SPOTIFY_CLIENT_SECRET = b358072cfb8146bf8b41de0592b0741d

SPOTIFY_REFRESH_TOKEN = AQAb9QbYrBODBD6c-6ZjvtEYy4cpgLcKBizp6WdWWTRaN32gk9R8WRGjaWTXKgRtICJEZCK19k7AihktXWH7YQpsDX5QblNfEo5gF6Dvr9FwW9zGhJswaOzEEuWQPaoW92k

GMAIL_USER = jodnaman335@gmail.com

GMAIL_APP_PASSWORD = lmwcdaseqlwdjhbt

NEXT_PUBLIC_APP_URL = https://your-render-url.onrender.com
```

**⚠️ Important**: 
- Replace `https://your-render-url.onrender.com` with the actual URL Render assigns you
- You'll get this URL after the first deployment attempt
- For now, you can leave it as a placeholder and update it after deployment

---

### **Phase 4: Deploy**

#### 1. **Click Deploy**
- Click the "Create Web Service" or "Deploy" button
- Render will start building your app
- This takes 3-5 minutes for the first build

#### 2. **Monitor Build Progress**
- You'll see the build logs in real-time
- Wait for the message: `=== Deployed successfully ===`
- The app will be available at: `https://remo-ai.onrender.com` (or similar)

#### 3. **Update NEXT_PUBLIC_APP_URL**
Once deployed:
1. Note your Render URL (e.g., `https://remo-ai.onrender.com`)
2. Go back to Render dashboard → Environment
3. Update `NEXT_PUBLIC_APP_URL` to your actual Render URL
4. Redeploy (click "Manual Deploy" → "Deploy latest commit")

---

### **Phase 5: Verify Deployment**

#### 1. **Test the App**
- Go to your Render URL
- Click the Remo AI orb to test voice recognition
- Try a command like "What's the weather?"
- Verify Spotify, Email, Weather, and Translation work

#### 2. **Check Logs**
In Render dashboard:
- Click on your service
- Go to "Logs" tab
- Monitor for any errors

#### 3. **Test All Features**
- ✅ Voice listening works
- ✅ AI responds correctly
- ✅ Spotify playback (if configured)
- ✅ Weather queries
- ✅ Email sending
- ✅ Translation works

---

### **Phase 6: Troubleshooting**

#### **Issue: Build Fails**
```
Error: Cannot find module 'next'
```
**Solution**: 
- Make sure all dependencies in `package.json` are correct
- Run locally: `npm install && npm run build`
- Commit and push again

#### **Issue: App Won't Start**
**Solution**:
- Check Render logs for error messages
- Verify all environment variables are set correctly
- Ensure `render.yaml` is in the repository root

#### **Issue: Features Not Working**
**Solution**:
- Verify all API keys are correct in environment variables
- Check browser console (F12) for errors
- Review Render logs for backend errors

#### **Issue: Spotify Not Working**
**Solution**:
- Make sure `SPOTIFY_REFRESH_TOKEN` is valid
- Try refreshing the Spotify token (regenerate on Spotify dev dashboard)
- Ensure you have an active Spotify device

---

### **Phase 7: Custom Domain (Optional)**

#### 1. **Add Custom Domain**
In Render dashboard:
1. Go to your service settings
2. Scroll to "Custom Domain"
3. Enter your domain (e.g., `remo-ai.yourdomain.com`)
4. Follow DNS setup instructions

#### 2. **Update Environment Variables**
Update `NEXT_PUBLIC_APP_URL` to use your custom domain

---

### **What You Need to Do NOW:**

#### ✅ **Complete These Steps:**

1. **Push to GitHub** (if not already done)
   ```bash
   cd "/Users/namanmidiga/Repo AI 2.0/remo-ai"
   git add .
   git commit -m "Add Render deployment config"
   git push origin main
   ```

2. **Create Render Account**
   - Go to https://render.com
   - Sign up with GitHub

3. **Deploy**
   - Click "New" → "Web Service"
   - Select your GitHub repo
   - Set environment variables (see table above)
   - Click "Create Web Service"

4. **Wait 3-5 minutes** for build to complete

5. **Get Your URL** and update `NEXT_PUBLIC_APP_URL` in Render environment

6. **Redeploy** to apply the updated URL

7. **Test** at your new Render URL!

---

### **Environment Variables Summary**

| Variable | Purpose | Current Value |
|----------|---------|---|
| `GROQ_API_KEY` | AI Engine | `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` |
| `SPOTIFY_CLIENT_ID` | Spotify Auth | `d42859460cb24983b9fed23c226058d3` |
| `SPOTIFY_CLIENT_SECRET` | Spotify Auth | `b358072cfb8146bf8b41de0592b0741d` |
| `SPOTIFY_REFRESH_TOKEN` | Spotify Playback | `AQAb9QbYrBODBD6c-6ZjvtEYy4cpgLcKBizp6WdWWTRaN32gk9R8WRGjaWTXKgRtICJEZCK19k7AihktXWH7YQpsDX5QblNfEo5gF6Dvr9FwW9zGhJswaOzEEuWQPaoW92k` |
| `GMAIL_USER` | Email Sender | `jodnaman335@gmail.com` |
| `GMAIL_APP_PASSWORD` | Email Auth | `lmwcdaseqlwdjhbt` |
| `NEXT_PUBLIC_APP_URL` | App URL | `https://your-url.onrender.com` |
| `NODE_ENV` | Environment | `production` |

---

### **After Deployment**

#### **Monitor Performance**
- Render Dashboard → Analytics
- Check response times and errors
- Monitor resource usage (Free tier has limits)

#### **Auto-Deploy on Push**
- Render automatically redeploys when you push to GitHub
- No manual deployment needed after initial setup

#### **Update Environment Variables Anytime**
- Render Dashboard → Environment
- Edit any variable
- Changes take effect immediately or after redeploy

---

### **Need Help?**

**Common Issues & Fixes:**

| Issue | Fix |
|-------|-----|
| Can't connect GitHub | Re-authorize: Render Settings → Integrations |
| Build timeout | Free tier has 30-min limit; optimize build |
| App crashes after deploy | Check logs: Dashboard → Logs tab |
| Voice not working | Check microphone permissions in browser |
| Spotify not playing | Verify refresh token is valid; need active device |

---

**You're all set! Start the deployment now! 🚀**
