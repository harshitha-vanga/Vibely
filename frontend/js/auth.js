
const API_URL = "http://127.0.0.1:5051/api/auth";

document.addEventListener("DOMContentLoaded", () => {

    // REGISTRATION
    const registerForm = document.getElementById("registerForm");

    if (registerForm) {
        registerForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const name = document.getElementById("name").value.trim();
            const username = document.getElementById("username").value.trim();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;

            const message = document.getElementById("registerMessage");
            const button = document.getElementById("registerButton");

            button.disabled = true;
            button.textContent = "Creating Account...";

            try {
                const response = await fetch(`${API_URL}/register`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, username, email, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Registration failed");
                }

                alert("Account created successfully! Please login.");
                window.location.href = "login.html";

            } catch (error) {
                message.textContent = error.message;
                message.style.color = "red";
            } finally {
                button.disabled = false;
                button.textContent = "Create Account";
            }
        });
    }

    // LOGIN
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const email = document.getElementById("loginEmail").value.trim();
            const password = document.getElementById("loginPassword").value;

            const message = document.getElementById("loginMessage");
            const button = document.getElementById("loginButton");

            if (button) {
                button.disabled = true;
                button.textContent = "Logging in...";
            }

            if (message) message.textContent = "";

            try {
                const response = await fetch(`${API_URL}/login`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Login failed");
                }

                localStorage.setItem("vibelyToken", data.token);
                localStorage.setItem("vibelyUser", JSON.stringify(data.user));

                alert("Login successful!");
                window.location.href = "index.html";

            } catch (error) {
                if (message) {
                    message.textContent = error.message;
                    message.style.color = "red";
                } else {
                    alert(error.message);
                }
            } finally {
                if (button) {
                    button.disabled = false;
                    button.textContent = "Login";
                }
            }
        });
    }

});
