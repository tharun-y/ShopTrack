# ShopTrack - Shop Finance Management System

A complete MERN stack application for managing shop finances, inventory, sales, purchases, customers, suppliers, and generating financial reports.

## 🚀 Features

### Authentication & Security
- User registration with **6-digit OTP email verification**
- Secure JWT-based authentication
- Password reset via **6-digit OTP**
- HttpOnly cookie-based sessions
- Brevo email integration for transactional emails
- Multi-user data isolation

### Financial Management
- Accurate profit/loss calculations
- Weighted average inventory costing
- Cost of Goods Sold (COGS) tracking
- Gross profit and net profit calculation
- Cash flow management
- Pending payments tracking

### Business Modules
- **Products**: Add, edit, manage products with categories and units
- **Incoming Loads**: Record purchases from suppliers
- **Sales**: Track sales with automatic inventory updates
- **Expenses**: Categorized expense tracking
- **Customers**: Customer management with outstanding balances
- **Suppliers**: Supplier management with payment tracking
- **Payments**: Money received and paid tracking
- **Dashboard**: Real-time business overview
- **Reports**: Profit/loss, cash flow, and analytics

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB (Local or MongoDB Atlas)
- Brevo account for email services
- npm or yarn package manager

## 🛠️ Technology Stack

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT authentication
- bcryptjs for password hashing
- Brevo API for emails
- Helmet for security
- Express Rate Limit

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React (icons)
- Recharts (for future charts)

## 📦 Installation

### 1. Clone the Repository

```bash
cd "Shop Tracker"
```

### 2. Backend Setup

```powershell
cd backend
npm install
```

Create a `.env` file in the backend directory:

```env
# MongoDB Configuration
MONGO_URI=mongodb+srv://your-username:your-password@cluster.mongodb.net/shoptrack?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your-very-long-and-secure-random-secret-key-here
JWT_EXPIRE=7d

# Server Configuration
PORT=5000
NODE_ENV=development

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Brevo Email Configuration
BREVO_API_KEY=your-brevo-api-key-here
BREVO_SENDER_EMAIL=noreply@yourshop.com
BREVO_SENDER_NAME=ShopTrack

# CORS Origin
CORS_ORIGIN=http://localhost:5173
```

### 3. Frontend Setup

```powershell
cd ../frontend
npm install
```

Create a `.env` file in the frontend directory (optional):

```env
VITE_API_URL=http://localhost:5000/api
```

## 🔧 Configuration

### MongoDB Atlas Setup

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Create a database user
4. Whitelist your IP address (or allow from anywhere: 0.0.0.0/0 for development)
5. Get your connection string and replace in backend `.env`

### Brevo Email Setup

