// ====== Imports ======
import { db, collection, getDocs, doc, addDoc, updateDoc, deleteDoc, Timestamp, showLoader, hideLoader } from '../../../config/firebase.js';

// REMOVED: Unnecessary import, since we now fetch members directly in this file.
// import { getMembers } from '../members/members.js';

// ====== State & Elements ======
let bills = [];

const createBillBtn = document.getElementById('createBillBtn');
const billFormContainer = document.getElementById('billForm');
const cancelBillFormBtn = document.getElementById('cancelBillForm');
const billFormElement = document.getElementById('billFormElement');
const billMemberSelect = document.getElementById('billMember');
const billsTableBody = document.getElementById('billsTableBody');
const billFilterSelect = document.getElementById('billFilter');


// ====== Initialization ======
/**
 * Main function to initialize the billing module.
 */
export function initBilling() {
    setupEventListeners();
    populateBillMemberSelect();
    loadBills();
}

/**
 * Fetches member data from Firestore.
 * @returns {Promise<Array<Object>>} An array of member objects.
 */
async function getMembersData() {
    try {
        const snapshot = await getDocs(collection(db, 'members'));
        const members = [];
        snapshot.forEach(docSnap => members.push({ id: docSnap.id, ...docSnap.data() }));
        return members;
    } catch (error) {
        console.error("Error fetching members for dropdown:", error);
        return [];
    }
}

// ====== Event Listeners ======
function setupEventListeners() {
    createBillBtn?.addEventListener('click', () => billFormContainer.classList.remove('hidden'));
    cancelBillFormBtn?.addEventListener('click', () => billFormContainer.classList.add('hidden'));
    billFormElement?.addEventListener('submit', handleBillFormSubmit);
    billFilterSelect?.addEventListener('change', handleBillFilterChange);
    billsTableBody?.addEventListener('click', handleBillTableActions);
}


// ====== CRUD Functions ======
/**
 * Adds a new bill to the Firestore database.
 * @param {Object} billData - The data for the new bill.
 */
export async function addBill(billData) {
    showLoader("Adding bill...");
    try {
        await addDoc(collection(db, 'bills'), {
            ...billData,
            status: 'unpaid',
            createdDate: Timestamp.fromDate(new Date())
        });
        alert('Bill created successfully!');
        billFormContainer.classList.add('hidden');
        loadBills();
    } catch (error) {
        console.error("Error adding bill: ", error);
        alert("Failed to add bill. Please try again.");
    } finally {
        hideLoader();
    }
}

/**
 * Marks a bill as paid in the Firestore database.
 * @param {string} billId - The ID of the bill to update.
 */
async function markPaid(billId) {
    if (confirm('Are you sure you want to mark this bill as Paid?')) {
        showLoader("Updating bill status...");
        try {
            await updateDoc(doc(db, 'bills', billId), { status: 'paid' });
            alert('Bill marked as paid!');
            loadBills();
        } catch (error) {
            console.error("Error marking bill as paid: ", error);
            alert("Failed to update bill status.");
        } finally {
            hideLoader();
        }
    }
}

/**
 * Deletes a bill from the Firestore database.
 * @param {string} billId - The ID of the bill to delete.
 */
async function deleteBill(billId) {
    if (confirm('Are you sure you want to delete this bill?')) {
        showLoader("Deleting bill...");
        try {
            await deleteDoc(doc(db, 'bills', billId));
            alert('Bill deleted successfully!');
            loadBills();
        } catch (error) {
            console.error("Error deleting bill: ", error);
            alert("Failed to delete bill.");
        } finally {
            hideLoader();
        }
    }
}


// ====== Data Fetching and Rendering ======
/**
 * Fetches and displays bills based on the selected filter.
 * @param {string} [filter='all'] - The filter status ('all', 'paid', 'unpaid', 'overdue').
 */
