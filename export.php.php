<?php
require_once 'config.php';

$db = Database::connect();
$type = $_GET['type'] ?? 'csv';
$format = $_GET['format'] ?? 'inventory';

switch ($format) {
    case 'inventory':
        // Export inventory
        $stmt = $db->query("
            SELECT 
                id,
                name,
                description,
                category,
                quantity,
                price,
                (quantity * price) as total_value,
                CASE 
                    WHEN quantity <= low_stock_threshold THEN 'LOW STOCK'
                    ELSE 'IN STOCK'
                END as stock_status,
                DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') as created,
                DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i:%s') as updated
            FROM products
            ORDER BY category, name
        ");
        $data = $stmt->fetchAll();
        $filename = "inventory_export_" . date('Y-m-d') . ".{$type}";
        break;
        
    case 'sales':
        // Export sales
        $startDate = $_GET['start_date'] ?? date('Y-m-d', strtotime('-30 days'));
        $endDate = $_GET['end_date'] ?? date('Y-m-d');
        
        $stmt = $db->prepare("
            SELECT 
                s.id,
                p.name as product_name,
                s.quantity,
                s.unit_price,
                s.total_amount,
                DATE_FORMAT(s.sale_date, '%Y-%m-%d %H:%i:%s') as sale_date,
                s.customer_info
            FROM sales s
            JOIN products p ON s.product_id = p.id
            WHERE DATE(s.sale_date) BETWEEN ? AND ?
            ORDER BY s.sale_date DESC
        ");
        
        $stmt->execute([$startDate, $endDate]);
        $data = $stmt->fetchAll();
        $filename = "sales_export_{$startDate}_to_{$endDate}.{$type}";
        break;
        
    default:
        json_response(null, 400, 'Invalid export format');
}

if ($type === 'csv') {
    // Export as CSV
    header('Content-Type: text/csv');
    header("Content-Disposition: attachment; filename=\"$filename\"");
    
    $output = fopen('php://output', 'w');
    
    if (!empty($data)) {
        // Write headers
        fputcsv($output, array_keys($data[0]));
        
        // Write data
        foreach ($data as $row) {
            fputcsv($output, $row);
        }
    }
    
    fclose($output);
    
} elseif ($type === 'json') {
    // Export as JSON
    header('Content-Type: application/json');
    header("Content-Disposition: attachment; filename=\"$filename\"");
    
    echo json_encode($data, JSON_PRETTY_PRINT);
    
} elseif ($type === 'pdf') {
    // Export as PDF (requires TCPDF or similar library)
    // This is a simplified version
    header('Content-Type: application/pdf');
    header("Content-Disposition: attachment; filename=\"$filename\"");
    
    $html = "<h1>Inventory Export</h1>";
    $html .= "<p>Generated: " . date('Y-m-d H:i:s') . "</p>";
    $html .= "<table border='1'><tr>";
    
    if (!empty($data)) {
        foreach (array_keys($data[0]) as $header) {
            $html .= "<th>" . htmlspecialchars($header) . "</th>";
        }
        $html .= "</tr>";
        
        foreach ($data as $row) {
            $html .= "<tr>";
            foreach ($row as $cell) {
                $html .= "<td>" . htmlspecialchars($cell) . "</td>";
            }
            $html .= "</tr>";
        }
    }
    
    $html .= "</table>";
    
    // In a real implementation, you would use TCPDF or similar
    echo $html;
}

Database::disconnect();
?>