// auth.js
import { auth, onAuthStateChanged, signOut } from '../../config/firebase.js';


// Check if user is admin
export function checkAdminRole() {
    return new Promise((resolve, reject) => {
        onAuthStateChanged(auth, async (user) => {
            if (!user) return reject("Not logged in");
            try {
                const idTokenResult = await user.getIdTokenResult(true);
                const role = idTokenResult.claims.role || "member";
                if (role !== "admin") return reject("Access denied. Admins only.");
                resolve(user);
            } catch (error) {
                reject(error);
            }
        });
    });
}

// Logout handler
export function logoutHandler() {
    document.getElementById("logoutBtn")?.addEventListener("click", async () => {
        if (confirm('Are you sure you want to logout?')) {
            try {
                await signOut(auth);
                localStorage.removeItem('jwtToken');

                const dashboard = document.getElementById('dashboard');
                if (dashboard) {
                    dashboard.style.animation = 'slideOut 0.5s ease-in forwards';
                    setTimeout(() => {
                        window.location.href = "../../Landing/index.html";
                    }, 500);
                } else {
                    // fallback if dashboard element is missing
                    window.location.href = '../../user/auth/login/login.html';
                }
            } catch (error) {
                console.error("Sign out error:", error);
                alert("Error signing out, please try again.");
            }
        }
    });
}