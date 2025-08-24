import { checkAdminRole, logoutHandler } from '../../user/auth/auth.js';

logoutHandler();


// ====== Navigation ======
document.querySelectorAll('.sidebar a').forEach(link => {
    link.addEventListener('click', handleNavigation);
});

document.getElementById('closeMemberDetails')?.addEventListener('click', () => {
    document.getElementById('memberDetailsModal').classList.add('hidden');
});

function handleNavigation(e) {
    e.preventDefault();
    const section = e.currentTarget.getAttribute('data-section'); // safer with currentTarget
    showSection(section);

    document.querySelectorAll('.sidebar a').forEach(link => link.classList.remove('active'));
    e.currentTarget.classList.add('active');
}

function showSection(sectionName) {
    document.querySelectorAll('.content-section').forEach(section => section.classList.remove('active'));
    const sectionEl = document.getElementById(sectionName);
    if (!sectionEl) return; // guard against missing elements
    sectionEl.classList.add('active');

    // Dynamically import module
    switch(sectionName) {
        case 'members':
            import('./js/members.js').then(module => module.initMembers());
            break;
        case 'billing':
            import('./js/billing.js').then(module => module.initBilling());
            break;
        case 'notifications':
            import('./js/notifications.js').then(module => module.initNotifications());
            break;
        case 'reports':
            import('./js/reports.js').then(module => module.initReports());
            break;
        case 'supplements':
            import('./js/supplements.js').then(module =>{
                module.initSupplements()
            });
            break;
        case 'diet':
            import('./js/diet.js').then(module => {
                module.initDietPlans();
            });
            break;
        case 'profile':
            import('./js/profile.js').then(module => {
                if (module.initProfile) {
                    module.initProfile();
                } else {
                    console.error("initProfile not exported from profile.js");
                }
            });
            break;

        default:
            import('./js/members.js').then(module =>{
                module.initMembers();
            });
            break;
    }
}

checkAdminRole()
    .then(isAdmin => {
        if (isAdmin) {
            const memberLink = document.querySelector('.sidebar a[data-section="members"]');
            if (memberLink) memberLink.classList.add('active');
            showSection('members');
        } else {
            console.error("Access denied. Admin only.");
            logoutHandler();
        }
    })
    .catch(err => {
        console.error("Error checking admin role:", err);
        window.location.href = '../../user/auth/login/login.html';
    });
