let cart = JSON.parse(localStorage.getItem("cart")) || [];
let orders = JSON.parse(localStorage.getItem("orders")) || [];

async function addToCart(productId, name, price) {
    console.log("ADD TO CART FUNCTION CALLED");
    console.log("Product details:", productId, name, price);
    try {
        // Check login
        let checkResponse = await fetch(
            "http://127.0.0.1:8000/api/check-login/",
            {
                method: "GET",
                credentials: "include"
            }
        );

        let loginResult = await checkResponse.json();
        console.log("LOGIN CHECK RESULT:", loginResult);

        console.log("IS USER LOGGED IN:", loginResult.logged_in);
        if (!loginResult.logged_in) {
            alert("Please login before adding products to your cart!");
            document.querySelector("#login").scrollIntoView({
                behavior: "smooth"
            });
            return;
        }

        // Get quantity
        let quantity = 1;
        let quantityInput = document.getElementById("quantity-" + name);

        if (quantityInput) {
            quantity = Number(quantityInput.value);
        }
        
        console.log("QUANTITY:", quantity);
        if (quantity < 1 || !Number.isInteger(quantity)) {
            alert("Please enter a valid quantity!");
            return;
        }

        // Save cart item in Django
        console.log("SENDING CART REQUEST:", productId, quantity);
        let response = await fetch(
            "http://127.0.0.1:8000/api/cart/",
            {
                method: "POST",
                credentials: "include",
                headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": loginResult.csrfToken
               }, 
               body: JSON.stringify({
                    product: productId,
                    quantity: quantity
                })
            }
        );
        let result = await response.json();
        console.log("CART RESPONSE:", response.status, result);

        if (response.ok) {
            alert("Product added to cart successfully!");
            console.log("Cart saved in Django:", result);
        } else {
            alert("Cart error: " + JSON.stringify(result));
        }

} catch (error) {
    console.log("ACTUAL ERROR:", error);
    alert("Error: " + error.message);
}  

}
async function displayCart() {
    let cartItems = document.getElementById("cart-items");

    cartItems.innerHTML = "<p>Loading cart...</p>";

    try {
        let response = await fetch(
            "http://127.0.0.1:8000/api/cart/",
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {
            cartItems.innerHTML = "<p>Please login to view your cart.</p>";
            return;
        }

        let cart = await response.json();

        cartItems.innerHTML = "";

        let total = 0;
        let totalQuantity = 0;

        if (cart.length === 0) {
            cartItems.innerHTML = "<p>Your cart is empty!</p>";
        }

        cart.forEach(function(product, index) {
            let quantity = product.quantity || 1;
            let price = Number(product.product_price);

            cartItems.innerHTML += `
                <p>
                    ${product.product_name} - ₹${price}
                    <input
                        type="number"
                        value="${quantity}"
                        min="1"
                        style="width: 55px;"
                    >
                    <button onclick="removeFromCart(${product.id})">
                        Remove
                    </button>
                </p>
            `;

            total += price * quantity;
            totalQuantity += quantity;
        });

        document.getElementById("cart-count").textContent = totalQuantity;

        document.getElementById("total").textContent =
            "Total: ₹" + total;

    } catch (error) {
        console.error("Cart loading error:", error);
        cartItems.innerHTML = "<p>Unable to load cart.</p>";
    }
}
function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    displayCart();
}
function updateQuantity(index, newQuantity) {

    newQuantity = Number(newQuantity);

    if (!Number.isInteger(newQuantity) || newQuantity < 1) {
        alert("Please enter a valid quantity!");
        displayCart();
        return;
    }

    cart[index].quantity = newQuantity;

    localStorage.setItem("cart", JSON.stringify(cart));

    displayCart();
}
function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    displayCart();
}
displayCart();
async function clearCart() {
    try {
        let loginResponse = await fetch(
            "http://127.0.0.1:8000/api/check-login/",
            {
                credentials: "include"
            }
        );

        let loginResult = await loginResponse.json();

        if (!loginResult.logged_in) {
            alert("Please login first!");
            return;
        }

        let response = await fetch(
            "http://127.0.0.1:8000/api/cart/",
            {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-CSRFToken": loginResult.csrfToken
                }
            }
        );

        let result = await response.json();

        if (!response.ok) {
            alert(result.message || "Unable to clear cart!");
            return;
        }

        cart = [];
        localStorage.removeItem("cart");

        alert("Cart cleared successfully!");

        await displayCart();

    } catch (error) {
        console.error("Clear cart error:", error);
        alert("Something went wrong!");
    }
}
async function loginUser(event) {
    console.log("LOGIN BUTTON CLICKED");
    console.log("loginUser function started");
    console.log("Login event:", event);
    event.preventDefault();

    let email = document.querySelector(
        '#login input[type="email"]'
    ).value.toLowerCase().trim();

    let password = document.querySelector(
        '#login input[type="password"]'
    ).value;
console.log("Email entered:", email);
console.log("Password length:", password.length);
console.log("Reached password check");


    if (password.length < 6) {
        alert("Password must contain at least 6 characters!");
        return;
    }

    try {
        console.log("REACHED FETCH SECTION");
        let response = await fetch(
            "http://127.0.0.1:8000/api/login/",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        let result = await response.json();
        console.log("Login response:", response.status, result);

        if (response.ok) {
            alert("Login Successful!");
            event.target.reset();

            await checkLoginStatus();

            document.querySelector("#home").scrollIntoView({
                behavior: "smooth"
            });

        } else {
            alert(result.message);
        }

    } catch (error) {
        alert("Cannot connect to ShopEasy server.");
        console.error(error);
    }
}
function searchProducts() {
    loadProducts();
}
function filterCategory(category) {
    window.selectedCategory = category;
    loadProducts();
} 

function sortProducts() {
    loadProducts();
}

async function showProductDetails(name) {
    try {
        let response = await fetch(
            "http://127.0.0.1:8000/api/products/"
        );

        let products = await response.json();

        let product = products.find(function(item) {
            return item.name === name;
        });

        if (!product) {
            alert("Product not found!");
            return;
        }

        document.getElementById("detail-name").textContent = product.name;

        document.getElementById("detail-description").textContent =
            product.description;

        document.getElementById("detail-price").textContent =
            "Price: ₹" + product.price;

        document.getElementById("product-details").style.display = "block";

    } catch (error) {
        console.error("Product details error:", error);
        alert("Unable to load product details!");
    }
}

function closeProductDetails() {
    document.getElementById("product-details").style.display = "none";
}
async function checkout() {
    console.log("CHECKOUT FUNCTION CALLED");
    try {
        let response = await fetch(
            "http://127.0.0.1:8000/api/orders/place/",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-CSRFToken": getCookie("csrftoken")
                }
            }
        );

        let result = await response.json();

        console.log("CHECKOUT STATUS:", response.status);
console.log("CHECKOUT RESULT:", result);

        if (!response.ok) {
            alert(result.message || "Unable to place order!");
            return;
        }

        let order = result.order;

        let orderId = "ORD-" + String(order.id).padStart(4, "0");

        let orderDetails = `
            <h3>Order Placed Successfully!</h3>
            <p><strong>Order ID:</strong> ${orderId}</p>
            <hr>
            <h4>Order Details</h4>
        `;

        order.items.forEach(function(item) {
            let subtotal = Number(item.price) * item.quantity;

            orderDetails += `
                <p>${item.product_name} × ${item.quantity}
                = ₹${subtotal.toFixed(2)}</p>
            `;
        });

        document.getElementById("order-details").innerHTML =
            orderDetails;

        document.getElementById("order-total").textContent =
            "Total Amount: ₹" + order.total_amount;

        document.getElementById("order-summary").style.display = "block";

       displayCart();

await displayOrders();

setTimeout(function() {
    document.getElementById("orders-summary").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}, 300);
       

    } catch (error) {
        console.error("Checkout error:", error);
        alert("Cannot connect to ShopEasy server.");
    }
}
async function displayOrders() {
    let ordersList = document.getElementById("orders-list");
    ordersList.innerHTML = "<p>Loading orders...</p>";

    try {
        let response = await fetch(
            "http://127.0.0.1:8000/api/orders/",
            { credentials: "include" }
        );

        if (!response.ok) {
            ordersList.innerHTML = "<p>Please login to view orders.</p>";
            return;
        }

        let orders = await response.json();
        ordersList.innerHTML = "";

        if (orders.length === 0) {
            ordersList.innerHTML = "<p>No previous orders yet!</p>";
            return;
        }

        orders.forEach(function(order, index) {
            let orderId = "ORD-" + String(order.id).padStart(4, "0");

            let currentStatus = order.status === "Pending"
                ? "Order Placed"
                : order.status;

            let statusSteps = [
                "Order Placed",
                "Processing",
                "Shipped",
                "Delivered"
            ];

            let currentStep = statusSteps.indexOf(currentStatus);

            let progress = currentStep >= 0
                ? (currentStep / (statusSteps.length - 1)) * 75
                : 0;

            let trackingHTML = `
                <div class="tracking-timeline">
                    <h4>Order Tracking</h4>
                    <div class="tracking-steps"
                         style="--progress: ${progress}%">
            `;

            statusSteps.forEach(function(step, i) {
                trackingHTML += `
                    <div class="tracking-step ${i <= currentStep ? "completed" : ""}">
                        <span class="tracking-dot"></span>
                        <span>${step}</span>
                    </div>
                `;
            });

            trackingHTML += `
                    </div>
                </div>
            `;

            let orderHTML = `
                <div class="order-card">
                    <h3>Order ${index + 1}</h3>

                    <p><strong>Order ID:</strong> ${orderId}</p>

                    <p><strong>Date:</strong>
                    ${new Date(order.created_at).toLocaleString()}</p>

                    <p class="order-status">
                        <strong>Order Status:</strong>
                        ${currentStatus}
                    </p>

                    ${order.status === "Cancelled"
    ? '<p class="cancelled-message">This order has been cancelled.</p>'
    : trackingHTML}
            `;

            order.items.forEach(function(item) {
                orderHTML += `
                    <p>${item.product_name} × ${item.quantity}
                    - ₹${(Number(item.price) * item.quantity).toFixed(2)}</p>
                `;
            });

            orderHTML += `
                    <h4>Total: ₹${order.total_amount}</h4>
            `;

            if (["Pending", "Processing"].includes(order.status)) {
                orderHTML += `
                    <button class="cancel-order-btn"
                        onclick="cancelOrder(${order.id})">
                        Cancel Order
                    </button>
                `;
            }

            orderHTML += `</div>`;

            ordersList.innerHTML += orderHTML;
        });

    } catch (error) {
        console.error("Order history error:", error);
        ordersList.innerHTML = "<p>Unable to load orders.</p>";
    }
}


