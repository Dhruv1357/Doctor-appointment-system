// --- 1. Mock Data (Doctors) ---
// Note: Days must match formatting returned by date object (Mon, Tue, Wed...)
const doctorsData = [
    { id: 1, name: "Dr. Sarah Johnson", spec: "Cardiologist", exp: "12 Years", img: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=800", days: ["Mon", "Wed", "Fri"] },
    { id: 2, name: "Dr. Michael Chen", spec: "Neurologist", exp: "15 Years", img: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=800", days: ["Tue", "Thu"] },
    { id: 3, name: "Dr. Emily Davis", spec: "Pediatrician", exp: "8 Years", img: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&q=80&w=800", days: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
    { id: 4, name: "Dr. James Wilson", spec: "Dermatologist", exp: "10 Years", img: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=800", days: ["Sat", "Sun"] }
];

// --- 2. Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;

    if (path.includes('doctors.html')) {
        renderDoctors();
    }
    else if (path.includes('appointment.html')) {
        initializeBookingForm();
    }

    // Initialize "My Appointments" Modal on all pages
    renderMyBookings();
});

// --- 3. Render Doctors Page ---
function renderDoctors() {
    const container = document.getElementById('doctors-container');
    if (!container) return;

    // Simulate loading for better UX
    setTimeout(() => {
        container.innerHTML = doctorsData.map(doc => `
            <div class="col-md-6 col-lg-3">
                <div class="card doctor-card h-100 border-0 shadow-sm">
                    <div style="overflow: hidden; border-radius: 12px 12px 0 0;">
                        <img src="${doc.img}" class="card-img-top doctor-img" alt="${doc.name}">
                    </div>
                    <div class="card-body text-center p-4">
                        <h5 class="card-title fw-bold mb-1">${doc.name}</h5>
                        <p class="text-primary small fw-bold text-uppercase ls-1 mb-2">${doc.spec}</p>
                        
                        <div class="d-flex justify-content-center gap-2 mb-3">
                            <span class="badge bg-light text-dark border"><i class="bi bi-briefcase"></i> ${doc.exp}</span>
                        </div>

                        <p class="card-text text-muted small mb-3">
                            <i class="bi bi-calendar-check text-success"></i> Available: <span class="fw-medium text-dark">${doc.days.join(', ')}</span>
                        </p>
                        
                        <a href="appointment.html?docId=${doc.id}" class="btn btn-outline-primary rounded-pill w-100 fw-bold">Book Appointment</a>
                    </div>
                </div>
            </div>
        `).join('');
    }, 500);
}

// --- 4. Booking Logic ---
function initializeBookingForm() {
    const doctorSelect = document.getElementById('doctorSelect');
    const dateInput = document.getElementById('appointmentDate');
    const bookingForm = document.getElementById('bookingForm');

    // New: Target correct elements for feedback
    const dateHelpContainer = document.getElementById('dateHelp');
    const dateHelpText = document.getElementById('dateHelpText');

    // 4.1 Populate Doctor Dropdown
    doctorsData.forEach(doc => {
        const option = document.createElement('option');
        option.value = doc.id;
        option.textContent = `${doc.name} (${doc.spec})`;
        doctorSelect.appendChild(option);
    });

    // 4.2 Handle URL Params & Initial State
    const urlParams = new URLSearchParams(window.location.search);
    const preSelectedDoc = urlParams.get('docId');

    // Set min date to today
    dateInput.min = new Date().toISOString().split('T')[0];

    // Disable date input initially if no doctor selected
    if (!preSelectedDoc) {
        dateInput.disabled = true;
    } else {
        doctorSelect.value = preSelectedDoc;
        updateDateHelper(preSelectedDoc);
    }

    // 4.3 Event Listener: When Doctor Changes
    doctorSelect.addEventListener('change', function () {
        dateInput.disabled = false;
        dateInput.value = ''; // Reset date when doctor changes
        updateDateHelper(this.value);
    });

    // 4.4 Event Listener: Validate Date Selection
    dateInput.addEventListener('change', function () {
        const selectedDocId = doctorSelect.value;
        if (!selectedDocId) return;

        const doctor = doctorsData.find(d => d.id == selectedDocId);
        const selectedDate = new Date(this.value);

        // Get day name (e.g., "Mon", "Tue")
        const dayName = selectedDate.toLocaleDateString('en-US', { weekday: 'short' });

        if (!doctor.days.includes(dayName)) {
            alert(`⚠️ Unavailable Day\n\n${doctor.name} is available on: ${doctor.days.join(', ')}.\nYou selected: ${dayName}.`);
            this.value = ''; // Clear invalid input
        }
    });

    // 4.5 Handle Form Submit
    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!bookingForm.checkValidity()) {
            e.stopPropagation();
            bookingForm.classList.add('was-validated');
            return;
        }

        const appointment = {
            id: Date.now(),
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            doctorId: doctorSelect.value,
            doctorName: doctorsData.find(d => d.id == doctorSelect.value).name,
            date: dateInput.value,
            time: document.getElementById('timeSlot').value,
            reason: document.getElementById('reason').value || "Routine Checkup",
            status: 'Confirmed'
        };

        if (checkDoubleBooking(appointment)) {
            alert('❌ This time slot is already booked for this doctor. Please choose another.');
            return;
        }

        saveAppointment(appointment);

        const successModal = new bootstrap.Modal(document.getElementById('successModal'));
        successModal.show();

        bookingForm.reset();
        bookingForm.classList.remove('was-validated');
        dateInput.disabled = true;
        dateHelpContainer.classList.add('d-none');
        renderMyBookings();
    });

    // Helper to show availability text
    function updateDateHelper(id) {
        const doc = doctorsData.find(d => d.id == id);
        if (doc && dateHelpContainer && dateHelpText) {
            dateHelpText.textContent = `Available: ${doc.days.join(', ')}`;
            dateHelpContainer.classList.remove('d-none');
        }
    }
}

