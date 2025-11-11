const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const path = require('path');
const QRCode = require('qrcode');

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(__dirname, 'data');
const MENU_FILE = path.join(DATA_DIR, 'menu.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Ensure data directory exists
async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    // Initialize menu.json if it doesn't exist
    try {
      await fs.access(MENU_FILE);
    } catch {
      const defaultMenu = [
        { id: 1, name: 'Idly', price: 30, image: 'https://images.pexels.com/photos/8477224/pexels-photo-8477224.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Breakfast' },
        { id: 2, name: 'Puttu', price: 40, image: 'https://images.pexels.com/photos/6602825/pexels-photo-6602825.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Breakfast' },
        { id: 3, name: 'Poori', price: 35, image: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Breakfast' },
        { id: 4, name: 'Coffee', price: 20, image: 'https://images.pexels.com/photos/376464/pexels-photo-376464.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Beverage' },
        { id: 5, name: 'Dosai', price: 50, image: 'https://images.pexels.com/photos/8954524/pexels-photo-8954524.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Breakfast' },
        { id: 6, name: 'Vada', price: 25, image: 'https://images.pexels.com/photos/1565982/pexels-photo-1565982.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Snack' },
        { id: 7, name: 'Pazhampori', price: 30, image: 'https://images.pexels.com/photos/4109132/pexels-photo-4109132.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&dpr=1', category: 'Snack' }
      ];
      await fs.writeFile(MENU_FILE, JSON.stringify(defaultMenu, null, 2));
    }
    // Initialize orders.json if it doesn't exist
    try {
      await fs.access(ORDERS_FILE);
    } catch {
      await fs.writeFile(ORDERS_FILE, JSON.stringify([], null, 2));
    }
  } catch (error) {
    console.error('Error setting up data directory:', error);
  }
}

// Read menu
app.get('/api/menu', async (req, res) => {
  try {
    const data = await fs.readFile(MENU_FILE, 'utf8');
    res.json(JSON.parse(data));
  } catch (error) {
    res.status(500).json({ error: 'Failed to read menu' });
  }
});

// Create menu item
app.post('/api/menu', async (req, res) => {
  try {
    const data = await fs.readFile(MENU_FILE, 'utf8');
    const menu = JSON.parse(data);
    const newItem = {
      id: menu.length > 0 ? Math.max(...menu.map(item => item.id)) + 1 : 1,
      ...req.body
    };
    menu.push(newItem);
    await fs.writeFile(MENU_FILE, JSON.stringify(menu, null, 2));
    res.json(newItem);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create menu item' });
  }
});

// Update menu item
app.put('/api/menu/:id', async (req, res) => {
  try {
    const data = await fs.readFile(MENU_FILE, 'utf8');
    const menu = JSON.parse(data);
    const id = parseInt(req.params.id);
    const index = menu.findIndex(item => item.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Menu item not found' });
    }
    menu[index] = { ...menu[index], ...req.body, id };
    await fs.writeFile(MENU_FILE, JSON.stringify(menu, null, 2));
    res.json(menu[index]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update menu item' });
  }
});

// Delete menu item
app.delete('/api/menu/:id', async (req, res) => {
  try {
    const data = await fs.readFile(MENU_FILE, 'utf8');
    const menu = JSON.parse(data);
    const id = parseInt(req.params.id);
    const filtered = menu.filter(item => item.id !== id);
    await fs.writeFile(MENU_FILE, JSON.stringify(filtered, null, 2));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete menu item' });
  }
});

// Create order
app.post('/api/orders', async (req, res) => {
  try {
    const data = await fs.readFile(ORDERS_FILE, 'utf8');
    const orders = JSON.parse(data);
    const order = {
      id: orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1,
      items: req.body.items,
      total: req.body.total,
      date: new Date().toISOString(),
      status: 'completed'
    };
    orders.push(order);
    await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2));
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get monthly sales report
app.get('/api/sales/monthly', async (req, res) => {
  try {
    const data = await fs.readFile(ORDERS_FILE, 'utf8');
    const orders = JSON.parse(data);
    const { month, year } = req.query;
    
    const filtered = orders.filter(order => {
      const orderDate = new Date(order.date);
      const orderMonth = orderDate.getMonth() + 1;
      const orderYear = orderDate.getFullYear();
      return (!month || orderMonth === parseInt(month)) && 
             (!year || orderYear === parseInt(year));
    });
    
    const totalSales = filtered.reduce((sum, order) => sum + order.total, 0);
    const totalOrders = filtered.length;
    
    res.json({
      totalSales,
      totalOrders,
      orders: filtered,
      month: month || 'all',
      year: year || 'all'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get sales report' });
  }
});

// Generate QR code
app.post('/api/qrcode', async (req, res) => {
  try {
    const { amount, orderId } = req.body;
    const qrData = JSON.stringify({
      amount,
      orderId,
      timestamp: new Date().toISOString()
    });
    const qrCode = await QRCode.toDataURL(qrData);
    res.json({ qrCode });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// Start server
ensureDataDir().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});

