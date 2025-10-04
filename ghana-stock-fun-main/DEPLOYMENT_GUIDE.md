# 🚀 Complete Deployment Guide

Deploy your Ghana Stock application to the web so it works independently without your laptop!

## 📋 **Deployment Overview**

- **Frontend**: GitHub Pages (free static hosting)
- **Backend**: Railway (free tier with PostgreSQL)
- **Database**: Railway PostgreSQL (free tier)
- **Domain**: Your GitHub username + `.github.io`

## 🎯 **Step 1: Prepare Your Repository**

### **1.1 Create GitHub Repository**
1. Go to [GitHub](https://github.com) and create a new repository
2. Name it: `ghana-stock-app` (or any name you prefer)
3. Make it **public** (required for GitHub Pages)
4. Don't initialize with README (we have files already)

### **1.2 Upload Your Code**
```bash
# In your project directory
git init
git add .
git commit -m "Initial commit: Ghana Stock App"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ghana-stock-app.git
git push -u origin main
```

## 🎯 **Step 2: Deploy Backend to Railway**

### **2.1 Create Railway Account**
1. Go to [Railway](https://railway.app)
2. Sign up with GitHub
3. Connect your GitHub account

### **2.2 Deploy Backend**
1. **Click "New Project"**
2. **Select "Deploy from GitHub repo"**
3. **Choose your repository**
4. **Select the `backend` folder**

### **2.3 Configure Environment Variables**
In Railway dashboard, add these environment variables:

```env
NODE_ENV=production
PORT=5000
JWT_SECRET=your_super_secret_jwt_key_for_production
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@ghanastocks.com
ADMIN_PASSWORD=admin123
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### **2.4 Add PostgreSQL Database**
1. **Click "New" → "Database" → "PostgreSQL"**
2. **Railway will automatically set these variables:**
   - `DATABASE_URL`
   - `PGHOST`
   - `PGPORT`
   - `PGDATABASE`
   - `PGUSER`
   - `PGPASSWORD`

### **2.5 Run Database Migrations**
1. **Go to your backend service**
2. **Click "Deployments" tab**
3. **Click "View Logs"**
4. **Run migration command:**
   ```bash
   npm run migrate
   npm run seed
   ```

### **2.6 Get Your Backend URL**
1. **Railway will give you a URL like:** `https://your-app-name.railway.app`
2. **Save this URL** - you'll need it for the frontend

## 🎯 **Step 3: Deploy Frontend to GitHub Pages**

### **3.1 Update Frontend API URL**
1. **Edit `ghana-stock-fun-main/env.production`**
2. **Replace the URL with your Railway backend URL:**
   ```env
   VITE_API_URL=https://your-app-name.railway.app/api
   ```

### **3.2 Enable GitHub Pages**
1. **Go to your GitHub repository**
2. **Click "Settings" tab**
3. **Scroll to "Pages" section**
4. **Source: "GitHub Actions"**
5. **Save**

### **3.3 Push Changes**
```bash
git add .
git commit -m "Update API URL for production"
git push
```

### **3.4 Check Deployment**
1. **Go to "Actions" tab in GitHub**
2. **Wait for deployment to complete**
3. **Your site will be available at:** `https://YOUR_USERNAME.github.io/ghana-stock-app`

## 🎯 **Step 4: Test Your Deployment**

### **4.1 Test Backend**
1. **Visit your Railway URL:** `https://your-app-name.railway.app/health`
2. **Should see:** `{"success":true,"message":"Ghana Stock API is running"}`

### **4.2 Test Frontend**
1. **Visit your GitHub Pages URL**
2. **Click "Live Data" button**
3. **Should see API connection status**
4. **Try registering a new user**

## 🎯 **Step 5: Custom Domain (Optional)**

### **5.1 Custom Domain Setup**
1. **Buy a domain** (e.g., `ghanastocks.com`)
2. **In GitHub Pages settings:**
   - Add your custom domain
   - Enable HTTPS
3. **Update DNS records** to point to GitHub Pages

## 🔧 **Troubleshooting**

### **Backend Issues**
- **Check Railway logs** for errors
- **Verify environment variables** are set
- **Ensure database is connected**
- **Test API endpoints** individually

### **Frontend Issues**
- **Check GitHub Actions logs**
- **Verify API URL** is correct
- **Check browser console** for errors
- **Test with demo data** first

### **Database Issues**
- **Check Railway PostgreSQL logs**
- **Verify connection string**
- **Run migrations manually**
- **Check if tables exist**

## 📊 **Monitoring Your App**

### **Railway Dashboard**
- **Monitor backend performance**
- **Check database usage**
- **View logs and errors**
- **Monitor resource usage**

### **GitHub Pages**
- **Check deployment status**
- **View build logs**
- **Monitor site performance**

## 🎉 **Success!**

Your Ghana Stock application is now:
- ✅ **Live on the internet**
- ✅ **Independent of your laptop**
- ✅ **Accessible worldwide**
- ✅ **Automatically updated** when you push changes

## 🔄 **Updating Your App**

### **To update your app:**
1. **Make changes locally**
2. **Test locally first**
3. **Commit and push to GitHub**
4. **GitHub Pages will auto-deploy**
5. **Railway will auto-deploy backend**

## 📱 **Share Your App**

Your app is now available at:
- **Frontend**: `https://YOUR_USERNAME.github.io/ghana-stock-app`
- **Backend API**: `https://your-app-name.railway.app`

Share these URLs with anyone to use your Ghana Stock application!

## 🆘 **Need Help?**

- **Railway Docs**: https://docs.railway.app
- **GitHub Pages Docs**: https://docs.github.com/en/pages
- **Check logs** in both Railway and GitHub Actions
- **Test endpoints** individually

**Happy deploying! 🚀**
