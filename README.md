# Gym Management System

A web-based platform for managing gym operations, including member administration, billing, and notifications, built with modern front-end technologies and a Firebase back-end.

## Table of Contents

- [About The Project](#about-the-project)
- [Features](#features)
- [Built With](#built-with)
- [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
- [Usage](#usage)
- [Future Scope](#future-scope)
- [Contact](#contact)

---

## About The Project

This project is a comprehensive **Gym Management System** designed to replace inefficient, manual record-keeping with a secure, centralized digital solution. It addresses the common operational challenges faced by fitness centers, such as member tracking, billing inaccuracies, and disconnected communication channels.

The system provides a streamlined interface for both gym administrators and members, enhancing operational workflow and improving the overall member experience.

---

## Features

The application is divided into two main roles with distinct functionalities:

### 👤 Admin Module
- **Member Management:** Full CRUD (Create, Read, Update, Delete) functionality for member profiles.
- **Billing Management:** Create bills, track payment status (`paid`, `unpaid`, `overdue`), and manage billing history.
- **Notifications:** Send system-wide or member-specific notifications for announcements or payment reminders.
- **Diet & Supplement Management:** Add and manage diet plans and a catalog of available supplements.
- **Reporting:** View a dashboard with key metrics like total members and revenue.

### 🏋️ Member Module
- **Secure Login:** Members can log in to their personal dashboard.
- **View Bill Receipts:** Access a complete history of past payments and view detailed receipts.
- **View Notifications:** Receive and view important updates, payment reminders, and alerts from the gym.
- **Pay Bills:** A dedicated function to handle bill payments directly through the platform.

---

## Built With

This project was built using modern, scalable web technologies.

- **Front-End:**
    - HTML5
    - CSS3
    - JavaScript (ES6 Modules)
- **Back-End & Database:**
    - **Firebase**
        - **Firestore:** Real-time NoSQL database for all application data.
        - **Firebase Authentication:** For secure user login and role-based access control.
        - **Firebase Hosting:** To deploy and serve the application.

---

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

- A modern web browser (e.g., Chrome, Firefox).
- A code editor (e.g., VS Code).
- [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension for VS Code (or any local web server) to avoid CORS issues.

### Installation

1.  **Clone the repo:**
    ```sh
    git clone [https://github.com/your-username/your-repo-name.git](https://github.com/your-username/your-repo-name.git)
    ```
2.  **Navigate to the project directory:**
    ```sh
    cd your-repo-name
    ```
3.  **Configure Firebase:**
    - Create a new project on the [Firebase Console](https://console.firebase.google.com/).
    - Create a `config/firebase.js` file in your project.
    - Copy your Firebase project's configuration object into `firebase.js` and export the initialized services (e.g., `auth`, `db`).
    - Make sure to set up **Firestore** and **Authentication** (Email/Password) in your Firebase project.

4.  **Run the application:**
    - Open the project folder in VS Code.
    - Right-click on your main `index.html` file and select "Open with Live Server".

---

## Usage

- **Admin Access:** Navigate to the admin login page and use the credentials for an admin user. The admin dashboard provides full control over gym operations.
- **Member Access:** Navigate to the member login page. After logging in, members can view their billing history and notifications.

---

## Future Scope

Potential enhancements for the future include:
- **Trainer Module:** A dedicated interface for trainers to manage clients.
- **Workout Tracking:** Allow members to log workouts and track progress.
- **Class Scheduling:** A system for booking and managing group classes.
- **Payment Gateway Integration:** Integrate with Stripe or PayPal for real-time online payments.

---

## Contact

Your Name - [souravkumarnayak041@gmail.com](mailto:souravkumarnayak041@gmail.com)

Project Link: [https://github.com/Sourav-Kumar-Nayak/GYM-Management-System.git](https://github.com/Sourav-Kumar-Nayak/GYM-Management-System.git)
