
const API_URL = "http://127.0.0.1:5051/api";

const token = localStorage.getItem("vibelyToken");

const notificationsList =
    document.getElementById("notificationsList");

const notificationMessage =
    document.getElementById("notificationMessage");

const markAllReadBtn =
    document.getElementById("markAllReadBtn");

// Protect page
if (!token) {
    window.location.href = "login.html";
}

// Safe HTML display
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Format date
function formatDate(date) {
    return new Date(date).toLocaleString();
}

// Load notifications
async function loadNotifications() {
    try {
        const response = await fetch(
            `${API_URL}/notifications`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load notifications");
        }

        displayNotifications(data);

    } catch (error) {
        notificationsList.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
    }
}

// Display notifications
function displayNotifications(notifications) {
    if (!notifications.length) {
        notificationsList.innerHTML = `
            <div class="empty-notifications">
                <h3>No notifications yet</h3>
                <p>When someone follows, likes or comments on your posts,
                you'll see it here.</p>
            </div>
        `;
        return;
    }

    notificationsList.innerHTML = notifications.map(notification => {
        const sender = notification.sender || {};

        let icon = "🔔";

        if (notification.type === "follow") {
            icon = "👤";
        } else if (notification.type === "like") {
            icon = "❤️";
        } else if (notification.type === "comment") {
            icon = "💬";
        }

        const senderName = escapeHTML(
            sender.name || sender.username || "Someone"
        );

        const message = escapeHTML(notification.message);

        const postContent = notification.post
            ? `<p class="notification-post">${escapeHTML(
                notification.post.content
            )}</p>`
            : "";

        return `
            <div class="notification-card ${
                notification.isRead ? "read" : "unread"
            }">

                <div class="notification-icon">
                    ${icon}
                </div>

                <div class="notification-details">
                    <p>
                        <strong>${senderName}</strong>
                        ${message}
                    </p>

                    ${postContent}

                    <small>
                        ${escapeHTML(formatDate(notification.createdAt))}
                    </small>
                </div>

                ${
                    notification.isRead
                    ? `<span class="read-label">Read</span>`
                    : `<button class="read-btn"
                        onclick="markAsRead('${notification._id}')">
                        Mark Read
                    </button>`
                }

            </div>
        `;
    }).join("");
}

// Mark one notification as read
async function markAsRead(id) {
    try {
        const response = await fetch(
            `${API_URL}/notifications/${encodeURIComponent(id)}/read`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Update failed");
        }

        loadNotifications();

    } catch (error) {
        notificationMessage.textContent = error.message;
    }
}

// Mark all as read
markAllReadBtn.addEventListener("click", async () => {
    try {
        const response = await fetch(
            `${API_URL}/notifications/read-all`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Update failed");
        }

        notificationMessage.textContent =
            "All notifications marked as read.";

        loadNotifications();

    } catch (error) {
        notificationMessage.textContent = error.message;
    }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("vibelyToken");
    localStorage.removeItem("vibelyUser");

    window.location.href = "login.html";
});

// Start
loadNotifications();
