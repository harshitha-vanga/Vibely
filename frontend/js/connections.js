
const API_URL = "http://127.0.0.1:5051/api";
const IMAGE_SERVER = "http://127.0.0.1:5051";

const token = localStorage.getItem("vibelyToken");

const params = new URLSearchParams(window.location.search);
const userId = params.get("id");

const list = document.getElementById("connectionsList");
const title = document.getElementById("connectionsTitle");
const message = document.getElementById("connectionsMessage");

const followersTab = document.getElementById("followersTab");
const followingTab = document.getElementById("followingTab");

if (!token) {
    window.location.href = "login.html";
}

// ----------------------------------
// ESCAPE HTML
// ----------------------------------

function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// ----------------------------------
// USER AVATAR
// ----------------------------------

function getAvatar(user) {
    if (user.profileImage) {
        return `
            <img
                class="discover-avatar"
                src="${IMAGE_SERVER}${escapeHTML(user.profileImage)}"
                alt="Profile picture"
            >
        `;
    }

    return `
        <div class="discover-avatar avatar-fallback">
            ${escapeHTML((user.name || "U").charAt(0).toUpperCase())}
        </div>
    `;
}

// ----------------------------------
// LOAD CONNECTIONS
// ----------------------------------

async function loadConnections(type) {
    try {
        if (!userId) {
            throw new Error("Profile ID is missing");
        }

        title.textContent = type === "followers"
            ? "Followers"
            : "Following";

        message.textContent = "Loading...";
        list.innerHTML = "";

        followersTab.classList.toggle(
            "active",
            type === "followers"
        );

        followingTab.classList.toggle(
            "active",
            type === "following"
        );

        const response = await fetch(
            `${API_URL}/users/${encodeURIComponent(userId)}/${type}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const users = await response.json();

        if (!response.ok) {
            throw new Error(users.message || "Unable to load connections");
        }

        if (!Array.isArray(users) || users.length === 0) {
            message.textContent = `No ${type} yet.`;
            return;
        }

        message.textContent = `${users.length} ${type} found`;

        list.innerHTML = users.map(user => `
            <div class="user-card">

                <a href="public-profile.html?id=${encodeURIComponent(user._id)}">
                    ${getAvatar(user)}
                </a>

                <div class="user-info">

                    <h3>
                        <a
                            class="public-profile-link"
                            href="public-profile.html?id=${encodeURIComponent(user._id)}"
                        >
                            ${escapeHTML(user.name)}
                        </a>
                    </h3>

                    <p>@${escapeHTML(user.username)}</p>

                    <p class="discover-bio">
                        ${escapeHTML(user.bio || "Welcome to Vibely!")}
                    </p>

                </div>

            </div>
        `).join("");

    } catch (error) {
        console.error(error);
        message.textContent = error.message;
    }
}

// ----------------------------------
// FOLLOWERS TAB
// ----------------------------------

followersTab.addEventListener("click", () => {
    loadConnections("followers");
});

// ----------------------------------
// FOLLOWING TAB
// ----------------------------------

followingTab.addEventListener("click", () => {
    loadConnections("following");
});

// ----------------------------------
// LOGOUT
// ----------------------------------

document.getElementById("logoutButton").addEventListener("click", () => {
    localStorage.removeItem("vibelyToken");
    localStorage.removeItem("vibelyUser");

    window.location.href = "login.html";
});

// ----------------------------------
// INITIAL LOAD
// ----------------------------------

const initialType = params.get("type") === "following"
    ? "following"
    : "followers";

if (userId) {
    loadConnections(initialType);
} else {
    message.textContent = "Profile ID is missing.";
}
