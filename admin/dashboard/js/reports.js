// Import Firestore helpers from your config
import { db, collection, query, where, getDocs, orderBy, Timestamp } from '../../../config/firebase.js';

// --- Main Initialization ---
export async function initReports() {
    try {
        const [members, revenue, packageStats] = await Promise.all([
            getMembers(),
            getRevenue(),
            getPackageStats()
        ]);

        updateReportUI(members, revenue, packageStats);
    } catch (error) {
        console.error("Failed to initialize reports:", error);
        alert("Could not load report data.");
    }
}

// --- UI Update ---
function updateReportUI(members, revenue, packageStats) {
    document.getElementById('totalMembers').textContent = members.length;
    document.getElementById('monthlyRevenue').textContent = revenue.totalRevenue.toFixed(2);

    const packageStatsContainer = document.getElementById('packageStats');
    packageStatsContainer.innerHTML = '';

    if (packageStats.length > 0) {
        const list = document.createElement('ul');
        packageStats.forEach(stat => {
            const li = document.createElement('li');
            li.textContent = `${stat.type}: ${stat.count}`;
            list.appendChild(li);
        });
        packageStatsContainer.appendChild(list);
    } else {
        packageStatsContainer.textContent = 'No package data available.';
    }
}

// --- Data Fetching ---
async function getMembers() {
    const q = query(collection(db, "members"), orderBy("name", "asc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

async function getRevenue() {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    const q = query(
        collection(db, "bills"),
        where("status", "==", "paid"),
        where("createdDate", ">=", Timestamp.fromDate(startOfMonth)),
        where("createdDate", "<=", Timestamp.fromDate(endOfMonth))
    );

    const snapshot = await getDocs(q);
    let totalRevenue = 0;
    snapshot.forEach(doc => totalRevenue += doc.data().amount);

    const monthName = startOfMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
    return { month: monthName, totalRevenue };
}

async function getPackageStats() {
    const snapshot = await getDocs(collection(db, "members"));
    const stats = {};
    snapshot.forEach(doc => {
        const type = doc.data().packageType || 'Unknown';
        stats[type] = (stats[type] || 0) + 1;
    });
    return Object.keys(stats).map(key => ({ type: key, count: stats[key] }));
}

// --- Export PDF ---
window.exportReport = async function(reportType) {
    let htmlContent = "";
    let reportTitle = "";

    try {
        const tempContainer = document.createElement('div');
        tempContainer.id = 'temp-report-container';
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.width = '800px';
        tempContainer.style.padding = '20px';
        tempContainer.style.fontFamily = 'sans-serif';

        switch (reportType) {
            case 'members':
                const members = await getMembers();
                reportTitle = "Member Report";
                htmlContent = generateMemberReportHtml(members);
                break;
            case 'revenue':
                const revenue = await getRevenue();
                reportTitle = "Monthly Revenue Report";
                htmlContent = generateRevenueReportHtml(revenue);
                break;
            case 'packages':
                const packageStats = await getPackageStats();
                reportTitle = "Package Distribution Report";
                htmlContent = generatePackageReportHtml(packageStats);
                break;
            default:
                alert("Invalid report type.");
                return;
        }

        tempContainer.innerHTML = htmlContent;
        document.body.appendChild(tempContainer);

        await exportToPdf(tempContainer.id, `${reportTitle}.pdf`);
        document.body.removeChild(tempContainer);
    } catch (error) {
        console.error(`Error exporting ${reportType} report:`, error);
        alert("Failed to export report.");
    }
};

function generateMemberReportHtml(members) {
    const header = `<h2>Member Report</h2>
    <table border="1" cellpadding="5" cellspacing="0" width="100%">
    <thead><tr><th>Name</th><th>Email</th><th>Package</th><th>Join Date</th></tr></thead><tbody>`;
    const rows = members.map(m => `
        <tr>
            <td>${m.name}</td>
            <td>${m.email}</td>
            <td>${m.packageType || 'N/A'}</td>
            <td>${m.joinDate?.toDate().toLocaleDateString() || 'N/A'}</td>
        </tr>`).join('');
    return `${header}${rows}</tbody></table>`;
}

function generateRevenueReportHtml(data) {
    return `<h2>Monthly Revenue Report</h2>
    <table border="1" cellpadding="5" cellspacing="0" width="100%">
    <thead><tr><th>Month</th><th>Total Revenue</th></tr></thead>
    <tbody><tr><td>${data.month}</td><td>$${data.totalRevenue.toFixed(2)}</td></tr></tbody>
    </table>`;
}

function generatePackageReportHtml(stats) {
    const header = `<h2>Package Distribution Report</h2>
    <table border="1" cellpadding="5" cellspacing="0" width="100%">
    <thead><tr><th>Package Type</th><th>Member Count</th></tr></thead><tbody>`;
    const rows = stats.map(s => `<tr><td>${s.type}</td><td>${s.count}</td></tr>`).join('');
    return `${header}${rows}</tbody></table>`;
}

async function exportToPdf(elementId, fileName = 'report.pdf') {
    const element = document.getElementById(elementId);
    if (!element) return;

    // ✅ Use UMD version of jsPDF & html2canvas
    const { jsPDF } = window.jspdf;
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    pdf.save(fileName);
}
