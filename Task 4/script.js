 
// ==========================================
// 1. DOM ELEMENTS
// ==========================================

const productContainer = document.getElementById("productContainer");
const searchInput = document.getElementById("searchInput");

const cartButton = document.getElementById("cartButton");
const cartDrawer = document.getElementById("cartDrawer");
const closeCart = document.getElementById("closeCart");
const overlay = document.getElementById("overlay");

const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");

const subtotalElement = document.getElementById("subtotal");
const taxElement = document.getElementById("tax");
const shippingElement = document.getElementById("shipping");
const grandTotalElement = document.getElementById("grandTotal");

const checkoutButton = document.getElementById("checkoutButton");
const checkoutModal = document.getElementById("checkoutModal");
const closeModal = document.getElementById("closeModal");
const continueShopping = document.getElementById("continueShopping");
const orderMessage = document.getElementById("orderMessage");


// ==========================================
// 2. APPLICATION STATE
// ==========================================

let allProducts = [];

let selectedCategory = "all";
let searchTerm = "";

// Load previously saved cart
let cart = [];

try {
    cart = JSON.parse(localStorage.getItem("shoppingCart")) || [];
    if (!Array.isArray(cart)) cart = [];
} catch {
    cart = [];
}


// ==========================================
// 3. FETCH PRODUCTS FROM API
// ==========================================

async function fetchProducts() {

    try {

        productContainer.innerHTML = "<p>Loading products...</p>";

        const response = await fetch(
            "https://fakestoreapi.com/products"
        );

        if (!response.ok) {
            throw new Error("Failed to fetch products");
        }

        allProducts = await response.json();

        displayProducts(allProducts);

    } catch (error) {

        console.error(error);

        productContainer.innerHTML =
            "<p>Unable to load products. Please try again later.</p>";

    }
}


// ==========================================
// 4. DISPLAY PRODUCTS
// ==========================================

function displayProducts(products) {

    productContainer.innerHTML = "";

    if (products.length === 0) {

        productContainer.innerHTML =
            "<p>No products found.</p>";

        return;
    }

    products.forEach(product => {

        const card = document.createElement("div");

        card.classList.add("product-card");

        const badge = product.rating.rate >= 4.5
            ? '<span class="category">⭐ Top Rated</span>'
            : "";

        card.innerHTML = `

            ${badge}

            <img
                src="${product.image}"
                alt="${escapeHTML(product.title)}"
                class="product-image"
            >

            <p class="category">
                ${escapeHTML(product.category)}
            </p>

            <h3>
                ${escapeHTML(product.title)}
            </h3>

            <p class="rating">
                ⭐ ${product.rating.rate}
                (${product.rating.count} reviews)
            </p>

            <p class="price">
                $${product.price.toFixed(2)}
            </p>

            <button class="add-btn" data-id="${product.id}">
                Add to Cart
            </button>

        `;

        productContainer.appendChild(card);

    });

}


// Escape API text before inserting it into HTML.
function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}


// ==========================================
// 5. SEARCH AND CATEGORY FILTER
// ==========================================

function filterProducts() {

    let filteredProducts = allProducts;

    // Category filtering
    if (selectedCategory !== "all") {

        filteredProducts = filteredProducts.filter(product =>
            product.category === selectedCategory
        );

    }

    // Search filtering
    if (searchTerm.trim() !== "") {

        filteredProducts = filteredProducts.filter(product =>
            product.title.toLowerCase().includes(
                searchTerm.toLowerCase()
            )
        );

    }

    displayProducts(filteredProducts);

}


// Search event
searchInput.addEventListener("input", function () {

    searchTerm = this.value;

    filterProducts();

});


// Category buttons
document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", function () {

        document.querySelector(".filter-btn.active")
            ?.classList.remove("active");

        this.classList.add("active");

        selectedCategory = this.dataset.category;

        filterProducts();

    });

});


// ==========================================
// 6. ADD TO CART
// ==========================================

function addToCart(productId) {

    const existingItem = cart.find(item =>
        item.id === productId
    );

    if (existingItem) {

        existingItem.quantity++;

    } else {

        cart.push({
            id: productId,
            quantity: 1
        });

    }

    saveCart();

    renderCart();

}


// Handle all product Add to Cart buttons
productContainer.addEventListener("click", function(event) {

    const button = event.target.closest(".add-btn");

    if (!button) return;

    const productId = Number(button.dataset.id);

    addToCart(productId);

});


