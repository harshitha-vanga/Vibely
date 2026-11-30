
(() => {
    const API_URL = "http://127.0.0.1:5051/api";
    const IMAGE_SERVER = "http://127.0.0.1:5051";

    const token = localStorage.getItem("vibelyToken");

    let currentUser = JSON.parse(
        localStorage.getItem("vibelyUser") || "{}"
    );

    // HTML ELEMENTS
    const profileName = document.getElementById("profileName");
    const profileUsername = document.getElementById("profileUsername");
    const profileBio = document.getElementById("profileBio");
    const profileImagePreview = document.getElementById("profileImagePreview");

    const postCount = document.getElementById("postCount");
    const followersCount = document.getElementById("followersCount");
    const followingCount = document.getElementById("followingCount");

    const followersLink = document.getElementById("followersLink");
    const followingLink = document.getElementById("followingLink");

    const myPosts = document.getElementById("myPosts");

    const editProfileBtn = document.getElementById("editProfileBtn");
    const editProfileForm = document.getElementById("editProfileForm");
    const editName = document.getElementById("editName");
    const editBio = document.getElementById("editBio");
    const cancelEditBtn = document.getElementById("cancelEditBtn");
    const profileMessage = document.getElementById("profileMessage");

    const logoutButton = document.getElementById("logoutButton");

    // CHECK LOGIN
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // DISPLAY ERROR MESSAGE
    function showMessage(message) {
        if (profileMessage) {
            profileMessage.textContent = message;
        }
        console.error(message);
    }

    // SAFE JSON RESPONSE
    async function getResponseData(response) {
        try {
            return await response.json();
        } catch {
            throw new Error("Server returned an invalid response.");
        }
    }

    // ESCAPE HTML
    function escapeHTML(value) {
        return String(value || "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // LOAD PROFILE
    async function loadProfile() {
        try {
            showMessage("Loading your profile...");

            const response = await fetch(`${API_URL}/users/me`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const user = await getResponseData(response);

            if (!response.ok) {
                throw new Error(
                    user.message || `Profile request failed (${response.status})`
                );
            }

            if (!user || !user._id) {
                throw new Error("User information was not returned by the server.");
            }

            currentUser = user;

            // UPDATE LOCAL STORAGE
            const savedUser = JSON.parse(
                localStorage.getItem("vibelyUser") || "{}"
            );

            localStorage.setItem(
                "vibelyUser",
                JSON.stringify({
                    ...savedUser,
                    ...user
                })
            );

            // DISPLAY USER DETAILS
            if (profileName) {
                profileName.textContent = user.name || "";
            }

            if (profileUsername) {
                profileUsername.textContent = `@${user.username || ""}`;
            }

            if (profileBio) {
                profileBio.textContent = user.bio || "";
            }

            if (editName) {
                editName.value = user.name || "";
            }

            if (editBio) {
                editBio.value = user.bio || "";
            }

            if (profileImagePreview) {
                profileImagePreview.src = user.profileImage
                    ? (user.profileImage.startsWith("http")
                        ? user.profileImage
                        : IMAGE_SERVER + user.profileImage)
                    : "https://placehold.co/160x160?text=Vibely";
            }

            // FOLLOWERS AND FOLLOWING
            if (followersCount) {
                followersCount.textContent =
                    (user.followers || []).length;
            }

            if (followingCount) {
                followingCount.textContent =
                    (user.following || []).length;
            }

            if (followersLink) {
                followersLink.href =
                    `connections.html?id=${encodeURIComponent(user._id)}&type=followers`;
            }

            if (followingLink) {
                followingLink.href =
                    `connections.html?id=${encodeURIComponent(user._id)}&type=following`;
            }

            showMessage("");

            // LOAD POSTS
            await loadMyPosts(user._id);

        } catch (error) {
            console.error("Profile loading error:", error);

            showMessage(
                error.name === "TypeError"
                    ? "Cannot connect to the backend. Check whether your server is running on port 5051."
                    : error.message
            );
        }
    }

    // LOAD MY POSTS
    async function loadMyPosts(userId) {
        try {
            if (myPosts) {
                myPosts.innerHTML = "<p>Loading your posts...</p>";
            }

            const response = await fetch(`${API_URL}/posts`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const posts = await getResponseData(response);

            if (!response.ok) {
                throw new Error(
                    posts.message || "Unable to load posts."
                );
            }

            if (!Array.isArray(posts)) {
                throw new Error("Invalid posts data received from server.");
            }

            const myPostsData = posts.filter(post => {
                const postUserId = post.user?._id || post.user;
                return String(postUserId) === String(userId);
            });

            if (postCount) {
                postCount.textContent = myPostsData.length;
            }

            if (!myPosts) return;

            if (myPostsData.length === 0) {
                myPosts.innerHTML =
                    "<p>You haven't shared any posts yet.</p>";
                return;
            }

            myPosts.innerHTML = myPostsData.map(post => `
                <div class="post-card">

                    <div class="post-header">
                        <strong>${escapeHTML(currentUser.name)}</strong>
                        <span>@${escapeHTML(currentUser.username)}</span>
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
            console.error("My posts loading error:", error);

            if (myPosts) {
                myPosts.innerHTML =
                    `<p>${escapeHTML(error.message)}</p>`;
            }
        }
    }

    // EDIT PROFILE BUTTON
    editProfileBtn?.addEventListener("click", () => {
        if (editProfileForm) {
            editProfileForm.style.display = "block";
        }

        editProfileBtn.style.display = "none";
        showMessage("");
    });

    // CANCEL EDIT
    cancelEditBtn?.addEventListener("click", () => {
        if (editProfileForm) {
            editProfileForm.style.display = "none";
        }

        if (editProfileBtn) {
            editProfileBtn.style.display = "inline-block";
        }

        showMessage("");
    });

    // SAVE PROFILE
    editProfileForm?.addEventListener("submit", async event => {
        event.preventDefault();

        try {
            const response = await fetch(`${API_URL}/users/me`, {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    name: editName?.value.trim() || "",
                    bio: editBio?.value.trim() || ""
                })
            });

            const data = await getResponseData(response);

            if (!response.ok) {
                throw new Error(data.message || "Profile update failed.");
            }

            showMessage("Profile updated successfully!");

            if (editProfileForm) {
                editProfileForm.style.display = "none";
            }

            if (editProfileBtn) {
                editProfileBtn.style.display = "inline-block";
            }

            await loadProfile();

        } catch (error) {
            showMessage(error.message);
        }
    });

    // LOGOUT
    logoutButton?.addEventListener("click", () => {
        localStorage.removeItem("vibelyToken");
        localStorage.removeItem("vibelyUser");

        window.location.href = "login.html";
    });

    // START
    loadProfile();

})();
