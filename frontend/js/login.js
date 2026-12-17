
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const message = document.getElementById("message");

const API_URL = "http://127.0.0.1:3000/api/auth/login";

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "";

    if (!email || !password) {
        message.textContent = "Please enter your email and password.";
        message.style.color = "red";
        return;
    }

    try {

        loginBtn.disabled = true;
        loginBtn.textContent = "Logging in...";

        const response = await fetch(API_URL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const result = await response.json();

        if (response.ok && result.success) {

            message.textContent = "Login successful!";
            message.style.color = "green";

            loginForm.reset();

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 2000);

        } else {

            message.textContent =
                result.message || "Login failed.";

            message.style.color = "red";
        }

    } catch (error) {

        console.error("Login Error:", error);

        message.textContent =
            "Cannot connect to server. Please try again.";

        message.style.color = "red";

    } finally {

        loginBtn.disabled = false;
        loginBtn.textContent = "Login";

    }

});


