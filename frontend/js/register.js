
// Get HTML Elements
const registerForm = document.getElementById("registerForm");
const registerBtn = document.getElementById("registerBtn");
const message = document.getElementById("message");

// API URL
const API_URL = "http://127.0.0.1:3000/api/auth/register";

// Handle Form Submission
registerForm.addEventListener("submit", async function(event) {

    // Prevent page reload
    event.preventDefault();
    
    

    // Get Form Data
    const full_name = document.getElementById("full_name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const student_id = document.getElementById("student_id").value.trim();
    const faculty = document.getElementById("faculty").value;
    const department = document.getElementById("department").value.trim();
    const academic_year = document.getElementById("academic_year").value;

    // Clear previous message
    message.textContent = "";
 
    // Basic Validation

    if (!full_name || !email || !password || !student_id || !faculty) {
        message.textContent = "Please fill in all required fields.";
        message.style.color = "red";
        return;
    }

    // Validate University Email
    const emailRegex = /^[a-zA-Z0-9._%+-]+@eng\.psu\.edu\.eg$/;

    if (!emailRegex.test(email)) {
        message.textContent =
            "Please use a valid university email (example@eng.psu.edu.eg).";
        message.style.color = "red";
        return;
    }

    // Validate Password
    const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^])[A-Za-z\d@$!%*?&#^]{8,}$/;

    if (!passwordRegex.test(password)) {
        message.textContent =
            "Password must be at least 8 characters and contain uppercase, lowercase, number, and special character.";
        message.style.color = "red";
        return;
    }


    // Prepare Data
    const studentData = {
        full_name,
        email,
        password,
        student_id,
        faculty,
        department,
        academic_year
    };

    
let registrationSuccessful = false;

try {
    registerBtn.disabled = true;
    registerBtn.textContent = "Creating Account...";

    const response = await fetch(API_URL, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(studentData)
    });

    const result = await response.json();

    if (response.ok && result.success) {

        registrationSuccessful = true;

        message.textContent =
            "Account created successfully! Redirecting to login...";

        message.style.color = "green";

        registerForm.reset();

        setTimeout(() => {
         window.location.href="login.html";
        }, 2000);
     
        

    } else {

        message.textContent =
            result.message || "Registration failed.";

        message.style.color = "red";
    }

} catch (error) {

    console.error("Registration Error:", error);

    message.textContent =
        "Cannot connect to server. Please try again.";

    message.style.color = "red";

} finally {

    if (!registrationSuccessful) {
        registerBtn.disabled = false;
        registerBtn.textContent = "Create Account";
    }
}


});

