# Vibely – Social Media Platform

**Connect. Share. Discover.**

Vibely is a social media web application that allows users to connect with others, share posts, interact with content, and manage their profiles.

## GitHub Repository

[View Vibely on GitHub](https://github.com/harshitha-vanga/Vibely)

## Features

- User registration and login
- Secure password hashing and JWT authentication
- Create and view posts
- Like and unlike posts
- Comment on posts
- Delete your own posts
- View and edit user profiles
- Upload profile pictures
- Discover and search for users
- Follow and unfollow users
- View followers and following lists
- Notifications for social interactions

## Technologies Used

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT and bcryptjs
- **File Upload:** Multer

## Project Structure

```text
Vibely/
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── uploads/
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── profile.html
│   ├── users.html
│   ├── notifications.html
│   └── public-profile.html
├── screenshots/
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/harshitha-vanga/Vibely.git
cd Vibely
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the backend folder:

```env
PORT=5051
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_private_secret
```

Use your own private values. Never upload `.env` to GitHub.

### 4. Start the backend

```bash
npm run dev
```

Backend URL: `http://127.0.0.1:5051`

### 5. Start the frontend

Open the `frontend` folder in VS Code and run `index.html` using the Live Server extension.

## Screenshots

## Screenshots

### 1. Login Page
![Vibely Login](screenshots/login.png)

### 2. Registration Page
![Vibely Registration](screenshots/register.png)

### 3. Home Feed
![Vibely Home Feed](screenshots/home-feed.png)

### 4. My Profile
![Vibely Profile](screenshots/my-profile.png)

### 5. Discover Users
![Vibely Discover](screenshots/discover.png)

### 6. Notifications
![Vibely Notifications](screenshots/notifications.png)

## Project Purpose

Vibely was developed as a social media platform project for the CodeAlpha Internship, demonstrating frontend development, backend API development, database integration, and user authentication.

## Author

**GitHub:** [harshitha-vanga](https://github.com/harshitha-vanga)

**Project:** Vibely – Social Media Platform