1. Create account at [Brevo](https://www.brevo.com/)
2. Go to SMTP & API → API Keys
3. Create a new API key
4. Copy the API key to backend `.env`
5. Verify a sender email address in Brevo
6. Use the verified email as `BREVO_SENDER_EMAIL`

## 🚀 Running the Application

### Development Mode

**Terminal 1 - Backend:**
```powershell
cd backend
npm run dev
```

The backend will run on `http://localhost:5000`

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

The frontend will run on `http://localhost:5173`

### Production Mode

**Backend:**
```powershell
cd backend
npm start
```

**Frontend:**
```powershell
cd frontend
npm run build
npm run preview
```

## 📱 Application Workflow

### 1. User Registration
1. Register with name, email, shop name, password
2. Receive 6-digit OTP via email
3. Enter email and OTP on verification page
4. Login to dashboard

### 2. Product Setup
1. Add products with categories and pricing
2. Set minimum stock levels
3. Track available quantity

### 3. Record Incoming Stock
1. Record purchases from suppliers
2. Update inventory automatically
3. Track payment status

### 4. Record Sales
1. Create sales transactions
2. Inventory reduces automatically
3. Calculate COGS and profit
4. Track customer payments

### 5. Track Expenses
1. Record operating expenses
2. Categorize by type
3. Impact net profit calculation

### 6. View Dashboard & Reports
1. See real-time financial summary
2. View profit/loss
3. Track pending payments
4. Generate reports

## 🗄️ Database Models

### User
- Authentication details
- Shop information
- Email verification status
- Password reset tokens

### Product
- Product details
- Pricing (purchase & selling)
- Inventory quantity
- Average cost (weighted)

### StockEntry (Incoming Loads)
- Purchase records
- Supplier information
- Payment tracking
- Increases inventory

### Sale
- Sales transactions
- Customer information
- Payment tracking
- Decreases inventory
- Calculates COGS and profit

### Expense
- Operating expenses
- Categories
- Payment method

### Customer
- Customer information
- Purchase history
- Outstanding balances

### Supplier
- Supplier information
- Purchase history
- Payment due

### Payment
- Money received/paid
- Related transactions
- Payment methods

### StockMovement
- Audit trail of inventory changes
- Purchase/sale references

## 🔒 Security Features

- Password hashing with bcryptjs
- JWT tokens with HttpOnly cookies
- Secure password reset with expiring tokens
- Email verification with hashed tokens
- Rate limiting on authentication routes
- Helmet for HTTP headers security
- CORS configuration
- User data isolation (multi-tenancy)

## 💡 Financial Calculations

### Weighted Average Cost
```
New Average Cost = (Current Qty × Current Cost + New Qty × New Cost) / Total Qty
```

### Cost of Goods Sold (COGS)
```
COGS = Quantity Sold × Average Cost at Time of Sale
```

### Gross Profit
```
Gross Profit = Total Sales Revenue - COGS
```

### Net Profit
```
Net Profit = Gross Profit - Operating Expenses
```

### Cash Flow
```
Cash Inflow = Money Received from Sales
Cash Outflow = Supplier Payments + Operating Expenses
Net Cash Flow = Cash Inflow - Cash Outflow
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/verify-email` - Verify email
- `POST /api/auth/resend-verification` - Resend verification
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `PUT /api/auth/change-password` - Change password
- `PUT /api/auth/profile` - Update profile

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Create product
- `GET /api/products/:id` - Get single product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Stock (Incoming Loads)
- `GET /api/stock` - Get all stock entries
- `POST /api/stock` - Create stock entry
- `GET /api/stock/:id` - Get single entry
- `PUT /api/stock/:id` - Update entry
- `DELETE /api/stock/:id` - Delete entry

### Sales
- `GET /api/sales` - Get all sales
- `POST /api/sales` - Create sale
- `GET /api/sales/:id` - Get single sale
- `PUT /api/sales/:id` - Update sale
- `DELETE /api/sales/:id` - Delete sale

### Expenses
- `GET /api/expenses` - Get all expenses
- `POST /api/expenses` - Create expense
- `GET /api/expenses/:id` - Get single expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense

### Customers
- `GET /api/customers` - Get all customers
- `POST /api/customers` - Create customer
- `GET /api/customers/:id` - Get customer details
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Delete customer

### Suppliers
- `GET /api/suppliers` - Get all suppliers
- `POST /api/suppliers` - Create supplier
- `GET /api/suppliers/:id` - Get supplier details
- `PUT /api/suppliers/:id` - Update supplier
- `DELETE /api/suppliers/:id` - Delete supplier

### Payments
- `GET /api/payments` - Get all payments
- `POST /api/payments` - Record payment
- `GET /api/payments/:id` - Get payment details
- `DELETE /api/payments/:id` - Delete payment

### Dashboard
- `GET /api/dashboard/summary` - Get financial summary
- `GET /api/dashboard/recent-transactions` - Get recent activity

### Reports
- `GET /api/reports/profit-loss` - Profit/loss report
- `GET /api/reports/sales` - Sales report
- `GET /api/reports/expenses` - Expenses report
- `GET /api/reports/cash-flow` - Cash flow report

## 🎨 UI/UX Design

The application follows a professional business SaaS design:

### Color Palette
- Primary: #172B4D (Navy Blue)
- Background: #F7F8FA (Light Gray)
- Card: #FFFFFF (White)
- Text Primary: #202939 (Dark Gray)
- Text Secondary: #667085 (Medium Gray)
- Border: #E5E7EB (Light Border)
- Success: #16A34A (Green)
- Danger: #DC2626 (Red)
- Warning: #D97706 (Orange)

### Typography
- Font: Inter
- Clear hierarchy
- Consistent spacing
- Readable financial figures

### Layout
- Collapsible sidebar navigation
- Responsive design
- Professional dashboard cards
- Clean forms and tables
- Meaningful empty states

## 🧪 Testing Workflow

1. Register a new account
2. Verify email (check spam folder)
3. Login to dashboard
4. Add products
5. Record an incoming load
6. Record a sale
7. Add an expense
8. View dashboard summary
9. Check financial calculations
10. Test password reset
11. Update profile

## 🔧 Troubleshooting

### Email Not Received
- Check spam/junk folder
- Verify Brevo API key is correct
- Check Brevo sender email is verified
- Check backend logs for email errors

### Database Connection Failed
- Verify MongoDB URI is correct
- Check if IP is whitelisted in MongoDB Atlas
- Ensure database user has correct permissions

### Frontend Not Connecting to Backend
- Verify both servers are running
- Check CORS_ORIGIN in backend `.env`
- Check VITE_API_URL in frontend `.env`
- Verify ports 5000 and 5173 are available

### Cannot Login After Registration
- Ensure email is verified
- Check isEmailVerified flag in database
- Try resending verification email

## 📝 Development Notes

### MongoDB Transactions
- Used for multi-document operations (stock + inventory)
- Requires MongoDB replica set
- For development, single-node replica set works
- For production, use MongoDB Atlas (supports transactions)

### Inventory Management
- Weighted average costing method
- Stock movements recorded for audit
- Prevents negative inventory
- Accurate COGS calculation

### Payment Tracking
- Supports partial payments
- Tracks pending balances
- Links payments to transactions
- Prevents overpayment

### Data Isolation
- Each user sees only their data
- User ID enforced on backend
- Never trust frontend user ID
- All queries filtered by authenticated user

## 🚀 Deployment

### Backend Deployment (Heroku, Railway, Render)
1. Set environment variables
2. Set NODE_ENV=production
3. Configure MongoDB Atlas production cluster
4. Update FRONTEND_URL and CORS_ORIGIN

### Frontend Deployment (Vercel, Netlify)
1. Build the production bundle
2. Set VITE_API_URL to production backend
3. Deploy dist folder

## 📄 License

This project is for educational and business use.

## 👨‍💻 Support

For issues or questions:
1. Check troubleshooting section
2. Review MongoDB and Brevo documentation
3. Check backend logs for errors
4. Verify environment variables

## 🎯 Future Enhancements

- Invoice generation
- Barcode scanning
- Multi-location support
- Tax calculations
- Advanced reporting with charts
- Mobile app
- WhatsApp notifications
- Backup and restore

---

**ShopTrack** - Simple, accurate shop finance management for everyone.
