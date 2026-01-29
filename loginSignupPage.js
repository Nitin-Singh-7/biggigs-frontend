// Base API URL (backend)
const API_BASE ="http://localhost:8080/api/auth";

// Elements
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const switchToLogin = document.getElementById("switchToLogin");
const switchToSignup = document.getElementById("switchToSignup");

// Toggle between forms
switchToLogin.addEventListener("click", () =>{
    signupForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
});

switchToSignup.addEventListener("click", () =>{
    loginForm.classList.add("hidden");
    signupForm.classList.remove("hidden");
});


// signup function
document.getElementById("signup").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("signupName").ariaValueMax.trim();
    const email = document.getElementById("signupEmail").ariaValueMax.trim();
    const password = document.getElementById("signupPassword").ariaValueMax.trim();
    const role = document.getElementById("signupRole").value;

    const payload = {name, email, password, role };

    try{
        const res = await fetch(`${API_BASE}/signup`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload),
        });

        if(!res.ok) throw new Error("Signup Failed");

        const data = await res.json();
        console.log("Signup Success: ", data);

        // automatic login after signup
        const loginRes = await fetch(`${API_BASE}/login`, {
            method: "POST",
            headers: { "Content-type": "application/json"},
            body: JSON.stringify({email, password }),
        });
        const loginData = await loginRes.json();

        // Store token and user in local storage
        localStorage.setItem("authToken", loginData.token);
        localStorage.setItem("currentUser", JSON.stringify(loginData.user));

        // Redirect to browse page
        if(data.user.role === "FREELANCER"){
            window.location.href = "myGigs.html";
        } else{
            window.location.ref = "browse.html";
        }
    } catch (err){
        alert("Signup failed! Please check your details.");
        console.log(err);
    }
});

// Login Function
document.getElementById("login").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();

    try{
        const res = await fetch(`${API_BASE}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({email, password}),
        });

        if(!res.ok) throw new Error("Login Failed");

        const data = await res.json();
        console.log("Login Success:", data);

        // store token and user in local storage
        localStorage.setItem("authToken", data.token);
        localStorage.setItem("currentUser", JSON.stringify(data.user));

        // Redirect tp browse page
        if (data.user.role === "FREELANCER") {
            window.location.href = "myGigs.html";   // Freelancer dashboard
          } else {
            window.location.href = "browse.html";   // Client homepage
          }
    } catch (err){
        alert("Invalid Email or Password!");
        console.error(err);
    }
});