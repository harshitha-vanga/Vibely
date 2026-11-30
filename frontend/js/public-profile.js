
(() => {
    const PUBLIC_API_URL = "http://127.0.0.1:5051/api";
    const PUBLIC_IMAGE_SERVER = "http://127.0.0.1:5051";

    const publicToken = localStorage.getItem("vibelyToken");

    let publicCurrentUser = JSON.parse(
        localStorage.getItem("vibelyUser") || "{}"
    );

    const params = new URLSearchParams(window.location.search);
    const targetUserId = params.get("id");

    // HTML elements
    const publicProfileImage = document.getElementById("publicProfileImage");
    const publicProfileName = document.getElementById("publicProfileName");
    const publicProfileUsername = document.getElementById("publicProfileUsername");
    const publicProfileBio = document.getElementById("publicProfileBio");

    const publicPostCount = document.getElementById("publicPostCount");
    const publicFollowersCount = document.getElementById("publicFollowersCount");
    const publicFollowingCount = document.getElementById("publicFollowingCount");

    const publicFollowersLink = document.getElementById("publicFollowersLink");
    const publicFollowingLink = document.getElementById("publicFollowingLink");

    const publicFollowBtn = document.getElementById("publicFollowBtn");
    const publicProfileMessage = document.getElementById("publicProfileMessage");
    const publicUserPosts = document.getElementById("publicUserPosts");

    const logoutButton = document.getElementById("logoutButton");

    // Check login
    if (!publicToken) {
        window.location.href = "login.html";
        return;
    }

    // Check required HTML elements
    const requiredElements = [
        publicProfileImage,
        publicProfileName,
        publicProfileUsername,
        publicProfileBio,
        publicPostCount,
        publicFollowersCount,
        publicFollowingCount,
        publicFollowersLink,
        publicFollowingLink,
        publicFollowBtn,
        publicProfileMessage,
        publicUserPosts
    ];

    if (requiredElements.some(element => !element)) {
        console.error(
            "Public profile HTML elements are missing. Check public-profile.html."
        );
        return;
    }

    // Escape HTML
    function escapeHTML(value) {
        return String(value || "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // Logout
    logoutButton?.addEventListener("click", () => {
        localStorage.removeItem("vibelyToken");
        localStorage.removeItem("vibelyUser");
        window.location.href = "login.html";
    });

    // Check follow status
    function isFollowingUser() {
        return (publicCurrentUser.following || []).some(item => {
            const id = item._id || item;
            return String(id) === String(targetUserId);
        });
    }

    // Refresh logged-in user details
    async function refreshCurrentUser() {
        const response = await fetch(`${PUBLIC_API_URL}/users/me`, {
            headers: {
                Authorization: `Bearer ${publicToken}`
            }
        });

        const user = await response.json();

        if (!response.ok) {
            throw new Error(user.message || "Unable to refresh user");
        }

        publicCurrentUser = user;

        localStorage.setItem(
            "vibelyUser",
            JSON.stringify(user)
        );
    }

    // Load public profile
    async function loadPublicProfile() {
        try {
            if (!targetUserId) {
                throw new Error("Profile ID is missing.");
            }

            const response = await fetch(
                `${PUBLIC_API_URL}/users/${encodeURIComponent(targetUserId)}`,
                {
                    headers: {
                        Authorization: `Bearer ${publicToken}`
                    }
                }
            );

            const user = await response.json();

            if (!response.ok) {
                throw new Error(user.message || "Unable to load profile");
            }

            publicProfileName.textContent = user.name || "";
            publicProfileUsername.textContent = `@${user.username || ""}`;
            publicProfileBio.textContent = user.bio || "";

            publicProfileImage.src = user.profileImage
                ? PUBLIC_IMAGE_SERVER + user.profileImage
                : "https://placehold.co/160x160?text=Vibely";

            publicFollowersCount.textContent =
                (user.followers || []).length;

            publicFollowingCount.textContent =
                (user.following || []).length;

            // Connections links
            publicFollowersLink.href =
                `connections.html?id=${encodeURIComponent(targetUserId)}&type=followers`;

            publicFollowingLink.href =
                `connections.html?id=${encodeURIComponent(targetUserId)}&type=following`;

            // Follow button
            if (String(publicCurrentUser._id) === String(targetUserId)) {
                publicFollowBtn.style.display = "none";
            } else {
                publicFollowBtn.style.display = "inline-block";

                publicFollowBtn.textContent = isFollowingUser()
                    ? "Following"
                    : "Follow";

                publicFollowBtn.classList.toggle(
                    "following",
                    isFollowingUser()
                );
            }

            await loadUserPosts();

        } catch (error) {
            console.error("Public profile error:", error);
            publicProfileMessage.textContent = error.message;
        }
    }

    // Load public user's posts
    async function loadUserPosts() {
        try {
            const response = await fetch(`${PUBLIC_API_URL}/posts`, {
                headers: {
                    Authorization: `Bearer ${publicToken}`
                }
            });

            const posts = await response.json();

            if (!response.ok) {
                throw new Error(posts.message || "Unable to load posts");
            }

            const userPosts = posts.filter(post => {
                const postUserId = post.user?._id || post.user;
                return String(postUserId) === String(targetUserId);
            });

            publicPostCount.textContent = userPosts.length;

            if (userPosts.length === 0) {
                publicUserPosts.innerHTML =
                    "<p>This user hasn't shared any posts yet.</p>";
                return;
            }

            publicUserPosts.innerHTML = userPosts.map(post => `
                <div class="post-card">

                    <div class="post-header">
                        <strong>${escapeHTML(publicProfileName.textContent)}</strong>
                        <span>${escapeHTML(publicProfileUsername.textContent)}</span>
                    </div>

                    <p>${escapeHTML(post.content)}</p>

                    <div class="post-actions">
                        <span>❤️ ${(post.likes || []).length} Likes</span>
                        <span>💬 ${(post.comments || []).length} Comments</span>
                    </div>

                    <small>
                        ${post.createdAt
                            ? new Date(post.createdAt).toLocaleString()
                            : ""}
                    </small>

                </div>
            `).join("");

        } catch (error) {
            console.error("Public posts error:", error);

            publicUserPosts.innerHTML =
                `<p>${escapeHTML(error.message)}</p>`;
        }
    }

    // Follow / Unfollow
    publicFollowBtn.addEventListener("click", async () => {
        try {
            if (!targetUserId) {
                throw new Error("Profile ID is missing.");
            }

            const action = isFollowingUser()
                ? "unfollow"
                : "follow";

            publicFollowBtn.disabled = true;

            const response = await fetch(
                `${PUBLIC_API_URL}/users/${encodeURIComponent(targetUserId)}/${action}`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${publicToken}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Follow action failed");
            }

            await refreshCurrentUser();
            await loadPublicProfile();

            publicProfileMessage.textContent =
                data.message || "Follow status updated successfully.";

        } catch (error) {
            console.error("Follow error:", error);
            publicProfileMessage.textContent = error.message;

        } finally {
            publicFollowBtn.disabled = false;
        }
    });

    // Start
    loadPublicProfile();

})();
