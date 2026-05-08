let allJobs = [];
let jobChart = null;
let currentFilter = 'All';

window.onload = function() {
    loadJobs();
}

async function loadJobs() {
    const response = await fetch('/jobs');
    allJobs = await response.json();
    updateSummary(allJobs);
    updateChart(allJobs);
    renderJobs(allJobs);
}

async function addJob() {
    const company = document.getElementById('company').value.trim();
    const role = document.getElementById('role').value.trim();
    const salary = document.getElementById('salary').value.trim();
    const status = document.getElementById('status').value;
    const notes = document.getElementById('notes').value.trim();

    if (!company || !role) {
        alert('Please fill in Company and Role!');
        return;
    }

    const response = await fetch('/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company, role, salary, status, notes })
    });

    const job = await response.json();

    document.getElementById('company').value = '';
    document.getElementById('role').value = '';
    document.getElementById('salary').value = '';
    document.getElementById('notes').value = '';

    loadJobs();
}

async function updateStatus(id, status) {
    await fetch('/jobs/' + id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: status })
    });
    loadJobs();
}

async function deleteJob(id) {
    await fetch('/jobs/' + id, {
        method: 'DELETE'
    });
    loadJobs();
}

function filterJobs(filter, btn) {
    currentFilter = filter;
    document.querySelectorAll('.filters button').forEach(function(b) {
        b.classList.remove('active');
    });
    btn.classList.add('active');
    renderJobs(allJobs);
}

function updateSummary(jobs) {
    document.getElementById('totalApplied').textContent = jobs.length;
    document.getElementById('totalInterview').textContent = jobs.filter(function(j) { return j.status === 'Interview'; }).length;
    document.getElementById('totalOffer').textContent = jobs.filter(function(j) { return j.status === 'Offer'; }).length;
    document.getElementById('totalRejected').textContent = jobs.filter(function(j) { return j.status === 'Rejected'; }).length;
}

function updateChart(jobs) {
    const applied = jobs.filter(function(j) { return j.status === 'Applied'; }).length;
    const interview = jobs.filter(function(j) { return j.status === 'Interview'; }).length;
    const offer = jobs.filter(function(j) { return j.status === 'Offer'; }).length;
    const rejected = jobs.filter(function(j) { return j.status === 'Rejected'; }).length;

    if (jobChart) {
        jobChart.destroy();
    }

    const ctx = document.getElementById('jobChart').getContext('2d');
    jobChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Applied', 'Interview', 'Offer', 'Rejected'],
            datasets: [{
                label: 'Applications',
                data: [applied, interview, offer, rejected],
                backgroundColor: ['#667eea', '#f9ca24', '#11998e', '#ff4757'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

function renderJobs(jobs) {
    const list = document.getElementById('jobsList');

    let filtered = jobs;
    if (currentFilter !== 'All') {
        filtered = jobs.filter(function(j) { return j.status === currentFilter; });
    }

    if (filtered.length === 0) {
        list.innerHTML = '<p class="empty-msg">No applications here! Add one above 👆</p>';
        return;
    }

    let html = '';
    filtered.slice().reverse().forEach(function(job) {
        html += '<div class="job-card">';
        html += '<div class="job-info">';
        html += '<h3>' + job.company + ' — ' + job.role + '</h3>';
        html += '<p>Applied: ' + job.date + (job.salary ? ' | Salary: ' + job.salary : '') + (job.notes ? ' | ' + job.notes : '') + '</p>';
        html += '</div>';
        html += '<span class="job-status status-' + job.status + '">' + job.status + '</span>';
        html += '<div class="job-actions">';
        html += '<select onchange="updateStatus(' + job.id + ', this.value)">';
        html += '<option value="Applied"' + (job.status === 'Applied' ? ' selected' : '') + '>Applied</option>';
        html += '<option value="Interview"' + (job.status === 'Interview' ? ' selected' : '') + '>Interview</option>';
        html += '<option value="Offer"' + (job.status === 'Offer' ? ' selected' : '') + '>Offer</option>';
        html += '<option value="Rejected"' + (job.status === 'Rejected' ? ' selected' : '') + '>Rejected</option>';
        html += '</select>';
        html += '<button class="delete-btn" onclick="deleteJob(' + job.id + ')">🗑️</button>';
        html += '</div>';
        html += '</div>';
    });

    list.innerHTML = html;
}