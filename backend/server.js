
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors());
app.use(express.json());

// ADMIN ACCOUNT
let users = [
  {
    id: 1,
    name: "ShopEase Admin",
    email: "admin@shopease.com",
    password: bcrypt.hashSync("Admin@123", 10),
    role: "admin"
  }
];

// PRODUCT STORAGE
let products = [
  {
    id: 1,
    name: "Wireless Headphones",
    price: 1499,
    category: "Electronics",
    description: "Comfortable wireless headphones",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
    sellerId: 1
  },
  {
    id: 2,
    name: "Smart Watch",
    price: 2499,
    category: "Electronics",
    description: "Smart watch with fitness tracking",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
    sellerId: 1
  },
  {
    id: 3,
    name: "Casual T-Shirt",
    price: 599,
    category: "Fashion",
    description: "Comfortable cotton T-shirt",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
    sellerId: 1
  }
];

// ORDER STORAGE
let orders = [];

// HOME
app.get("/", (req, res) => {
  res.send("ShopEase Backend is Running!");
});

// REGISTER
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    if (!["customer", "salesperson"].includes(role)) {
      return res.status(400).json({ message: "Invalid registration role" });
    }

    const existingUser = users.find(
      user => user.email === email.toLowerCase()
    );

    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    users.push({
      id: Date.now(),
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role
    });

    res.status(201).json({ message: "Registration successful" });
  } catch (error) {
    res.status(500).json({ message: "Registration failed" });
  }
});

// LOGIN
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = users.find(
      item => item.email === email?.toLowerCase()
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed" });
  }
});

// VERIFY TOKEN
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please login first" });
  }

  try {
    const token = authHeader.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

// GET PRODUCTS
app.get("/api/products", (req, res) => {
  res.json(products);
});

// ADD PRODUCT
app.post("/api/products", verifyToken, (req, res) => {
  const { name, price, category, description, image } = req.body;

  if (!name || price === undefined || !category || Number(price) <= 0) {
    return res.status(400).json({ message: "Invalid product details" });
  }

  if (!["admin", "salesperson"].includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }

  const newProduct = {
    id: Date.now(),
    name,
    price: Number(price),
    category,
    description: description || "",
    image: image || "",
    sellerId: req.user.id
  };

  products.push(newProduct);
  res.status(201).json(newProduct);
});

// DELETE PRODUCT
app.delete("/api/products/:id", verifyToken, (req, res) => {
  const product = products.find(
    item => item.id === Number(req.params.id)
  );

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  if (
    req.user.role !== "admin" &&
    (req.user.role !== "salesperson" || product.sellerId !== req.user.id)
  ) {
    return res.status(403).json({ message: "You cannot delete this product" });
  }

  products = products.filter(
    item => item.id !== Number(req.params.id)
  );

  res.json({ message: "Product deleted successfully" });
});

// PLACE ORDER
app.post("/api/orders", verifyToken, (req, res) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({ message: "Only customers can place orders" });
  }

  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Cart is empty" });
  }

  const orderItems = [];

  for (const item of items) {
    const product = products.find(
      product => product.id === Number(item.id)
    );

    if (!product) {
      return res.status(400).json({ message: "A product is unavailable" });
    }

    const quantity = Number(item.quantity || 1);

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: "Invalid quantity" });
    }

    orderItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity,
      sellerId: product.sellerId
    });
  }

  const total = orderItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const newOrder = {
    id: Date.now(),
    customerId: req.user.id,
    items: orderItems,
    total,
    status: "Placed",
    createdAt: new Date()
  };

  orders.push(newOrder);

  res.status(201).json({
    message: "Order placed successfully",
    order: newOrder
  });
});

// CUSTOMER: VIEW OWN ORDERS
app.get("/api/orders/my-orders", verifyToken, (req, res) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({ message: "Customer access required" });
  }

  const myOrders = orders.filter(
    order => order.customerId === req.user.id
  );

  res.json(myOrders);
});

// ADMIN: VIEW ALL ORDERS
app.get("/api/orders", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }

  res.json(orders);
});

// SALESPERSON: VIEW ORDERS CONTAINING THEIR PRODUCTS
app.get("/api/orders/salesperson", verifyToken, (req, res) => {
  if (req.user.role !== "salesperson") {
    return res.status(403).json({ message: "Salesperson access required" });
  }

  const myOrders = orders
    .map(order => ({
      ...order,
      items: order.items.filter(
        item => item.sellerId === req.user.id
      )
    }))
    .filter(order => order.items.length > 0);

  res.json(myOrders);
});

// SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