async function cancelOrder(orderId) {

    if (!confirm("Are you sure you want to cancel this order?")) {
        return;
    }

    try {
        let response = await fetch(
            `http://127.0.0.1:8000/api/orders/${orderId}/cancel/`,
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "X-CSRFToken": getCookie("csrftoken")
                }
            }
        );

        let data = await response.json();

        if (response.ok) {
            alert("Order cancelled successfully!");
            displayOrders();
        } else {
            alert(data.message || "Unable to cancel order.");
        }

    } catch (error) {
        console.error("Cancel order error:", error);
        alert("Something went wrong while cancelling the order.");
    }
}

displayOrders();

async function signupUser(event) {
    console.log("SIGNUP FUNCTION STARTED");
    event.preventDefault();

    let inputs = event.target.querySelectorAll("input");

    let fullName = inputs[0].value.trim();
    let email = inputs[1].value.toLowerCase().trim();
    let password = inputs[2].value;
    let confirmPassword = inputs[3].value;

    if (password !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    try {
        console.log("SENDING SIGNUP REQUEST");
        let response = await fetch(
            "http://127.0.0.1:8000/api/signup/",
            
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: fullName,
                    email: email,
                    password: password
                })
            }
        );

        let result = await response.json();

        console.log("Signup response status:", response.status);
