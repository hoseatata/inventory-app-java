<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$db = Database::connect();

switch ($method) {
    case 'GET':
        // Get sales with optional filters
        $startDate = $_GET['start_date'] ?? date('Y-m-d', strtotime('-30 days'));
        $endDate = $_GET['end_date'] ?? date('Y-m-d');
        
        $stmt = $db->prepare("
            SELECT s.*, p.name as product_name, p.price as unit_price
            FROM sales s
            JOIN products p ON s.product_id = p.id
            WHERE DATE(s.sale_date) BETWEEN ? AND ?
            ORDER BY s.sale_date DESC
            LIMIT 1000
        ");
        
        $stmt->execute([$startDate, $endDate]);
        $sales = $stmt->fetchAll();
        
        // Calculate summary
        $summary = [
            'total_sales' => 0,
            'total_quantity' => 0,
            'average_sale' => 0
        ];
        
        foreach ($sales as $sale) {
            $summary['total_sales'] += $sale['total_amount'];
            $summary['total_quantity'] += $sale['quantity'];
        }
        
        if (count($sales) > 0) {
            $summary['average_sale'] = $summary['total_sales'] / count($sales);
        }
        
        json_response([
            'sales' => $sales,
            'summary' => $summary,
            'date_range' => ['start' => $startDate, 'end' => $endDate]
        ]);
        break;
        
    case 'POST':
        // Record new sale
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['product_id'], $data['quantity'])) {
            json_response(null, 400, 'Missing required fields');
        }
        
        // Start transaction
        $db->beginTransaction();
        
        try {
            // Check product stock
            $stmt = $db->prepare("SELECT quantity, price FROM products WHERE id = ? FOR UPDATE");
            $stmt->execute([$data['product_id']]);
            $product = $stmt->fetch();
            
            if (!$product) {
                throw new Exception('Product not found');
            }
            
            if ($product['quantity'] < $data['quantity']) {
                throw new Exception('Insufficient stock. Available: ' . $product['quantity']);
            }
            
            // Calculate total
            $total = $product['price'] * $data['quantity'];
            
            // Record sale
            $stmt = $db->prepare("
                INSERT INTO sales (product_id, quantity, unit_price, total_amount, sale_date, customer_info)
                VALUES (?, ?, ?, ?, NOW(), ?)
            ");
            
            $customerInfo = json_encode($data['customer_info'] ?? []);
            $stmt->execute([
                $data['product_id'],
                $data['quantity'],
                $product['price'],
                $total,
                $customerInfo
            ]);
            
            $saleId = $db->lastInsertId();
            
            // Update product stock
            $stmt = $db->prepare("UPDATE products SET quantity = quantity - ? WHERE id = ?");
            $stmt->execute([$data['quantity'], $data['product_id']]);
            
            // Commit transaction
            $db->commit();
            
            json_response(['id' => $saleId, 'total' => $total], 201, 'Sale recorded successfully');
            
        } catch (Exception $e) {
            $db->rollBack();
            json_response(null, 400, $e->getMessage());
        }
        break;
        
    case 'DELETE':
        // Void sale (admin only)
        $id = $_GET['id'] ?? null;
        
        if (!$id) {
            json_response(null, 400, 'Sale ID required');
        }
        
        $db->beginTransaction();
        
        try {
            // Get sale details
            $stmt = $db->prepare("SELECT * FROM sales WHERE id = ?");
            $stmt->execute([$id]);
            $sale = $stmt->fetch();
            
            if (!$sale) {
                throw new Exception('Sale not found');
            }
            
            // Restore product stock
            $stmt = $db->prepare("UPDATE products SET quantity = quantity + ? WHERE id = ?");
            $stmt->execute([$sale['quantity'], $sale['product_id']]);
            
            // Delete sale record
            $stmt = $db->prepare("DELETE FROM sales WHERE id = ?");
            $stmt->execute([$id]);
            
            $db->commit();
            json_response(null, 200, 'Sale voided successfully');
            
        } catch (Exception $e) {
            $db->rollBack();
            json_response(null, 400, $e->getMessage());
        }
        break;
        
    default:
        json_response(null, 405, 'Method not allowed');
}

Database::disconnect();
?>