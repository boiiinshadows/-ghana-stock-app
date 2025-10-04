# 🇬🇭 Ghana Stock Application

A full-stack web application for tracking Ghana stock market data with real-time updates, user authentication, and portfolio management.

## 🚀 **Live Demo**

- **Frontend**: [View Live App](https://your-username.github.io/ghana-stock-app)
- **Backend API**: [API Documentation](https://your-backend-url.railway.app/api)

## 📱 **Features**

- 📊 **Real-time Stock Data** - Live Ghana stock prices
- 🔐 **User Authentication** - Register, login, and manage accounts
- ⭐ **Favorites System** - Track your favorite stocks
- 📈 **Portfolio Management** - Track your investments
- 🔔 **Price Alerts** - Get notified of price changes
- 📰 **Market News** - Stay updated with Ghana market news
- 📱 **Responsive Design** - Works on all devices

## 🛠️ **Tech Stack**

### **Frontend**
- React 18 with TypeScript
- Vite for fast development
- Tailwind CSS for styling
- React Query for data fetching
- Shadcn/ui components

### **Backend**
- Node.js with Express
- PostgreSQL database
- JWT authentication
- RESTful API design
- Rate limiting and security

### **Deployment**
- Frontend: GitHub Pages
- Backend: Railway
- Database: Railway PostgreSQL

## 🚀 **Quick Start**

### **Local Development**

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/ghana-stock-app.git
   cd ghana-stock-app
   ```

2. **Start the backend**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. **Start the frontend**
   ```bash
   cd ghana-stock-fun-main
   npm install
   npm run dev
   ```

4. **Open your browser**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000

### **Deployment**

Follow the [Deployment Guide](DEPLOYMENT_GUIDE.md) to deploy your application online.

## 📁 **Project Structure**

```
ghana-stock-app/
├── backend/                 # Node.js API server
│   ├── src/
│   │   ├── controllers/     # API route handlers
│   │   ├── middleware/      # Auth, validation, etc.
│   │   ├── routes/          # API routes
│   │   └── database/        # Database connection & migrations
│   ├── package.json
│   └── README.md
├── ghana-stock-fun-main/    # React frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # API client & utilities
│   │   └── pages/           # Page components
│   ├── package.json
│   └── README.md
├── .github/workflows/       # GitHub Actions for deployment
├── DEPLOYMENT_GUIDE.md      # Complete deployment instructions
└── README.md               # This file
```

## 🔧 **API Endpoints**

### **Authentication**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### **Stocks**
- `GET /api/stocks` - Get all stocks
- `GET /api/stocks/:id` - Get stock by ID
- `GET /api/stocks/sectors` - Get all sectors

### **Portfolio**
- `GET /api/portfolio` - Get user portfolio
- `POST /api/portfolio` - Add stock to portfolio

### **News**
- `GET /api/news` - Get market news
- `GET /api/news/latest` - Get latest news

## 🎯 **Ghana Stocks Tracked**

- **MTN Ghana** (MTNGH) - Telecommunications
- **GCB Bank** (GCB) - Banking
- **Standard Chartered** (SCB) - Banking
- **Enterprise Group** (EGL) - Insurance
- **CAL Bank** (CAL) - Banking
- **Fan Milk** (FML) - Food & Beverages
- **GOIL** (GOIL) - Oil & Gas
- **Total Petroleum** (TOTAL) - Oil & Gas

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 **Acknowledgments**

- Ghana Stock Exchange for market data
- React and Node.js communities
- All contributors and testers

## 📞 **Support**

- **Issues**: [GitHub Issues](https://github.com/your-username/ghana-stock-app/issues)
- **Documentation**: [API Docs](https://your-backend-url.railway.app/api)
- **Email**: your-email@example.com

---

**Made with ❤️ for Ghana's stock market** 🇬🇭
