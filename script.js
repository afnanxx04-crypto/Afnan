// ── STATE ──
let currentState = {
    page: 'home',
    category: null,
    activity: null,
    selectedDate: new Date().toISOString().split('T')[0],
    selectedSlots: [],
    controllers: 1,
    bookedSlots: {
        turf: new Set(), // Shared by cricket & football
        playstation: new Set(),
        pool: new Set()
    }
};

const ACTIVITY_CONFIG = {
    playstation: { title: 'PlayStation 5', icon: '🎮', price: 60, perController: true },
    pool: { title: '8-Ball Pool', icon: '🎱', price: 140, perController: false },
    cricket: { title: 'Box Cricket', icon: '🏏', price: 1000, perController: false },
    football: { title: '5-A-Side Football', icon: '⚽', price: 1000, perController: false }
};

// ── INITIALIZATION ──
document.addEventListener('DOMContentLoaded', () => {
    initDateInput();
    seedData();
    updateUI();
});

function initDateInput() {
    const input = document.getElementById('date-input');
    const today = new Date().toISOString().split('T')[0];
    input.value = today;
    input.min = today;
}

function seedData() {
    // Seed some demo bookings
    const slots = generateTimeSlots();
    currentState.bookedSlots.turf.add(slots[5]);
    currentState.bookedSlots.turf.add(slots[6]);
    currentState.bookedSlots.playstation.add(slots[10]);
}

