document.addEventListener('DOMContentLoaded', () => {
    // State
    let currentUser = null;
    let currentLocation = null;
    let selectedSlot = null;

    // DOM Elements
    const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('nav a');
    const mainHeader = document.getElementById('main-header');
    const mainLogo = document.getElementById('main-logo');
    
    // Home/Splash
    const getStartedBtn = document.getElementById('get-started-btn');
    
    // Registration
    const regForm = document.getElementById('registration-form');
    
    // Locations
    const locationsGrid = document.getElementById('locations-grid');
    const locationSearch = document.getElementById('location-search');
    
    // Slots
    const slotsGrid = document.getElementById('slots-grid');
    const backToLocations = document.getElementById('back-to-locations');
    const selectedSlotLabel = document.getElementById('selected-slot-label');
    const confirmBookingBtn = document.getElementById('confirm-booking-btn');
    const bookingDuration = document.getElementById('booking-duration');
    
    // Profile
    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    const bookingHistoryList = document.getElementById('booking-history-list');
    
    // Wallet
    const walletPageBalance = document.getElementById('wallet-page-balance');
    const walletAddMoneyBtn = document.getElementById('wallet-add-money-btn');
    const paymentModal = document.getElementById('payment-modal');
    const closePaymentModal = document.getElementById('close-payment-modal');
    const paymentAmountInput = document.getElementById('payment-amount');
    const finalPayBtn = document.getElementById('final-pay-btn');
    const methodItems = document.querySelectorAll('.method-item');
    const methodDetailViews = document.querySelectorAll('.method-detail-view');
    
    // Mechanics
    const mechanicsGrid = document.getElementById('mechanics-grid');

    // --- Utility Functions ---
    function setBtnLoading(btn, isLoading) {
        if (isLoading) {
            btn.disabled = true;
            btn.dataset.originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Processing...';
        } else {
            btn.disabled = false;
            btn.innerHTML = btn.dataset.originalText || btn.innerHTML;
        }
    }

    // --- Navigation ---
    function showPage(pageId) {
        // Close any open modals when navigating
        if (paymentModal) paymentModal.style.display = 'none';
        
        pages.forEach(p => {
            p.classList.add('hidden');
            p.classList.remove('active');
        });
        
        const targetPage = document.getElementById(`${pageId}-page`);
        if (targetPage) {
            targetPage.classList.remove('hidden');
            targetPage.classList.add('active');
            window.scrollTo(0, 0);
        }

        if (pageId === 'locations') loadLocations();
        if (pageId === 'mechanics') loadMechanics();
        if (pageId === 'profile') loadProfile();
        if (pageId === 'wallet') loadWallet();
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = link.getAttribute('data-page');
            showPage(pageId);
        });
    });

    if (mainLogo) {
        mainLogo.addEventListener('click', () => {
            mainHeader.classList.add('hidden');
            showPage('home');
        });
    }

    if (getStartedBtn) {
        getStartedBtn.addEventListener('click', () => {
            if (currentUser) {
                mainHeader.classList.remove('hidden');
                showPage('locations');
            } else {
                showPage('registration');
            }
        });
    }

    if (backToLocations) {
        backToLocations.addEventListener('click', () => showPage('locations'));
    }

    // --- Wallet Logic ---
    async function loadWallet() {
        if (!currentUser) return;
        try {
            const userRes = await fetch(`/api/user/${currentUser.user_id}`);
            const user = await userRes.json();
            currentUser = user;
            if (walletPageBalance) walletPageBalance.textContent = user.wallet_balance.toFixed(2);
        } catch (error) {
            console.error('Error loading wallet:', error);
        }
    }

    if (walletAddMoneyBtn) {
        walletAddMoneyBtn.addEventListener('click', () => {
            paymentModal.style.display = 'block';
        });
    }

    if (closePaymentModal) {
        closePaymentModal.addEventListener('click', () => {
            paymentModal.style.display = 'none';
        });
    }

    methodItems.forEach(item => {
        item.addEventListener('click', () => {
            // UI Toggle for methods
            methodItems.forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');

            // UI Toggle for details
            const method = item.dataset.method;
            methodDetailViews.forEach(v => {
                v.classList.remove('active');
                v.classList.add('hidden');
            });
            const activeView = document.getElementById(`${method}-details`);
            activeView.classList.remove('hidden');
            activeView.classList.add('active');
        });
    });

    if (finalPayBtn) {
        finalPayBtn.addEventListener('click', async () => {
            const amount = parseFloat(paymentAmountInput.value);
            if (!amount || amount < 10) {
                alert('Please enter a valid amount (min ₹10)');
                return;
            }

            setBtnLoading(finalPayBtn, true);
            try {
                const response = await fetch('/api/wallet/add', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_id: currentUser.user_id, amount })
                });
                if (response.ok) {
                    alert(`Payment of ₹${amount} successful!`);
                    paymentModal.style.display = 'none';
                    loadWallet();
                }
            } catch (error) {
                console.error('Payment error:', error);
            } finally {
                setBtnLoading(finalPayBtn, false);
            }
        });
    }

    // --- Registration ---
    if (regForm) {
        regForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = regForm.querySelector('button[type="submit"]');
            setBtnLoading(submitBtn, true);

            const userData = {
                full_name: document.getElementById('reg-name').value,
                email: document.getElementById('reg-email').value,
                password: 'password123',
                address: document.getElementById('reg-address').value,
                aadhar_number: document.getElementById('reg-aadhar').value
            };

            try {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(userData)
                });
                const result = await response.json();
                
                if (response.ok) {
                    currentUser = { ...userData, user_id: result.user_id, wallet_balance: 0 };
                    mainHeader.classList.remove('hidden');
                    showPage('locations');
                } else {
                    alert('Registration failed: ' + result.error);
                }
            } catch (error) {
                console.error('Registration error:', error);
            } finally {
                setBtnLoading(submitBtn, false);
            }
        });
    }

    // --- Locations ---
    async function loadLocations() {
        try {
            const response = await fetch('/api/locations');
            const locations = await response.json();
            displayLocations(locations);
        } catch (error) {
            console.error('Error loading locations:', error);
        }
    }

    function displayLocations(locations) {
        if (!locationsGrid) return;
        locationsGrid.innerHTML = '';
        locations.forEach(loc => {
            const card = document.createElement('div');
            card.className = 'location-card animate-fade';
            card.innerHTML = `
                <div class="location-image">
                    <span class="price-tag">₹${loc.price_per_hour}/hr</span>
                </div>
                <div class="location-info">
                    <h3 style="font-size: 1.2rem; font-weight: 700;">${loc.name}</h3>
                    <p class="address"><i class="fas fa-map-marker-alt"></i> ${loc.address}</p>
                    <div class="location-stats">
                        <span><i class="fas fa-car"></i> ${loc.available_spots} / ${loc.total_spots} free</span>
                        <span style="color: var(--light-blue);"><i class="fas fa-location-arrow"></i> ${loc.distance}</span>
                    </div>
                    <button class="btn btn-primary btn-block view-slots-btn">View Available Slots</button>
                </div>
            `;
            card.querySelector('.view-slots-btn').addEventListener('click', () => {
                currentLocation = loc;
                loadSlots(loc.location_id);
            });
            locationsGrid.appendChild(card);
        });
    }

    if (locationSearch) {
        locationSearch.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const cards = locationsGrid.querySelectorAll('.location-card');
            cards.forEach(card => {
                const name = card.querySelector('h3').textContent.toLowerCase();
                card.style.display = name.includes(term) ? 'block' : 'none';
            });
        });
    }

    // --- Slots ---
    async function loadSlots(locationId) {
        try {
            const response = await fetch(`/api/locations/${locationId}/slots`);
            const slots = await response.json();
            selectedSlot = null;
            if (selectedSlotLabel) selectedSlotLabel.textContent = 'None';
            if (confirmBookingBtn) confirmBookingBtn.disabled = true;
            showPage('slots');
            displaySlots(slots);
        } catch (error) {
            console.error('Error loading slots:', error);
        }
    }

    function displaySlots(slots) {
        if (!slotsGrid) return;
        slotsGrid.innerHTML = '';
        slots.forEach((slot, index) => {
            const div = document.createElement('div');
            div.className = `parking-slot ${slot.is_occupied ? 'occupied' : 'available'} animate-fade`;
            div.style.animationDelay = `${index * 0.03}s`;
            div.innerHTML = `
                <i class="fas fa-car" style="font-size: 1.2rem; margin-bottom: 8px; color: ${slot.is_occupied ? '#ef4444' : '#10b981'}"></i>
                <span style="font-weight: 600;">${slot.slot_number}</span>
            `;
            
            if (!slot.is_occupied) {
                div.addEventListener('click', () => {
                    const prevSelected = slotsGrid.querySelector('.selected');
                    if (prevSelected) {
                        prevSelected.classList.remove('selected');
                        prevSelected.classList.add('available');
                    }
                    div.classList.remove('available');
                    div.classList.add('selected');
                    selectedSlot = slot;
                    if (selectedSlotLabel) selectedSlotLabel.textContent = slot.slot_number;
                    if (confirmBookingBtn) confirmBookingBtn.disabled = false;
                });
            }
            slotsGrid.appendChild(div);
        });
    }

    // --- Booking Logic ---
    if (confirmBookingBtn) {
        confirmBookingBtn.addEventListener('click', async () => {
            if (!currentUser || !selectedSlot) return;
            setBtnLoading(confirmBookingBtn, true);
            const bookingData = {
                user_id: currentUser.user_id,
                slot_id: selectedSlot.slot_id,
                start_time: new Date().toISOString()
            };
            try {
                const response = await fetch('/api/book', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bookingData)
                });
                if (response.ok) {
                    alert('Parking slot booked successfully!');
                    loadSlots(currentLocation.location_id);
                }
            } catch (error) {
                console.error('Booking error:', error);
            } finally {
                setBtnLoading(confirmBookingBtn, false);
            }
        });
    }

    // --- Profile ---
    async function loadProfile() {
        if (!currentUser) return;
        try {
            const userRes = await fetch(`/api/user/${currentUser.user_id}`);
            const user = await userRes.json();
            currentUser = user;
            if (profileName) profileName.textContent = user.full_name;
            if (profileEmail) profileEmail.textContent = user.email;
            if (profileWallet) profileWallet.textContent = user.wallet_balance.toFixed(2);
            const bookingsRes = await fetch(`/api/user/${user.user_id}/bookings`);
            const bookings = await bookingsRes.json();
            displayHistory(bookings);
        } catch (error) {
            console.error('Error loading profile:', error);
        }
    }

    function displayHistory(bookings) {
        if (!bookingHistoryList) return;
        bookingHistoryList.innerHTML = bookings.length ? '' : '<p style="color: var(--text-muted); text-align: center; padding: 20px;">No bookings found yet.</p>';
        bookings.forEach((b, index) => {
            const div = document.createElement('div');
            div.className = 'history-item animate-fade';
            div.style.animationDelay = `${index * 0.05}s`;
            div.innerHTML = `
                <div>
                    <h4 style="font-weight: 700; color: var(--navy-blue);">${b.location_name}</h4>
                    <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
                        <i class="fas fa-th-large"></i> ${b.slot_number} &nbsp; 
                        <i class="far fa-calendar-alt"></i> ${new Date(b.start_time).toLocaleDateString()}
                    </p>
                </div>
                <span class="status-badge status-${b.status}">${b.status}</span>
            `;
            bookingHistoryList.appendChild(div);
        });
    }

    // --- Mechanics ---
    async function loadMechanics() {
        try {
            const response = await fetch('/api/mechanics');
            const mechanics = await response.json();
            displayMechanics(mechanics);
        } catch (error) {
            console.error('Error loading mechanics:', error);
        }
    }

    function displayMechanics(mechanics) {
        if (!mechanicsGrid) return;
        mechanicsGrid.innerHTML = '';
        mechanics.forEach((m, index) => {
            const card = document.createElement('div');
            card.className = 'mechanic-card animate-fade';
            card.style.animationDelay = `${index * 0.1}s`;
            const services = m.services.split(',').map(s => `<span class="service-tag">${s.trim()}</span>`).join('');
            card.innerHTML = `
                <i class="fas fa-tools mechanic-icon"></i>
                <h3 style="font-weight: 700; color: var(--navy-blue);">${m.name}</h3>
                <div class="rating">
                    <i class="fas fa-star"></i> ${m.rating} &nbsp;•&nbsp; ${m.distance} away
                </div>
                <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 4px;">
                    <i class="fas fa-phone-alt" style="color: var(--light-blue);"></i> ${m.phone}
                </p>
                <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 16px;">
                    <i class="fas fa-map-marker-alt" style="color: var(--light-blue);"></i> ${m.address}
                </p>
                <div style="font-size: 0.8rem; font-weight: 700; color: var(--navy-blue); margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px;">Services</div>
                <div class="services-tags">${services}</div>
                <button class="btn btn-primary btn-block contact-btn"><i class="fas fa-comment-dots"></i> Contact Now</button>
            `;
            card.querySelector('.contact-btn').addEventListener('click', () => {
                alert(`Connecting you to ${m.name}...`);
            });
            mechanicsGrid.appendChild(card);
        });
    }
});
