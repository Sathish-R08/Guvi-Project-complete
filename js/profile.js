$(document).ready(function () {

    var token     = localStorage.getItem('auth_token');
    var userName  = localStorage.getItem('user_name');
    var userEmail = localStorage.getItem('user_email');

    // Guard: redirect to login if no token
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Populate navbar and header from localStorage
    $('#navbar-name').text(userName || '');
    $('#profile-name').text(userName || '--');
    $('#profile-email').text(userEmail || '--');

    // Set avatar initials
    if (userName) {
        var parts    = userName.trim().split(' ');
        var initials = parts.length >= 2
            ? parts[0][0] + parts[parts.length - 1][0]
            : parts[0][0];
        $('#avatar-initials').text(initials.toUpperCase());
    }

    // Store original values for cancel
    var originalValues = {};

    // Load profile data from backend
    loadProfile();

    function loadProfile() {
        $.ajax({
            type: 'GET',
            url: 'php/profile.php',
            headers: { 'X-Auth-Token': token },
            dataType: 'json',
            success: function (response) {
                $('#loading-overlay').hide();
                $('#main-content').css('display', 'block');

                if (response.success) {
                    populateForm(response.profile);
                } else {
                    if (response.message === 'Unauthorized') {
                        clearSessionAndRedirect();
                    } else {
                        showAlert('warning', response.message || 'Could not load profile data.');
                    }
                }
            },
            error: function (xhr) {
                $('#loading-overlay').hide();
                $('#main-content').css('display', 'block');
                if (xhr.status === 401) {
                    clearSessionAndRedirect();
                } else {
                    showAlert('danger', 'Failed to load profile. Please refresh the page.');
                }
            }
        });
    }

    function populateForm(profile) {
        $('#age').val(profile.age || '');
        $('#dob').val(profile.dob || '');
        $('#contact').val(profile.contact || '');
        $('#address').val(profile.address || '');
        snapshotValues();
    }

    function snapshotValues() {
        originalValues = {
            age:     $('#age').val(),
            dob:     $('#dob').val(),
            contact: $('#contact').val(),
            address: $('#address').val()
        };
    }

    // Enable editing
    $('#edit-btn').on('click', function () {
        snapshotValues();
        $('#age, #dob, #contact, #address').prop('disabled', false);
        $('#form-actions').removeClass('d-none');
        $('#edit-btn').addClass('d-none');
        $('#age').focus();
    });

    // Cancel editing
    $('#cancel-btn').on('click', function () {
        $('#age').val(originalValues.age);
        $('#dob').val(originalValues.dob);
        $('#contact').val(originalValues.contact);
        $('#address').val(originalValues.address);
        disableEditing();
        hideAlert();
    });

    // Save profile changes
    $('#profile-form').on('submit', function (e) {
        e.preventDefault();

        var age     = $('#age').val();
        var dob     = $('#dob').val();
        var contact = $.trim($('#contact').val());
        var address = $.trim($('#address').val());

        if (age && (parseInt(age) < 1 || parseInt(age) > 120)) {
            showAlert('danger', 'Please enter a valid age between 1 and 120.');
            return;
        }

        setSaveLoading(true);

        $.ajax({
            type: 'POST',
            url: 'php/profile.php',
            contentType: 'application/json',
            headers: { 'X-Auth-Token': token },
            data: JSON.stringify({ age: age, dob: dob, contact: contact, address: address }),
            dataType: 'json',
            success: function (response) {
                setSaveLoading(false);
                if (response.success) {
                    disableEditing();
                    snapshotValues();
                    showAlert('success', 'Profile updated successfully!');
                } else {
                    if (response.message === 'Unauthorized') {
                        clearSessionAndRedirect();
                    } else {
                        showAlert('danger', response.message || 'Update failed. Please try again.');
                    }
                }
            },
            error: function (xhr) {
                setSaveLoading(false);
                if (xhr.status === 401) {
                    clearSessionAndRedirect();
                } else {
                    var msg = 'An error occurred. Please try again.';
                    if (xhr.responseJSON && xhr.responseJSON.message) {
                        msg = xhr.responseJSON.message;
                    }
                    showAlert('danger', msg);
                }
            }
        });
    });

    // Logout — clear localStorage and redirect (session in Redis expires via TTL)
    $('#logout-btn').on('click', function () {
        clearSessionAndRedirect();
    });

    function disableEditing() {
        $('#age, #dob, #contact, #address').prop('disabled', true);
        $('#form-actions').addClass('d-none');
        $('#edit-btn').removeClass('d-none');
    }

    function clearSessionAndRedirect() {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_name');
        localStorage.removeItem('user_email');
        window.location.href = 'login.html';
    }

    function showAlert(type, message) {
        var alertBox = $('#alert-box');
        alertBox.removeClass('d-none alert-success alert-danger alert-warning alert-info');
        alertBox.addClass('alert-' + type);
        alertBox.text(message);
        $('html, body').animate({ scrollTop: alertBox.offset().top - 100 }, 300);
    }

    function hideAlert() {
        $('#alert-box').addClass('d-none');
    }

    function setSaveLoading(isLoading) {
        var btn     = $('#save-btn');
        var text    = $('#save-text');
        var spinner = $('#save-spinner');
        if (isLoading) {
            btn.prop('disabled', true);
            text.text('Saving...');
            spinner.removeClass('d-none');
        } else {
            btn.prop('disabled', false);
            text.text('Save Changes');
            spinner.addClass('d-none');
        }
    }

});
