# Expense Distributor Backend

A Node.js/Express/MongoDB backend for an expense sharing application with JWT authentication, Google OAuth2 support, and automatic UPI payment link generation.

## Features

- 🔐 **JWT Authentication** with Google OAuth2 support
- 💰 **Expense Management** with automatic splitting based on equity
- 🏠 **Room-based Organization** with member invitations
- 💳 **UPI Integration** with automatic payment link generation
- 📱 **Serverless Ready** - Deployable on Vercel
- 🚀 **Local Development** support with hot reloading

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Atlas)
- **Authentication**: JWT + Google OAuth2
- **Deployment**: Vercel (serverless functions)
- **ODM**: Mongoose

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd expense-distributor-backend
npm install
```

### 2. Create Room

```bash
curl -X POST http://localhost:3000/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt_token>" \
  -d '{
    "room_name": "Weekend Trip",
    "members": [
      {"email": "alice@example.com", "name": "Alice"},
      {"email": "bob@example.com", "name": "Bob"}
    ]
  }'
```

### 3. Add Expense

```bash
curl -X POST http://localhost:3000/api/rooms/<room_id>/expenses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt_token>" \
  -d '{
    "description": "Dinner at restaurant",
    "amount": 1200,
    "paid_by": {
      "email": "john@example.com",
      "name": "John Doe"
    }
  }'
```

### 4. Record Settlement

```bash
curl -X POST http://localhost:3000/api/rooms/<room_id>/settlements \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt_token>" \
  -d '{
    "payer": {
      "email": "alice@example.com",
      "name": "Alice"
    },
    "receiver": {
      "email": "john@example.com",
      "name": "John Doe"
    },
    "amount": 400
  }'
```

## Features Explained

### Equity-Based Splitting
- Room members can set their equity percentage (0-100%)
- Expenses are automatically split based on equity ratios
- Total equity can be less than 100% (inactive members)

### UPI Integration
- Automatic UPI deep link generation for settlements
- Format: `upi://pay?pa=<upi_id>&pn=<name>&am=<amount>&cu=INR&tn=<description>`
- Works with all UPI apps (PhonePe, GPay, Paytm, etc.)

### Security Features
- JWT tokens with 7-day expiry
- bcrypt password hashing (12 rounds)
- Rate limiting (100 requests/15 minutes)
- Helmet.js security headers
- Input validation and sanitization

### Room Management
- Creator has admin privileges
- Members can accept/decline invitations
- Equity can be updated by creator or member themselves
- Only accepted members can add expenses

## Error Handling

All API responses follow a consistent format:

**Success Response:**
```json
{
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "error": "Error description",
  "code": "ERROR_CODE"
}
```

### Common Error Codes
- `MISSING_FIELDS` - Required fields not provided
- `USER_EXISTS` - User already registered
- `INVALID_CREDENTIALS` - Wrong email/password
- `TOKEN_EXPIRED` - JWT token expired
- `NOT_ROOM_MEMBER` - User not member of room
- `EQUITY_EXCEEDED` - Total equity > 100%
- `NO_UPI_ID` - Receiver has no UPI ID set

## Database Indexes

For optimal performance, these indexes are automatically created:

```javascript
// Users
{ email: 1 }

// ExpenseRooms  
{ created_by: 1 }
{ 'members.email': 1 }

// Expenses
{ room_id: 1, created_at: -1 }

// Settlements
{ room_id: 1, created_at: -1 }
```

## Development Tips

### Local Development
```bash
# Watch for changes
npm run dev

# Check health
curl http://localhost:3000/api/health

# View logs
# Logs appear in terminal
```

### Testing with curl
```bash
# Store token in variable
TOKEN="your_jwt_token_here"

# Use in requests
curl -H "Authorization: Bearer $TOKEN" \
     http://localhost:3000/api/users/john@example.com
```