console.log("Signup response data:", result);

        if (response.ok) {
            alert(result.message);
            event.target.reset();
        } else {
            alert(result.message);
        }

    } catch (error) {
        alert("Cannot connect to ShopEasy server.");
        console.error(error);
    }
}
async function logoutUser() {
    try {
        let response = await fetch(
            "http://127.0.0.1:8000/api/logout/",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

        let result = await response.json();

        if (response.ok) {
            alert(result.message);

            document.querySelector("#login").scrollIntoView({
                behavior: "smooth"
            });
        }

    } catch (error) {
        alert("Cannot connect to ShopEasy server.");
        console.error(error);
    }
}
async function checkLoginStatus() {
    try {
        let response = await fetch(
            "http://127.0.0.1:8000/api/check-login/",
            {
                method: "GET",
                credentials: "include"
            }
        );

        let result = await response.json();

        if (result.logged_in) {
            console.log("User is logged in!");
        } else {
            console.log("User is not logged in!");
        }

    } catch (error) {
        console.error("Login check failed:", error);
    }
}

checkLoginStatus();
async function loadProducts() {
    try {
        let search = document.getElementById("searchInput").value;
        let category = window.selectedCategory || "";
        let sort = document.getElementById("sortPrice").value;

        let url = "http://127.0.0.1:8000/api/products/?";

        if (search) {
            url += "search=" + encodeURIComponent(search) + "&";
        }

        if (category && category !== "all") {
            url += "category=" + encodeURIComponent(category) + "&";
        }

        if (sort === "low") {
            url += "sort=price_low";
        } else if (sort === "high") {
            url += "sort=price_high";
        }

        let response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        let products = await response.json();

        let container = document.getElementById("product-container");
        container.innerHTML = "";

        if (products.length === 0) {
            container.innerHTML = "<p>No products found!</p>";
            return;
        }

        products.forEach(function(product) {
            container.innerHTML += `
                <div class="product" data-category="${product.category}">
                    <img src="${product.image || 'https://placehold.co/400x300?text=No+Image'}" alt="${product.name}">

                    <h3>${product.name}</h3>
                    <p>Price: ₹${product.price}</p>

                    <label>Quantity:</label>
                    <input type="number" id="quantity-${product.name}" value="1" min="1">

                    <button onclick="addToCart(${product.id}, '${product.name}', ${product.price})">
                        Add to Cart
                    </button>

                    <button onclick="showProductDetails('${product.name}')">
                        View Details
                    </button>
                </div>
            `;
        });

    } catch (error) {
        console.error("Product loading failed:", error);
    }
}

window.selectedCategory = "";
loadProducts();
async function removeFromCart(cartId) {
    try {
        // Get CSRF token
        let checkResponse = await fetch(
            "http://127.0.0.1:8000/api/check-login/",
            {
                method: "GET",
                credentials: "include"
            }
        );

        let loginResult = await checkResponse.json();

        // Remove product
        let response = await fetch(
            "http://127.0.0.1:8000/api/cart/" + cartId + "/",
            {
                method: "DELETE",
                credentials: "include",
                headers: {
                    "X-CSRFToken": loginResult.csrfToken
                }
            }
        );

        if (response.ok) {
            alert("Product removed successfully!");
            displayCart();
        } else {
            let result = await response.json();
            alert("Remove error: " + JSON.stringify(result));
        }

    } catch (error) {
        console.error("Remove cart error:", error);
        alert("Error: " + error.message);
    }
}
displayCart();

function getCookie(name) {
    let cookieValue = null;

    if (document.cookie && document.cookie !== "") {
        let cookies = document.cookie.split(";");

        for (let cookie of cookies) {
            cookie = cookie.trim();

            if (cookie.startsWith(name + "=")) {
                cookieValue = decodeURIComponent(
                    cookie.substring(name.length + 1)
                );
                break;
            }
        }
    }

    return cookieValue;
}
