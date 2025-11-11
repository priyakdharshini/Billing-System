# Restaurant Billing Website

A comprehensive restaurant billing system with menu management, shopping cart, billing, and sales reporting features.

## Features

- **Menu Display**: Browse menu items with images (Idly, Puttu, Poori, Coffee, Dosai, Vada, Pazhampori)
- **Shopping Cart**: Add items to cart, adjust quantities, remove items
- **Billing System**: 
  - Pay Now button with QR code generation
  - Print bill functionality
  - Clear cart option
- **Menu Management (CRUD)**:
  - Create new menu items
  - Read/View all menu items
  - Update existing items
  - Delete items
- **Monthly Sales Report**: View sales statistics and order details by month/year

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

3. Open your browser and navigate to:
```
http://localhost:3000
```

## Project Structure

```
├── server.js          # Express backend server
├── package.json        # Dependencies and scripts
├── data/              # Data storage (auto-created)
│   ├── menu.json      # Menu items data
│   └── orders.json    # Orders history
└── public/            # Frontend files
    ├── index.html     # Main HTML file
    ├── styles.css     # Styling
    └── script.js      # Frontend JavaScript
```

## API Endpoints

- `GET /api/menu` - Get all menu items
- `POST /api/menu` - Create new menu item
- `PUT /api/menu/:id` - Update menu item
- `DELETE /api/menu/:id` - Delete menu item
- `POST /api/orders` - Create new order
- `GET /api/sales/monthly` - Get monthly sales report
- `POST /api/qrcode` - Generate QR code for payment

## Usage

1. **View Menu**: Click on "Menu" tab to see all available items
2. **Add to Cart**: Click on any menu item to add it to cart
3. **Manage Cart**: Go to "Cart" tab to adjust quantities or remove items
4. **Pay**: Click "Pay Now" to generate QR code for payment
5. **Print Bill**: Click "Print Bill" to print the current cart
6. **Manage Menu**: Go to "Manage Menu" to add, edit, or delete items
7. **View Reports**: Go to "Sales Report" to view monthly sales statistics

## Technologies Used

- Node.js & Express - Backend server
- HTML/CSS/JavaScript - Frontend
- QRCode library - QR code generation
- LocalStorage - Cart persistence
- JSON files - Data storage

## Notes

- Menu items are stored in `data/menu.json`
- Orders are stored in `data/orders.json`
- Cart is persisted in browser's localStorage
- Menu images use publicly hosted Pexels photos. Update the URLs in `server.js` and `data/menu.json` if you prefer different pictures.