export async function loadBills(filter = 'all') {
    const billsTableBody = document.getElementById('billsTableBody');
    billsTableBody.innerHTML = '';
    showLoader("Loading bills...");

    let billsToDisplay = [];
    try {
        const snapshot = await getDocs(collection(db, 'bills'));
        bills = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        if (filter === 'overdue') {
            const today = new Date();
            billsToDisplay = bills.filter(bill =>
                bill.status === 'unpaid' && new Date(bill.dueDate) < today
            );
        } else if (filter !== 'all') {
            billsToDisplay = bills.filter(bill => bill.status === filter);
        } else {
            billsToDisplay = bills;
        }

        renderBills(billsToDisplay);
    } catch (error) {
        console.error("Error loading bills:", error);
        billsTableBody.innerHTML = `<tr><td colspan="5">Failed to load bills.</td></tr>`;
    } finally {
        hideLoader();
    }
}

/**
 * Renders the bill data into the table.
 * @param {Array<Object>} billList - The list of bills to render.
 */
function renderBills(billList) {
    const billsTableBody = document.getElementById('billsTableBody');
    billsTableBody.innerHTML = '';
    if (billList.length === 0) {
        billsTableBody.innerHTML = `<tr><td colspan="5">No bills found for this filter.</td></tr>`;
        return;
    }

    billList.forEach(bill => {
        const row = document.createElement('tr');
        const statusClass = bill.status.toLowerCase();

        row.innerHTML = `
            <td>${bill.memberName || 'Unknown'}</td>
            <td>$${bill.amount}</td>
            <td>${bill.dueDate}</td>
            <td><span class="status ${statusClass}">${bill.status}</span></td>
            <td>
                <button class="btn-secondary toggle-status-btn" data-id="${bill.id}" data-action="markPaid" style="${bill.status === 'paid' ? 'display: none;' : ''}">
                    <i class="bi bi-check-circle"></i> Mark Paid
                </button>
                <button class="btn-danger delete-bill-btn" data-id="${bill.id}" data-action="deleteBill">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </td>
        `;
        billsTableBody.appendChild(row);
    });
}

/**
 * Fetches members and populates the bill member dropdown.
 */
async function populateBillMemberSelect() {
    try {
        // UPDATED: Now calls the correct function within this file.
        const members = await getMembersData();
        billMemberSelect.innerHTML = '<option value="">Select Member</option>';
        members.forEach(member => {
            const option = document.createElement('option');
            option.value = member.id; // Store member ID
            option.textContent = member.name; // Display member name
            billMemberSelect.appendChild(option);
        });
    } catch (error) {
        console.error("Error populating member select:", error);
    }
}


// ====== Event Handlers ======
/**
 * Handles the form submission for creating a new bill.
 * @param {Event} e - The form submit event.
 */
function handleBillFormSubmit(e) {
    e.preventDefault();
    const selectedMemberId = billMemberSelect.value;
    const selectedMemberName = billMemberSelect.options[billMemberSelect.selectedIndex].text;

    const billData = {
        memberId: selectedMemberId,
        memberName: selectedMemberName,
        amount: parseFloat(document.getElementById('billAmount').value),
        dueDate: document.getElementById('billDueDate').value,
        description: document.getElementById('billDescription').value
    };

    if (!billData.memberId || !billData.amount || !billData.dueDate) {
        alert("Please fill out all required fields.");
        return;
    }

    addBill(billData);
    billFormElement.reset();
}

/**
 * Handles the change event for the bill filter dropdown.
 * @param {Event} e - The change event.
 */
function handleBillFilterChange(e) {
    const filter = e.target.value;
    loadBills(filter);
}

/**
 * Handles clicks on the bills table using event delegation.
 * @param {Event} e - The click event.
 */
function handleBillTableActions(e) {
    const targetBtn = e.target.closest('button');
    if (!targetBtn) return;

    const action = targetBtn.getAttribute('data-action');
    const billId = targetBtn.getAttribute('data-id');

    if (action === 'markPaid') {
        markPaid(billId);
    } else if (action === 'deleteBill') {
        deleteBill(billId);
    }
}