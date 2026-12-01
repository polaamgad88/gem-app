(function () {
function render(order, list) {
    if (!list) return;
    list.replaceChildren();
    const actions = {
        created: "Created", edited: "Edited", approved: "Approved",
        downloaded: "Downloaded", delivered: "Delivered", canceled: "Canceled",
        refunded: "Refunded", deleted: "Deleted", transferred: "Transferred to SAP", transfer_reset: "SAP transfer reset",
    };
    const history = Array.isArray(order.history) ? order.history : [];
    if (!history.length) {
        const empty = document.createElement("li");
        empty.textContent = "History is not available for this order yet.";
        list.appendChild(empty);
        return;
    }
    for (const event of history) {
        const entry = document.createElement("li");
        entry.className = "order-history-entry";
        const header = document.createElement("div");
        header.className = "order-history-header";
        const title = document.createElement("strong");
        title.textContent = actions[event.action] || event.action || "Updated";
        const date = document.createElement("time");
        if (event.date) {
            date.dateTime = event.date.replace(" ", "T");
            date.textContent = Utils.Format.dateSlash(date.dateTime);
        } else {
            date.textContent = "Date unavailable";
        }
        header.append(title, date);
        const actor = document.createElement("p");
        actor.className = "order-history-actor";
        actor.textContent = event.actor || "Unknown user";
        entry.append(header, actor);
        if (event.new_status && event.new_status !== event.old_status) {
            const status = document.createElement("p");
            status.className = "order-history-status";
            status.textContent = event.old_status ? `${event.old_status} → ${event.new_status}` : event.new_status;
            entry.appendChild(status);
        } else if (event.action === "downloaded") {
            const status = document.createElement("p");
            status.className = "order-history-status";
            status.textContent = "Status unchanged";
            entry.appendChild(status);
        }
        list.appendChild(entry);
    }
}


  let requestVersion = 0;

  async function open(orderId) {
    const dialog = document.getElementById("orderHistoryDialog");
    if (!dialog) return;
    const version = ++requestVersion;
    const list = document.getElementById("history-dialog-list");
    const state = document.getElementById("history-dialog-state");
    document.getElementById("history-dialog-title").textContent = `Order #${orderId} History`;
    document.getElementById("history-dialog-updated").textContent = "Last updated: —";
    list.replaceChildren();
    state.hidden = false;
    state.textContent = "Loading history…";
    if (!dialog.open) dialog.showModal();
    try {
      const order = await Utils.Api.get(`/orders/find/${encodeURIComponent(orderId)}`, { retries: 0 });
      if (version !== requestVersion || !dialog.open) return;
      document.getElementById("history-dialog-updated").textContent = `Current status: ${order.status || "—"} · Last updated: ${order.update_date ? Utils.Format.dateSlash(order.update_date.replace(" ", "T")) : "—"}`;
      render(order, list);
      state.hidden = true;
    } catch (error) {
      if (version !== requestVersion || !dialog.open) return;
      state.textContent = error.message || "Could not load order history. Close and try again.";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const dialog = document.getElementById("orderHistoryDialog");
    if (!dialog) return;
    document.getElementById("history-dialog-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      if (!dialog.open) requestVersion++;
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });

  window.OrderHistory = { render, open };
})();