// ==========================================
// 7. UPDATE QUANTITY
// ==========================================

function updateQuantity(productId, change) {

    const item = cart.find(item =>
        item.id === productId
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {

        removeFromCart(productId);

        return;

    }

    saveCart();

    renderCart();

}


// ==========================================
// 8. REMOVE FROM CART
// ==========================================

function removeFromCart(productId) {

    cart = cart.filter(item =>
        item.id !== productId
    );

    saveCart();

    renderCart();

}


// ==========================================
// 9. SAVE CART IN LOCAL STORAGE
// ==========================================

function saveCart() {

    localStorage.setItem(
        "shoppingCart",
        JSON.stringify(cart)
    );

}


// ==========================================
// 10. RENDER CART ITEMS
// ==========================================

function renderCart() {

    cartItems.innerHTML = "";

    if (cart.length === 0) {

        cartItems.innerHTML =
            "<p>Your cart is empty.</p>";

    }

    cart.forEach(item => {

        const product = allProducts.find(product =>
            product.id === item.id
        );

        if (!product) return;

        const cartItem = document.createElement("div");

        cartItem.classList.add("cart-item");

        cartItem.innerHTML = `

            <img src="${product.image}" alt="${escapeHTML(product.title)}">

            <div class="cart-item-info">

                <h4>${escapeHTML(product.title)}</h4>

                <p>$${product.price.toFixed(2)}</p>

                <div class="quantity-controls">

                    <button data-action="decrease" data-id="${product.id}">
                        -
                    </button>

                    <span>${item.quantity}</span>

                    <button data-action="increase" data-id="${product.id}">
                        +
                    </button>

                </div>

                <button
                    class="remove-btn"
                    data-action="remove"
                    data-id="${product.id}"
                >
                    Remove
                </button>

            </div>

        `;

        cartItems.appendChild(cartItem);

    });


    // Update navbar badge
    const totalQuantity = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    cartCount.textContent = totalQuantity;


    calculateTotal();

}


// Handle cart actions using event delegation
cartItems.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const productId = Number(button.dataset.id);

    const action = button.dataset.action;

    if (action === "increase") {

        updateQuantity(productId, 1);

    }

    else if (action === "decrease") {

        updateQuantity(productId, -1);

    }

    else if (action === "remove") {

        removeFromCart(productId);

    }

});


// ==========================================
// 11. CALCULATE TOTAL
// ==========================================

function calculateTotal() {

    let subtotal = 0;

    cart.forEach(item => {

        const product = allProducts.find(product =>
            product.id === item.id
        );

        if (product) {

            subtotal += product.price * item.quantity;

        }

    });

    const tax = subtotal * 0.05;

    // Free shipping for orders above $100
    const shipping = subtotal === 0
        ? 0
        : subtotal >= 100 ? 0 : 5.99;

    const grandTotal = subtotal + tax + shipping;


    subtotalElement.textContent =
        "$" + subtotal.toFixed(2);

    taxElement.textContent =
        "$" + tax.toFixed(2);

    shippingElement.textContent =
        "$" + shipping.toFixed(2);

    grandTotalElement.textContent =
        "$" + grandTotal.toFixed(2);

}


// ==========================================
// 12. OPEN AND CLOSE CART
// ==========================================

function openCart() {

    cartDrawer.classList.add("open");

    overlay.classList.add("show");

}

function closeCartDrawer() {

    cartDrawer.classList.remove("open");

    overlay.classList.remove("show");

}

cartButton.addEventListener("click", openCart);

closeCart.addEventListener("click", closeCartDrawer);

overlay.addEventListener("click", closeCartDrawer);


// ==========================================
// 13. CHECKOUT
// ==========================================

checkoutButton.addEventListener("click", function() {

    if (cart.length === 0) {

        alert("Your cart is empty!");

        return;

    }

    const orderTotal = grandTotalElement.textContent;

    orderMessage.textContent =
        `Your order of ${orderTotal} has been placed successfully!`;

    // Clear cart
    cart = [];

    saveCart();

    renderCart();

    // Close cart and open confirmation modal
    closeCartDrawer();

    checkoutModal.classList.add("show");

});


// Close checkout modal
closeModal.addEventListener("click", function() {

    checkoutModal.classList.remove("show");

});

continueShopping.addEventListener("click", function() {

    checkoutModal.classList.remove("show");

});


// ==========================================
// 14. INITIALIZE APPLICATION
// ==========================================

async function init() {

    await fetchProducts();

    renderCart();

}

init();
