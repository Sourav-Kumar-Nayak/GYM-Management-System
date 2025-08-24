// Import necessary functions from the Firebase SDK
import { auth, db, collection, query, where, getDocs, doc, getDoc, updateDoc, addDoc, onAuthStateChanged, orderBy, Timestamp } from '../config/firebase.js';

// Import the logout handler from the user's authentication module
import { logoutHandler } from '../user/auth/auth.js';

// Global variable to store the member's document ID after initial lookup
let memberDocID = null;

// This is the main entry point, running after the HTML document is fully loaded.
document.addEventListener('DOMContentLoaded', () => {
    // Check the user's authentication state in real-time.
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            console.log("User is logged in:", user.uid);

            // --- EFFICENCY IMPROVEMENT: Lookup member ID only once ---
            try {
                const userEmail = auth.currentUser.email;
                const memberQuery = query(collection(db, "members"), where("email", "==", userEmail));
                const memberSnapshot = await getDocs(memberQuery);

                if (memberSnapshot.empty) {
                    console.error("Member profile not found. Redirecting to login.");
                    window.location.href = "../Landing/index.html";
                    return;
                }

                memberDocID = memberSnapshot.docs[0].id;
                console.log("Member Document ID found:", memberDocID);
            } catch (error) {
                console.error("Error fetching member document:", error);
                window.location.href = "../Landing/index.html";
                return;
            }
            // -----------------------------------------------------------------

            // Now, pass the memberDocID to functions that need it
            loadReceipts();
            loadNotifications(user.uid);

            // Set up the event listener for the logout button.
            logoutHandler();

        } else {
            // If no user is logged in, redirect them to the login page.
            console.log("No user logged in, redirecting...");
            // IMPORTANT: Update this path to your actual login page.
            window.location.href = "../Landing/index.html";
        }
    });
});

// --- UI and Navigation ---

/**
 * Shows the specified section (receipts or notifications) and hides the other.
 * This function is attached to the window object to be accessible from the HTML onclick attribute.
 * @param {string} sectionId - The ID of the section to display.
 */
window.showSection = function(sectionId) {
    document.getElementById('receiptsSection').style.display = 'none';
    document.getElementById('notificationsSection').style.display = 'none';
    document.getElementById(sectionId).style.display = 'block';
}

/**
 * Closes the receipt details modal.
 */
window.closeModal = function() {
    document.getElementById('receiptModal').style.display = 'none';
}

