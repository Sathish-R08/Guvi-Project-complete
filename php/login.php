<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

$body = json_decode(file_get_contents('php://input'), true);

if (!isset($body['email'], $body['password'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email and password are required.']);
    exit;
}

$email    = trim(strtolower($body['email']));
$password = $body['password'];

if (empty($email) || empty($password)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email and password are required.']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid email address.']);
    exit;
}

// MySQL connection — fetch registered user data using Prepared Statement
try {
    $pdo = new PDO(
        'mysql:host=127.0.0.1;dbname=internship_db;charset=utf8mb4',
        'root',
        '',
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection failed.']);
    exit;
}

$stmt = $pdo->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Invalid email or password.']);
    exit;
}

// Generate secure session token
$token = bin2hex(random_bytes(32));

// Redis connection — store session information in the backend
try {
    $redis = new Redis();
    $redis->connect('127.0.0.1', 6379);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Session service unavailable.']);
    exit;
}

$redis->setEx('session:' . $token, 7200, json_encode([
    'email' => $email,
    'name'  => $user['name'],
]));

// MongoDB connection — ensure profile document exists for this user
require_once __DIR__ . '/../vendor/autoload.php';
$mongoClient        = new MongoDB\Client('mongodb://127.0.0.1:27017');
$profilesCollection = $mongoClient->internship_db->profiles;

$existingProfile = $profilesCollection->findOne(['email' => $email]);
if ($existingProfile === null) {
    $profilesCollection->insertOne([
        'email'   => $email,
        'age'     => null,
        'dob'     => null,
        'contact' => null,
        'address' => null,
    ]);
}

http_response_code(200);
echo json_encode([
    'success' => true,
    'message' => 'Login successful.',
    'token'   => $token,
    'name'    => $user['name'],
    'email'   => $email,
]);
