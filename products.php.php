<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = Database::connect();

switch ($method) {
    case 'GET':
        // Get all products or single product
        if (isset($_GET['id'])) {
            $stmt = $db->prepare("SELECT * FROM products WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $product = $stmt->fetch();
            
            if ($product) {
                json_response($product);
            } else {
                json_response(null, 404, 'Product not found');
            }
        } else {
            $search = isset($_GET['search']) ? "%{$_GET['search']}%" : '%';
            $category = isset($_GET['category']) ? $_GET['category'] : '%';
            
            $stmt = $db->prepare("
                SELECT p.*, 
                       (p.quantity * p.price) as total_value,
                       CASE WHEN p.quantity <= p.low_stock_threshold THEN 1 ELSE 0 END as low_stock
                FROM products p
                WHERE (p.name LIKE ? OR p.description LIKE ?)
                AND p.category LIKE ?
                ORDER BY p.name
            ");
            $stmt->execute([$search, $search, $category]);
            $products = $stmt->fetchAll();
            
            json_response($products);
        }
        break;
        
    case 'POST':
        // Add new product
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['name'], $data['quantity'], $data['price'])) {
            json_response(null, 400, 'Missing required fields');
        }
        
        $stmt = $db->prepare("
            INSERT INTO products (name, description, quantity, price, category, low_stock_threshold, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
        ");
        
        $stmt->execute([
            $data['name'],
            $data['description'] ?? '',
            $data['quantity'],
            $data['price'],
            $data['category'] ?? 'Other',
            $data['low_stock_threshold'] ?? 5
        ]);
        
        $productId = $db->lastInsertId();
        json_response(['id' => $productId], 201, 'Product created successfully');
        break;
        
    case 'PUT':
        // Update product
        $data = json_decode(file_get_contents('php://input'), true);
        $id = $_GET['id'] ?? null;
        
        if (!$id) {
            json_response(null, 400, 'Product ID required');
        }
        
        // Build dynamic update query
        $fields = [];
        $values = [];
        
        $allowedFields = ['name', 'description', 'quantity', 'price', 'category', 'low_stock_threshold'];
        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $fields[] = "$field = ?";
                $values[] = $data[$field];
            }
        }
        
        if (empty($fields)) {
            json_response(null, 400, 'No fields to update');
        }
        
        $fields[] = "updated_at = NOW()";
        $values[] = $id;
        
        $sql = "UPDATE products SET " . implode(', ', $fields) . " WHERE id = ?";
        $stmt = $db->prepare($sql);
        $stmt->execute($values);
        
        json_response(null, 200, 'Product updated successfully');
        break;
        
    case 'DELETE':
        // Delete product
        $id = $_GET['id'] ?? null;
        
        if (!$id) {
            json_response(null, 400, 'Product ID required');
        }
        
        $stmt = $db->prepare("DELETE FROM products WHERE id = ?");
        $stmt->execute([$id]);
        
        if ($stmt->rowCount() > 0) {
            json_response(null, 200, 'Product deleted successfully');
        } else {
            json_response(null, 404, 'Product not found');
        }
        break;
        
    default:
        json_response(null, 405, 'Method not allowed');
}

Database::disconnect();
?>