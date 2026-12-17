
import React, { useState, useEffect } from "react";
import Login from "./Login.jsx";
import Register from "./Register.jsx";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const [currentPage, setCurrentPage] = useState("login");
  const [loggedInUser, setLoggedInUser] = useState(null);

  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [productCategory, setProductCategory] = useState("Electronics");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");

  const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`
  });

  // Fetch products
  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API}/products`);
      const data = await response.json();
      if (response.ok) setProducts(data);
    } catch (error) {
      console.error("Product loading error:", error);
    }
  };

  // Fetch role-specific orders
  const fetchOrders = async (role) => {
    let endpoint = "";

    if (role === "admin") endpoint = "/orders";
    else if (role === "salesperson") endpoint = "/orders/salesperson";
    else endpoint = "/orders/my-orders";

    try {
      const response = await fetch(`${API}${endpoint}`, {
        headers: getAuthHeaders()
      });

      const data = await response.json();

      if (response.ok) setOrders(data);
      else console.error(data.message);
    } catch (error) {
      console.error("Order loading error:", error);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleRegister = () => setCurrentPage("login");

  const handleLogin = (userData) => {
    setLoggedInUser(userData);
    setCurrentPage("shop");
    fetchProducts();
    fetchOrders(userData.role);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setLoggedInUser(null);
    setCart([]);
    setWishlist([]);
    setOrders([]);
    setCurrentPage("login");
  };

  // Cart
  const addToCart = (product) => {
    setCart((prev) => [...prev, product]);
    alert("Product added to cart!");
  };

  const toggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some(item => item.id === product.id);
      return exists
        ? prev.filter(item => item.id !== product.id)
        : [...prev, product];
    });
  };

  // Add product
  const handleAddProduct = async (e) => {
    e.preventDefault();

    const newProduct = {
      name,
      price: Number(price),
      category: productCategory,
      description,
      image
    };

    try {
      const response = await fetch(`${API}/products`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(newProduct)
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Unable to add product");
        return;
      }

      alert("Product added successfully!");

      setName("");
      setPrice("");
      setProductCategory("Electronics");
      setDescription("");
      setImage("");

      fetchProducts();
    } catch (error) {
      alert("Error connecting to server");
    }
  };

  // Delete product
  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/products/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Unable to delete product");
        return;
      }

      alert("Product deleted successfully!");
      fetchProducts();
    } catch (error) {
      alert("Error connecting to server");
    }
  };

  // Place order
  const placeOrder = async () => {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    const items = cart.map(product => ({
      id: product.id,
      quantity: 1
    }));

    try {
      const response = await fetch(`${API}/orders`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ items })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Unable to place order");
        return;
      }

      alert("Order placed successfully!");

      setCart([]);
      fetchOrders("customer");
    } catch (error) {
      alert("Error connecting to server");
    }
  };

  // Search and category filter
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const myProducts = products.filter(
    product =>
      String(product.sellerId) === String(loggedInUser?.id)
  );

  if (currentPage === "register") {
    return (
      <Register
        onRegister={handleRegister}
        onShowLogin={() => setCurrentPage("login")}
      />
    );
  }

  if (currentPage === "login") {
    return (
      <Login
        onLogin={handleLogin}
        onShowRegister={() => setCurrentPage("register")}
      />
    );
  }

  return (
    <div className="store">

      <nav className="navbar">
        <div className="logo">ShopEase.</div>

        <div className="nav-info">
          <span>Welcome, {loggedInUser?.name}</span>
          <span>Role: {loggedInUser?.role}</span>
          <span>🛒 Cart: {cart.length}</span>
          <span>❤️ Wishlist: {wishlist.length}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      <section className="hero-banner">
        <h1>Discover Your Style</h1>
        <p>Find your favourite products at amazing prices.</p>
      </section>

      <section className="shop-section">

        {/* ADMIN DASHBOARD */}
        {loggedInUser?.role === "admin" && (
          <>
            <h2 className="section-heading">Admin Dashboard</h2>
            <h3>Total Products: {products.length}</h3>
            <h3>Total Orders: {orders.length}</h3>

            <form className="admin-form" onSubmit={handleAddProduct}>
              <h3>Add New Product</h3>

              <input placeholder="Product Name" value={name}
                onChange={e => setName(e.target.value)} required />

              <input type="number" placeholder="Price" value={price}
                onChange={e => setPrice(e.target.value)}
                min="1" required />

              <select value={productCategory}
                onChange={e => setProductCategory(e.target.value)}>
                <option value="Electronics">Electronics</option>
                <option value="Fashion">Fashion</option>
              </select>

              <input placeholder="Description" value={description}
                onChange={e => setDescription(e.target.value)} required />

              <input placeholder="Product Image URL" value={image}
                onChange={e => setImage(e.target.value)} />

              <button type="submit">Add Product</button>
            </form>
          </>
        )}

        {/* SALESPERSON DASHBOARD */}
        {loggedInUser?.role === "salesperson" && (
          <>
            <h2 className="section-heading">Salesperson Dashboard</h2>
            <h3>My Products: {myProducts.length}</h3>

            <form className="admin-form" onSubmit={handleAddProduct}>
              <h3>Add My Product</h3>

              <input placeholder="Product Name" value={name}
                onChange={e => setName(e.target.value)} required />

              <input type="number" placeholder="Price" value={price}
                onChange={e => setPrice(e.target.value)}
                min="1" required />

              <select value={productCategory}
                onChange={e => setProductCategory(e.target.value)}>
                <option value="Electronics">Electronics</option>
                <option value="Fashion">Fashion</option>
              </select>

              <input placeholder="Description" value={description}
                onChange={e => setDescription(e.target.value)} required />

              <input placeholder="Product Image URL" value={image}
                onChange={e => setImage(e.target.value)} />

              <button type="submit">Add My Product</button>
            </form>

            <h3 className="section-heading">My Products</h3>

            <div className="product-grid">
              {myProducts.map(product => (
                <div className="product-card" key={product.id}>
                  <img src={product.image || "https://placehold.co/400x300"}
                    alt={product.name} />
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <p>₹{product.price}</p>
                  <button className="delete-button"
                    onClick={() => deleteProduct(product.id)}>
                    Delete My Product
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* CUSTOMER CART */}
        {loggedInUser?.role === "customer" && (
          <>
            <h2 className="section-heading">My Cart</h2>

            {cart.map((item, index) => (
              <p key={index}>
                {item.name} — ₹{item.price}
              </p>
            ))}

            <h3>
              Cart Total: ₹{cart.reduce((sum, item) => sum + item.price, 0)}
            </h3>

            <button onClick={placeOrder} disabled={cart.length === 0}>
              Place Order
            </button>
          </>
        )}

        {/* EXPLORE PRODUCTS */}
        <h2 className="section-heading">Explore Products</h2>

        <div className="toolbar">
          <input placeholder="Search products..." value={search}
            onChange={e => setSearch(e.target.value)} />

          <select value={category}
            onChange={e => setCategory(e.target.value)}>
            <option value="All">All Categories</option>
            <option value="Electronics">Electronics</option>
            <option value="Fashion">Fashion</option>
          </select>
        </div>

        <div className="product-grid">
          {filteredProducts.map(product => (
            <div className="product-card" key={product.id}>
              <div className="product-image">
                <img src={product.image || "https://placehold.co/400x300"}
                  alt={product.name} />
              </div>

              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <p>{product.category}</p>
              <div className="product-price">₹{product.price}</div>

              {loggedInUser?.role === "customer" && (
                <>
                  <button onClick={() => addToCart(product)}>
                    Add to Cart
                  </button>

                  <button className="wishlist-button"
                    onClick={() => toggleWishlist(product)}>
                    {wishlist.some(item => item.id === product.id)
                      ? "❤️ Remove Wishlist"
                      : "🤍 Add to Wishlist"}
                  </button>
                </>
              )}

              {loggedInUser?.role === "admin" && (
                <button className="delete-button"
                  onClick={() => deleteProduct(product.id)}>
                  Delete Product
                </button>
              )}
            </div>
          ))}
        </div>

        {filteredProducts.length === 0 && <p>No products found.</p>}

        {/* ORDER HISTORY */}
        <h2 className="section-heading">
          {loggedInUser?.role === "admin"
            ? "All Orders"
            : loggedInUser?.role === "salesperson"
            ? "Orders Containing My Products"
            : "My Order History"}
        </h2>

        {orders.length === 0 && <p>No orders yet.</p>}

        {orders.map(order => (
          <div className="product-card" key={order.id}>
            <h3>Order #{order.id}</h3>
            <p>Status: {order.status}</p>
            <p>Total: ₹{order.total}</p>

            {order.items.map((item, index) => (
              <p key={index}>
                {item.name} × {item.quantity} — ₹{item.price}
              </p>
            ))}

            <small>
              {new Date(order.createdAt).toLocaleString()}
            </small>
          </div>
        ))}

      </section>
    </div>
  );
}

export default App;