// Close modal if user clicks outside of it
window.onclick = function(event) {
    const modal = document.getElementById('receiptModal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
}

// --- Dynamic Data Loading ---

/**
 * Fetches and displays notifications for the current user from Firestore.
 * It gets notifications sent to 'all' members and those sent specifically to the user.
 * @param {string} userId - The UID of the currently logged-in user.
 */
async function loadNotifications(userId) {
    const notificationsContainer = document.querySelector('.notifications-container');
    notificationsContainer.innerHTML = '<h4>Loading notifications...</h4>'; // Show a loading message

    try {
        // Create two separate queries: one for 'all' members and one for the specific user.
        const allMembersQuery = query(collection(db, 'notifications'), where('target', '==', 'all'));
        const specificUserQuery = query(collection(db, 'notifications'), where('targetMemberId', '==', userId));

        // Execute both queries in parallel for efficiency.
        const [allMembersSnapshot, specificUserSnapshot] = await Promise.all([
            getDocs(allMembersQuery),
            getDocs(specificUserQuery)
        ]);

        // Use a Map to combine results and automatically handle duplicates.
        const notificationsMap = new Map();
        allMembersSnapshot.forEach(doc => notificationsMap.set(doc.id, { id: doc.id, ...doc.data() }));
        specificUserSnapshot.forEach(doc => notificationsMap.set(doc.id, { id: doc.id, ...doc.data() }));

        notificationsContainer.innerHTML = ''; // Clear the container before rendering

        if (notificationsMap.size === 0) {
            notificationsContainer.innerHTML = '<p>No notifications found.</p>';
            return;
        }

        // Convert the map to an array and sort by date, with the newest first.
        const notifications = Array.from(notificationsMap.values()).sort((a, b) => b.date.seconds - a.date.seconds);

        // Render each notification card.
        notifications.forEach(notif => {
            renderNotification(notificationsContainer, notif);
        });

    } catch (error) {
        console.error("Error loading notifications:", error);
        notificationsContainer.innerHTML = '<p class="error-message">Could not load notifications.</p>';
    }
}

/**
 * Fetches and displays bill receipts for the current user from Firestore.
 * This function now uses the pre-fetched memberDocID.
 */
async function loadReceipts() {
    const receiptsContainer = document.querySelector('.receipts-container');
    receiptsContainer.innerHTML = '<h4>Loading receipts...</h4>';

    // Use the global memberDocID variable
    if (!memberDocID) {
        receiptsContainer.innerHTML = '<p>Member ID not available. Please refresh or re-login.</p>';
        return;
    }

    try {
        // Use the memberDocID to query the 'bills' collection
        console.log("Inside receipts...", memberDocID);
        const q = query(collection(db, "bills"), where("memberId", "==", memberDocID), orderBy("createdDate", "desc"));
        const querySnapshot = await getDocs(q);
        // Correct way to log: console.log(querySnapshot.docs);

        receiptsContainer.innerHTML = '';

        if (querySnapshot.empty) {
            receiptsContainer.innerHTML = '<p>No receipts found.</p>';
            return;
        }

        querySnapshot.forEach((doc) => {
            // CORRECT: The .data() method is called on the individual 'doc' object.
            console.log("Document data:", doc.data());
            renderReceipt(receiptsContainer, { id: doc.id, ...doc.data() });
        });
    } catch (error) {
        console.error("Error loading receipts: ", error);
        receiptsContainer.innerHTML = '<p class="error-message">Could not load receipts.</p>';
    }
}

// --- Dynamic Rendering ---

/**
 * Renders a single notification card and appends it to the container.
 * @param {HTMLElement} container - The HTML element to append the card to.
 * @param {object} notif - The notification data object from Firestore.
 */
function renderNotification(container, notif) {
    const card = document.createElement('div');
    card.className = 'notification-card';

    // Customize the icon and card style based on the notification's subject.
    let icon = '📄'; // Default icon
    if (notif.subject.toLowerCase().includes('due')) {
        icon = '⚠️';
        card.classList.add('urgent');
    } else if (notif.subject.toLowerCase().includes('confirmed')) {
        icon = '✅';
    }

    // Conditionally add a "Pay Now" or "View" button based on the notification type.
    let actionButton = '';
    if (notif.subject.toLowerCase().includes('due') && notif.billId) {
        actionButton = `<button class="pay-now-btn" onclick="payBill('${notif.billId}')">Pay Now</button>`;
    } else if (notif.subject.toLowerCase().includes('receipt') && notif.receiptId) {
        actionButton = `<button class="view-btn" onclick="viewReceipt('${notif.receiptId}')">View</button>`;
    }

    card.innerHTML = `
        <div class="notification-icon">${icon}</div>
        <div class="notification-content">
            <h4>${notif.subject}</h4>
            <p>${notif.message}</p>
            <span class="notification-date">${notif.date.toDate().toLocaleDateString()}</span>
        </div>
        ${actionButton}
    `;
    container.appendChild(card);
}

/**
 * Renders a single receipt card and appends it to the container.
 * @param {HTMLElement} container - The HTML element to append the card to.
 * @param {object} receipt - The receipt data object from Firestore.
 */
function renderReceipt(container, receipt) {
    const card = document.createElement('div');
    card.className = 'receipt-card';

    card.innerHTML = `
        <h3>${receipt.title}</h3>
        <p class="amount">$${receipt.amount.toFixed(2)}</p>
        <p class="date">Paid: ${receipt.createdDate.toDate().toLocaleDateString()}</p>
        <button class="view-btn" onclick="viewReceipt('${receipt.id}')">View Receipt</button>
    `;
    container.appendChild(card);
}

// --- Actions and Modals ---

/**
 * Fetches details for a specific receipt and displays them in a modal.
 * @param {string} receiptId - The ID of the receipt to view.
 */
window.viewReceipt = async function(receiptId) {
    const modal = document.getElementById('receiptModal');
    const receiptDetails = document.getElementById('receiptDetails');
    receiptDetails.innerHTML = `<h3>Loading receipt...</h3>`;
    modal.style.display = 'block';

    try {
        const docRef = doc(db, "receipts", receiptId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            receiptDetails.innerHTML = `
                <div class="receipt-details">
                    <h3>Receipt Details</h3>
                    <div class="receipt-info">
                        <div><strong>Service:</strong><br>${data.title}</div>
                        <div><strong>Member:</strong><br>${data.memberName}</div>
                        <div><strong>Type:</strong><br>${data.membershipType}</div>
                        <div><strong>Date:</strong><br>${data.createdDate.toDate().toLocaleDateString()}</div>
                        <div><strong>Payment Method:</strong><br>${data.paymentMethod}</div>
                        <div><strong>Transaction ID:</strong><br>${data.transactionId}</div>
                    </div>
                    <div style="margin-bottom: 15px;">
                        <strong>Description:</strong><br>
                        ${data.description}
                    </div>
                    <div class="receipt-total">
                        Total Amount: $${data.amount.toFixed(2)}
                    </div>
                </div>
            `;
        } else {
            receiptDetails.innerHTML = `<h3>Receipt not found.</h3>`;
        }
    } catch (error) {
        console.error("Error fetching receipt details:", error);
        receiptDetails.innerHTML = `<h3 class="error-message">Could not load receipt details.</h3>`;
    }
}

/**
 * Simulates a bill payment process.
 * In a real application, this would integrate with a payment gateway.
 * @param {string} billId - The ID of the bill to pay.
 */
window.payBill = async function(billId) {
    if (!billId) {
        alert("Payment cannot be processed: bill information is missing.");
        return;
    }

    if (confirm("You are about to pay for your membership. Proceed?")) {
        const userId = auth.currentUser.uid;

        // Use the global memberDocID variable
        if (!memberDocID) {
            alert("Payment failed: Member ID not found. Please refresh or re-login.");
            return;
        }

        try {
            // 1. Get the original bill details
            const billDocRef = doc(db, "bills", billId);
            const billSnap = await getDoc(billDocRef);
            if (!billSnap.exists()) {
                alert("Bill not found.");
                return;
            }
            const billData = billSnap.data();

            // 2. Update the bill status to 'paid'
            await updateDoc(billDocRef, {
                status: 'paid'
            });

            // 3. Create a new receipt document
            const newReceiptData = {
                memberId: memberDocID, // Now uses the consistent member document ID
                title: billData.description,
                memberName: billData.memberName,
                membershipType: billData.description,
                amount: billData.amount,
                date: Timestamp.now(),
                paymentMethod: 'Credit Card (Simulated)',
                transactionId: 'TXN-' + Date.now(),
                description: billData.description
            };
            const receiptDocRef = await addDoc(collection(db, 'receipts'), newReceiptData);

            // 4. Create a "Payment Confirmed" notification
            const newNotificationData = {
                subject: 'Payment Confirmed',
                message: `Your payment of $${billData.amount.toFixed(2)} for ${billData.description} has been successfully processed.`,
                target: 'specific',
                targetMemberId: userId,
                receiptId: receiptDocRef.id,
                date: Timestamp.now()
            };
            await addDoc(collection(db, 'notifications'), newNotificationData);

            alert('Payment successful! A confirmation has been sent to your notifications.');

            // 5. Reload the receipts and notifications to show the updates
            loadReceipts();
            loadNotifications(userId);

        } catch (error) {
            console.error("Error processing payment:", error);
            alert("Payment failed. Please try again.");
        }
    }
}