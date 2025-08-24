import { db, collection, getDocs, addDoc, doc, updateDoc, deleteDoc, getDoc, showLoader, hideLoader } from '../../../config/firebase.js';

// DOM Elements
const dietPlansGrid = document.getElementById('dietPlansGrid');
const dietForm = document.getElementById('dietForm');
const dietFormElement = document.getElementById('dietFormElement');

// ====== Render Diet Plans in Grid ======
function renderDietPlans(plans) {
    dietPlansGrid.innerHTML = '';
    if (!plans || plans.length === 0) {
        dietPlansGrid.innerHTML = '<p>No diet plans available.</p>';
        return;
    }

    plans.forEach(plan => {
        const card = document.createElement('div');
        card.className = 'diet-plan-card';

        card.innerHTML = `
            <h4>${plan.name}</h4>
            <div class="description">${plan.description}</div>
            <button class="view-details-btn">View Details</button>
        `;

        // Open modal on button click
        card.querySelector('.view-details-btn').addEventListener('click', e => {
            e.stopPropagation();
            showDietModal(plan);
        });

        dietPlansGrid.appendChild(card);
    });
}

// ====== Show Modal ======
function showDietModal(plan) {
    let modal = document.getElementById('dietModal');

    // Create modal only once
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'dietModal';
        modal.className = 'modal hidden';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close-btn">&times;</span>
                <h3 id="modalPlanName"></h3>
                <h5>Meals:</h5>
                <ul id="modalPlanMeals"></ul>
                <div class="action-buttons">
                    <button class="edit-btn">Edit</button>
                    <button class="delete-btn">Delete</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Close modal on clicking X or outside content
        modal.querySelector('.close-btn').addEventListener('click', () => modal.classList.add('hidden'));
        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.add('hidden');
        });
    }

    // Always select content elements after modal exists
    const nameElem = modal.querySelector('#modalPlanName');
    const mealsElem = modal.querySelector('#modalPlanMeals');
    const editBtn = modal.querySelector('.edit-btn');
    const deleteBtn = modal.querySelector('.delete-btn');

    if (!nameElem || !mealsElem || !editBtn || !deleteBtn) {
        console.error('Modal elements not found');
        return;
    }

    nameElem.textContent = plan.name;
    mealsElem.innerHTML = plan.meals.map(m => `<li>${m}</li>`).join('');

    // Action buttons
    editBtn.onclick = () => {
        modal.classList.add('hidden');
        window.editDietPlan(plan.id);
    };
    deleteBtn.onclick = () => {
        modal.classList.add('hidden');
        window.deleteDietPlanFirebase(plan.id);
    };

    modal.classList.remove('hidden');
}


// ====== Load all Diet Plans ======
export async function loadDietPlans() {
    dietPlansGrid.innerHTML = '<p>Loading...</p>';
    showLoader("Loading Diet Plans...");
    try {
        const snapshot = await getDocs(collection(db, 'dietPlans'));
        const plans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderDietPlans(plans);
    } catch (err) {
        console.error('Error loading diet plans:', err);
        dietPlansGrid.innerHTML = '<p>Error loading diet plans</p>';
    } finally {
        hideLoader();
    }
}

// ====== Add / Update Diet Plan ======
export async function handleDietFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('dietPlanId')?.value;
    const name = document.getElementById('dietPlanName').value;
    const type = document.getElementById('dietPlanType').value;
    const description = document.getElementById('dietPlanDescription').value;
    const meals = document.getElementById('dietPlanMeals').value.split('\n').filter(m => m.trim());
    const data = { name, type, description, meals };

    showLoader("Saving Diet Plan...");
    try {
        if (id) {
            await updateDoc(doc(db, 'dietPlans', id), data);
        } else {
            await addDoc(collection(db, 'dietPlans'), data);
        }
        dietForm.classList.add('hidden');
        dietFormElement.reset();
        document.getElementById('dietPlanId')?.remove();
        loadDietPlans();
    } catch (err) {
        console.error('Error saving diet plan:', err);
        alert('Failed to save diet plan. See console.');
    } finally {
        hideLoader();
    }
}

// ====== Edit Diet Plan ======
window.editDietPlan = async function(id) {
    showLoader("Loading Diet Plan...");
    try {
        const planSnap = await getDoc(doc(db, 'dietPlans', id));
        if (!planSnap.exists()) return alert('Diet plan not found!');

        const plan = planSnap.data();
        dietForm.classList.remove('hidden');

        let hiddenInput = document.getElementById('dietPlanId');
        if (!hiddenInput) {
            hiddenInput = document.createElement('input');
            hiddenInput.type = 'hidden';
            hiddenInput.id = 'dietPlanId';
            dietFormElement.appendChild(hiddenInput);
        }
        hiddenInput.value = id;

        document.getElementById('dietPlanName').value = plan.name;
        document.getElementById('dietPlanType').value = plan.type;
        document.getElementById('dietPlanDescription').value = plan.description;
        document.getElementById('dietPlanMeals').value = plan.meals.join('\n');

    } catch (err) {
        console.error('Error editing diet plan:', err);
        alert('Failed to load diet plan for editing.');
    } finally {
        hideLoader();
    }
};

// ====== Delete Diet Plan ======
window.deleteDietPlanFirebase = async function(id) {
    if (!confirm('Are you sure you want to delete this diet plan?')) return;
    showLoader("Deleting Diet Plan...");
    try {
        await deleteDoc(doc(db, 'dietPlans', id));
        loadDietPlans();
    } catch (err) {
        console.error('Error deleting diet plan:', err);
        alert('Failed to delete diet plan.');
    } finally {
        hideLoader();
    }
};

// ====== Initialize Diet Section ======
export function initDietPlans() {
    document.getElementById('addDietPlanBtn').addEventListener('click', () => {
        dietForm.classList.remove('hidden');
        dietFormElement.reset();
        document.getElementById('dietPlanId')?.remove();
    });

    document.getElementById('cancelDietForm').addEventListener('click', () => {
        dietForm.classList.add('hidden');
    });

    dietFormElement.addEventListener('submit', handleDietFormSubmit);

    loadDietPlans();
}
