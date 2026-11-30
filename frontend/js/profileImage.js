
const IMAGE_UPLOAD_API = "http://127.0.0.1:5051/api";
const IMAGE_UPLOAD_SERVER = "http://127.0.0.1:5051";

const imageToken = localStorage.getItem("vibelyToken");

const imageInput = document.getElementById("profileImageInput");
const imagePreview = document.getElementById("profileImagePreview");
const uploadButton = document.getElementById("uploadProfileImageBtn");
const uploadMessage = document.getElementById("imageUploadMessage");

if (!imageToken) {
    window.location.href = "login.html";
}

// Check required HTML elements
if (imageInput && imagePreview && uploadButton && uploadMessage) {

    // Load existing profile picture
    async function loadProfileImage() {
        try {
            const response = await fetch(`${IMAGE_UPLOAD_API}/users/me`, {
                headers: {
                    Authorization: `Bearer ${imageToken}`
                }
            });

            const user = await response.json();

            if (!response.ok) {
                throw new Error(user.message || "Unable to load profile picture");
            }

            imagePreview.src = user.profileImage
                ? IMAGE_UPLOAD_SERVER + user.profileImage
                : "https://placehold.co/160x160?text=Vibely";

        } catch (error) {
            uploadMessage.textContent = error.message;
            console.error("Profile image loading error:", error);
        }
    }

    // Preview selected image
    imageInput.addEventListener("change", () => {
        const file = imageInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            uploadMessage.textContent =
                "Please select a JPG, PNG or WEBP image.";

            imageInput.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            uploadMessage.textContent =
                "Image size must be less than 2 MB.";

            imageInput.value = "";
            return;
        }

        imagePreview.src = URL.createObjectURL(file);
        uploadMessage.textContent = "";
    });

    // Upload profile picture
    uploadButton.addEventListener("click", async () => {
        const file = imageInput.files[0];

        if (!file) {
            uploadMessage.textContent =
                "Please select a profile picture first.";
            return;
        }

        const formData = new FormData();
        formData.append("profileImage", file);

        try {
            uploadButton.disabled = true;
            uploadButton.textContent = "Uploading...";

            const response = await fetch(
                `${IMAGE_UPLOAD_API}/users/me/profile-image`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${imageToken}`
                    },
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Image upload failed");
            }

            imagePreview.src =
                IMAGE_UPLOAD_SERVER +
                data.user.profileImage +
                "?t=" + Date.now();

            const savedUser = JSON.parse(
                localStorage.getItem("vibelyUser") || "{}"
            );

            savedUser.profileImage = data.user.profileImage;

            localStorage.setItem(
                "vibelyUser",
                JSON.stringify(savedUser)
            );

            imageInput.value = "";

            uploadMessage.textContent =
                "Profile picture uploaded successfully!";

        } catch (error) {
            uploadMessage.textContent = error.message;
            console.error("Image upload error:", error);

        } finally {
            uploadButton.disabled = false;
            uploadButton.textContent = "Upload Profile Picture";
        }
    });

    loadProfileImage();

} else {
    console.error(
        "Profile image HTML elements are missing. Check profile.html IDs."
    );
}
