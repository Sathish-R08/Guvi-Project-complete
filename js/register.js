$(document).ready(function () {

    // Toggle password visibility
    $('#toggle-password').on('click', function () {
        var pwdField = $('#password');
        if (pwdField.attr('type') === 'password') {
            pwdField.attr('type', 'text');
            $(this).text('Hide');
        } else {
            pwdField.attr('type', 'password');
            $(this).text('Show');
        }
    });

    // Handle register form submission
    $('#register-form').on('submit', function (e) {
        e.preventDefault();

        var name            = $.trim($('#name').val());
        var email           = $.trim($('#email').val());
        var password        = $('#password').val();
        var confirmPassword = $('#confirm-password').val();

        if (!name || !email || !password || !confirmPassword) {
            showAlert('danger', 'All fields are required.');
            return;
        }

        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showAlert('danger', 'Please enter a valid email address.');
            return;
        }

        if (password.length < 6) {
            showAlert('danger', 'Password must be at least 6 characters.');
            return;
        }

        if (password !== confirmPassword) {
            showAlert('danger', 'Passwords do not match.');
            return;
        }

        setLoading(true);

        $.ajax({
            type: 'POST',
            url: 'php/register.php',
            contentType: 'application/json',
            data: JSON.stringify({ name: name, email: email, password: password }),
            dataType: 'json',
            success: function (response) {
                setLoading(false);
                if (response.success) {
                    showAlert('success', 'Account created successfully! Redirecting to login...');
                    setTimeout(function () {
                        window.location.href = 'login.html';
                    }, 1500);
                } else {
                    showAlert('danger', response.message || 'Registration failed. Please try again.');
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
        var btn     = $('#register-btn');
        var btnText = $('#btn-text');
        var spinner = $('#btn-spinner');
        if (isLoading) {
            btn.prop('disabled', true);
            btnText.text('Registering...');
            spinner.removeClass('d-none');
        } else {
            btn.prop('disabled', false);
            btnText.text('Register');
            spinner.addClass('d-none');
        }
    }

});
