# BidHub – Online Auction Platform

BidHub is a React-based online auction platform where users can explore auctions, place bids, track their bidding activity, manage orders, and compete through a leaderboard. It also includes a dedicated admin panel for managing auctions and orders.

The frontend communicates with a Node.js backend through REST APIs.

## Features

### User Features
- User registration and login.
- Browse available auctions.
- View individual auction details.
- Place and track bids.
- View personal bidding history.
- Explore the leaderboard.
- Manage user profile.
- Receive notifications.
- View orders and manage addresses.

### Admin Features
- Dedicated admin dashboard.
- View and manage auctions.
- Add new auctions.
- Edit existing auctions.
- Manage customer orders.
- Role-based access to admin routes.

### Authentication & Security
- JWT-based authentication.
- Separate access for authenticated users and administrators.
- Protected routes using authentication and admin authorization.
- Automatic JWT attachment to API requests.
- Automatic logout handling for expired or invalid sessions and blocked accounts.

## Tech Stack

**Frontend**
- React 19
- React Router DOM
- Tailwind CSS 4
- Axios
- Recharts
- Lucide React
- Vite

**Backend Integration**
- REST API
- JWT Authentication
- Axios Interceptors

## Project Structure

```text
BidHub-Frontend/
│
├── public/
├── src/
│   ├── api/
│   │   └── axios.js
│   │
│   ├── assets/
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── NotificationContext.jsx
│   │
│   ├── components/
│   │   ├── AuctionCard.jsx
│   │   ├── AuctionChart.jsx
│   │   ├── DashboardStats.jsx
│   │   ├── LiveAuction.jsx
│   │   ├── Navbar.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── RecentBidders.jsx
│   │   ├── Sidebar.jsx
│   │   └── TopBidders.jsx
│   │
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── AddAuction.jsx
│   │   │   ├── AdminAuctions.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── AdminOrders.jsx
│   │   │   └── EditAuction.jsx
│   │   │
│   │   ├── Home.jsx
│   │   ├── Auctions.jsx
│   │   ├── AuctionDetails.jsx
│   │   ├── MyBids.jsx
│   │   ├── BiddingHistory.jsx
│   │   ├── Leaderboard.jsx
│   │   ├── Profile.jsx
│   │   ├── Notifications.jsx
│   │   ├── MyOrders.jsx
│   │   ├── Addresses.jsx
│   │   ├── Login.jsx
│   │   └── Signup.jsx
│   │
│   ├── utils/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
│
├── package.json
└── vite.config.js
```

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/raoshab30062003-dotcom/BidHub-Frontend.git
```

### 2. Navigate to the project directory

```bash
cd BidHub-Frontend
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal to access the application.

## Backend Configuration

BidHub frontend uses Axios to communicate with the backend.

The current API base URL is configured in:

```text
src/api/axios.js
```

Default configuration:

```javascript
const api = axios.create({
  baseURL: "http://localhost:5000/api",
});
```

Make sure the backend server is running on port `5000`.

For deployment, update the API base URL to your deployed backend URL and configure the required CORS settings.

## Application Routes

| Route | Access |
|---|---|
| `/` | Public |
| `/auctions` | Public |
| `/auction/:id` | Public |
| `/leaderboard` | Public |
| `/login` | Public |
| `/signup` | Public |
| `/my-bids` | Authenticated Users |
| `/history` | Authenticated Users |
| `/profile` | Authenticated Users |
| `/notifications` | Authenticated Users |
| `/orders` | Authenticated Users |
| `/addresses` | Authenticated Users |
| `/admin` | Admin Only |
| `/admin/auctions` | Admin Only |
| `/admin/auctions/new` | Admin Only |
| `/admin/auctions/:id/edit` | Admin Only |
| `/admin/orders` | Admin Only |

## Backend Repository

[BidHub Backend](https://github.com/raoshab30062003-dotcom/BidHub-Backend)

## Future Improvements

- Production deployment.
- Improved mobile experience.
- Additional auction management features.
- Further performance and security improvements.

## Disclaimer

BidHub is a development project created for learning and demonstrating full-stack web development concepts.

---

**Developed by Rohit Yadav**