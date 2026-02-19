<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token');

// Read token from custom header
$token = isset($_SERVER['HTTP_X_AUTH_TOKEN']) ? trim($_SERVER['HTTP_X_AUTH_TOKEN']) : '';

if (empty($token)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

// Redis connection — validate session token
try {
    $redis = new Redis();
    $redis->connect('127.0.0.1', 6379);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Session service unavailable.']);
    exit;
}

$sessionData = $redis->get('session:' . $token);
if ($sessionData === false) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$session = json_decode($sessionData, true);
$email   = $session['email'];

// MongoDB connection — profile details are stored in MongoDB
require_once __DIR__ . '/../vendor/autoload.php';
$mongoClient        = new MongoDB\Client('mongodb://127.0.0.1:27017');
$profilesCollection = $mongoClient->internship_db->profiles;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $profile = $profilesCollection->findOne(['email' => $email]);

    http_response_code(200);
    echo json_encode([
        'success' => true,
        'profile' => [
            'age'     => ($profile && isset($profile['age']))     ? $profile['age']     : null,
            'dob'     => ($profile && isset($profile['dob']))     ? $profile['dob']     : null,
            'contact' => ($profile && isset($profile['contact'])) ? $profile['contact'] : null,
            'address' => ($profile && isset($profile['address'])) ? $profile['address'] : null,
        ]
    ]);

} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $body = json_decode(file_get_contents('php://input'), true);

    $age     = isset($body['age'])     && $body['age']     !== '' ? (int) $body['age']    : null;
    $dob     = isset($body['dob'])     && $body['dob']     !== '' ? trim($body['dob'])     : null;
    $contact = isset($body['contact']) && $body['contact'] !== '' ? trim($body['contact']) : null;
    $address = isset($body['address']) && $body['address'] !== '' ? trim($body['address']) : null;

    if ($age !== null && ($age < 1 || $age > 120)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Age must be between 1 and 120.']);
        exit;
    }

    if ($dob !== null && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dob)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid date of birth format.']);
        exit;
    }

    $profilesCollection->updateOne(
        ['email' => $email],
        ['$set' => [
            'age'     => $age,
            'dob'     => $dob,
            'contact' => $contact,
            'address' => $address,
        ]],
        ['upsert' => true]
    );

    http_response_code(200);
    echo json_encode(['success' => true, 'message' => 'Profile updated successfully.']);

} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
}
