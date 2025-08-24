// ====== Imports ======
import { auth, db, collection, getDocs, doc, getDoc, addDoc, updateDoc, deleteDoc, Timestamp,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
    showLoader, hideLoader } from '../../../config/firebase.js';

import { checkAdminRole } from '../../../user/auth/auth.js';


let isAddingMember = false;
let members = [];
let editingMemberId = null;

// ====== Elements ======
const addMemberBtn = document.getElementById('addMemberBtn');
const memberForm = document.getElementById('memberForm');
const cancelMemberForm = document.getElementById('cancelMemberForm');
const memberFormElement = document.getElementById('memberFormElement');
const membersTableBody = document.getElementById('membersTableBody');
const memberFormTitle = document.getElementById('memberFormTitle');


// ====== Search Members ======
document.getElementById('memberSearch')?.addEventListener('input', searchMembers);
function searchMembers() {
    const searchTerm = document.getElementById('memberSearch').value.toLowerCase();
    const filteredMembers = members.filter(member =>
        member.name.toLowerCase().includes(searchTerm) ||
        member.email.toLowerCase().includes(searchTerm)
    );
    renderMembers(filteredMembers);
}

// ====== Show/Cancel Form ======
addMemberBtn?.addEventListener('click', () => {
    editingMemberId = null;
    memberFormTitle.textContent = 'Add New Member';
    memberFormElement.reset();
    memberForm.classList.remove('hidden');
});

cancelMemberForm?.addEventListener('click', () => {
    memberForm.classList.add('hidden');
    editingMemberId = null;
});

// ====== Submit Member Form ======
memberFormElement?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = memberFormElement.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    const name = document.getElementById('memberName').value.trim();
    const email = document.getElementById('memberEmail').value.trim();
    const phone = document.getElementById('memberPhone').value.trim();
    const gender = document.querySelector('input[name="memberGender"]:checked')?.value || '';
    const address = document.getElementById('memberAddress').value.trim();
    const dateOfBirthInput = document.getElementById('memberDateOfBirth').value;
    const height = parseFloat(document.getElementById('memberHeight').value);
    const weight = parseFloat(document.getElementById('memberWeight').value);
    const packageType = document.getElementById('memberPackage').value;

    if (!name || !email || !phone || !packageType || !gender || !address || !dateOfBirthInput || !Number.isFinite(height) || !Number.isFinite(weight)) {
        alert('Please fill all required fields correctly.');
        submitBtn.disabled = false;
        return;
    }

    const dob = Timestamp.fromDate(new Date(dateOfBirthInput));
    const joinDate = Timestamp.fromDate(new Date());
    const expiryDate = Timestamp.fromDate(calculateExpiryDate(new Date(), packageType));
    const lastUpdated = Timestamp.fromDate(new Date());

    try {
        showLoader(editingMemberId ? "Updating member..." : "Adding member...");
        if (editingMemberId) {
            await updateDoc(doc(db, "members", editingMemberId), {
                name, email, phone, gender, address,
                dateOfBirth: dob, height, weight, packageType,
                expiryDate, lastUpdated
            });
            alert("Member updated!");
        } else {
            if (isAddingMember) return;
            isAddingMember = true;

            const adminEmail = auth.currentUser.email;
            const adminPassword = prompt("Enter admin password to confirm adding member:");
            if (!adminPassword) throw new Error("Admin password required");

            const userCredential = await createUserWithEmailAndPassword(auth, email, "gymflow@123");
            const newMemberUID = userCredential.user.uid;

            await signOut(auth);
            await signInWithEmailAndPassword(auth, adminEmail, adminPassword);

            await addDoc(collection(db, "members"), {
                name, email, phone, gender, address,
                dateOfBirth: dob, height, weight,
                initialHeight: height, initialWeight: weight,
                packageType, joinDate, expiryDate, lastUpdated,
                uid: newMemberUID
            });
            alert("Member added. Default password: gymflow@123");
        }

        memberForm.classList.add('hidden');
        editingMemberId = null;
        loadMembers();
    } catch (err) {
        console.error(err);
        alert(err.message || "Operation failed");
    } finally {
        hideLoader();
        isAddingMember = false;
        submitBtn.disabled = false;
    }
});

// ====== Load Members ======
export async function loadMembers() {
    membersTableBody.innerHTML = '';
    members = [];
    showLoader("Loading members...");
    try {
        const snapshot = await getDocs(collection(db, "members"));
        snapshot.forEach(docSnap => members.push({ id: docSnap.id, ...docSnap.data() }));
        renderMembers();
    } catch (err) {
        console.error("Error loading members:", err);
    } finally {
        hideLoader();
    }
}

// ====== Render Members ======
function renderMembers(memberList = members) {
    membersTableBody.innerHTML = '';
    if (!memberList.length) {
        membersTableBody.innerHTML = '<tr><td colspan="7">No members found</td></tr>';
        return;
    }

    memberList.forEach(member => {
        const expiry = member.expiryDate?.toDate().toLocaleDateString() || '';
        const dob = member.dateOfBirth?.toDate().toLocaleDateString() || '';
        const bmi = member.height && member.weight ? calculateBMI(member.height, member.weight) : '';
        membersTableBody.innerHTML += `
            <tr>
                <td>${member.name}</td>
                <td>${member.phone}</td>
                <td>${calculateAge(dob)}</td>
                <td>${bmi}</td>
                <td>${expiry}</td>
                <td>
                    <button class="action-btn delete-btn" onclick="deleteMember('${member.id}')">Delete</button>
                    <button class="action-btn edit-btn" onclick="editMember('${member.id}')">Edit</button>
                    <button class="action-btn view-btn" onclick="viewMember('${member.id}')">View</button>
                </td>
            </tr>
        `;
    });
}

