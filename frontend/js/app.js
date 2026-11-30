
const API_URL = "http://127.0.0.1:5051/api";
const IMAGE_SERVER = "http://127.0.0.1:5051";

const token = localStorage.getItem("vibelyToken");

let currentUser = {};

try {
    currentUser = JSON.parse(
        localStorage.getItem("vibelyUser") || "{}"
    );
} catch {
    currentUser = {};
}

const postsContainer = document.getElementById("postsContainer");
const postContent = document.getElementById("postContent");
const postButton = document.getElementById("postButton");
const postMessage = document.getElementById("postMessage");
const logoutButton = document.getElementById("logoutButton");
const loginLink = document.getElementById("loginLink");
const registerLink = document.getElementById("registerLink");

// Escape user-provided text before displaying it as HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Display a user's profile picture or initials
function getAvatar(user, className = "feed-avatar") {
    const name = user?.name || user?.username || "V";
    const image = user?.profileImage;

    if (image) {
        return `
            <img
                src="${IMAGE_SERVER}${escapeHTML(image)}"
                alt="${escapeHTML(name)}"
                class="${className}"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            >
            <div class="${className} avatar-fallback" style="display:none;">
                ${escapeHTML(name.charAt(0).toUpperCase())}
            </div>
        `;
    }

    return `
        <div class="${className} avatar-fallback">
            ${escapeHTML(name.charAt(0).toUpperCase())}
        </div>
    `;
}

// Logout
function logout() {
    localStorage.removeItem("vibelyToken");
    localStorage.removeItem("vibelyUser");
    window.location.href = "login.html";
}

if (logoutButton) {
    logoutButton.addEventListener("click", logout);
}

if (loginLink && token) {
    loginLink.style.display = "none";
}

if (registerLink && token) {
    registerLink.style.display = "none";
}

if (logoutButton && !token) {
    logoutButton.style.display = "none";
}

// Load all posts
async function loadPosts() {
    if (!postsContainer) return;

    try {
        const response = await fetch(`${API_URL}/posts`);
        const posts = await response.json();

        if (!response.ok) {
            throw new Error(posts.message || "Unable to load posts");
        }

        if (!posts.length) {
            postsContainer.innerHTML = "<p>No posts yet. Be the first to share!</p>";
            return;
        }

        postsContainer.innerHTML = posts.map(post => {
            const owner = post.user || {};
            const isOwner =
                token &&
                currentUser._id &&
                owner._id === currentUser._id;

            const isLiked =
                token &&
                currentUser._id &&
                (post.likes || []).some(
                    id => String(id) === String(currentUser._id) ||
                    String(id?._id) === String(currentUser._id)
                );

            const comments = (post.comments || []).map(comment => {
                const commenter = comment.user || {};

                return `
                    <div class="feed-comment">
                        ${getAvatar(commenter, "comment-avatar")}

                        <div class="comment-content">
                            <strong>
                                ${escapeHTML(commenter.name || commenter.username || "User")}
                            </strong>
                            <p>${escapeHTML(comment.text)}</p>
                        </div>
                    </div>
                `;
            }).join("");

            return `
                <article class="post-card" data-post-id="${escapeHTML(post._id)}">

                    <div class="post-header">
                        ${getAvatar(owner)}

                        <div class="post-user-info">
                            <strong>${escapeHTML(owner.name || "Vibely User")}</strong>
                            <span>@${escapeHTML(owner.username || "user")}</span>
                        </div>
                    </div>

                    <div class="post-content">
                        ${escapeHTML(post.content)}
                    </div>

                    <div class="post-actions">
                        <button
                            type="button"
                            class="like-btn"
                            data-action="like"
                            ${!token ? "disabled" : ""}
                        >
                            ${isLiked ? "❤️ Liked" : "🤍 Like"}
                            (${(post.likes || []).length})
                        </button>

                        ${isOwner ? `
                            <button
                                type="button"
                                class="delete-post-btn"
                                data-action="delete"
                            >
                                Delete Post
                            </button>
                        ` : ""}
                    </div>

                    <div class="post-comments">
                        <h4>Comments</h4>

                        ${comments || "<p>No comments yet.</p>"}
                    </div>

                    ${token ? `
                        <div class="comment-form">
                            <input
                                type="text"
                                class="comment-input"
                                placeholder="Write a comment..."
                                maxlength="500"
                            >

                            <button
                                type="button"
                                data-action="comment"
                            >
                                Comment
                            </button>
                        </div>
                    ` : ""}
                </article>
            `;
        }).join("");

    } catch (error) {
        console.error(error);
        postsContainer.innerHTML = "<p>Unable to load posts. Please refresh.</p>";
    }
}

// Create a new post
if (postButton) {
    postButton.addEventListener("click", async () => {
        if (!token) {
            window.location.href = "login.html";
            return;
        }

        const content = postContent?.value.trim();

        if (!content) {
            if (postMessage) {
                postMessage.textContent = "Please write something first.";
            }
            return;
        }

        try {
            postButton.disabled = true;

            const response = await fetch(`${API_URL}/posts`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ content })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to create post");
            }

            postContent.value = "";

            if (postMessage) {
                postMessage.textContent = "Post created successfully!";
            }

            await loadPosts();

        } catch (error) {
            if (postMessage) {
                postMessage.textContent = error.message;
            }
        } finally {
            postButton.disabled = false;
        }
    });
}

// Handle Like, Comment and Delete buttons
if (postsContainer) {
    postsContainer.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        if (!token) {
            window.location.href = "login.html";
            return;
        }

        const postCard = button.closest("[data-post-id]");
        const postId = postCard?.dataset.postId;
        const action = button.dataset.action;

        if (!postId) return;

        try {
            button.disabled = true;

            if (action === "like") {
                const response = await fetch(
                    `${API_URL}/posts/${postId}/like`,
                    {
                        method: "PUT",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Like failed");
                }
            }

            if (action === "comment") {
                const input = postCard.querySelector(".comment-input");
                const text = input?.value.trim();

                if (!text) {
                    alert("Please enter a comment.");
                    return;
                }

                const response = await fetch(
                    `${API_URL}/posts/${postId}/comment`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({ text })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Comment failed");
                }
            }

            if (action === "delete") {
                const confirmed = confirm(
                    "Are you sure you want to delete this post?"
                );

                if (!confirmed) return;

                const response = await fetch(
                    `${API_URL}/posts/${postId}`,
                    {
                        method: "DELETE",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Delete failed");
                }
            }

            await loadPosts();

        } catch (error) {
            alert(error.message);
        } finally {
            button.disabled = false;
        }
    });
}

// Load posts when Home page opens
loadPosts();