// ── NAVIGATION ──
function goToPage(pageId) {
    currentState.page = pageId;
    currentState.category = pageId === 'home' ? null : pageId.replace('-', ' ');
    currentState.activity = null;
    updateUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openBooking(activityId) {
    currentState.page = 'booking';
    currentState.activity = activityId;
    currentState.selectedSlots = [];
    currentState.controllers = 1;
    updateUI();
    renderSlots();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goHome() {
    goToPage('home');
}

// ── UI UPDATES ──
function updateUI() {
    // Update Pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const activePage = document.getElementById(`page-${currentState.page}`);
    if (activePage) activePage.classList.add('active');

    // Update Breadcrumb
    const bcCat = document.getElementById('bc-category');
    const bcAct = document.getElementById('bc-activity');
    const sep1 = document.getElementById('sep-1');
    const sep2 = document.getElementById('sep-2');

    if (currentState.category) {
        bcCat.textContent = currentState.category;
        bcCat.style.display = 'inline';
        sep1.style.display = 'inline';
        bcCat.onclick = () => goToPage(currentState.page === 'booking' ? (['cricket','football'].includes(currentState.activity) ? 'turf' : 'game-zone') : currentState.page);
    } else {
        bcCat.style.display = 'none';
        sep1.style.display = 'none';
    }

    if (currentState.activity) {
        bcAct.textContent = ACTIVITY_CONFIG[currentState.activity].title;
        bcAct.style.display = 'inline';
        sep2.style.display = 'inline';
        
        // Update Booking Form
        const config = ACTIVITY_CONFIG[currentState.activity];
        document.getElementById('bk-title').textContent = config.title;
        document.getElementById('bk-icon').textContent = config.icon;
        document.getElementById('section-controllers').style.display = config.perController ? 'block' : 'none';
        document.getElementById('sum-activity').textContent = config.title;
    } else {
        bcAct.style.display = 'none';
        sep2.style.display = 'none';
    }

    updateSummary();
}

// ── SLOTS LOGIC ──
function formatTime(h, m) {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${m === 0 ? '00' : '30'} ${ampm}`;
}

function generateTimeSlots() {
    const slots = [];
    for (let h = 8; h < 22; h++) {
        slots.push(`${formatTime(h, 0)} - ${formatTime(h, 30)}`);
        slots.push(`${formatTime(h, 30)} - ${formatTime(h + 1, 0)}`);
    }
    return slots;
}

function renderSlots() {
    const grid = document.getElementById('slots-grid');
    const slots = generateTimeSlots();
    const activity = currentState.activity;
    const bookedKey = (activity === 'cricket' || activity === 'football') ? 'turf' : activity;
    const bookedSet = currentState.bookedSlots[bookedKey];

    grid.innerHTML = slots.map(slot => {
        const isBooked = bookedSet.has(slot);
        const isSelected = currentState.selectedSlots.includes(slot);
        return `
            <div class="slot ${isBooked ? 'booked' : ''} ${isSelected ? 'selected' : ''}" 
                 onclick="toggleSlot('${slot}')">
                ${slot.split(' - ')[0]}
            </div>
        `;
    }).join('');
}

function toggleSlot(slot) {
    const activity = currentState.activity;
    const bookedKey = (activity === 'cricket' || activity === 'football') ? 'turf' : activity;
    if (currentState.bookedSlots[bookedKey].has(slot)) return;

    const index = currentState.selectedSlots.indexOf(slot);
    if (index > -1) {
        currentState.selectedSlots.splice(index, 1);
    } else {
        currentState.selectedSlots.push(slot);
    }
    renderSlots();
    updateSummary();
}

// ── BOOKING LOGIC ──
function setControllers(n) {
    currentState.controllers = n;
    document.querySelectorAll('#section-controllers .option-btn').forEach((btn, i) => {
        btn.classList.toggle('selected', i + 1 === n);
    });
    updateSummary();
}

function updateSummary() {
    const config = ACTIVITY_CONFIG[currentState.activity];
    if (!config) return;

    const duration = currentState.selectedSlots.length * 30;
    const hours = duration / 60;
    let total = 0;

    if (config.perController) {
        total = config.price * currentState.controllers * hours;
        document.getElementById('sum-ctrl-row').style.display = 'flex';
        document.getElementById('sum-ctrl').textContent = currentState.controllers;
    } else {
        total = config.price * hours;
        document.getElementById('sum-ctrl-row').style.display = 'none';
    }

    document.getElementById('sum-duration').textContent = `${duration} min`;
    document.getElementById('sum-total').textContent = `₹${Math.round(total)}`;
}

function confirmBooking() {
    const name = document.getElementById('user-name').value.trim();
    const phone = document.getElementById('user-phone').value.trim();

    if (!name || !phone) {
        alert('Please enter your name and phone number.');
        return;
    }

    if (currentState.selectedSlots.length === 0) {
        alert('Please select at least one time slot.');
        return;
    }

    const activity = currentState.activity;
    const config = ACTIVITY_CONFIG[activity];
    const bookedKey = (activity === 'cricket' || activity === 'football') ? 'turf' : activity;

    // Save Bookings
    currentState.selectedSlots.forEach(slot => {
        currentState.bookedSlots[bookedKey].add(slot);
    });

    // Show Success
    showSuccessTicket(name, phone);
}

function showSuccessTicket(name, phone) {
    const config = ACTIVITY_CONFIG[currentState.activity];
    const duration = currentState.selectedSlots.length * 30;
    const hours = duration / 60;
    const total = config.perController ? (config.price * currentState.controllers * hours) : (config.price * hours);
    const date = document.getElementById('date-input').value;
    const slotsStr = currentState.selectedSlots.sort().join(', ');

    const ticketHtml = `
        <div class="ticket-row">
            <span class="ticket-label">Guest Name</span>
            <span class="ticket-value">${name}</span>
        </div>
        <div class="ticket-row">
            <span class="ticket-label">Phone</span>
            <span class="ticket-value">${phone}</span>
        </div>
        <div class="ticket-row">
            <span class="ticket-label">Activity</span>
            <span class="ticket-value">${config.title}</span>
        </div>
        ${config.perController ? `
        <div class="ticket-row">
            <span class="ticket-label">Controllers</span>
            <span class="ticket-value">${currentState.controllers}</span>
        </div>` : ''}
        <div class="ticket-row">
            <span class="ticket-label">Date</span>
            <span class="ticket-value">${date}</span>
        </div>
        <div class="ticket-row">
            <span class="ticket-label">Time Slots</span>
            <span class="ticket-value" style="text-align: right; max-width: 60%;">${slotsStr}</span>
        </div>
        <div class="ticket-row" style="border-top: 1px solid #eee; padding-top: 1rem; margin-top: 1rem;">
            <span class="ticket-label" style="color: var(--primary); font-size: 1.1rem;">Amount Due</span>
            <span class="ticket-value" style="color: var(--primary); font-size: 1.2rem;">₹${Math.round(total)}</span>
        </div>
    `;

    document.getElementById('ticket-content').innerHTML = ticketHtml;
    currentState.page = 'success';
    updateUI();
}
