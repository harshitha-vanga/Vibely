
const API_URL = "http://127.0.0.1:5051/api";
const IMAGE_SERVER = "http://127.0.0.1:5051";

const token = localStorage.getItem("vibelyToken");
const currentUser = JSON.parse(
    localStorage.getItem("vibelyUser") || "{}"
);

const usersList = document.getElementById("usersList");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");
const logoutButton = document.getElementById("logoutButton");

// ----------------------------------
// CHECK LOGIN
// ----------------------------------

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
// PROFILE IMAGE
// ----------------------------------

function getUserAvatar(user) {
    if (user.profileImage) {
        return `
            <img
                src="${IMAGE_SERVER}${escapeHTML(user.profileImage)}"
                class="discover-avatar"
                alt="Profile picture"
            >
        `;
    }

    const firstLetter = escapeHTML(
        (user.name || "U").charAt(0).toUpperCase()
    );

    return `
        <div class="discover-avatar avatar-fallback">
            ${firstLetter}
        </div>
    `;
}

// ----------------------------------
// LOAD USERS
// ----------------------------------

async function loadUsers(searchText = "") {
    try {
        searchMessage.textContent = "Loading users...";
        usersList.innerHTML = "";

        const endpoint = searchText
            ? `${API_URL}/users/search?q=${encodeURIComponent(searchText)}`
            : `${API_URL}/users`;

        const response = await fetch(endpoint, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load users");
        }

        if (!Array.isArray(data) || data.length === 0) {
            searchMessage.textContent = searchText
                ? "No users found. Try another name or username."
                : "No other users are available yet.";

            return;
        }

        searchMessage.textContent = `${data.length} user(s) found`;

        usersList.innerHTML = data.map(user => {
            const isFollowing = (currentUser.following || []).some(
                id => String(id) === String(user._id)
            );

            return `
                <div class="user-card" data-user-id="${escapeHTML(user._id)}">

                    <a href="public-profile.html?id=${encodeURIComponent(user._id)}">
                        ${getUserAvatar(user)}
                    </a>

                    <div class="user-info">

                        <h3>
                            <a
                                href="public-profile.html?id=${encodeURIComponent(user._id)}"
                                class="public-profile-link"
                            >
                                ${escapeHTML(user.name)}
                            </a>
                        </h3>

                        <p>@${escapeHTML(user.username)}</p>

                        <p class="discover-bio">
                            ${escapeHTML(user.bio || "Welcome to Vibely!")}
                        </p>

                        <span class="follower-count">
                            ${(user.followers || []).length} Followers
                        </span>

                    </div>

                    <button
                        class="follow-btn ${isFollowing ? "following" : ""}"
                        data-action="${isFollowing ? "unfollow" : "follow"}"
                        data-user-id="${escapeHTML(user._id)}"
                    >
                        ${isFollowing ? "Following" : "Follow"}
                    </button>

                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("Load users error:", error);
        searchMessage.textContent = error.message;
    }
}

// ----------------------------------
// SEARCH BUTTON
// ----------------------------------

searchButton.addEventListener("click", () => {
    loadUsers(searchInput.value.trim());
});

// ----------------------------------
// SEARCH USING ENTER KEY
// ----------------------------------

searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        loadUsers(searchInput.value.trim());
    }
});

// ----------------------------------
// FOLLOW / UNFOLLOW
// ----------------------------------

usersList.addEventListener("click", async event => {
    const button = event.target.closest(".follow-btn");

    if (!button) return;

    const userId = button.dataset.userId;
    const action = button.dataset.action;

    try {
        button.disabled = true;

        const response = await fetch(
            `${API_URL}/users/${userId}/${action}`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Action failed");
        }

        // Update local following list
        if (!Array.isArray(currentUser.following)) {
            currentUser.following = [];
        }

        if (action === "follow") {
            if (!currentUser.following.some(
                id => String(id) === String(userId)
            )) {
                currentUser.following.push(userId);
            }
        } else {
            currentUser.following = currentUser.following.filter(
                id => String(id) !== String(userId)
            );
        }

        localStorage.setItem(
            "vibelyUser",
            JSON.stringify(currentUser)
        );

        // Refresh displayed users
        await loadUsers(searchInput.value.trim());

    } catch (error) {
        console.error("Follow action error:", error);
        alert(error.message);
        button.disabled = false;
    }
});

// ----------------------------------
// LOGOUT
// ----------------------------------

logoutButton.addEventListener("click", () => {
    localStorage.removeItem("vibelyToken");
    localStorage.removeItem("vibelyUser");

    window.location.href = "login.html";
});

// ----------------------------------
// INITIAL LOAD
// ----------------------------------

loadUsers();