### MongoDB Queries
```javascript
// Connect to MongoDB shell
mongosh "mongodb+srv://cluster.mongodb.net/expense-distributor"

// Check collections
show collections

// Find users
db.users.find().pretty()

// Find rooms
db.expenserooms.find().pretty()
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Check `MONGODB_URI` format
   - Verify IP whitelist in Atlas
   - Ensure network access is configured

2. **JWT Token Issues**
   - Verify `JWT_SECRET` is set
   - Check token format: `Bearer <token>`
   - Tokens expire after 7 days

3. **Google OAuth Errors**
   - Verify `GOOGLE_CLIENT_ID` 
   - Check Google Cloud Console settings
   - Ensure OAuth consent screen is configured

4. **Vercel Deployment Issues**
   - Verify all environment variables are set
   - Check function timeout limits
   - Monitor Vercel dashboard for errors

### Debug Mode

Set `NODE_ENV=development` for detailed error messages:

```env
NODE_ENV=development
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes with tests
4. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Create GitHub issues for bugs
- Check existing issues before creating new ones
- Provide detailed error messages and steps to reproduce

---

**Made with ❤️ for seamless expense sharing**. Environment Setup

Create a `.env` file in the root directory:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/expense-distributor?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
NODE_ENV=development
PORT=3000
```

### 3. MongoDB Atlas Setup

1. Create a [MongoDB Atlas](https://www.mongodb.com/atlas) account
2. Create a new cluster
3. Get your connection string and add it to `MONGODB_URI`
4. Whitelist your IP address or use `0.0.0.0/0` for development

### 4. Google OAuth2 Setup (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add your client ID to `GOOGLE_CLIENT_ID`

### 5. Run Locally

```bash
# Development with auto-reload
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## Deployment on Vercel

### 1. Install Vercel CLI

```bash
npm i -g vercel
```

### 2. Deploy

```bash
# Login to Vercel
vercel login

# Deploy
vercel

# Set environment variables (first deployment)
vercel env add MONGODB_URI
vercel env add JWT_SECRET
vercel env add GOOGLE_CLIENT_ID

# Redeploy with environment variables
vercel --prod
```

### 3. Configure Environment

In Vercel dashboard, add these environment variables:
- `MONGODB_URI`
- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`
- `NODE_ENV` = `production`

## API Documentation

### Base URL
- **Local**: `http://localhost:3000/api`
- **Production**: `https://your-vercel-app.vercel.app/api`

### Authentication

All protected endpoints require the `Authorization` header:
```
Authorization: Bearer <jwt_token>
```

### Endpoints

#### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `POST /auth/google` - Google OAuth2 login

#### Users
- `GET /users/:email` - Get user profile
- `PUT /users/:email` - Update user profile

#### Rooms
- `POST /rooms` - Create new expense room
- `GET /rooms/:email` - Get user's rooms
- `PUT /rooms/:room_id/members/:email/accept` - Accept room invitation
- `PUT /rooms/:room_id/members/:email/equity` - Update member equity

#### Expenses
- `POST /rooms/:room_id/expenses` - Add new expense
- `GET /rooms/:room_id/expenses` - Get room expenses with balances
- `DELETE /expenses/:expense_id` - Delete expense

#### Settlements
- `POST /rooms/:room_id/settlements` - Record settlement with UPI link
- `GET /rooms/:room_id/settlements` - Get room settlements

## Data Models

### User
```javascript
{
  name: String,
  email: String (unique),
  phone: String,
  upi_id: String,
  password_hash: String,
  auth_provider: 'manual' | 'google',
  created_at: Date
}
```

### ExpenseRoom
```javascript
{
  room_name: String,
  created_by: String (email),
  members: [{
    email: String,
    name: String,
    equity: Number (0-100),
    status: 'pending' | 'accepted' | 'declined'
  }],
  created_at: Date
}
```

### Expense
```javascript
{
  room_id: ObjectId,
  description: String,
  amount: Number,
  paid_by: { email: String, name: String },
  splits: [{
    email: String,
    name: String,
    equity: Number,
    amount: Number
  }],
  created_at: Date
}
```

### Settlement
```javascript
{
  room_id: ObjectId,
  payer: { email: String, name: String },
  receiver: { 
    email: String, 
    name: String, 
    upi_id: String 
  },
  amount: Number,
  upi_link: String,
  created_at: Date
}
```

## Example Usage

### 1. Register User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "upi_id": "john@paytm",
    "password": "securepassword"
  }'
```

### 2#   e x p e n s e - _ t r a c k e r _ b a c k e n d  
 