// --- 5. Utilities ---
function checkDoubleBooking(newAppt) {
    const appointments = JSON.parse(localStorage.getItem('appointments')) || [];
    return appointments.some(a =>
        a.doctorId === newAppt.doctorId &&
        a.date === newAppt.date &&
        a.time === newAppt.time
    );
}

function saveAppointment(appt) {
    const appointments = JSON.parse(localStorage.getItem('appointments')) || [];
    appointments.push(appt);
    localStorage.setItem('appointments', JSON.stringify(appointments));
}

// --- UPDATED: Render My Bookings ---
function renderMyBookings() {
    const listContainer = document.getElementById('bookingList');
    if (!listContainer) return;

    const appointments = JSON.parse(localStorage.getItem('appointments')) || [];

    if (appointments.length === 0) {
        listContainer.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-calendar-x text-muted fs-1"></i>
                <p class="text-muted mt-2">No appointments scheduled yet.</p>
            </div>
        `;
        return;
    }

    listContainer.innerHTML = appointments.map(appt => `
        <div class="list-group-item border-0 border-bottom py-3">
            <div class="d-flex w-100 justify-content-between align-items-center mb-1">
                <h6 class="mb-0 fw-bold text-primary">${appt.doctorName}</h6>
                <div class="d-flex align-items-center gap-2">
                    <span class="badge bg-success-subtle text-success rounded-pill">
                        <i class="bi bi-check-circle-fill me-1"></i>${appt.status}
                    </span>
                    <button class="btn btn-outline-danger btn-sm rounded-pill px-3" onclick="cancelAppointment(${appt.id})">
                        Cancel
                    </button>
                </div>
            </div>
            
            <div class="d-flex align-items-center text-muted small mb-2">
                <i class="bi bi-calendar3 me-2"></i> ${appt.date} 
                <span class="mx-2">•</span> 
                <i class="bi bi-clock me-2"></i> ${appt.time}
            </div>
            
            <div class="bg-light p-2 rounded small text-secondary">
                <strong>Reason:</strong> ${appt.reason}
            </div>
        </div>
    `).join('');
}

// --- 6. Cancel Appointment ---
window.cancelAppointment = function (id) {
    if (confirm('Are you sure you want to cancel this appointment?')) {
        let appointments = JSON.parse(localStorage.getItem('appointments')) || [];
        appointments = appointments.filter(appt => appt.id !== id);
        localStorage.setItem('appointments', JSON.stringify(appointments));
        renderMyBookings();
    }
};