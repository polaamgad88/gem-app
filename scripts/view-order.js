document.addEventListener("DOMContentLoaded", async function () {
  const orderId = Utils.URL.getParam("order_id");

  const token = await Utils.Auth.requireAuth();
  if (!token) return;

  setupActionButtons(orderId, token);

  try {
    const order = await fetchOrderDetails(orderId, token);
    populateOrderDetails(order);

    Utils.UI.checkScreenSize();
    window.addEventListener("resize", Utils.UI.checkScreenSize);
  } catch (err) {
    console.error("Error loading order:", err);
    alert("Something went wrong while loading the order details.");
  }
});

async function fetchOrderDetails(orderId, token) {
  if (!orderId) {
    throw new Error("No order ID specified.");
  }

  const res = await fetch(`https://order-app.gemegypt.net/api/orders/find/${orderId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error("Failed to fetch order details.");
  }
  return await res.json();
}

//       ? `https://order-app.gemegypt.net/api/images/${item.image_path}`

function populateOrderDetails(order) {
    const updated = document.getElementById("order-updated");
    if (updated) {
        updated.textContent = order.update_date ? Utils.Format.dateSlash(order.update_date.replace(" ", "T")) : "—";
        if (order.update_date) updated.dateTime = order.update_date.replace(" ", "T");
    }
    populateOrderHistory(order);
    document.getElementById("orderId").textContent = `#${order.order_id}`;
    document.getElementById("order-id").textContent = `#${order.order_id}`;
    document.getElementById("order-date").textContent = Utils.Format.date(
        order.order_date
    );

    const orderState = document.getElementById("order-state");
    orderState.textContent = order.status;

    document.getElementById("order-state").textContent = order.status;
    document.getElementById("Delegate-name").textContent = order.username;
    document.getElementById("customer-name").textContent = order.customer_name;
    document.getElementById(
        "customer-id"
    ).textContent = `CUST-${order.customer_id}`;
    document.getElementById("customer-address").textContent = order.address;
    if (order.note)
        document.getElementById("customer-note").textContent = order.note;
    else document.getElementById("customer-note").textContent = "NO NOTES";

    const itemsTableBody = document.getElementById("items-table-body");
    const itemsCardView = document.getElementById("items-card-view");

    const totalQuantityElement = document.getElementById("totalQuantityCount"); 
    
    itemsTableBody.innerHTML = "";
    itemsCardView.innerHTML = "";

    let total = 0;
    let totalQuantity = 0;

    order.items.forEach((item, index) => {
        const itemTotal = parseFloat(item.price) * item.quantity;
        total += itemTotal;
        totalQuantity += parseInt(item.quantity || 0); 

        const imageUrl = item.image_path
            ? `https://order-app.gemegypt.net/api/images/${item.image_path}`
            : "";

        const barCodeLine = `<div style="font-size: 0.8em; color: gray;">${
            item.bar_code || "-"
        }</div>`;

        const row = document.createElement("tr");
        row.innerHTML = `
        <td>${index + 1}</td>
            <td>
                ${
                    imageUrl
                        ? `<img src="${imageUrl}" alt="${item.product_name}" style="width:50px; height:50px; object-fit:cover; border-radius:4px;">`
                        : "No image"
                }
            </td>
            <td>
                ${item.product_name}
                ${barCodeLine}
            </td>
            <td>EGP ${parseFloat(item.price).toLocaleString()}</td>
            <td>${item.quantity}</td>
            <td>EGP ${itemTotal.toLocaleString()}</td>
        `;
        itemsTableBody.appendChild(row);

        const card = document.createElement("div");
        card.className = "item-card";
        card.innerHTML = `
            <div class="item-card-header">
            
                ${
                    imageUrl
                        ? `<img src="${imageUrl}" alt="${item.product_name}">`
                        : "<div style='width:50px;height:50px;background:#eee;display:flex;align-items:center;justify-content:center;border-radius:4px;'>No img</div>"
                }
                <div>
                    <h3 style="margin:0">${item.product_name}</h3>
                    ${barCodeLine}
                </div>
            </div>
            <div class="item-card-body">
                <p><span class="item-card-label">Price:</span> EGP ${parseFloat(
                    item.price
                ).toLocaleString()}</p>
                <p><span class="item-card-label">Quantity:</span> ${item.quantity}</p>
                <p><span class="item-card-label">Total:</span> EGP ${itemTotal.toLocaleString()}</p>
            </div>
        `;
        itemsCardView.appendChild(card);
    });

    if (totalQuantityElement) {
        totalQuantityElement.textContent = totalQuantity.toLocaleString();
    }
    
    document.getElementById(
        "total-price"
    ).textContent = `EGP ${total.toLocaleString()}`;
}
function populateOrderHistory(order) {
    window.OrderHistory?.render(order, document.getElementById("order-history"), document.getElementById("order-history-note"));
}

function setupActionButtons(orderId, token) {
  document.getElementById("edit-order").addEventListener("click", () => {
    window.location.href = "edit-order.html?order_id=" + orderId;
  });

  document
    .getElementById("confirm-order")
    .addEventListener("click", async () => {
      if (!orderId) {
        alert("Order ID not found in the URL.");
        return;
      }

      try {
        const response = await fetch(
          `https://order-app.gemegypt.net/api/orders/confirm/${orderId}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.ok) {
          alert(data.message || "✅ Order confirmed successfully!");
          location.href = "orders.html";
        } else {
          alert(data.message || "❌ Failed to confirm order.");
        }
      } catch (error) {
        console.error("Error confirming order:", error);
        alert("❌ An unexpected error occurred.");
      }
    });

  const refundBtn = document.getElementById("refund-order");
  if (refundBtn) {
    refundBtn.addEventListener("click", async () => {
      if (!orderId) {
        alert("Order ID not found in the URL.");
        return;
      }

      const confirm = window.confirm(
        "Are you sure you want to refund this order?"
      );
      if (!confirm) return;

      try {
        const response = await fetch(
          `https://order-app.gemegypt.net/api/orders/refund/${orderId}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.ok) {
          alert(data.message || "✅ Order refunded successfully!");
          location.href = "orders.html";
        } else {
          alert(data.message || "❌ Failed to refund order.");
        }
      } catch (err) {
        console.error("Refund error:", err);
        alert("❌ An unexpected error occurred during refund.");
      }
    });
  }
}

