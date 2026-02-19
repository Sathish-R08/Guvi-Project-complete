$(document).ready(function () {

    // Redirect to profile if already logged in
    if (localStorage.getItem('auth_token')) {
        window.location.href = 'profile.html';
        return;
    }

    // Toggle password visibility
    $('#toggle-password').on('click', function () {
        var pwdField = $('#password');
        var eyeIcon  = $('#eye-icon');
        if (pwdField.attr('type') === 'password') {
            pwdField.attr('type', 'text');
            eyeIcon.removeClass('bi-eye').addClass('bi-eye-slash');
        } else {
            pwdField.attr('type', 'password');
            eyeIcon.removeClass('bi-eye-slash').addClass('bi-eye');
        }
    });

    // Handle login form submission
    $('#login-form').on('submit', function (e) {
        e.preventDefault();

        var email    = $.trim($('#email').val());
        var password = $('#password').val();

        if (!email || !password) {
            showAlert('danger', 'Email and password are required.');
            return;
        }

        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showAlert('danger', 'Please enter a valid email address.');
            return;
        }

        setLoading(true);

        $.ajax({
            type: 'POST',
            url: 'php/login.php',
            contentType: 'application/json',
            data: JSON.stringify({ email: email, password: password }),
            dataType: 'json',
            success: function (response) {
                setLoading(false);
                if (response.success) {
                    // Store token and user info in localStorage (no PHP session)
                    localStorage.setItem('auth_token', response.token);
                    localStorage.setItem('user_name', response.name);
                    localStorage.setItem('user_email', response.email);
                    showAlert('success', 'Login successful! Redirecting...');
                    setTimeout(function () {
                        window.location.href = 'profile.html';
                    }, 1000);
                } else {
                    showAlert('danger', response.message || 'Login failed. Please check your credentials.');
                }
            },
            error: function (xhr) {
                setLoading(false);
                var msg = 'An error occurred. Please try again.';
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    msg = xhr.responseJSON.message;
                }
                showAlert('danger', msg);
            }
        });
    });

    function showAlert(type, message) {
        var alertBox = $('#alert-box');
        alertBox.removeClass('d-none alert-success alert-danger alert-warning alert-info');
        alertBox.addClass('alert-' + type);
        alertBox.text(message);
    }

    function setLoading(isLoading) {
        var btn     = $('#login-btn');
        var btnText = $('#btn-text');
        var spinner = $('#btn-spinner');
        if (isLoading) {
            btn.prop('disabled', true);
            btnText.text('Signing In...');
            spinner.removeClass('d-none');
        } else {
            btn.prop('disabled', false);
            btnText.text('Log In');
            spinner.addClass('d-none');
        }
    }

});