// ====== Delete/Edit/View ======
window.deleteMember = async function (id) {
    if (confirm('Are you sure you want to delete this member?')) {
        try {
            await deleteDoc(doc(db, "members", id));
            alert('Member deleted.');
            loadMembers();
        } catch (error) {
            console.error("Error deleting member:", error);
            alert('Failed to delete member.');
        }
    }
};

window.editMember = async function (id) {
    try {
        const docSnap = await getDoc(doc(db, "members", id));
        if (!docSnap.exists()) {
            alert("Member not found.");
            return;
        }
        const member = docSnap.data();
        document.getElementById('memberName').value = member.name || '';
        document.getElementById('memberEmail').value = member.email || '';
        document.getElementById('memberPhone').value = member.phone || '';
        document.getElementById('memberPackage').value = member.packageType || '';
        if (member.gender) {
            const genderRadio = document.querySelector(`input[name="memberGender"][value="${member.gender}"]`);
            if (genderRadio) genderRadio.checked = true;
        }
        document.getElementById('memberAddress').value = member.address || '';
        if (member.dateOfBirth?.toDate) {
            const d = member.dateOfBirth.toDate();
            document.getElementById('memberDateOfBirth').value = d.toISOString().substring(0, 10);
        }
        document.getElementById('memberHeight').value = member.height || '';
        document.getElementById('memberWeight').value = member.weight || '';
        memberFormTitle.textContent = 'Edit Member';
        memberForm.classList.remove('hidden');
        editingMemberId = id;
    } catch (error) {
        console.error("Error fetching member data:", error);
        alert("Failed to load member data.");
    }
};

window.viewMember = async function (id) {
    try {
        const docSnap = await getDoc(doc(db, "members", id));
        if (!docSnap.exists()) {
            alert("Member not found.");
            return;
        }
        const member = docSnap.data();
        const joinDateFormatted = member.joinDate?.toDate().toLocaleDateString() || '';
        const dobFormatted = member.dateOfBirth?.toDate().toLocaleDateString() || '';
        const age = calculateAge(dobFormatted);
        const bmi = calculateBMI(member.height, member.weight);
        document.getElementById('memberDetailsContent').innerHTML = `
            <div class="member-card">
                <h3>Member Details</h3>
                <div class="member-grid">
                    <div><span class="label">Name:</span> ${member.name}</div>
                    <div><span class="label">Email:</span> ${member.email}</div>
                    <div><span class="label">Phone:</span> ${member.phone}</div>
                    <div><span class="label">Gender:</span> ${member.gender}</div>
                    <div><span class="label">Date of Birth:</span> ${dobFormatted} <small>(Age: ${age})</small></div>
                    <div><span class="label">Join Date:</span> ${joinDateFormatted}</div>
                    <div><span class="label">Initial Height:</span> ${member.initialHeight} cm</div>
                    <div><span class="label">Current Height:</span> ${member.height} cm</div>
                    <div><span class="label">Expiry Date:</span> ${member.expiryDate?.toDate().toLocaleDateString() || 'N/A'}</div>
                    <div><span class="label">Initial Weight:</span> ${member.initialWeight} kg</div>
                    <div><span class="label">Current Weight:</span> ${member.weight} kg</div>
                    <div><span class="label">BMI:</span> ${bmi}</div>
                    <div><span class="label">Package:</span> ${member.packageType}</div>
                    <div><span class="label">Last Updated:</span> ${member.lastUpdated?.toDate().toLocaleString() || 'N/A'}</div>
                    <div><span class="label">Address:</span> ${member.address}</div>
                </div>
            </div>
        `;
        document.getElementById('memberDetailsModal').classList.remove('hidden');
    } catch (error) {
        console.error("Error fetching member data:", error);
        alert("Failed to load member data.");
    }
};

// ====== Utilities ======
function calculateBMI(heightCm, weightKg) {
    if (!heightCm || !weightKg) return 'N/A';
    const heightM = heightCm / 100;
    return (weightKg / (heightM * heightM)).toFixed(2);
}

function calculateAge(dobString) {
    if (!dobString) return null;
    const dob = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age;
}

function calculateExpiryDate(joinDate, packageType) {
    const expiry = new Date(joinDate);
    const months = {
        "1 Month": 1, "3 Months": 3, "6 Months": 6, "12 Months": 12
    }[packageType] || 1;
    expiry.setMonth(expiry.getMonth() + months);
    return expiry;
}

function setDOBMaxDate() {
    const dobInput = document.getElementById('memberDateOfBirth');
    if (!dobInput) return;
    const today = new Date();
    const year = today.getFullYear() - 5;
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    dobInput.setAttribute('max', `${year}-${month}-${day}`);
}
export async function getAllMembers() {
    try {
        const membersCollection = collection(db, 'members');
        const memberSnapshot = await getDocs(membersCollection);

        // Map the documents to an array, including the unique ID for each member
        const memberList = memberSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return memberList;
    } catch (error) {
        console.error("Error getting members:", error);
        return []; // Return an empty array on error
    }
}
// ====== Export init ======
export function initMembers() {
    checkAdminRole()
        .then(() => {
            setDOBMaxDate();
            loadMembers();
        })
        .catch(err => {
            console.error("Access denied:", err);
            window.location.href = "../../user/auth/login/login.html";
        });
}
