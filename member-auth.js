
/*
 * NBA AWKA MEMBER AUTHENTICATION BRIDGE
 * Handles:
 * - Member login
 * - Member registration
 * - Six-digit email OTP verification
 * - OTP resend
 * - Password recovery
 * - Password reset
 */

(() => {
    'use strict';

    const API = (window.NBA_MEMBER_API || '/api').replace(/\/+$/, '');

    // ------------------------------------------
    // API REQUEST HANDLER
    // ------------------------------------------

    const request = async (path, body, method = 'POST') => {
        const response = await fetch(`${API}${path}`, {
            method,
            credentials: 'include',
            headers: body
                ? { 'Content-Type': 'application/json' }
                : {},
            body: body ? JSON.stringify(body) : undefined
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error ||
                data.message ||
                'Unable to complete this request. Please try again.'
            );
        }

        return data;
    };

    // ------------------------------------------
    // NOTIFICATION HANDLER
    // ------------------------------------------

    const notice = (container, message, success = false) => {
        if (!container) return;

        const box = document.createElement('div');

        box.className = success
            ? 'bg-green-50 border-green-200 text-green-800 border rounded-lg p-4'
            : 'bg-red-50 border-red-200 text-red-800 border rounded-lg p-4';

        box.textContent = message;

        container.replaceChildren(box);
        container.classList.remove('hidden');
    };

    // ------------------------------------------
    // PASSWORD VALIDATION
    // ------------------------------------------

    const passwordOK = password =>
        typeof password === 'string' &&
        password.length >= 10 &&
        /[a-z]/.test(password) &&
        /[A-Z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password);

    const token = new URLSearchParams(location.search).get('token');

    // ------------------------------------------
    // LOGIN AND ACCOUNT MANAGEMENT
    // ------------------------------------------

    if (document.getElementById('login-form')) {

        const login = document.getElementById('login-form');

        login.addEventListener('submit', async e => {
            e.preventDefault();
            e.stopImmediatePropagation();

            const btn = document.getElementById('login-btn');
            btn.disabled = true;

            try {
                const d = await request('/auth/login', {
                    identifier: document.getElementById('login-identifier').value.trim(),
                    password: document.getElementById('login-password').value,
                    remember: document.getElementById('remember-me').checked
                });

                notice(
                    document.getElementById('alert-container'),
                    `Welcome back, ${d.member.firstName}. Opening your portal…`,
                    true
                );

                setTimeout(() => {
                    location.href = 'dashboard.html';
                }, 500);

            } catch (err) {
                notice(
                    document.getElementById('alert-container'),
                    err.message
                );

            } finally {
                btn.disabled = false;
            }

        }, true);

        // Registration form on login page, if present.
        const reg = document.getElementById('register-form');

        reg?.addEventListener('submit', async e => {
            e.preventDefault();
            e.stopImmediatePropagation();

            const form = e.currentTarget;

            const password =
                document.getElementById('reg-password').value;

            if (
                password !==
                document.getElementById('reg-confirm-password').value
            ) {
                return notice(
                    document.getElementById('register-alert-container'),
                    'Passwords do not match.'
                );
            }

            if (!passwordOK(password)) {
                return notice(
                    document.getElementById('register-alert-container'),
                    'Use at least 10 characters with lowercase, uppercase, a number, and a symbol.'
                );
            }

            const btn = document.getElementById('register-btn');
            btn.disabled = true;

            try {
                const d = await request('/applications', {
                    firstName: document.getElementById('reg-firstname').value.trim(),
                    lastName: document.getElementById('reg-lastname').value.trim(),
                    email: document.getElementById('reg-email').value.trim(),
                    phone: document.getElementById('reg-phone').value.trim(),
                    yearOfCall: document.getElementById('reg-year-of-call').value,
                    membershipId: document.getElementById('reg-membership-id').value.trim(),
                    password
                });

                notice(
                    document.getElementById('register-alert-container'),
                    d.message || 'Registration submitted successfully.',
                    true
                );

                form.reset();

            } catch (err) {
                notice(
                    document.getElementById('register-alert-container'),
                    err.message
                );

            } finally {
                btn.disabled = false;
            }

        }, true);

        // Forgot password.
        const forgot = document.getElementById('forgot-form');

        forgot?.addEventListener('submit', async e => {
            e.preventDefault();
            e.stopImmediatePropagation();

            try {
                const d = await request('/auth/forgot-password', {
                    identifier: document.getElementById('forgot-identifier').value.trim()
                });

                notice(
                    document.getElementById('forgot-alert-container'),
                    d.message || 'Password recovery instructions have been sent.',
                    true
                );

            } catch (err) {
                notice(
                    document.getElementById('forgot-alert-container'),
                    err.message
                );
            }

        }, true);

        // Password reset link.
        if (
            new URLSearchParams(location.search).get('action') === 'reset' &&
            token
        ) {
            window.switchView?.('forgot');

            document.getElementById('forgot-step-1')?.classList.add('hidden');
            document.getElementById('forgot-step-2')?.classList.add('hidden');
            document.getElementById('forgot-step-3')?.classList.remove('hidden');
        }

        document.getElementById('reset-form')?.addEventListener(
            'submit',
            async e => {
                e.preventDefault();
                e.stopImmediatePropagation();

                const password =
                    document.getElementById('new-password').value;

                if (!token) {
                    return notice(
                        document.getElementById('reset-alert-container'),
                        'Open the reset link from your email first.'
                    );
                }

                if (!passwordOK(password)) {
                    return notice(
                        document.getElementById('reset-alert-container'),
                        'Use at least 10 characters with lowercase, uppercase, a number, and a symbol.'
                    );
                }

                if (
                    password !==
                    document.getElementById('confirm-new-password').value
                ) {
                    return notice(
                        document.getElementById('reset-alert-container'),
                        'Passwords do not match.'
                    );
                }

                try {
                    const d = await request('/auth/reset-password', {
                        token,
                        password
                    });

                    notice(
                        document.getElementById('reset-alert-container'),
                        d.message || 'Password successfully reset.',
                        true
                    );

                    history.replaceState({}, '', location.pathname);

                } catch (err) {
                    notice(
                        document.getElementById('reset-alert-container'),
                        err.message
                    );
                }
            },
            true
        );

        // Legacy password-recovery OTP form.
        document.getElementById('otp-form')?.addEventListener(
            'submit',
            e => {
                e.preventDefault();
                e.stopImmediatePropagation();

                notice(
                    document.getElementById('otp-alert-container'),
                    'Use the secure reset link sent to your registered email address.'
                );
            },
            true
        );

        document.getElementById('resend-otp')?.addEventListener(
            'click',
            e => {
                e.preventDefault();
                e.stopImmediatePropagation();

                document.getElementById('forgot-form')?.requestSubmit();
            },
            true
        );
    }

    // ------------------------------------------
    // NBA AWKA REGISTRATION AND EMAIL OTP
    // ------------------------------------------

    if (document.getElementById('registration-form')) {

        const form = document.getElementById('registration-form');

        // Display registration errors on the visible registration page.
        let registrationAlert = document.getElementById('registration-alert');

        if (!registrationAlert) {
            registrationAlert = document.createElement('div');
            registrationAlert.id = 'registration-alert';
            registrationAlert.className = 'hidden rounded-lg border p-4 text-sm';
            registrationAlert.setAttribute('role', 'alert');

            const submitButton = document.getElementById('submit-btn');

            if (submitButton) {
                form.insertBefore(registrationAlert, submitButton);
            } else {
                form.prepend(registrationAlert);
            }
        }

        const showRegistrationError = message => {
            registrationAlert.textContent = message;
            registrationAlert.className =
                'rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800';

            registrationAlert.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        };

        // --------------------------------------
        // REGISTRATION SUBMISSION
        // --------------------------------------

        form.addEventListener('submit', async e => {

            e.preventDefault();
            e.stopImmediatePropagation();

            // join.html uses novalidate.
            // Run its custom validation explicitly.
            if (
                typeof window.validateForm === 'function' &&
                !window.validateForm()
            ) {
                return;
            }

            registrationAlert.className =
                'hidden rounded-lg border p-4 text-sm';

            registrationAlert.textContent = '';

            const password =
                document.getElementById('password').value;

            if (!passwordOK(password)) {
                return alert(
                    'Use at least 10 characters with lowercase, uppercase, a number, and a symbol.'
                );
            }

            if (
                password !==
                document.getElementById('confirmPassword').value
            ) {
                return alert('Passwords do not match.');
            }

            const button =
                document.getElementById('submit-btn');

            button.disabled = true;

            const btnText =
                document.getElementById('btn-text');

            const spinner =
                document.getElementById('btn-spinner');

            if (btnText) {
                btnText.textContent = 'Processing...';
            }

            spinner?.classList.remove('hidden');

            try {

                const email =
                    document.getElementById('email').value.trim();

                const enrollment =
                    document.getElementById('enrollment')
                        .value.trim().toUpperCase();

                // Send registration details to backend.
                const d = await request('/applications', {

                    firstName:
                        document.getElementById('firstName').value.trim(),

                    middleName:
                        document.getElementById('middleName').value.trim(),

                    lastName:
                        document.getElementById('lastName').value.trim(),

                    email,

                    phone:
                        document.getElementById('phone').value.trim(),

                    membershipId: enrollment,

                    yearOfCall:
                        document.getElementById('yearOfCall').value,

                    lawSchool:
                        document.getElementById('lawSchool').value,

                    practiceType:
                        document.getElementById('practiceType').value,

                    firmName:
                        document.getElementById('firmName').value.trim(),

                    password
                });

                // Store registration context for OTP verification.
                window.registrationData = {
                    email,
                    enrollment
                };

                const displayEmail =
                    document.getElementById('display-email');

                if (displayEmail) {
                    displayEmail.textContent = email;
                }

                const status =
                    document.getElementById('otp-error');

                if (status) {
                    status.textContent =
                        d.message ||
                        'A verification code has been sent to your email.';

                    status.classList.remove('hidden');
                    status.classList.remove('text-red-500');
                    status.classList.add('text-green-700');
                }

                // Show OTP screen only after successful backend response.
                if (typeof window.goToStep === 'function') {
                    window.goToStep(2);
                }

            } catch (err) {

                // Show API errors on the visible registration page.
                showRegistrationError(
                    err && err.message
                        ? err.message
                        : 'Registration could not be completed. Please try again.'
                );

            } finally {

                button.disabled = false;

                if (btnText) {
                    btnText.textContent = 'Complete Registration';
                }

                spinner?.classList.add('hidden');
            }

        }, true);

        // --------------------------------------
        // OTP INPUT HANDLING
        // --------------------------------------

        const otpInputs = Array.from(
            { length: 6 },
            (_, i) => document.getElementById(`otp${i + 1}`)
        );

        // Support typing and pasting OTP digits.
        otpInputs.forEach((input, index) => {

            if (!input) return;

            input.setAttribute('inputmode', 'numeric');
            input.setAttribute('autocomplete', 'one-time-code');
            input.setAttribute('pattern', '[0-9]');

            input.addEventListener('input', () => {

                const digits = input.value.replace(/\D/g, '');

                if (digits.length > 1) {

                    const pastedDigits = digits.slice(0, 6);

                    pastedDigits.split('').forEach((digit, i) => {
                        if (otpInputs[i]) {
                            otpInputs[i].value = digit;
                        }
                    });

                    otpInputs[
                        Math.min(pastedDigits.length, 5)
                    ]?.focus();

                } else {

                    input.value = digits.slice(-1);

                    if (input.value && index < 5) {
                        otpInputs[index + 1]?.focus();
                    }
                }

                const code = otpInputs
                    .map(field => field?.value || '')
                    .join('');

                if (/^\d{6}$/.test(code)) {
                    document.getElementById('verify-btn')?.focus();
                }
            });

            input.addEventListener('keydown', e => {

                if (
                    e.key === 'Backspace' &&
                    !input.value &&
                    index > 0
                ) {
                    otpInputs[index - 1]?.focus();
                }

                if (e.key === 'Enter') {
                    e.preventDefault();
                    window.verifyOTP();
                }
            });

        });

        // --------------------------------------
        // VERIFY EMAIL OTP
        // --------------------------------------

        window.verifyOTP = async () => {

            const code = otpInputs
                .map(input => input?.value.trim() || '')
                .join('');

            const status =
                document.getElementById('otp-error');

            const button =
                document.getElementById('verify-btn');

            if (!window.registrationData?.email) {

                status.textContent =
                    'Your registration session is missing. Please register again.';

                status.classList.remove('hidden');
                return;
            }

            if (!/^\d{6}$/.test(code)) {

                status.textContent =
                    'Enter all 6 digits from the email.';

                status.classList.remove('hidden');
                status.classList.add('text-red-500');

                return;
            }

            button.disabled = true;

            document.getElementById('verify-spinner')
                ?.classList.remove('hidden');

            status.classList.add('hidden');

            try {

                const d = await request(
                    '/auth/verify-email-otp',
                    {
                        email: window.registrationData.email,
                        code
                    }
                );

                status.textContent =
                    d.message ||
                    'Your email has been successfully verified!';

                status.classList.remove('hidden', 'text-red-500');
                status.classList.add('text-green-700');

                // Populate confirmation screen.
                const email =
                    window.registrationData.email;

                document.getElementById('credential-email').textContent =
                    email;

                document.getElementById('success-enrollment').textContent =
                    window.registrationData.enrollment;

                // Clear OTP fields.
                otpInputs.forEach(input => {
                    if (input) input.value = '';
                });

                // Navigate to confirmation.
                if (typeof window.goToStep === 'function') {
                    window.goToStep(3);
                }

            } catch (err) {

                status.textContent = err.message;

                status.classList.remove('hidden', 'text-green-700');
                status.classList.add('text-red-500');

            } finally {

                button.disabled = false;

                document.getElementById('verify-spinner')
                    ?.classList.add('hidden');
            }
        };

        // --------------------------------------
        // RESEND EMAIL OTP
        // --------------------------------------

        window.resendOTP = async () => {

            const status =
                document.getElementById('otp-error');

            const button =
                document.getElementById('resend-btn');

            const email =
                window.registrationData?.email;

            if (!email) {

                status.textContent =
                    'Registration email not found. Please register again.';

                status.classList.remove('hidden');
                return;
            }

            if (button?.disabled) return;

            if (button) {
                button.disabled = true;
            }

            try {

                const d = await request(
                    '/auth/resend-verification-code',
                    { email }
                );

                status.textContent =
                    d.message ||
                    'A new verification code has been sent.';

                status.classList.remove('hidden', 'text-red-500');
                status.classList.add('text-green-700');

                // Clear previous code.
                otpInputs.forEach(input => {
                    if (input) input.value = '';
                });

                otpInputs[0]?.focus();

                // Restart resend countdown.
                const countdown =
                    document.getElementById('countdown');

                if (countdown && button) {

                    let seconds = 60;

                    button.innerHTML =
                        `Resend in <span id="countdown">60</span>s`;

                    const timer = setInterval(() => {

                        seconds--;

                        const counter =
                            document.getElementById('countdown');

                        if (counter) {
                            counter.textContent = seconds;
                        }

                        if (seconds <= 0) {

                            clearInterval(timer);

                            button.disabled = false;
                            button.textContent = 'Resend Code';
                        }

                    }, 1000);
                }

            } catch (err) {

                status.textContent = err.message;

                status.classList.remove('hidden', 'text-green-700');
                status.classList.add('text-red-500');

                if (button) {
                    button.disabled = false;
                }
            }
        };

    }

})();
