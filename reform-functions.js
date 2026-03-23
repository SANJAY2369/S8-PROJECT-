// WASTE MANAGEMENT REFORM SYSTEM JAVASCRIPT FUNCTIONS

// Animate counter values on scroll
function animateCounters() {
    const counterElements = document.querySelectorAll('.counter-value');
    counterElements.forEach(counter => {
        const target = parseInt(counter.getAttribute('data-target'));
        let current = 0;
        const increment = target / 50;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                counter.textContent = target.toLocaleString();
                clearInterval(timer);
            } else {
                counter.textContent = Math.floor(current).toLocaleString();
            }
        }, 30);
    });
}

// Toggle accordion items
function toggleAccordion(button) {
    const item = button.parentElement;
    const isActive = item.classList.contains('active');
    
    // Close all other accordion items
    document.querySelectorAll('.accordion-item').forEach(el => {
        el.classList.remove('active');
    });
    
    // Toggle current item
    if (!isActive) {
        item.classList.add('active');
    }
}

// Submit waste dump report
function submitWasteReport() {
    const location = document.getElementById('reportLocation').value.trim();
    const description = document.getElementById('reportDescription').value.trim();
    
    if (!location || !description) {
        alert('Please fill in all fields');
        return;
    }
    
    const reports = JSON.parse(localStorage.getItem('dumpReports') || '[]');
    const geoData = {
        lat: (Math.random() * 10 + 20).toFixed(4),
        lng: (Math.random() * 10 + 80).toFixed(4)
    };
    
    reports.push({
        id: Date.now(),
        location: location,
        description: description,
        timestamp: new Date().toISOString(),
        coordinates: geoData
    });
    
    localStorage.setItem('dumpReports', JSON.stringify(reports));
    alert('✓ Report submitted! Geo-tagged at: ' + geoData.lat + 'N, ' + geoData.lng + 'E');
    document.getElementById('reportLocation').value = '';
    document.getElementById('reportDescription').value = '';
}

// Increment community participation count
function incrementParticipation() {
    let current = parseInt(document.getElementById('participationCount').textContent || '0');
    current += 1;
    document.getElementById('participationCount').textContent = current;
    localStorage.setItem('monthlyParticipation', current);
    alert('Thank you for your participation! Total this month: ' + current);
}

// Initialize counters on scroll into view
let countersInitialized = false;
window.addEventListener('scroll', function() {
    if (!countersInitialized && document.querySelector('.counter-value')) {
        const rect = document.querySelector('.counter-value').getBoundingClientRect();
        if (rect.top < window.innerHeight) {
            animateCounters();
            countersInitialized = true;
        }
    }
});

// Load saved participation count
function loadParticipationCount() {
    const count = localStorage.getItem('monthlyParticipation') || '0';
    const el = document.getElementById('participationCount');
    if (el) {
        el.textContent = count;
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', loadParticipationCount);
