import { db, collection, getDocs, addDoc, doc, updateDoc, deleteDoc, getDoc, showLoader, hideLoader } from '../../../config/firebase.js';

const supplementsGrid = document.getElementById('supplementsGrid');
const supplementForm = document.getElementById('supplementForm');
const supplementFormElement = document.getElementById('supplementFormElement');

// Render Supplements in grid
function renderSupplements(supplements) {
    supplementsGrid.innerHTML = '';
    if (!supplements || supplements.length === 0) {
        supplementsGrid.innerHTML = '<p>No supplements available.</p>';
        return;
    }

    supplements.forEach(supp => {
        const card = document.createElement('div');
        card.className = 'supplement-card';
        card.innerHTML = `
            <h4>${supp.name}</h4>
            <div class="brand">Brand: ${supp.brand || '-'}</div>
            <div class="price">₹${supp.price != null ? supp.price : '0'}</div>
            <div class="stock">${supp.stock > 0 ? 'In Stock' : 'Out of Stock'}</div>
            <button class="view-btn">View Details</button>
        `;

        card.querySelector('.view-btn').addEventListener('click', e => {
            e.stopPropagation();
            showSupplementModal(supp);
        });

        supplementsGrid.appendChild(card);
    });
}

// Modal function
function showSupplementModal(supp) {
    let modal = document.getElementById('suppModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'suppModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close-btn">&times;</span>
                <h3 id="suppTitle"></h3>
                <p id="suppBrand"></p>
                <p id="suppPrice"></p>
                <p id="suppStock"></p>
                <p id="suppDesc"></p>
                <div class="modal-actions">
                    <button id="editSuppBtn">Edit</button>
                    <button id="deleteSuppBtn">Delete</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    // Ensure buttons exist
    const editBtn = modal.querySelector('#editSuppBtn');
    const deleteBtn = modal.querySelector('#deleteSuppBtn');
    if (!editBtn || !deleteBtn) {
        console.error("Modal buttons not found!");
        return;
    }

    editBtn.onclick = () => window.editSupplement(supp.id);
    deleteBtn.onclick = () => {
        window.deleteSupplement(supp.id);
        modal.classList.add('hidden');
    };

    modal.querySelector('.close-btn').onclick = () => modal.classList.add('hidden');
    modal.onclick = e => { if (e.target === modal) modal.classList.add('hidden'); };

    modal.querySelector('#suppTitle').textContent = supp.name;
    modal.querySelector('#suppBrand').textContent = "Brand: " + (supp.brand || '-');
    modal.querySelector('#suppPrice').textContent = "Price: ₹" + (supp.price != null ? supp.price : '0');
    modal.querySelector('#suppStock').textContent = supp.stock > 0 ? "In Stock" : "Out of Stock";
    modal.querySelector('#suppDesc').textContent = supp.description || '-';

    modal.classList.remove('hidden');
}

// Load Supplements
export async function loadSupplements() {
    supplementsGrid.innerHTML = '<p>Loading...</p>';
    showLoader('Loading Supplements...');
    try {
        const snapshot = await getDocs(collection(db, 'supplements'));
        const supplements = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderSupplements(supplements);
    } catch (err) {
        console.error('Error loading supplements:', err);
        supplementsGrid.innerHTML = '<p>Error loading supplements</p>';
    } finally {
        hideLoader();
    }
}

// Add / Update Supplement
export async function handleSupplementFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('supplementId')?.value;
    const name = document.getElementById('supplementName').value;
    const brand = document.getElementById('supplementBrand').value;
    const price = parseFloat(document.getElementById('supplementPrice').value) || 0;
    const stock = parseInt(document.getElementById('supplementStock').value) || 0;
    const description = document.getElementById('supplementDescription').value;
    const data = { name, brand, price, stock, description };

    showLoader('Saving Supplement...');
    try {
        if (id) {
            await updateDoc(doc(db, 'supplements', id), data);
        } else {
            await addDoc(collection(db, 'supplements'), data);
        }
        supplementForm.classList.add('hidden');
        supplementFormElement.reset();
        document.getElementById('supplementId')?.remove();
        loadSupplements();
    } catch (err) {
        console.error('Error saving supplement:', err);
        alert('Failed to save supplement. See console.');
    } finally {
        hideLoader();
    }
}

// Edit Supplement
// Edit Supplement
window.editSupplement = async function(id) {
    const modal = document.getElementById('suppModal'); // get modal if exists
    if (modal) modal.classList.add('hidden'); // hide it safely

    showLoader('Loading Supplement...');
    try {
        const snap = await getDoc(doc(db, 'supplements', id));
        if (!snap.exists()) return alert('Supplement not found!');
        const supp = snap.data();

        // Show form
        supplementForm.classList.remove('hidden');

        // Add hidden input for ID
        let hiddenInput = document.getElementById('supplementId');
        if (!hiddenInput) {
            hiddenInput = document.createElement('input');
            hiddenInput.type = 'hidden';
            hiddenInput.id = 'supplementId';
            supplementFormElement.appendChild(hiddenInput);
        }
        hiddenInput.value = id;

        // Fill form values
        document.getElementById('supplementName').value = supp.name;
        document.getElementById('supplementBrand').value = supp.brand || '';
        document.getElementById('supplementPrice').value = supp.price || 0;
        document.getElementById('supplementStock').value = supp.stock || 0;
        document.getElementById('supplementDescription').value = supp.description || '';

    } catch (err) {
        console.error('Error editing supplement:', err);
        alert('Failed to load supplement for editing.');
    } finally {
        hideLoader();
    }
};


// Delete Supplement
window.deleteSupplement = async function(id) {
    if (!confirm('Are you sure you want to delete this supplement?')) return;
    showLoader('Deleting Supplement...');
    try {
        await deleteDoc(doc(db, 'supplements', id));
        loadSupplements();
    } catch (err) {
        console.error('Error deleting supplement:', err);
        alert('Failed to delete supplement.');
    } finally {
        hideLoader();
    }
};

// Initialize Supplements Section
export function initSupplements() {
    document.getElementById('addSupplementBtn').addEventListener('click', () => {
        supplementForm.classList.remove('hidden');
        supplementFormElement.reset();
        document.getElementById('supplementId')?.remove();
    });

    document.getElementById('cancelSupplementForm').addEventListener('click', () => {
        supplementForm.classList.add('hidden');
    });

    supplementFormElement.addEventListener('submit', handleSupplementFormSubmit);

    loadSupplements();
}
