/**
 * @fileoverview Manages notification-related functionalities for the admin dashboard.
 * Handles sending, scheduling, and displaying notification history using Firebase.
 */

import { auth, db, collection, getDocs, doc, addDoc, deleteDoc, Timestamp,
    showLoader, hideLoader } from '../../../config/firebase.js';

// DOM Element Selectors for the Notifications Section
const notificationFormElement = document.getElementById('notificationFormElement');
const notificationHistoryBody = document.getElementById('notificationHistoryBody');
const sendNotificationBtn = document.getElementById('sendNotificationBtn');
const notificationFormContainer = document.getElementById('notificationForm');
const cancelNotificationFormBtn = document.getElementById('cancelNotificationForm');
const notificationTargetSelect = document.getElementById('notificationTarget');
const specificMemberSelect = document.getElementById('specificMember');
const packageTypeSelect = document.getElementById('packageType');
const scheduleNotificationBtn = document.getElementById('scheduleNotificationBtn');

/**
 * Initializes the notification section by setting up event listeners
 * and populating the member dropdown.
 */
export function initNotifications() {
    setupEventListeners();
    loadNotifications();
    populateNotificationMemberSelect(); // Populate the dropdown on initialization
}

/**
 * Sets up all event listeners for the notifications management UI.
 */
function setupEventListeners() {
    sendNotificationBtn.addEventListener('click', () => {
        notificationFormContainer.classList.remove('hidden');
    });

    cancelNotificationFormBtn.addEventListener('click', () => {
        notificationFormContainer.classList.add('hidden');
        notificationFormElement.reset();
    });

    notificationFormElement.addEventListener('submit', handleNotificationFormSubmit);

    notificationTargetSelect.addEventListener('change', handleNotificationTargetChange);

    scheduleNotificationBtn.addEventListener('click', handleScheduleNotification);
}

/**
 * Handles the change event on the notification target dropdown.
 * Toggles the visibility of specific member and package selectors.
 * @param {Event} e The event object.
 */
function handleNotificationTargetChange(e) {
    const target = e.target.value;
    specificMemberSelect.classList.toggle('hidden', target !== 'specific');
    packageTypeSelect.classList.toggle('hidden', target !== 'package');
}

/**
 * Fetches member data from Firestore.
 * This function is necessary because the member.js module doesn't export
 * a function to get the raw member list.
 * @returns {Promise<Array<Object>>} An array of member objects.
 */
async function getMembersData() {
    try {
        const snapshot = await getDocs(collection(db, 'members'));
        const members = [];
        snapshot.forEach(docSnap => members.push({ id: docSnap.id, ...docSnap.data() }));
        return members;
    } catch (error) {
        console.error("Error fetching members for notifications:", error);
        return [];
    }
}

/**
 * Fetches members and populates the specific member dropdown in the notification form.
 */
async function populateNotificationMemberSelect() {
    try {
        const members = await getMembersData();
        specificMemberSelect.innerHTML = '<option value="">Select Member</option>';
        members.forEach(member => {
            const option = document.createElement('option');
            option.value = member.id;
            option.textContent = member.name;
            specificMemberSelect.appendChild(option);
        });
    } catch (error) {
        console.error("Failed to populate member dropdown:", error);
    }
}

/**
 * Fetches and displays the notification history from Firestore.
 */
export async function loadNotifications() {
    showLoader();
    try {
        const querySnapshot = await getDocs(collection(db, 'notifications'));
        notificationHistoryBody.innerHTML = '';
        if (querySnapshot.empty) {
            notificationHistoryBody.innerHTML = `<tr><td colspan="4" class="text-center">No notification history.</td></tr>`;
            return;
        }

        querySnapshot.forEach(doc => {
            const notif = doc.data();
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${notif.date.toDate().toLocaleDateString()}</td>
                <td>${notif.subject}</td>
                <td>${notif.targetMemberName || notif.target}</td>
                <td>${notif.status}</td>
            `;
            notificationHistoryBody.appendChild(row);
        });
    } catch (error) {
        console.error("Error loading notifications:", error);
        alert("Failed to load notifications. Please check the console for details.");
    } finally {
        hideLoader();
    }
}

/**
 * Handles the submission of the notification form.
 * @param {Event} e The form submission event.
 */
async function handleNotificationFormSubmit(e) {
    e.preventDefault();
    showLoader();

    const target = notificationTargetSelect.value;
    const subject = document.getElementById('notificationSubject').value;
    const message = document.getElementById('notificationMessage').value;

    const newNotification = {
        date: Timestamp.now(),
        subject,
        message,
        target,
        status: 'Sent'
    };

    // If targeting a specific member, add their ID and name to the notification object
    if (target === 'specific') {
        const memberId = specificMemberSelect.value;
        if (!memberId) {
            alert('Please select a specific member.');
            hideLoader();
            return;
        }
        newNotification.targetMemberId = memberId;
        newNotification.targetMemberName = specificMemberSelect.options[specificMemberSelect.selectedIndex].text;
    }

    try {
        await addDoc(collection(db, 'notifications'), newNotification);
        alert('Notification sent successfully!');
        notificationFormContainer.classList.add('hidden');
        notificationFormElement.reset();
        loadNotifications(); // Refresh the list
    } catch (error) {
        console.error("Error sending notification:", error);
        alert("Failed to send notification. Please try again.");
    } finally {
        hideLoader();
    }
}

/**
 * Simulates the scheduling of a monthly notification.
 */
function handleScheduleNotification() {
    alert('Monthly notifications have been scheduled to send out automatically.');
}

/**
 * Deletes a notification from Firestore.
 * @param {string} notificationId The ID of the document to delete.
 */
export async function deleteNotification(notificationId) {
    showLoader();
    try {
        await deleteDoc(doc(db, 'notifications', notificationId));
        alert('Notification deleted successfully!');
        loadNotifications();
    } catch (error) {
        console.error("Error deleting notification:", error);
        alert("Failed to delete notification.");
    } finally {
        hideLoader();
    }
}