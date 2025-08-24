// profile.js
import { db, collection, query, where, getDocs, showLoader, hideLoader } from '../../../config/firebase.js';
import { auth, sendPasswordResetEmail } from '../../../config/firebase.js';
import { logoutHandler } from '../../../user/auth/auth.js';

export async function initProfile() {
    showLoader("Loading profile...");

    try {
        const storedUid = localStorage.getItem('uid');
        if (!storedUid) {
            logoutHandler();
            window.location.href = "../../user/auth/login/login.html";
            return;
        }

        // ===== Query members collection by uid =====
        const membersRef = collection(db, "members");
        const q = query(membersRef, where("uid", "==", storedUid));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            const userDocSnap = querySnapshot.docs[0];
            const data = userDocSnap.data();

            // ===== Populate profile fields =====
            const nameEl = document.getElementById("name");
            const emailEl = document.getElementById("email");
            const phoneEl = document.getElementById("phone");
            const addressEl = document.getElementById("address");
            const genderEl = document.getElementById("gender");
            const membershipEl = document.getElementById("membership");
            const joinDateEl = document.getElementById("joinDate");
            const lastUpdatedEl = document.getElementById("lastUpdated");
            const heightEl = document.getElementById("height");
            const weightEl = document.getElementById("weight");

            if (nameEl) nameEl.textContent = data.name || "N/A";
            if (emailEl) emailEl.textContent = data.email || "N/A";
            if (phoneEl) phoneEl.textContent = data.phone || "Not provided";
            if (membershipEl) membershipEl.textContent = data.packageType || "None";
            if (addressEl) addressEl.textContent = data.address || "Not provided";
            if (genderEl) genderEl.textContent = data.gender || "Not specified";
            if (joinDateEl) joinDateEl.textContent = data.joinDate?.toDate().toLocaleDateString() || "N/A";
            if (lastUpdatedEl) lastUpdatedEl.textContent = data.lastUpdated?.toDate().toLocaleDateString() || "N/A";
            if (heightEl) heightEl.textContent = data.height || "N/A";
            if (weightEl) weightEl.textContent = data.weight || "N/A";

            // ===== Forgot Password Button Handler =====
            const forgotBtn = document.getElementById('forgotPasswordBtn');
            if (forgotBtn) {
                forgotBtn.addEventListener('click', async () => {
                    const email = data.email; // use profile email
                    if (!email) {
                        alert("No email found to reset password.");
                        return;
                    }

                    try {
                        showLoader("Sending password reset email..."); // show loader
                        await sendPasswordResetEmail(auth, email);
                        alert("Password reset email sent! Check your inbox."); // success alert
                    } catch (error) {
                        console.error("Password reset error:", error);
                        let errorMessage = "Failed to send password reset email.";
                        if (error.code === "auth/user-not-found") errorMessage = "Email not registered.";
                        alert(errorMessage); // error alert
                    } finally {
                        hideLoader(); // hide loader after operation
                    }
                });
            }

        } else {
            console.warn("Member document not found in Firestore.");
            alert("Your profile is not set up yet.");
        }

    } catch (error) {
        console.error("Error loading profile:", error);
        alert("Failed to load profile. Please try again later.");
    } finally {
        hideLoader();
    }
}
